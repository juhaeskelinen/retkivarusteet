// The data of the inventory and everything the list derives from it. Nothing here touches the browser or
// React, so it can be tested with node --test.

export interface Photo {
  id: number;
  caption: string;
}

export interface Item {
  id: number;
  name: string;
  /** The one group the item belongs to, such as clothes, or '' when it has none. The list is sorted by it. */
  group: string;
  /** What the item is, such as a shoe, when its name tells which one it is, or '' when it is not given. */
  kind: string;
  brand: string;
  weightGrams: number | null;
  /**
   * The weight of the item weighed together with its parts, such as a bag with what is in it, or null when
   * it has not been weighed so. It stands for the weights of the item and its parts added up.
   */
  weightWithPartsGrams: number | null;
  quantity: number;
  location: string;
  purchased: string | null;
  price: number | null;
  notes: string;
  partOf: number | null;
  /**
   * What kind of thing the item is and when it is taken along, such as a consumable, something to wear or
   * for the summer: values with commas between, in alphabetical order, or '' when it has none.
   */
  attributes: string;
  photos: Photo[];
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
  | 'group'
  | 'kind'
  | 'attributes'
  | 'brand'
  | 'weight'
  | 'location'
  | 'notes';

export interface Sort {
  key: SortKey;
  descending: boolean;
}

export interface Filter {
  search: string;
  /** One of the attributes, '' for the items that have no attributes, or null for all items. */
  attribute: string | null;
}

export interface Row {
  item: Item;
  depth: number;
  /** True when the item itself matches the search and the filter. The other rows are there with their whole. */
  match: boolean;
  /** True when the item does not match but a part somewhere below it does. Such a row is kept open. */
  context: boolean;
}

/** Whether the parts of a row are shown. A row with a match somewhere below it stays open. */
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
 * Weight of the item together with all its parts, or null when none of them has a weight. An item that has
 * been weighed with its parts weighs that, whatever weights it and its parts have of their own.
 */
export function totalGrams(inventory: Inventory, item: Item): number | null {
  if (item.weightWithPartsGrams !== null) return item.weightWithPartsGrams;
  const known = [ownGrams(item), ...partsOf(inventory, item).map(part => totalGrams(inventory, part))].filter(
    grams => grams !== null,
  );
  return known.length ? sum(known) : null;
}

/**
 * What the item adds to a sum of weights, in which each item is counted once: nothing when a whole above it
 * has been weighed with its parts, because the item is in that weight already.
 */
function countedGrams(inventory: Inventory, item: Item): number {
  if (wholesAbove(inventory, item).some(whole => whole.weightWithPartsGrams !== null)) return 0;
  return item.weightWithPartsGrams ?? ownGrams(item) ?? 0;
}

const isWeighed = (item: Item) => item.weightGrams !== null || item.weightWithPartsGrams !== null;

/** A weight can be entered on a whole or on its parts, so only an item covered by neither is missing one. */
export function isWeightMissing(inventory: Inventory, item: Item): boolean {
  if (isWeighed(item) || partsOf(inventory, item).length) return false;
  return !wholesAbove(inventory, item).some(isWeighed);
}

function wholeOf(inventory: Inventory, item: Item): Item | undefined {
  return item.partOf === null ? undefined : inventory.byId.get(item.partOf);
}

/** The wholes that the item is a part of, from the nearest one outwards. */
export function wholesAbove(inventory: Inventory, item: Item): Item[] {
  const wholes: Item[] = [];
  for (let whole = wholeOf(inventory, item); whole; whole = wholeOf(inventory, whole)) wholes.push(whole);
  return wholes;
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

/** The values of a text that has commas between them. */
const listed = (text: string): string[] =>
  text
    .split(',')
    .map(part => part.trim())
    .filter(Boolean);

/** The attributes of an item, such as consumable, wearable and summer. */
export const attributesOf = (item: Item): string[] => listed(item.attributes);

export const allAttributes = (inventory: Inventory): string[] => distinct(inventory.items.flatMap(attributesOf));

/** Whether two texts are the same name: letter case and the spaces around them do not matter. */
export const sameText = (a: string, b: string): boolean => collator.compare(a.trim(), b.trim()) === 0;

/** The groups in use. A group that no item is in any more is not among them. */
export const allGroups = (inventory: Inventory): string[] =>
  distinct(inventory.items.map(item => item.group).filter(Boolean));

/**
 * The standard groups of the owner. They are always in the menu of the form, in italics, whether an item
 * is in them or not. The groups are still free text: other groups can be typed, and nothing depends on an
 * item being in one of these.
 */
export const standardGroups: readonly string[] = [
  'majoitus',
  'nukkuminen',
  'leiri ja tauko',
  'liikkuminen ja kuljetus',
  'ruokailu',
  'vaatteet ja asusteet',
  'hygienia ja terveys',
  'elektroniikka',
  'työkalut ja tarvikkeet',
  'ruoka ja juoma',
];

/**
 * The groups to choose from on the form: the standard ones, and the others in use. A group in use that
 * differs from a standard one only in letter case is the standard one.
 */
export const groupChoices = (inventory: Inventory): string[] =>
  distinct([
    ...standardGroups,
    ...allGroups(inventory).filter(group => !standardGroups.some(standard => sameText(standard, group))),
  ]);

/** The kinds in use, to choose from on the form. */
export const allKinds = (inventory: Inventory): string[] =>
  distinct(inventory.items.map(item => item.kind).filter(Boolean));

/** The choices of a menu that have the typed text somewhere in them. */
export function matchingChoices(choices: string[], typed: string): string[] {
  const part = typed.trim().toLocaleLowerCase(locale);
  return choices.filter(choice => choice.toLocaleLowerCase(locale).includes(part));
}

/** A typed name as it is written among the choices of a menu, or as it was typed when it is a new one. */
export const chosenSpelling = (choices: string[], typed: string): string =>
  choices.find(choice => sameText(choice, typed)) ?? typed.trim();

function sortValue(inventory: Inventory, item: Item, key: SortKey): string | number | null {
  // The weight column shows the weight of all the pieces of an item and of its parts.
  if (key === 'weight') return totalGrams(inventory, item);
  return item[key];
}

function comparer(inventory: Inventory, sort: Sort): (a: Item, b: Item) => number {
  const isBlank = (value: string | number | null) => value === null || value === '';
  const compareValues = (x: string | number, y: string | number) =>
    typeof x === 'number' && typeof y === 'number' ? x - y : collator.compare(String(x), String(y));
  const byKey = (a: Item, b: Item) => {
    const x = sortValue(inventory, a, sort.key);
    const y = sortValue(inventory, b, sort.key);
    // Items without a value stay last in both directions.
    if (x === null || y === null || isBlank(x) || isBlank(y)) return Number(isBlank(x)) - Number(isBlank(y));
    const order = compareValues(x, y);
    return sort.descending ? -order : order;
  };
  // Items that are equal by the sorted column, such as those in the same group, are in order of kind and
  // then of name. Those without a kind come after those that have one.
  const byKind = (a: Item, b: Item) =>
    Number(a.kind === '') - Number(b.kind === '') || collator.compare(a.kind, b.kind);
  return (a, b) => byKey(a, b) || byKind(a, b) || collator.compare(a.name, b.name);
}

/**
 * The order of the list when the page is opened: by group, and by kind and name within a group. An
 * item has one group for this; its attributes are several values, which give no single place in an order.
 */
export const defaultSort: Sort = { key: 'group', descending: false };

/** The rows in display order: parts follow their whole, and each level is sorted on its own. */
export function visibleRows(inventory: Inventory, filter: Filter, sort: Sort): Row[] {
  const words = filter.search.toLocaleLowerCase(locale).split(/\s+/).filter(Boolean);
  // The chosen attribute must be one of those of the item; '' chooses the items that have none.
  const hasAttribute = (item: Item) =>
    filter.attribute === null ||
    (filter.attribute === '' ? item.attributes === '' : attributesOf(item).includes(filter.attribute));
  const matches = (item: Item) => {
    if (!hasAttribute(item)) return false;
    const content = [item.name, item.group, item.kind, item.attributes, item.brand, item.location, item.notes]
      .join('\n')
      .toLocaleLowerCase(locale);
    return words.every(word => content.includes(word));
  };

  const compare = comparer(inventory, sort);
  const rows: Row[] = [];
  // A whole is never shown with only some of its parts: once an item is in the list, all its parts are too,
  // whether they match or not. `inside` tells that the whole of the level is in the list.
  const addLevel = (list: Item[], depth: number, inside: boolean, underMatch: boolean) => {
    for (const item of [...list].sort(compare)) {
      const match = matches(item);
      // Kept open for the match below it. Under a matching whole nothing is, as that whole is opened by hand.
      const context = !match && !underMatch && allParts(inventory, item).some(matches);
      if (inside || match || context) {
        rows.push({ item, depth, match, context });
        addLevel(partsOf(inventory, item), depth + 1, true, underMatch || match);
      }
    }
  };
  addLevel(inventory.parts.get(null) ?? [], 0, false, false);
  return rows;
}

/**
 * Leaves out the parts of the wholes that have not been opened. This is only about what the list shows: the
 * totals are still counted from all the rows.
 */
export function foldRows(rows: Row[], opened: ReadonlySet<number>): ListRow[] {
  const shown: ListRow[] = [];
  let closedDepth: number | null = null;
  rows.forEach((row, index) => {
    if (closedDepth !== null) {
      if (row.depth > closedDepth) return;
      closedDepth = null;
    }
    const hasParts = (rows[index + 1]?.depth ?? 0) > row.depth;
    const fold = !hasParts ? null : row.context ? 'forced' : opened.has(row.item.id) ? 'open' : 'closed';
    if (fold === 'closed') closedDepth = row.depth;
    shown.push({ ...row, fold });
  });
  return shown;
}

/**
 * The totals of the store among the given rows. Each row counts once, so a weight is not counted on both a
 * whole and its parts.
 */
export function summarize(inventory: Inventory, rows: Row[]): Summary {
  const shown = rows.map(row => row.item);
  return {
    shown: shown.length,
    total: inventory.items.length,
    pieces: sum(shown.map(item => item.quantity)),
    grams: sum(shown.map(item => countedGrams(inventory, item))),
    withoutWeight: shown.filter(item => isWeightMissing(inventory, item)).length,
    value: sum(shown.map(item => (item.price ?? 0) * item.quantity)),
  };
}
