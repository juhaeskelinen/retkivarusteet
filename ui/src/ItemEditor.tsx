import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  Field,
  Input,
  MessageBar,
  MessageBarBody,
  Select,
  Textarea,
  makeStyles,
  tokens,
  useId,
  useRestoreFocusTarget,
} from '@fluentui/react-components';
import { AddRegular, DeleteRegular, DismissRegular, ImageAddRegular } from '@fluentui/react-icons';
import { type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { backdropKeepingFocus } from './ConfirmDialog.tsx';
import { ChoiceCombobox } from './ChoiceCombobox.tsx';
import { type ItemFields, addItem, addPhoto, messageOf, photoUrl, removePhoto, renamePhoto, updateItem } from './api.ts';
import {
  type Inventory,
  type Item,
  allKinds,
  allParts,
  chosenSpelling,
  distinct,
  groupChoices,
  inTreeOrder,
  pathOf,
  standardGroups,
} from './model.ts';
import { preparePhoto } from './photo.ts';

/** A photo on the form. A new one has no id yet and carries the image that will be sent when the form is saved. */
interface FormPhoto {
  key: string;
  id: number | null;
  caption: string;
  savedCaption: string;
  image: Blob | null;
  url: string;
}

const defaultCaptions = ['Tuotekuva', 'Ostokuitti'];

const useStyles = makeStyles({
  surface: { width: 'min(42rem, 92vw)', maxWidth: 'none' },
  fields: {
    display: 'grid',
    // minmax(0, …) keeps the two columns equally wide whatever is in them.
    gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
    columnGap: tokens.spacingHorizontalL,
    rowGap: tokens.spacingVerticalM,
    alignItems: 'start',
    // Leaves room for the focus outlines and the scrollbar, which would otherwise cover the edges of the fields.
    paddingTop: tokens.spacingVerticalXXS,
    paddingBottom: tokens.spacingVerticalXXS,
    paddingLeft: tokens.spacingHorizontalXXS,
    paddingRight: tokens.spacingHorizontalS,
  },
  wide: { gridColumnStart: '1', gridColumnEnd: '-1' },
  group: { display: 'grid', rowGap: tokens.spacingVerticalS, minWidth: 0 },
  tiles: { display: 'flex', flexWrap: 'wrap', gap: tokens.spacingHorizontalM },
  tile: { position: 'relative', display: 'grid', rowGap: tokens.spacingVerticalXS, width: '9rem', margin: 0 },
  image: {
    display: 'block',
    width: '9rem',
    height: '7rem',
    objectFit: 'cover',
    border: `1px solid ${tokens.colorNeutralStroke1}`,
    borderRadius: tokens.borderRadiusMedium,
    boxSizing: 'border-box',
  },
  caption: { minWidth: 0, width: '100%' },
  removePhoto: {
    position: 'absolute',
    top: tokens.spacingVerticalXS,
    right: tokens.spacingHorizontalXS,
    backgroundColor: tokens.colorNeutralBackground1,
  },
  hidden: { display: 'none' },
  addPhotos: { justifySelf: 'start' },
  addPart: { justifySelf: 'start' },
  oneLine: { whiteSpace: 'nowrap' },
  // The row of buttons is as wide as the form, so that the button for removing is apart from those that
  // close the form, at the other end of the row.
  actions: { justifySelf: 'stretch' },
  remove: { marginRight: 'auto' },
  // A select is as wide as its longest option unless it is let to be narrower than that.
  shrinks: { minWidth: 0 },
});

export interface EditorRequest {
  /** The item to edit, or null for a new one. */
  item: Item | null;
  /** The whole that a new item starts as a part of. */
  partOf: number | null;
  /** The group that a new item starts in. */
  group: string;
  /** The name of the item that was saved just before this form was opened for the next one. */
  savedName: string | null;
}

interface Props extends EditorRequest {
  inventory: Inventory;
  onClose(): void;
  /** Called when the item on the form is to be removed. The form stays open while the removal is confirmed. */
  onRemove(item: Item): void;
  /** Called when the item and its photos are saved, with what the form is to do after that. */
  onSaved(saved: Item, then: AfterSaving): void;
}

/** After saving, the form closes, opens empty for the next item, or opens for a new part of the saved item. */
export type AfterSaving = 'close' | 'next' | 'part';

const optionalNumber = (text: string) => (text === '' ? null : Number(text));

export function ItemEditor({
  inventory,
  item,
  partOf,
  group: startGroup,
  savedName,
  onClose,
  onRemove,
  onSaved,
}: Props) {
  const styles = useStyles();
  // The focus returns to the button for removing when the question it opens is cancelled.
  const restoreFocus = useRestoreFocusTarget();
  const isNew = item === null;
  const [fields, setFields] = useState({
    name: item?.name ?? '',
    group: item ? item.group : startGroup,
    kind: item?.kind ?? '',
    attributes: item?.attributes ?? '',
    brand: item?.brand ?? '',
    weightGrams: String(item?.weightGrams ?? ''),
    weightWithPartsGrams: String(item?.weightWithPartsGrams ?? ''),
    quantity: String(item?.quantity ?? 1),
    location: item?.location ?? '',
    purchased: item?.purchased ?? '',
    price: String(item?.price ?? ''),
    partOf: String(item ? (item.partOf ?? '') : (partOf ?? '')),
    notes: item?.notes ?? '',
  });
  const [photos, setPhotos] = useState<FormPhoto[]>(() =>
    (item?.photos ?? []).map(photo => ({
      key: `saved-${photo.id}`,
      id: photo.id,
      caption: photo.caption,
      savedCaption: photo.caption,
      image: null,
      url: photoUrl(photo.id),
    })),
  );
  const [removedPhotoIds, setRemovedPhotoIds] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // After the item is saved it is the one being edited, so a retry after a failed photo does not add it again.
  const saved = useRef(item);
  const form = useRef<HTMLFormElement>(null);
  const saveAndNext = useRef<HTMLButtonElement>(null);
  // Set for the one save that the button for adding a part asks for.
  const partIsNext = useRef(false);
  const files = useRef<HTMLInputElement>(null);
  const nextPhotoKey = useRef(0);

  const locationList = useId('locations');
  const attributeList = useId('attributes');
  const captionList = useId('captions');

  // The images chosen on the form are held by the page until the form goes away.
  const shownPhotos = useRef(photos);
  useEffect(() => {
    shownPhotos.current = photos;
  }, [photos]);
  useEffect(
    () => () => {
      for (const photo of shownPhotos.current) {
        if (photo.image) URL.revokeObjectURL(photo.url);
      }
    },
    [],
  );

  // What is typed into a field stays as it is typed. Nothing is moved or tidied before the form is saved.
  const set = (field: keyof typeof fields) => (_: unknown, data: { value: string }) =>
    setFields(current => ({ ...current, [field]: data.value }));

  const title = item ? 'Muokkaa varustetta' : partOf !== null ? `Lisää osa: ${inventory.byId.get(partOf)?.name ?? ''}` : 'Lisää varuste';

  // An item can be a part of any other item except itself and its own parts.
  const ownTree = new Set(item ? [item, ...allParts(inventory, item)].map(other => other.id) : []);
  const ordered = inTreeOrder(inventory);
  const wholeChoices = ordered.filter(other => !ownTree.has(other.id));

  const locations = distinct(inventory.items.map(other => other.location).filter(Boolean));
  // A suggestion replaces the whole field, so the suggestions are the whole texts in use.
  const attributes = distinct(inventory.items.map(other => other.attributes).filter(Boolean));
  const groups = groupChoices(inventory);
  const kinds = allKinds(inventory);
  const captions = distinct([
    ...defaultCaptions,
    ...inventory.items.flatMap(other => other.photos.map(photo => photo.caption)).filter(Boolean),
  ]);

  async function choosePhotos(chosen: FileList | null) {
    setError(null);
    for (const file of chosen ?? []) {
      try {
        const image = await preparePhoto(file);
        const added: FormPhoto = {
          key: `new-${nextPhotoKey.current++}`,
          id: null,
          caption: '',
          savedCaption: '',
          image,
          url: URL.createObjectURL(image),
        };
        setPhotos(current => [...current, added]);
      } catch (failure) {
        setError(messageOf(failure));
      }
    }
    if (files.current) files.current.value = '';
  }

  function dropPhoto(photo: FormPhoto) {
    if (photo.id !== null) setRemovedPhotoIds(current => [...current, photo.id!]);
    if (photo.image) URL.revokeObjectURL(photo.url);
    setPhotos(current => current.filter(other => other.key !== photo.key));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const then: AfterSaving = partIsNext.current
      ? 'part'
      : isNew && (event.nativeEvent as SubmitEvent).submitter === saveAndNext.current
        ? 'next'
        : 'close';
    const content: ItemFields = {
      name: fields.name,
      group: chosenSpelling(groups, fields.group),
      kind: chosenSpelling(kinds, fields.kind),
      attributes: fields.attributes,
      brand: fields.brand,
      weightGrams: optionalNumber(fields.weightGrams),
      weightWithPartsGrams: optionalNumber(fields.weightWithPartsGrams),
      quantity: Number(fields.quantity),
      location: fields.location,
      purchased: fields.purchased || null,
      price: optionalNumber(fields.price),
      notes: fields.notes,
      partOf: optionalNumber(fields.partOf),
    };

    setSaving(true);
    setError(null);
    // What is done is recorded as it is done, so that a retry after a failure does not send it again.
    let pending = photos;
    let toRemove = removedPhotoIds;
    try {
      saved.current = saved.current ? await updateItem(saved.current.id, content) : await addItem(content);
      while (toRemove.length) {
        await removePhoto(toRemove[0]);
        toRemove = toRemove.slice(1);
      }
      for (const photo of pending) {
        let done: FormPhoto | null = null;
        if (photo.id === null) {
          const added = await addPhoto(saved.current.id, photo.image!, photo.caption);
          done = { ...photo, id: added.id, savedCaption: added.caption };
        } else if (photo.caption.trim() !== photo.savedCaption) {
          done = { ...photo, savedCaption: (await renamePhoto(photo.id, photo.caption)).caption };
        }
        if (done) pending = pending.map(other => (other.key === photo.key ? done : other));
      }
    } catch (failure) {
      // A page loaded before a restart is refused too; the form stays, so that what was typed can be copied.
      setPhotos(pending);
      setRemovedPhotoIds(toRemove);
      setError(messageOf(failure));
      setSaving(false);
      return;
    }
    onSaved(saved.current, then);
  }

  /** An item has to be stored before it can have parts, so the form is saved first, as from its other buttons. */
  function saveAndAddPart() {
    partIsNext.current = true;
    form.current?.requestSubmit();
    partIsNext.current = false;
  }

  function saveAndNextOnCtrlEnter(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === 'Enter' && event.ctrlKey && isNew) {
      event.preventDefault();
      form.current?.requestSubmit(saveAndNext.current);
    }
  }

  /** Enter in a field with a menu, which keeps the key from the form: it does there what it does in the other fields. */
  function saveOnEnter(event: KeyboardEvent<HTMLInputElement>) {
    event.preventDefault();
    if (!event.ctrlKey) form.current?.requestSubmit();
    else if (isNew) form.current?.requestSubmit(saveAndNext.current);
  }

  return (
    <Dialog
      open
      onOpenChange={(_, data) => {
        // A click beside the form does not throw away what has been typed; Esc and Peruuta close it.
        if (!data.open && data.type !== 'backdropClick') onClose();
      }}
    >
      <DialogSurface className={styles.surface} aria-describedby={undefined} backdrop={backdropKeepingFocus}>
        <form ref={form} onSubmit={save} onKeyDown={saveAndNextOnCtrlEnter}>
          <DialogBody>
            <DialogTitle>{title}</DialogTitle>
            <DialogContent>
              <div className={styles.fields}>
                <Field label="Nimi" required className={styles.wide}>
                  <Input name="name" required autoComplete="off" value={fields.name} onChange={set('name')} />
                </Field>
                <Field label="Ryhmä" hint="Valitse valikosta tai kirjoita uusi. Lista on ryhmän mukaisessa järjestyksessä.">
                  <ChoiceCombobox
                    name="group"
                    placeholder="valitse tai kirjoita"
                    choices={groups}
                    standard={standardGroups}
                    value={fields.group}
                    onValueChange={group => setFields(current => ({ ...current, group }))}
                    onEnter={saveOnEnter}
                    addLabel={typed => `Lisää uusi ryhmä ”${typed}”`}
                    menuLabel="Avaa ryhmien valikko"
                  />
                </Field>
                <Field label="Laji" hint="Mikä varuste on, esimerkiksi kenkä. Nimi kertoo, mikä niistä.">
                  <ChoiceCombobox
                    name="kind"
                    placeholder="valitse tai kirjoita"
                    choices={kinds}
                    value={fields.kind}
                    onValueChange={kind => setFields(current => ({ ...current, kind }))}
                    onEnter={saveOnEnter}
                    addLabel={typed => `Lisää uusi laji ”${typed}”`}
                    menuLabel="Avaa lajien valikko"
                  />
                </Field>
                <Field label="Merkki / malli">
                  <Input name="brand" autoComplete="off" value={fields.brand} onChange={set('brand')} />
                </Field>
                <Field label="Kuuluu varusteeseen">
                  <Select
                    name="partOf"
                    className={styles.shrinks}
                    select={{ className: styles.shrinks }}
                    value={fields.partOf}
                    onChange={set('partOf')}
                  >
                    <option value="">(ei kuulu mihinkään)</option>
                    {wholeChoices.map(other => (
                      <option key={other.id} value={other.id}>
                        {pathOf(inventory, other)}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field
                  label="Ominaisuudet"
                  className={styles.wide}
                  hint="Useampi ominaisuus erotetaan pilkulla. Ne tallennetaan aakkosjärjestyksessä."
                >
                  <Input
                    name="attributes"
                    list={attributeList}
                    autoComplete="off"
                    placeholder="esimerkiksi kesä, kulutustavara"
                    value={fields.attributes}
                    onChange={set('attributes')}
                  />
                </Field>
                <Field label="Paino, g/kpl">
                  <Input name="weightGrams" type="number" min={0} step={1} value={fields.weightGrams} onChange={set('weightGrams')} />
                </Field>
                <Field label="Määrä, kpl" required>
                  <Input name="quantity" type="number" min={0} step={1} required value={fields.quantity} onChange={set('quantity')} />
                </Field>
                <Field label="Paino osineen, g" hint="Punnittu paino osineen. Korvaa osista lasketun painon.">
                  <Input
                    name="weightWithPartsGrams"
                    type="number"
                    min={0}
                    step={1}
                    value={fields.weightWithPartsGrams}
                    onChange={set('weightWithPartsGrams')}
                  />
                </Field>
                <Field label="Säilytyspaikka">
                  <Input name="location" list={locationList} autoComplete="off" value={fields.location} onChange={set('location')} />
                </Field>
                <Field label="Hankittu">
                  <Input name="purchased" type="date" value={fields.purchased} onChange={set('purchased')} />
                </Field>
                <Field label="Hinta, €/kpl">
                  <Input name="price" type="number" min={0} step={0.01} value={fields.price} onChange={set('price')} />
                </Field>

                <Field className={styles.wide} hint="Tallentaa tämän varusteen ja avaa lomakkeen sen uudelle osalle.">
                  <Button className={styles.addPart} icon={<AddRegular />} disabledFocusable={saving} onClick={saveAndAddPart}>
                    Lisää osa varusteeseen
                  </Button>
                </Field>

                <Field label="Kuvat" className={styles.wide}>
                  {control => (
                    <div className={styles.group} role="group" aria-labelledby={control['aria-labelledby']}>
                      {photos.length > 0 && (
                        <div className={styles.tiles}>
                          {photos.map(photo => (
                            <figure key={photo.key} className={styles.tile}>
                              <a href={photo.url} target="_blank" rel="noreferrer" title="Avaa kuva uuteen välilehteen">
                                <img className={styles.image} src={photo.url} alt={photo.caption || 'Kuva'} />
                              </a>
                              <Input
                                className={styles.caption}
                                size="small"
                                placeholder="Kuvateksti"
                                aria-label="Kuvateksti"
                                list={captionList}
                                autoComplete="off"
                                value={photo.caption}
                                onChange={(_, data) =>
                                  setPhotos(current =>
                                    current.map(other => (other.key === photo.key ? { ...other, caption: data.value } : other)),
                                  )
                                }
                              />
                              <Button
                                className={styles.removePhoto}
                                size="small"
                                icon={<DismissRegular />}
                                title="Poista kuva"
                                aria-label="Poista kuva"
                                onClick={() => dropPhoto(photo)}
                              />
                            </figure>
                          ))}
                        </div>
                      )}
                      <input
                        ref={files}
                        className={styles.hidden}
                        type="file"
                        accept="image/*"
                        multiple
                        aria-label="Lisää kuvia"
                        onChange={event => void choosePhotos(event.target.files)}
                      />
                      <Button className={styles.addPhotos} icon={<ImageAddRegular />} onClick={() => files.current?.click()}>
                        Lisää kuvia
                      </Button>
                    </div>
                  )}
                </Field>

                <Field label="Huomautukset" className={styles.wide}>
                  <Textarea name="notes" rows={3} resize="vertical" value={fields.notes} onChange={set('notes')} />
                </Field>

                {savedName && (
                  <MessageBar intent="success" className={styles.wide}>
                    <MessageBarBody>Tallennettu: {savedName}</MessageBarBody>
                  </MessageBar>
                )}
                {error && (
                  <MessageBar intent="error" className={styles.wide}>
                    <MessageBarBody>{error}</MessageBarBody>
                  </MessageBar>
                )}
              </div>
              <datalist id={attributeList}>
                {attributes.map(text => (
                  <option key={text} value={text} />
                ))}
              </datalist>
              <datalist id={locationList}>
                {locations.map(location => (
                  <option key={location} value={location} />
                ))}
              </datalist>
              <datalist id={captionList}>
                {captions.map(caption => (
                  <option key={caption} value={caption} />
                ))}
              </datalist>
            </DialogContent>
            <DialogActions fluid className={item ? styles.actions : undefined}>
              {item && (
                <Button className={styles.remove} icon={<DeleteRegular />} onClick={() => onRemove(item)} {...restoreFocus}>
                  Poista
                </Button>
              )}
              <Button onClick={onClose}>Peruuta</Button>
              {/* A plain disabled button would drop the focus, and the focus could then not return to the list. */}
              <Button type="submit" appearance="primary" disabledFocusable={saving}>
                Tallenna
              </Button>
              {isNew && (
                <Button ref={saveAndNext} className={styles.oneLine} type="submit" title="Ctrl+Enter" disabledFocusable={saving}>
                  Tallenna ja lisää seuraava
                </Button>
              )}
            </DialogActions>
          </DialogBody>
        </form>
      </DialogSurface>
    </Dialog>
  );
}
