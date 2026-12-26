import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  type Item,
  allCategories,
  byText,
  createInventory,
  foldRows,
  inTreeOrder,
  isWeightMissing,
  itemsOf,
  mergeCategories,
  pathOf,
  summarize,
  totalGrams,
  visibleRows,
} from './model.ts';

function item(id: number, name: string, fields: Partial<Item> = {}): Item {
  return {
    id,
    name,
    brand: '',
    weightGrams: null,
    quantity: 1,
    location: '',
    purchased: null,
    price: null,
    notes: '',
    partOf: null,
    isAbstract: false,
    categories: [],
    photos: [],
    usedWith: [],
    ...fields,
  };
}

const inventory = createInventory([
  item(1, 'Kotateltta', { categories: ['yöpyminen'], price: 500 }),
  item(2, 'Salko', { partOf: 1, weightGrams: 900 }),
  item(3, 'Sisäteltta', { partOf: 1, weightGrams: 1400 }),
  item(4, 'Myrskynarut', { partOf: 3, weightGrams: 40, quantity: 6 }),
  item(5, 'Kantopussi', { partOf: 1 }),
  item(6, 'Naskalit', { categories: ['talvi', 'vakiovaruste'], weightGrams: 60 }),
  item(7, 'Ämpäri', { brand: 'Sininen' }),
  item(8, 'Kamina', { weightGrams: 6500 }),
  item(9, 'Piippu', { partOf: 8 }),
]);

const all = { search: '', category: null };
const byName = { key: 'name', descending: false } as const;
const shape = (rows: { item: Item; depth: number }[]) => rows.map(row => `${'  '.repeat(row.depth)}${row.item.name}`);

test('parts follow their whole, and each level is sorted on its own', () => {
  assert.deepEqual(shape(visibleRows(inventory, all, byName)), [
    'Kamina',
    '  Piippu',
    'Kotateltta',
    '  Kantopussi',
    '  Salko',
    '  Sisäteltta',
    '    Myrskynarut',
    'Naskalit',
    'Ämpäri',
  ]);
  assert.deepEqual(shape(visibleRows(inventory, all, { key: 'totalGrams', descending: true })), [
    'Kamina',
    '  Piippu',
    'Kotateltta',
    '  Sisäteltta',
    '    Myrskynarut',
    '  Salko',
    '  Kantopussi',
    'Naskalit',
    'Ämpäri',
  ]);
});

test('a search shows the match, its parts and the wholes it belongs to', () => {
  assert.deepEqual(shape(visibleRows(inventory, { search: 'sisä', category: null }, byName)), [
    'Kotateltta',
    '  Sisäteltta',
    '    Myrskynarut',
  ]);
  assert.deepEqual(shape(visibleRows(inventory, { search: 'SININEN ämp', category: null }, byName)), ['Ämpäri']);
  assert.deepEqual(visibleRows(inventory, { search: 'ei-löydy', category: null }, byName), []);
});

test('the category filter finds every category of an item, and the items without any', () => {
  const names = (category: string) => shape(visibleRows(inventory, { search: '', category }, byName));

  assert.deepEqual(names('talvi'), ['Naskalit']);
  assert.deepEqual(names('vakiovaruste'), ['Naskalit']);
  assert.deepEqual(names('yöpyminen'), ['Kotateltta', '  Kantopussi', '  Salko', '  Sisäteltta', '    Myrskynarut']);
  assert.deepEqual(names(''), ['Kamina', '  Piippu', 'Kotateltta', '  Kantopussi', '  Salko', '  Sisäteltta', '    Myrskynarut', 'Ämpäri']);
  assert.deepEqual(allCategories(inventory), ['talvi', 'vakiovaruste', 'yöpyminen']);
});

test('the weight of a whole includes its parts at every level', () => {
  const get = (id: number) => inventory.byId.get(id)!;

  assert.equal(totalGrams(inventory, get(1)), 900 + 1400 + 6 * 40);
  assert.equal(totalGrams(inventory, get(3)), 1400 + 6 * 40);
  assert.equal(totalGrams(inventory, get(7)), null);
});

test('a weight is missing only where neither the item, its parts nor its whole has one', () => {
  const missing = inventory.items.filter(entry => isWeightMissing(inventory, entry)).map(entry => entry.name);

  // The tent is covered by its parts and the stove pipe by the stove; the bag and the bucket by nothing.
  assert.deepEqual(missing, ['Kantopussi', 'Ämpäri']);
});

