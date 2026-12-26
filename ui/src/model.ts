// The data of the inventory and everything the list derives from it. Nothing here touches the browser or
// React, so it can be tested with node --test.

export interface Photo {
  id: number;
  caption: string;
}

export interface Item {
  id: number;
  name: string;
  brand: string;
  weightGrams: number | null;
  quantity: number;
  location: string;
  purchased: string | null;
  price: number | null;
  notes: string;
  partOf: number | null;
  /** An abstract item stands for any item of its kind, such as "some tarp", and is not a thing in the store. */
  isAbstract: boolean;
  categories: string[];
  photos: Photo[];
  usedWith: number[];
}

/** The items together with the lookups that the list and the form need. */
export interface Inventory {
  items: Item[];
  byId: Map<number, Item>;
  /** The parts of each whole; the items that are not parts are under null. */
  parts: Map<number | null, Item[]>;
}

export type SortKey =
  | 'name'
  | 'categories'
  | 'brand'
  | 'weightGrams'
  | 'quantity'
  | 'totalGrams'
  | 'location'
  | 'purchased'
  | 'price'
  | 'notes';

export interface Sort {
  key: SortKey;
  descending: boolean;
}

export interface Filter {
  search: string;
  /** A category, '' for the items that have none, or null for all items. */
  category: string | null;
}

export interface Row {
  item: Item;
  depth: number;
  /** True when the item is shown only because one of its parts matches the search or the category. */
  context: boolean;
}

/** Whether the parts of a row are shown. A row that is there only for its matching parts stays open. */
export type Fold = 'open' | 'closed' | 'forced';

export interface ListRow extends Row {
  /** Null when the row has no parts in the list. */
  fold: Fold | null;
}

export interface Summary {
  shown: number;
  total: number;
  pieces: number;
  grams: number;
  withoutWeight: number;
  value: number;
  /** The abstract items among the rows. They are not in the other figures. */
  abstract: number;
}

export const locale = 'fi-FI';
const collator = new Intl.Collator(locale, { numeric: true, sensitivity: 'base' });
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

export function createInventory(items: Item[]): Inventory {
  const parts = new Map<number | null, Item[]>();
  for (const item of items) {
    const siblings = parts.get(item.partOf);
    if (siblings) siblings.push(item);
    else parts.set(item.partOf, [item]);
  }
  return { items, byId: new Map(items.map(item => [item.id, item])), parts };
}

export const partsOf = (inventory: Inventory, item: Item): Item[] => inventory.parts.get(item.id) ?? [];

export function allParts(inventory: Inventory, item: Item): Item[] {
  return partsOf(inventory, item).flatMap(part => [part, ...allParts(inventory, part)]);
}

export const ownGrams = (item: Item): number | null =>
  item.weightGrams === null ? null : item.weightGrams * item.quantity;

/**
 * Weight of the item together with all its parts, or null when none of them has a weight. Abstract parts
 * are left out, because they are not in the store.
 */
export function totalGrams(inventory: Inventory, item: Item): number | null {
  const counted = [item, ...allParts(inventory, item).filter(part => !part.isAbstract)];
  const known = counted.map(ownGrams).filter(grams => grams !== null);
  return known.length ? sum(known) : null;
}

/** A weight can be entered on a whole or on its parts, so only an item covered by neither is missing one. */
export function isWeightMissing(inventory: Inventory, item: Item): boolean {
  if (item.weightGrams !== null || partsOf(inventory, item).length) return false;
  for (let whole = wholeOf(inventory, item); whole; whole = wholeOf(inventory, whole)) {
    if (whole.weightGrams !== null) return false;
  }
  return true;
}

function wholeOf(inventory: Inventory, item: Item): Item | undefined {
  return item.partOf === null ? undefined : inventory.byId.get(item.partOf);
}

/** The names from the outermost whole down to the item, such as "Kotateltta › Salko". */
export function pathOf(inventory: Inventory, item: Item): string {
  const names: string[] = [];
  for (let current: Item | undefined = item; current; current = wholeOf(inventory, current)) names.unshift(current.name);
  return names.join(' › ');
}

/** Every item by name, each whole followed by its parts. */
export function inTreeOrder(inventory: Inventory, list: Item[] = inventory.parts.get(null) ?? []): Item[] {
  return [...list]
    .sort((a, b) => collator.compare(a.name, b.name))
    .flatMap(item => [item, ...inTreeOrder(inventory, partsOf(inventory, item))]);
}

export function distinct(values: string[]): string[] {
  return [...new Set(values)].sort(collator.compare);
}

