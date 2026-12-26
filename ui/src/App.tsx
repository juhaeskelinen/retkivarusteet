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
import { type EditorRequest, ItemEditor } from './ItemEditor.tsx';
import { RestartedError, loadItems, messageOf, removeItem, unexpectedMessage } from './api.ts';
import { euros, integers, kilograms } from './format.ts';
import {
  type Item,
  type Sort,
  type Summary,
  allCategories,
  allParts,
  createInventory,
  foldRows,
  summarize,
  visibleRows,
} from './model.ts';

const useStyles = makeStyles({
  page: {
    minHeight: '100vh',
    boxSizing: 'border-box',
    paddingTop: tokens.spacingVerticalL,
    paddingBottom: tokens.spacingVerticalL,
    paddingLeft: tokens.spacingHorizontalXXL,
    paddingRight: tokens.spacingHorizontalXXL,
  },
  header: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: tokens.spacingHorizontalM,
    marginBottom: tokens.spacingVerticalL,
  },
  title: { marginRight: 'auto' },
  search: { width: '18rem', maxWidth: '100%' },
  message: { marginBottom: tokens.spacingVerticalM, overflowWrap: 'anywhere' },
  empty: { color: tokens.colorNeutralForeground3 },
  footer: {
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

function summaryText({ shown, total, pieces, grams, withoutWeight, value, abstract }: Summary) {
  return [
    `${shown === total ? total : `${shown} / ${total}`} ${total === 1 ? 'varuste' : 'varustetta'}`,
    `${integers.format(pieces)} kpl`,
    kilograms.format(grams / 1000) + (withoutWeight ? ` (paino puuttuu: ${withoutWeight})` : ''),
    euros.format(value),
    // The abstract rows are in the list but not in the figures, which would otherwise look wrong.
    ...(abstract ? [`lisäksi abstrakteja: ${abstract}`] : []),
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
  const [chosenCategory, setChosenCategory] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>({ key: 'name', descending: false });
  // The wholes whose parts are closed in the list. Everything is open until the page is loaded again.
  const [closed, setClosed] = useState<ReadonlySet<number>>(new Set());
  // The key makes each opening of the form start from scratch.
  const [editor, setEditor] = useState<(EditorRequest & { key: number }) | null>(null);
  const [removing, setRemoving] = useState<Item | null>(null);
  const openings = useRef(0);

  const openEditor = (request: Partial<EditorRequest> = {}) =>
    setEditor({ item: null, partOf: null, categories: [], savedName: null, ...request, key: ++openings.current });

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
  // '' stands for the items that have no category.
  const categoryChoices = [...(items.some(item => item.categories.length === 0) ? [''] : []), ...allCategories(inventory)];
  // A category that no item has any more shows everything again.
  const category = chosenCategory !== null && categoryChoices.includes(chosenCategory) ? chosenCategory : null;
  const rows = visibleRows(inventory, { search, category }, sort);

  function toggle(whole: Item) {
    setClosed(current => {
      const next = new Set(current);
      if (!next.delete(whole.id)) next.add(whole.id);
      return next;
    });
  }

  async function remove(item: Item) {
    setRemoving(null);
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

  async function afterSave(saved: Item, addNext: boolean) {
    if (!addNext) setEditor(null);
    const current = await load();
    // The next item most often belongs to the same whole and categories as the one just saved.
    if (addNext) {
      const partOf = current?.some(item => item.id === saved.partOf) ? saved.partOf : null;
      openEditor({ partOf, categories: saved.categories, savedName: saved.name });
    }
  }

  return (
    <FluentProvider theme={dark ? webDarkTheme : webLightTheme} className={styles.page}>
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
          aria-label="Rajaa kategorian mukaan"
          value={category === null ? '' : String(categoryChoices.indexOf(category))}
          onChange={(_, data) => setChosenCategory(data.value === '' ? null : categoryChoices[Number(data.value)])}
        >
          <option value="">Kaikki kategoriat</option>
          {categoryChoices.map((choice, index) => (
            <option key={choice} value={index}>
              {choice || '(ei kategoriaa)'}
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

      <main>
        {rows.length > 0 && (
          <GearTable
            inventory={inventory}
            rows={foldRows(rows, closed)}
            sort={sort}
            onSort={setSort}
            onToggle={toggle}
            onEdit={item => openEditor({ item })}
            onAddPart={whole => openEditor({ partOf: whole.id })}
            onRemove={setRemoving}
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
          categories={editor.categories}
          savedName={editor.savedName}
          onClose={() => setEditor(null)}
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
    </FluentProvider>
  );
}
