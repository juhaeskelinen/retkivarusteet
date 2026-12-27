import {
  Button,
  Caption1,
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
  DeleteRegular,
  EditRegular,
  ImageRegular,
} from '@fluentui/react-icons';
import { type MouseEvent, useMemo, useState } from 'react';
import { type ColumnWidths, readColumnWidths, saveColumnWidths } from './columnWidths.ts';
import { day, euros, grams, integers } from './format.ts';
import {
  type Inventory,
  type Item,
  type ListRow,
  type Sort,
  type SortKey,
  byText,
  itemsOf,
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

const columns: Column[] = [
  { key: 'group', label: 'Ryhmä', width: 150, text: (_, item) => item.group },
  { key: 'kind', label: 'Laji', width: 100, text: (_, item) => item.kind },
  // The parts of a whole are under it in this column, which is not the first one: the list is read by group.
  { key: 'name', label: 'Nimi', width: 220, text: (_, item) => item.name },
  { key: 'attributes', label: 'Ominaisuudet', width: 110, text: (_, item) => item.attributes },
  { key: 'brand', label: 'Merkki / malli', width: 120, text: (_, item) => item.brand },
  {
    key: 'weightGrams',
    label: 'Paino/kpl',
    width: 80,
    numeric: true,
    text: (_, item) => optional(item.weightGrams, grams.format),
  },
  { key: 'quantity', label: 'Määrä', width: 60, numeric: true, text: (_, item) => integers.format(item.quantity) },
  {
    key: 'totalGrams',
    label: 'Paino yht.',
    width: 85,
    numeric: true,
    text: (inventory, item) => optional(totalGrams(inventory, item), grams.format),
  },
  { key: 'location', label: 'Säilytyspaikka', width: 120, text: (_, item) => item.location },
  { key: 'purchased', label: 'Hankittu', width: 90, text: (_, item) => optional(item.purchased, day) },
  { key: 'price', label: 'Hinta/kpl', width: 80, numeric: true, text: (_, item) => optional(item.price, euros.format) },
  { key: 'notes', label: 'Huomautukset', width: 180, text: (_, item) => item.notes },
];

const narrowestColumn = 50;
// The buttons at the end of a row have a column of their own, which cannot be resized.
const actionsColumn = 'actions';
const actionsWidth = 100;
const tableColumns = [...columns.map(column => column.key), actionsColumn].map(columnId =>
  createTableColumn<ListRow>({ columnId }),
);

const useStyles = makeStyles({
  scroller: { overflowX: 'auto' },
  // The whole row opens the item.
  row: { cursor: 'pointer' },
  numeric: { justifyContent: 'flex-end', textAlign: 'right', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' },
  numericHeading: { justifyContent: 'flex-end' },
  withParts: { fontWeight: tokens.fontWeightSemibold },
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
  name: { display: 'flex', alignItems: 'flex-start', columnGap: tokens.spacingHorizontalXS, minWidth: 0 },
  // Keeps the names in line whether or not the row has parts to open.
  noToggle: { flexShrink: 0, width: '24px' },
  nameText: { minWidth: 0, paddingTop: tokens.spacingVerticalXXS },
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
  links: { color: tokens.colorNeutralForeground3 },
  // The name opens the item like a link but looks like the other texts of the row.
  nameLink: {
    color: tokens.colorNeutralForeground1,
    ':hover': { color: tokens.colorNeutralForeground1 },
    ':active': { color: tokens.colorNeutralForeground1 },
  },
  actions: { justifyContent: 'flex-end', whiteSpace: 'nowrap' },
  reset: { marginTop: tokens.spacingVerticalS },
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
  onRemove(item: Item): void;
}

export function GearTable({ inventory, rows, sort, onSort, onToggle, onEdit, onAddPart, onRemove }: Props) {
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
    const options: TableColumnSizingOptions = {
      [actionsColumn]: { minWidth: actionsWidth, idealWidth: actionsWidth },
    };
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
      <div className={styles.scroller}>
        <Table noNativeElements sortable size="small" aria-label="Varusteet" ref={tableRef} {...sizing.getTableProps()}>
          <TableHeader>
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
              <TableHeaderCell
                sortable={false}
                aria-label="Toiminnot"
                style={sizing.getTableHeaderCellProps(actionsColumn).style}
              />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map(({ item, depth, fold }) => (
              <TableRow key={item.id} className={styles.row} onClick={event => openOnClick(event, item)}>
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
                                  ? 'Auki, koska osa vastaa hakua tai rajausta'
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
                              className={styles.nameLink}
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
                            {item.usedWith.length > 0 && (
                              <Caption1 block className={styles.links}>
                                Käytetään yhdessä:{' '}
                                {itemsOf(inventory, item.usedWith)
                                  .sort(byText(other => other.name))
                                  .map(other => other.name)
                                  .join(', ')}
                              </Caption1>
                            )}
                          </div>
                        </div>
                      </TableCell>
                    );
                  }
                  const withParts = column.key === 'totalGrams' && text !== '' && partsOf(inventory, item).length > 0;
                  return (
                    <TableCell
                      key={column.key}
                      {...sizing.getTableCellProps(column.key)}
                      className={mergeClasses(styles.cell, column.numeric && styles.numeric, withParts && styles.withParts)}
                      title={withParts ? 'Paino osineen' : undefined}
                    >
                      {text}
                    </TableCell>
                  );
                })}
                <TableCell {...sizing.getTableCellProps(actionsColumn)} className={mergeClasses(styles.cell, styles.actions)}>
                  <Button
                    appearance="subtle"
                    size="small"
                    icon={<AddRegular />}
                    title="Lisää osa"
                    aria-label={`Lisää osa: ${item.name}`}
                    onClick={() => onAddPart(item)}
                    {...restoreFocus}
                  />
                  <Button
                    appearance="subtle"
                    size="small"
                    icon={<EditRegular />}
                    title="Muokkaa"
                    aria-label={`Muokkaa: ${item.name}`}
                    onClick={() => onEdit(item)}
                    {...restoreFocus}
                  />
                  <Button
                    appearance="subtle"
                    size="small"
                    icon={<DeleteRegular />}
                    title="Poista"
                    aria-label={`Poista: ${item.name}`}
                    onClick={() => onRemove(item)}
                    {...restoreFocus}
                  />
                </TableCell>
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