/** Compares values by a text of theirs, in the alphabetical order of the interface. */
export const byText =
  <Value>(text: (value: Value) => string) =>
  (a: Value, b: Value): number =>
    collator.compare(text(a), text(b));

/** The items with the given ids, such as the ones used together with an item. */
export function itemsOf(inventory: Inventory, ids: number[]): Item[] {
  return ids.map(id => inventory.byId.get(id)).filter(item => item !== undefined);
}

export const categoryText = (item: Item): string => distinct(item.categories).join(', ');

export const allCategories = (inventory: Inventory): string[] =>
  distinct(inventory.items.flatMap(item => item.categories));

/** Adds the names typed into the text to the categories. Several can be given at once with commas between. */
export function mergeCategories(categories: string[], text: string): string[] {
  const typed = text.split(',').map(name => name.trim()).filter(Boolean);
  return [...new Set([...categories, ...typed])];
}

function sortValue(inventory: Inventory, item: Item, key: SortKey): string | number | null {
  if (key === 'categories') return categoryText(item);
  if (key === 'totalGrams') return totalGrams(inventory, item);
  return item[key];
}

function comparer(inventory: Inventory, sort: Sort): (a: Item, b: Item) => number {
  const isBlank = (value: string | number | null) => value === null || value === '';
  return (a, b) => {
    const x = sortValue(inventory, a, sort.key);
    const y = sortValue(inventory, b, sort.key);
    // Items without a value stay last in both directions.
    if (isBlank(x) || isBlank(y)) return Number(isBlank(x)) - Number(isBlank(y));
    const order = typeof x === 'number' && typeof y === 'number' ? x - y : collator.compare(String(x), String(y));
    return sort.descending ? -order : order;
  };
}

/** The rows in display order: parts follow their whole, and each level is sorted on its own. */
export function visibleRows(inventory: Inventory, filter: Filter, sort: Sort): Row[] {
  const words = filter.search.toLocaleLowerCase(locale).split(/\s+/).filter(Boolean);
  const inCategory = (item: Item) =>
    filter.category === null ||
    (filter.category === '' ? item.categories.length === 0 : item.categories.includes(filter.category));
  const matches = (item: Item) => {
    if (!inCategory(item)) return false;
    const content = [item.name, ...item.categories, item.brand, item.location, item.notes]
      .join('\n')
      .toLocaleLowerCase(locale);
    return words.every(word => content.includes(word));
  };

  const compare = comparer(inventory, sort);
  const rows: Row[] = [];
  const addLevel = (list: Item[], depth: number, wholeMatches: boolean) => {
    for (const item of [...list].sort(compare)) {
      // The parts of a match are shown with it, and the wholes above a match are shown for context.
      const shownWithParts = wholeMatches || matches(item);
      if (shownWithParts || allParts(inventory, item).some(matches)) {
        rows.push({ item, depth, context: !shownWithParts });
        addLevel(partsOf(inventory, item), depth + 1, shownWithParts);
      }
    }
  };
  addLevel(inventory.parts.get(null) ?? [], 0, false);
  return rows;
}

/**
 * Leaves out the parts of the closed wholes. This is only about what the list shows: the totals are still
 * counted from all the rows.
 */
export function foldRows(rows: Row[], closed: ReadonlySet<number>): ListRow[] {
  const shown: ListRow[] = [];
  let closedDepth: number | null = null;
  rows.forEach((row, index) => {
    if (closedDepth !== null) {
      if (row.depth > closedDepth) return;
      closedDepth = null;
    }
    const hasParts = (rows[index + 1]?.depth ?? 0) > row.depth;
    const fold = !hasParts ? null : row.context ? 'forced' : closed.has(row.item.id) ? 'closed' : 'open';
    if (fold === 'closed') closedDepth = row.depth;
    shown.push({ ...row, fold });
  });
  return shown;
}

/**
 * The totals of the store among the given rows. Each row counts once, so a weight is not counted on both a
 * whole and its parts. Abstract items are left out: they are not things in the store.
 */
export function summarize(inventory: Inventory, rows: Row[]): Summary {
  const shown = rows.map(row => row.item).filter(item => !item.isAbstract);
  return {
    shown: shown.length,
    total: inventory.items.filter(item => !item.isAbstract).length,
    pieces: sum(shown.map(item => item.quantity)),
    grams: sum(shown.map(item => ownGrams(item) ?? 0)),
    withoutWeight: shown.filter(item => isWeightMissing(inventory, item)).length,
    value: sum(shown.map(item => (item.price ?? 0) * item.quantity)),
    abstract: rows.length - shown.length,
  };
}
