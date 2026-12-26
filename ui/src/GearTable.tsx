import {
  Button,
  Caption1,
  Link,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  makeStyles,
  mergeClasses,
  tokens,
  useRestoreFocusTarget,
} from '@fluentui/react-components';
import {
  AddRegular,
  ChevronDownRegular,
  ChevronRightRegular,
  DeleteRegular,
  EditRegular,
  ImageRegular,
} from '@fluentui/react-icons';
import { day, euros, grams, integers } from './format.ts';
import {
  type Inventory,
  type Item,
  type ListRow,
  type Sort,
  type SortKey,
  byText,
  categoryText,
  itemsOf,
  partsOf,
  totalGrams,
} from './model.ts';

interface Column {
  key: SortKey;
  label: string;
  numeric?: boolean;
  text(inventory: Inventory, item: Item): string;
}

const optional = <T,>(value: T | null, format: (value: T) => string) => (value === null ? '' : format(value));

const columns: Column[] = [
  { key: 'name', label: 'Nimi', text: (_, item) => item.name },
  { key: 'categories', label: 'Kategoriat', text: (_, item) => categoryText(item) },
  { key: 'brand', label: 'Merkki / malli', text: (_, item) => item.brand },
  { key: 'weightGrams', label: 'Paino/kpl', numeric: true, text: (_, item) => optional(item.weightGrams, grams.format) },
  { key: 'quantity', label: 'Määrä', numeric: true, text: (_, item) => integers.format(item.quantity) },
  {
    key: 'totalGrams',
    label: 'Paino yht.',
    numeric: true,
    text: (inventory, item) => optional(totalGrams(inventory, item), grams.format),
  },
  { key: 'location', label: 'Säilytyspaikka', text: (_, item) => item.location },
  { key: 'purchased', label: 'Hankittu', text: (_, item) => optional(item.purchased, day) },
  { key: 'price', label: 'Hinta/kpl', numeric: true, text: (_, item) => optional(item.price, euros.format) },
  { key: 'notes', label: 'Huomautukset', text: (_, item) => item.notes },
];

const useStyles = makeStyles({
  scroller: { overflowX: 'auto' },
  // Fluent tables divide the width evenly by default; here the columns follow their content instead.
  table: { tableLayout: 'auto' },
  numeric: { textAlign: 'right', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' },
  numericHeading: { justifyContent: 'flex-end' },
  withParts: { fontWeight: tokens.fontWeightSemibold },
  cell: { boxSizing: 'border-box', paddingTop: tokens.spacingVerticalXS, paddingBottom: tokens.spacingVerticalXS },
  heading: { whiteSpace: 'nowrap' },
  name: { display: 'flex', alignItems: 'flex-start', columnGap: tokens.spacingHorizontalXS },
  // Keeps the names in line whether or not the row has parts to open.
  noToggle: { flexShrink: 0, width: '24px' },
  nameText: { minWidth: 0, paddingTop: tokens.spacingVerticalXXS },
  // An abstract item, such as "some tarp", is told apart from the things in the store.
  abstract: { fontStyle: 'italic' },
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
  actions: { whiteSpace: 'nowrap', textAlign: 'right' },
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

  return (
    <div className={styles.scroller}>
      <Table sortable size="small" aria-label="Varusteet" className={styles.table}>
        <TableHeader>
          <TableRow>
            {columns.map(column => (
              <TableHeaderCell
                key={column.key}
                className={mergeClasses(styles.heading, column.numeric && styles.numeric)}
                button={column.numeric ? { className: styles.numericHeading } : undefined}
                sortDirection={sort.key !== column.key ? undefined : sort.descending ? 'descending' : 'ascending'}
                onClick={() => onSort({ key: column.key, descending: sort.key === column.key && !sort.descending })}
              >
                {column.label}
              </TableHeaderCell>
            ))}
            <TableHeaderCell sortable={false} aria-label="Toiminnot" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(({ item, depth, fold }) => (
            <TableRow key={item.id}>
              {columns.map(column => {
                const text = column.text(inventory, item);
                if (column.key === 'name') {
                  return (
                    <TableCell key={column.key} className={styles.cell}>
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
                            className={item.isAbstract ? styles.abstract : undefined}
                            title={item.isAbstract ? 'Muokkaa (abstrakti varuste)' : 'Muokkaa'}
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
                                .map((other, index) => (
                                  <span key={other.id} className={other.isAbstract ? styles.abstract : undefined}>
                                    {index > 0 && ', '}
                                    {other.name}
                                  </span>
                                ))}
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
                    className={mergeClasses(styles.cell, column.numeric && styles.numeric, withParts && styles.withParts)}
                    title={withParts ? 'Paino osineen' : undefined}
                  >
                    {text}
                  </TableCell>
                );
              })}
              <TableCell className={mergeClasses(styles.cell, styles.actions)}>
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
  );
}
