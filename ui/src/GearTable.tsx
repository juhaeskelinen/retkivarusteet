import {
  Button,
  Link,
  Table,
  TableBody,
  TableCell,
  type TableColumnSizingOptions,
  TableHeader,
  TableHeaderCell,
  TableRow,
  createTableColumn,
  makeStyles,
  mergeClasses,
  tokens,
  useRestoreFocusTarget,
  useTableColumnSizing_unstable,
  useTableFeatures,
} from '@fluentui/react-components';
import {
  AddRegular,
  ChevronDownRegular,
  ChevronRightRegular,
  ImageRegular,
} from '@fluentui/react-icons';
import { type MouseEvent, useEffect, useMemo, useRef, useState } from 'react';
import { type ColumnWidths, readColumnWidths, saveColumnWidths } from './columnWidths.ts';
import { grams, integers } from './format.ts';
import {
  type Inventory,
  type Item,
  type ListRow,
  type Sort,
  type SortKey,
  ownGrams,
  partsOf,
  totalGrams,
} from './model.ts';

interface Column {
  key: SortKey;
  label: string;
  /** The width in pixels until the column is dragged to another. */
  width: number;
  numeric?: boolean;
  text(inventory: Inventory, item: Item): string;
}

const optional = <T,>(value: T | null, format: (value: T) => string) => (value === null ? '' : format(value));

// The day an item was bought and its price are on the form only: the owner does not need them in the list.
const columns: Column[] = [
  { key: 'group', label: 'Ryhmä', width: 150, text: (_, item) => item.group },
  { key: 'kind', label: 'Laji', width: 100, text: (_, item) => item.kind },
  // The parts of a whole are under it in this column, which is not the first one: the list is read by group.
  { key: 'name', label: 'Nimi', width: 220, text: (_, item) => item.name },
  { key: 'brand', label: 'Merkki / malli', width: 120, text: (_, item) => item.brand },
  { key: 'attributes', label: 'Ominaisuudet', width: 110, text: (_, item) => item.attributes },
  // One column for the weight and the number of pieces: the weight of all the pieces, and after it the
  // number of them when it is not one.
  {
    key: 'weight',
    label: 'Paino',
    width: 115,
    numeric: true,
    text: (inventory, item) => optional(totalGrams(inventory, item), grams.format),
  },
  { key: 'location', label: 'Säilytyspaikka', width: 120, text: (_, item) => item.location },
  { key: 'notes', label: 'Huomautukset', width: 180, text: (_, item) => item.notes },
];

/** The number of pieces as it is after the weight, or '' for a single piece. */
const piecesText = (item: Item) => (item.quantity === 1 ? '' : ` / ${integers.format(item.quantity)}`);

/** What the weight of a row consists of, where the row alone does not tell it. */
function weightNote(inventory: Inventory, item: Item): string | undefined {
  const notes: string[] = [];
  if (item.weightWithPartsGrams !== null) {
    const own = ownGrams(item);
    notes.push(`Punnittu paino osineen${own === null ? '' : `, ilman osia ${grams.format(own)}`}`);
  } else if (partsOf(inventory, item).length > 0 && totalGrams(inventory, item) !== null) {
    notes.push('Paino osineen');
  }
  if (item.quantity !== 1 && item.weightGrams !== null) notes.push(`${grams.format(item.weightGrams)}/kpl`);
  return notes.join(', ') || undefined;
}

const narrowestColumn = 50;
const tableColumns = columns.map(column => createTableColumn<ListRow>({ columnId: column.key }));

