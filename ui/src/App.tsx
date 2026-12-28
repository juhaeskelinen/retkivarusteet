import {
  Button,
  FluentProvider,
  MessageBar,
  MessageBarBody,
  SearchBox,
  Select,
  Text,
  Title2,
  makeStyles,
  tokens,
  useRestoreFocusTarget,
  webDarkTheme,
  webLightTheme,
} from '@fluentui/react-components';
import { AddRegular } from '@fluentui/react-icons';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ConfirmDialog } from './ConfirmDialog.tsx';
import { GearTable } from './GearTable.tsx';
import { type AfterSaving, type EditorRequest, ItemEditor } from './ItemEditor.tsx';
import { RestartedError, loadItems, messageOf, removeItem, unexpectedMessage } from './api.ts';
import { euros, integers, kilograms } from './format.ts';
import {
  type Item,
  type Sort,
  type Summary,
  allAttributes,
  allParts,
  createInventory,
  defaultSort,
  foldRows,
  summarize,
  visibleRows,
  wholesAbove,
} from './model.ts';

const useStyles = makeStyles({
  // The page is as high as the window. Its top and bottom stay where they are, and the list scrolls between them.
  page: {
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    boxSizing: 'border-box',
    paddingTop: tokens.spacingVerticalL,
    paddingBottom: tokens.spacingVerticalL,
    paddingLeft: tokens.spacingHorizontalXXL,
    paddingRight: tokens.spacingHorizontalXXL,
  },
  header: {
    flexShrink: 0,
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: tokens.spacingHorizontalM,
    marginBottom: tokens.spacingVerticalL,
  },
  title: { marginRight: 'auto' },
  search: { width: '18rem', maxWidth: '100%' },
  message: { flexShrink: 0, marginBottom: tokens.spacingVerticalM, overflowWrap: 'anywhere' },
  main: { flexGrow: 1, minHeight: 0, display: 'flex', flexDirection: 'column' },
  empty: { color: tokens.colorNeutralForeground3 },
  footer: {
    flexShrink: 0,
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: tokens.spacingHorizontalXXL,
    rowGap: tokens.spacingVerticalS,
    marginTop: tokens.spacingVerticalL,
    color: tokens.colorNeutralForeground3,
  },
  summary: { color: tokens.colorNeutralForeground1 },
});

const darkQuery = '(prefers-color-scheme: dark)';

function watchColorScheme(notify: () => void) {
  const query = matchMedia(darkQuery);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
}

function summaryText({ shown, total, pieces, grams, withoutWeight, value }: Summary) {
  return [
    `${shown === total ? total : `${shown} / ${total}`} ${total === 1 ? 'varuste' : 'varustetta'}`,
    `${integers.format(pieces)} kpl`,
    kilograms.format(grams / 1000) + (withoutWeight ? ` (paino puuttuu: ${withoutWeight})` : ''),
    euros.format(value),
  ].join(' · ');
}

function removalQuestion(item: Item, parts: number) {
  return parts === 0
    ? `Poistetaanko ${item.name}?`
    : parts === 1
      ? `Poistetaanko ${item.name} ja sen osa?`
      : `Poistetaanko ${item.name} ja sen ${parts} osaa?`;
}