test('the summary counts each shown row once', () => {
  assert.deepEqual(summarize(inventory, visibleRows(inventory, all, byName)), {
    shown: 9,
    total: 9,
    pieces: 14,
    grams: 900 + 1400 + 240 + 60 + 6500,
    withoutWeight: 2,
    value: 500,
    abstract: 0,
  });
  assert.equal(summarize(inventory, visibleRows(inventory, { search: 'naskalit', category: null }, byName)).shown, 1);
});

test('a closed whole hides its parts at every level, and the totals do not change', () => {
  const rows = visibleRows(inventory, all, byName);
  const folded = (closed: number[]) =>
    foldRows(rows, new Set(closed)).map(row => `${'  '.repeat(row.depth)}${row.item.name} ${row.fold ?? '-'}`);

  assert.deepEqual(folded([]).slice(0, 4), ['Kamina open', '  Piippu -', 'Kotateltta open', '  Kantopussi -']);
  assert.deepEqual(folded([1]), ['Kamina open', '  Piippu -', 'Kotateltta closed', 'Naskalit -', 'Ämpäri -']);
  assert.deepEqual(folded([3, 8]), [
    'Kamina closed',
    'Kotateltta open',
    '  Kantopussi -',
    '  Salko -',
    '  Sisäteltta closed',
    'Naskalit -',
    'Ämpäri -',
  ]);
  assert.equal(summarize(inventory, rows).shown, 9);
});

test('a whole shown only for a matching part stays open, and a matching whole can be closed', () => {
  const found = (search: string, closed: number[]) =>
    foldRows(visibleRows(inventory, { search, category: null }, byName), new Set(closed)).map(
      row => `${row.item.name} ${row.fold ?? '-'}`,
    );

  assert.deepEqual(found('myrsky', [1, 3]), ['Kotateltta forced', 'Sisäteltta forced', 'Myrskynarut -']);
  assert.deepEqual(found('sisäteltta', [1, 3]), ['Kotateltta forced', 'Sisäteltta closed']);
  assert.deepEqual(found('kotateltta', [1]), ['Kotateltta closed']);
});

test('abstract items are listed and found but are not counted in the totals of the store', () => {
  const withTarp = createInventory([
    item(1, 'Hyttysteltta', { weightGrams: 900, price: 200, usedWith: [2] }),
    item(2, 'tarppi', { isAbstract: true, weightGrams: 450, price: 80, usedWith: [1] }),
    item(3, 'Riippumatto', { weightGrams: 700 }),
    item(4, 'ripustusnarut', { isAbstract: true, weightGrams: 100, partOf: 3 }),
    item(5, 'köysi', { isAbstract: true }),
  ]);
  const rows = visibleRows(withTarp, all, byName);

  assert.deepEqual(shape(rows), ['Hyttysteltta', 'köysi', 'Riippumatto', '  ripustusnarut', 'tarppi']);
  assert.deepEqual(summarize(withTarp, rows), {
    shown: 2,
    total: 2,
    pieces: 2,
    grams: 900 + 700,
    withoutWeight: 0,
    value: 200,
    abstract: 3,
  });
  assert.equal(totalGrams(withTarp, withTarp.byId.get(3)!), 700);
  assert.equal(totalGrams(withTarp, withTarp.byId.get(2)!), 450);
  assert.deepEqual(shape(visibleRows(withTarp, { search: 'tarppi', category: null }, byName)), ['tarppi']);
});

test('the items used together are found by id and put in alphabetical order by the given text', () => {
  const linked = createInventory([
    item(1, 'Teltta', { usedWith: [2, 3, 4, 5] }),
    item(2, 'tarppi'),
    item(3, 'Ämpäri'),
    item(4, 'kamina'),
    item(5, 'Kiila 10'),
    item(6, 'Kiila 9'),
  ]);
  const names = (ids: number[]) => itemsOf(linked, ids).sort(byText(other => other.name)).map(other => other.name);

  assert.deepEqual(names(linked.byId.get(1)!.usedWith), ['kamina', 'Kiila 10', 'tarppi', 'Ämpäri']);
  assert.deepEqual(names([6, 5, 99]), ['Kiila 9', 'Kiila 10']);
});

test('typed categories are split at commas and added once', () => {
  assert.deepEqual(mergeCategories(['talvi'], ' vakiovaruste, talvi ,, jää '), ['talvi', 'vakiovaruste', 'jää']);
  assert.deepEqual(mergeCategories(['talvi'], '  '), ['talvi']);
});

test('paths and the tree order name parts under their wholes', () => {
  assert.equal(pathOf(inventory, inventory.byId.get(4)!), 'Kotateltta › Sisäteltta › Myrskynarut');
  assert.deepEqual(inTreeOrder(inventory).map(entry => entry.id), [8, 9, 1, 5, 2, 3, 4, 6, 7]);
});