const useStyles = makeStyles({
  // The list scrolls in both directions inside its own area, and the column headings stay at its top.
  scroller: { flexGrow: 1, minHeight: 0, overflow: 'auto' },
  headings: { position: 'sticky', top: 0, zIndex: 1, backgroundColor: tokens.colorNeutralBackground1 },
  // The whole row opens the item.
  row: { cursor: 'pointer' },
  // A row that does not match the search itself: it is in the list with its whole, and gives way to the matches.
  aside: {
    color: tokens.colorNeutralForeground3,
    ':hover': { color: tokens.colorNeutralForeground3 },
    ':active': { color: tokens.colorNeutralForeground3 },
  },
  numeric: { justifyContent: 'flex-end', textAlign: 'right', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' },
  numericHeading: { justifyContent: 'flex-end' },
  withParts: { fontWeight: tokens.fontWeightSemibold },
  // The number of pieces has a place of its own after the weight, so that the weights stay in line whether
  // or not a row has one. The space before the slash is part of the text.
  pieces: { flexShrink: 0, minWidth: '2.5em', textAlign: 'left', whiteSpace: 'pre' },
  // A column can be dragged narrower than its content, which then wraps or is cut at the edge of the column.
  // The height and the padding together make the rows as high as Fluent's small rows.
  cell: {
    minHeight: '26px',
    paddingTop: tokens.spacingVerticalXS,
    paddingBottom: tokens.spacingVerticalXS,
    overflow: 'hidden',
    overflowWrap: 'anywhere',
  },
  heading: { whiteSpace: 'nowrap' },
  name: { display: 'flex', flexGrow: 1, alignItems: 'flex-start', columnGap: tokens.spacingHorizontalXS, minWidth: 0 },
  // Keeps the names in line whether or not the row has parts to open.
  noToggle: { flexShrink: 0, width: '24px' },
  // The name takes the room there is, which puts the button for adding a part at the end of the column.
  nameText: { flexGrow: 1, minWidth: 0, paddingTop: tokens.spacingVerticalXXS },
  // Lighter than the texts of the row: there is one on every row, and the names are what is read.
  addPart: { flexShrink: 0, color: tokens.colorNeutralForeground3 },
  photoCount: {
    display: 'inline-flex',
    alignItems: 'center',
    columnGap: tokens.spacingHorizontalXXS,
    marginLeft: tokens.spacingHorizontalS,
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    whiteSpace: 'nowrap',
    verticalAlign: 'middle',
  },
  // The name opens the item like a link but looks like the other texts of the row.
  nameLink: {
    // When the list is moved to an item, the row is not left at the very edge of the window.
    scrollMarginTop: '4rem',
    scrollMarginBottom: '4rem',
    color: tokens.colorNeutralForeground1,
    ':hover': { color: tokens.colorNeutralForeground1 },
    ':active': { color: tokens.colorNeutralForeground1 },
  },
  reset: { flexShrink: 0, alignSelf: 'flex-start', marginTop: tokens.spacingVerticalS },
});

interface Props {
  inventory: Inventory;
  rows: ListRow[];
  sort: Sort;
  onSort(sort: Sort): void;
  /** Opens or closes the parts of a whole. */
  onToggle(whole: Item): void;
  onEdit(item: Item): void;
  onAddPart(whole: Item): void;
  /** The item that was last on the form, or null. Its row is marked. */
  marked: number | null;
  /** How many times the form has closed. Each time, the list is moved to the marked item. */
  closings: number;
}

export function GearTable({ inventory, rows, sort, onSort, onToggle, onEdit, onAddPart, marked, closings }: Props) {
  const styles = useStyles();
  // The focus returns to the button that opened a dialog when the dialog closes.
  const restoreFocus = useRestoreFocusTarget();

  // The columns keep the widths they are dragged to, also the next time the page is opened.
  const [widths, setWidths] = useState(readColumnWidths);
  function changeWidths(change: (current: ColumnWidths) => ColumnWidths) {
    setWidths(current => {
      const next = change(current);
      saveColumnWidths(next);
      return next;
    });
  }
  const sizingOptions = useMemo(() => {
    const options: TableColumnSizingOptions = {};
    for (const column of columns) {
      options[column.key] = { minWidth: narrowestColumn, idealWidth: widths[column.key] ?? column.width };
    }
    return options;
  }, [widths]);
  const { columnSizing_unstable: sizing, tableRef } = useTableFeatures({ columns: tableColumns, items: rows }, [
    useTableColumnSizing_unstable({
      columnSizingOptions: sizingOptions,
      // The columns are as wide as they are set, and the list scrolls sideways when the window is narrower.
      autoFitColumns: false,
      onColumnResize: (_, { columnId, width }) => changeWidths(current => ({ ...current, [columnId]: width })),
    }),
  ]);

  // When the form closes, the item that was on it is brought into view and its name gets the focus, so that
  // the place in the list is not lost. The item may have moved in the order, or be a new one.
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (closings === 0 || marked === null) return;
    const name = scroller.current?.querySelector<HTMLElement>(`[data-item="${marked}"] [data-name]`);
    name?.focus({ preventScroll: true });
    name?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    // Only a closing of the form moves the list: the marked item changes also when the form opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [closings]);

  /**
   * A click anywhere on a row opens the item. A button or the link of the row does what it is for, and a
   * click that ends the selecting of text with the mouse is not a click on the row.
   */
  function openOnClick(event: MouseEvent<HTMLElement>, item: Item) {
    const onControl = (event.target as Element).closest('button, a') !== null;
    if (!onControl && !getSelection()?.toString()) onEdit(item);
  }

  return (
    <>
      <div className={styles.scroller} ref={scroller}>
        <Table noNativeElements sortable size="small" aria-label="Varusteet" ref={tableRef} {...sizing.getTableProps()}>
          <TableHeader className={styles.headings}>
            <TableRow>
              {columns.map(column => (
                <TableHeaderCell
                  key={column.key}
                  {...sizing.getTableHeaderCellProps(column.key)}
                  className={mergeClasses(styles.heading, column.numeric && styles.numeric)}
                  button={column.numeric ? { className: styles.numericHeading } : undefined}
                  sortDirection={sort.key !== column.key ? undefined : sort.descending ? 'descending' : 'ascending'}
                  onClick={() => onSort({ key: column.key, descending: sort.key === column.key && !sort.descending })}
                >
                  {column.label}
                </TableHeaderCell>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map(({ item, depth, fold, match }) => (
              <TableRow
                key={item.id}
                className={mergeClasses(styles.row, !match && styles.aside)}
                data-match={match}
                data-item={item.id}
                appearance={item.id === marked ? 'neutral' : 'none'}
                onClick={event => openOnClick(event, item)}
              >
                {columns.map(column => {
                  const text = column.text(inventory, item);
                  if (column.key === 'name') {
                    return (
                      <TableCell key={column.key} {...sizing.getTableCellProps(column.key)} className={styles.cell}>
                        <div className={styles.name} style={{ paddingInlineStart: `${depth * 1.4}rem` }}>
                          {fold ? (
                            <Button
                              appearance="subtle"
                              size="small"
                              icon={fold === 'closed' ? <ChevronRightRegular /> : <ChevronDownRegular />}
                              aria-expanded={fold !== 'closed'}
                              aria-label={`${fold === 'closed' ? 'Avaa' : 'Sulje'} osat: ${item.name}`}
                              title={
                                fold === 'forced'
                                  ? 'Auki, koska jokin osa vastaa hakua tai rajausta'
                                  : fold === 'closed'
                                    ? 'Avaa osat'
                                    : 'Sulje osat'
                              }
                              disabled={fold === 'forced'}
                              onClick={() => onToggle(item)}
                            />
                          ) : (
                            <span className={styles.noToggle} />
                          )}
                          <div className={styles.nameText}>
                            <Link
                              as="button"
                              appearance="subtle"
                              className={mergeClasses(styles.nameLink, !match && styles.aside)}
                              data-name=""
                              title="Muokkaa"
                              onClick={() => onEdit(item)}
                              {...restoreFocus}
                            >
                              {item.name}
                            </Link>
                            {item.photos.length > 0 && (
                              <span className={styles.photoCount} title={`Kuvia: ${item.photos.length}`}>
                                <ImageRegular aria-hidden />
                                {item.photos.length}
                              </span>
                            )}
                          </div>
                          {/* The one thing done to an item straight from the list. The rest is on its form. */}
                          <Button
                            className={styles.addPart}
                            appearance="subtle"
                            size="small"
                            icon={<AddRegular />}
                            title="Lisää osa"
                            aria-label={`Lisää osa: ${item.name}`}
                            onClick={() => onAddPart(item)}
                            {...restoreFocus}
                          />
                        </div>
                      </TableCell>
                    );
                  }
                  if (column.key === 'weight') {
                    // In bold when the weight is not that of the item alone.
                    const withParts =
                      text !== '' && (item.weightWithPartsGrams !== null || partsOf(inventory, item).length > 0);
                    return (
                      <TableCell
                        key={column.key}
                        {...sizing.getTableCellProps(column.key)}
                        className={mergeClasses(styles.cell, styles.numeric)}
                        title={weightNote(inventory, item)}
                      >
                        <span className={withParts ? styles.withParts : undefined}>{text}</span>
                        <span className={styles.pieces}>{piecesText(item)}</span>
                      </TableCell>
                    );
                  }
                  return (
                    <TableCell
                      key={column.key}
                      {...sizing.getTableCellProps(column.key)}
                      className={mergeClasses(styles.cell, column.numeric && styles.numeric)}
                    >
                      {text}
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {Object.keys(widths).length > 0 && (
        <Button className={styles.reset} appearance="transparent" size="small" onClick={() => changeWidths(() => ({}))}>
          Palauta sarakkeiden leveydet
        </Button>
      )}
    </>
  );
}