export function App() {
  const styles = useStyles();
  const dark = useSyncExternalStore(watchColorScheme, () => matchMedia(darkQuery).matches);
  // Marks the button that opens the form, so that the focus returns to it when the form closes. This also
  // keeps Fluent's focus handling alive between the dialogs: when a dialog was the only thing using it, the
  // page was left hidden from screen readers (aria-hidden on the root) after the dialog closed.
  const restoreFocus = useRestoreFocusTarget();

  const [items, setItems] = useState<Item[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [dataFile, setDataFile] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [chosenAttribute, setChosenAttribute] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>(defaultSort);
  // The wholes whose parts are shown in the list. All are closed until the page is loaded again.
  const [opened, setOpened] = useState<ReadonlySet<number>>(new Set());
  // The key makes each opening of the form start from scratch.
  const [editor, setEditor] = useState<(EditorRequest & { key: number }) | null>(null);
  const [removing, setRemoving] = useState<Item | null>(null);
  const openings = useRef(0);
  // The item that was last on the form. Its row is marked in the list, and each time the form closes the
  // list is moved to it.
  const [lastEdited, setLastEdited] = useState<number | null>(null);
  const [closings, setClosings] = useState(0);

  const openEditor = (request: Partial<EditorRequest> = {}) => {
    if (request.item) setLastEdited(request.item.id);
    setEditor({ item: null, partOf: null, group: '', savedName: null, ...request, key: ++openings.current });
  };

  function closeEditor() {
    setEditor(null);
    setClosings(count => count + 1);
  }

  /**
   * Reads the items and shows them. A quiet load, made when the page is returned to, leaves the page as it
   * is when the program cannot be reached. Returns the items, or null when they were not read.
   */
  const load = useCallback(async ({ quiet = false } = {}): Promise<Item[] | null> => {
    try {
      const data = await loadItems();
      // A restarted program may be a newer version, and this page would then not match it.
      if (data.restarted) {
        location.reload();
        return null;
      }
      setItems(data.items);
      setLoaded(true);
      setDataFile(data.dataFile);
      setError(null);
      return data.items;
    } catch (failure) {
      if (!quiet) {
        setItems([]);
        setLoaded(false);
        setError(messageOf(failure));
      }
      return null;
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Coming back to the page shows what has changed meanwhile, and loads the page again if the program has
  // restarted. An open form is left alone.
  const formIsOpen = useRef(false);
  useEffect(() => {
    formIsOpen.current = editor !== null;
  }, [editor]);
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible' && !formIsOpen.current) void load({ quiet: true });
    };
    addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [load]);

  // A failure that nothing else handles must not leave the page without a word.
  useEffect(() => {
    const onError = (event: ErrorEvent) => setError(unexpectedMessage(event.error ?? event.message));
    const onRejection = (event: PromiseRejectionEvent) => setError(unexpectedMessage(event.reason));
    addEventListener('error', onError);
    addEventListener('unhandledrejection', onRejection);
    return () => {
      removeEventListener('error', onError);
      removeEventListener('unhandledrejection', onRejection);
    };
  }, []);

  const inventory = useMemo(() => createInventory(items), [items]);
  // '' stands for the items that have no attributes.
  const attributeChoices = [...(items.some(item => item.attributes === '') ? [''] : []), ...allAttributes(inventory)];
  // An attribute that no item has any more shows everything again.
  const attribute = chosenAttribute !== null && attributeChoices.includes(chosenAttribute) ? chosenAttribute : null;
  const rows = visibleRows(inventory, { search, attribute }, sort);

  function toggle(whole: Item) {
    setOpened(current => {
      const next = new Set(current);
      if (!next.delete(whole.id)) next.add(whole.id);
      return next;
    });
  }

  async function remove(item: Item) {
    setRemoving(null);
    // The removal is asked for on the form of the item, which closes with it.
    setEditor(null);
    try {
      await removeItem(item.id);
    } catch (failure) {
      // The program has restarted and refuses changes from this page. Nothing is lost by loading it again.
      if (failure instanceof RestartedError) location.reload();
      else setError(messageOf(failure));
      return;
    }
    await load();
  }

  async function afterSave(saved: Item, then: AfterSaving) {
    setLastEdited(saved.id);
    if (then === 'close') setEditor(null);
    const current = await load();
    // A saved part must not vanish into a closed whole, so the wholes above it are opened.
    const stored = current && createInventory(current);
    const savedNow = stored?.byId.get(saved.id);
    if (stored && savedNow) {
      const above = wholesAbove(stored, savedNow).map(whole => whole.id);
      if (above.length) setOpened(open => new Set([...open, ...above]));
    }
    // The next item most often belongs to the same whole and group as the one just saved. Its kind is
    // nearly always another, so that is left empty.
    if (then === 'next') {
      const partOf = saved.partOf !== null && stored?.byId.has(saved.partOf) ? saved.partOf : null;
      openEditor({ partOf, group: saved.group, savedName: saved.name });
    }
    // A part is another thing than its whole, so it starts with nothing but the whole it belongs to.
    if (then === 'part') openEditor({ partOf: saved.id, savedName: saved.name });
    // Counted only now, when the saved item is in the list and the wholes above it are open.
    if (then === 'close') setClosings(count => count + 1);
  }

  return (
    // The layout is on an element of its own: Fluent copies the classes of the provider to the elements
    // it makes for menus and dialogs, and one as tall as the window would lie on top of the page.
    <FluentProvider theme={dark ? webDarkTheme : webLightTheme}>
      <div className={styles.page}>
        <header className={styles.header}>
          <Title2 as="h1" className={styles.title}>
            Retkivarusteet
          </Title2>
          <SearchBox
            className={styles.search}
            placeholder="Hae nimestä, merkistä, paikasta…"
            aria-label="Hae varusteista"
            value={search}
            onChange={(_, data) => setSearch(data.value)}
          />
          <Select
            aria-label="Rajaa ominaisuuden mukaan"
            value={attribute === null ? '' : String(attributeChoices.indexOf(attribute))}
            onChange={(_, data) => setChosenAttribute(data.value === '' ? null : attributeChoices[Number(data.value)])}
          >
            <option value="">Kaikki ominaisuudet</option>
            {attributeChoices.map((choice, index) => (
              <option key={choice} value={index}>
                {choice || '(ei ominaisuuksia)'}
              </option>
            ))}
          </Select>
          <Button appearance="primary" icon={<AddRegular />} onClick={() => openEditor()} {...restoreFocus}>
            Lisää varuste
          </Button>
        </header>

        {error && (
          <MessageBar intent="error" className={styles.message}>
            <MessageBarBody>{error}</MessageBarBody>
          </MessageBar>
        )}

        <main className={styles.main}>
          {rows.length > 0 && (
            <GearTable
              inventory={inventory}
              rows={foldRows(rows, opened)}
              sort={sort}
              onSort={setSort}
              onToggle={toggle}
              onEdit={item => openEditor({ item })}
              onAddPart={whole => openEditor({ partOf: whole.id })}
              marked={lastEdited}
              closings={closings}
            />
          )}
          {loaded && rows.length === 0 && (
            <Text as="p" block className={styles.empty}>
              {items.length === 0
                ? 'Tietokanta on tyhjä. Aloita valitsemalla Lisää varuste.'
                : 'Haulla ei löytynyt varusteita.'}
            </Text>
          )}
        </main>

        {loaded && (
          <footer className={styles.footer}>
            <Text weight="semibold" className={styles.summary}>
              {summaryText(summarize(inventory, rows))}
            </Text>
            <Text>
              Tietokanta: <code>{dataFile}</code>
            </Text>
          </footer>
        )}

        {editor && (
          <ItemEditor
            key={editor.key}
            inventory={inventory}
            item={editor.item}
            partOf={editor.partOf}
            group={editor.group}
            savedName={editor.savedName}
            onClose={closeEditor}
            onRemove={setRemoving}
            onSaved={afterSave}
          />
        )}
        {removing && (
          <ConfirmDialog
            title="Poista varuste"
            question={removalQuestion(removing, allParts(inventory, removing).length)}
            confirmLabel="Poista"
            onConfirm={() => void remove(removing)}
            onCancel={() => setRemoving(null)}
          />
        )}
      </div>
    </FluentProvider>
  );
}
