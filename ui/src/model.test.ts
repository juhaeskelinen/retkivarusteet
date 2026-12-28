import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  type Item,
  allAttributes,
  allGroups,
  allKinds,
  chosenSpelling,
  createInventory,
  defaultSort,
  foldRows,
  groupChoices,
  inTreeOrder,
  isWeightMissing,
  matchingChoices,
  pathOf,
  summarize,
  totalGrams,
  standardGroups,
  visibleRows,
  wholesAbove,
} from './model.ts';

function item(id: number, name: string, fields: Partial<Item> = {}): Item {
  return {
    id,
    name,
    group: '',
    kind: '',
    brand: '',
    weightGrams: null,
    weightWithPartsGrams: null,
    quantity: 1,
    location: '',
    purchased: null,
    price: null,
    notes: '',
    partOf: null,
    attributes: '',
    photos: [],
    ...fields,
  };
}

const inventory = createInventory([
  item(1, 'Kotateltta', { attributes: 'kesä', price: 500 }),
  item(2, 'Salko', { partOf: 1, weightGrams: 900 }),
  item(3, 'Sisäteltta', { partOf: 1, weightGrams: 1400 }),
  item(4, 'Myrskynarut', { partOf: 3, weightGrams: 40, quantity: 6 }),
  item(5, 'Kantopussi', { partOf: 1 }),
  item(6, 'Naskalit', { attributes: 'kesä, talvi', weightGrams: 60 }),
  item(7, 'Ämpäri', { brand: 'Sininen', attributes: 'kulutustavara, puettava' }),
  item(8, 'Kamina', { weightGrams: 6500 }),
  item(9, 'Piippu', { partOf: 8 }),
]);

const all = { search: '', attribute: null };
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
  assert.deepEqual(shape(visibleRows(inventory, all, { key: 'weight', descending: true })), [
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

test('a search shows the wholes that a match belongs to, each with all its parts', () => {
  const found = visibleRows(inventory, { search: 'sisä', attribute: null }, byName);

  assert.deepEqual(shape(found), ['Kotateltta', '  Kantopussi', '  Salko', '  Sisäteltta', '    Myrskynarut']);
  // Only the inner tent matches. The others are there so that the tent is not shown with a part of its parts.
  assert.deepEqual(found.filter(row => row.match).map(row => row.item.name), ['Sisäteltta']);
  assert.equal(visibleRows(inventory, all, byName).every(row => row.match), true);
  assert.deepEqual(shape(visibleRows(inventory, { search: 'SININEN ämp', attribute: null }, byName)), ['Ämpäri']);
  assert.deepEqual(visibleRows(inventory, { search: 'ei-löydy', attribute: null }, byName), []);
});

test('the attribute filter finds each attribute of an item and the items without any, and a search finds them', () => {
  const names = (attribute: string) => shape(visibleRows(inventory, { search: '', attribute }, byName));

  assert.deepEqual(names('talvi'), ['Naskalit']);
  assert.deepEqual(names('puettava'), ['Ämpäri']);
  assert.deepEqual(names('kesä'), ['Kotateltta', '  Kantopussi', '  Salko', '  Sisäteltta', '    Myrskynarut', 'Naskalit']);
  // The whole text of the attributes is not one of them.
  assert.deepEqual(names('kesä, talvi'), []);
  assert.deepEqual(names(''), ['Kamina', '  Piippu', 'Kotateltta', '  Kantopussi', '  Salko', '  Sisäteltta', '    Myrskynarut']);
  assert.deepEqual(shape(visibleRows(inventory, { ...all, search: 'kulutus' }, byName)), ['Ämpäri']);
  assert.deepEqual(allAttributes(inventory), ['kesä', 'kulutustavara', 'puettava', 'talvi']);
});

test('the weight of a whole includes its parts at every level', () => {
  const get = (id: number) => inventory.byId.get(id)!;

  assert.equal(totalGrams(inventory, get(1)), 900 + 1400 + 6 * 40);
  assert.equal(totalGrams(inventory, get(3)), 1400 + 6 * 40);
  assert.equal(totalGrams(inventory, get(7)), null);
});

test('an item weighed with its parts weighs that, and its parts are not counted again', () => {
  // The bag weighs 60 g empty and 800 g full. Only some of what is in it has been weighed.
  const packed = createInventory([
    item(1, 'Pussi', { weightGrams: 60, weightWithPartsGrams: 800 }),
    item(2, 'Naskalit', { partOf: 1, weightGrams: 85, quantity: 2 }),
    item(3, 'Laukku', { partOf: 1, weightGrams: 30 }),
    item(4, 'Voide', { partOf: 3 }),
    item(5, 'Teltta', { weightGrams: 100 }),
    item(6, 'Kiilapussi', { partOf: 5, weightGrams: 20, weightWithPartsGrams: 150 }),
    item(7, 'Kiila', { partOf: 6, weightGrams: 10, quantity: 12 }),
  ]);
  const get = (id: number) => packed.byId.get(id)!;

  assert.equal(totalGrams(packed, get(1)), 800);
  // The parts keep their own weights.
  assert.equal(totalGrams(packed, get(2)), 170);
  assert.equal(totalGrams(packed, get(3)), 30);
  // A weighed part is counted as weighed in the whole above it.
  assert.equal(totalGrams(packed, get(5)), 100 + 150);
  assert.equal(summarize(packed, visibleRows(packed, all, byName)).grams, 800 + 100 + 150);
  // The cream has no weight, but it is in the weight of the bag.
  assert.equal(summarize(packed, visibleRows(packed, all, byName)).withoutWeight, 0);
  const alone = createInventory([item(1, 'Pussi', { weightWithPartsGrams: 800 })]);
  assert.equal(isWeightMissing(alone, alone.items[0]), false);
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
  });
  assert.equal(summarize(inventory, visibleRows(inventory, { search: 'naskalit', attribute: null }, byName)).shown, 1);
});

test('the parts of a whole are hidden until it is opened, at every level, and the totals do not change', () => {
  const rows = visibleRows(inventory, all, byName);
  const folded = (opened: number[]) =>
    foldRows(rows, new Set(opened)).map(row => `${'  '.repeat(row.depth)}${row.item.name} ${row.fold ?? '-'}`);

  assert.deepEqual(folded([]), ['Kamina closed', 'Kotateltta closed', 'Naskalit -', 'Ämpäri -']);
  assert.deepEqual(folded([1]), [
    'Kamina closed',
    'Kotateltta open',
    '  Kantopussi -',
    '  Salko -',
    '  Sisäteltta closed',
    'Naskalit -',
    'Ämpäri -',
  ]);
  assert.deepEqual(folded([1, 3, 8]).slice(0, 4), ['Kamina open', '  Piippu -', 'Kotateltta open', '  Kantopussi -']);
  assert.equal(folded([1, 3, 8]).length, 9);
  // An opened part stays out of sight while the whole above it is closed.
  assert.deepEqual(folded([3]), folded([]));
  assert.equal(summarize(inventory, rows).shown, 9);
});

test('a whole with a match below it is open, and the other wholes open like any other', () => {
  const found = (search: string, opened: number[]) =>
    foldRows(visibleRows(inventory, { search, attribute: null }, byName), new Set(opened)).map(
      row => `${row.item.name} ${row.fold ?? '-'}`,
    );

  assert.deepEqual(found('myrsky', []), ['Kotateltta forced', 'Kantopussi -', 'Salko -', 'Sisäteltta forced', 'Myrskynarut -']);
  assert.deepEqual(found('sisäteltta', []), ['Kotateltta forced', 'Kantopussi -', 'Salko -', 'Sisäteltta closed']);
  assert.deepEqual(found('sisäteltta', [3]).slice(3), ['Sisäteltta open', 'Myrskynarut -']);
  assert.deepEqual(found('kotateltta', []), ['Kotateltta closed']);
  // A part that does not match and has parts of its own is closed beside the match, and opens by hand.
  assert.deepEqual(found('salko', []), ['Kotateltta forced', 'Kantopussi -', 'Salko -', 'Sisäteltta closed']);
  assert.deepEqual(found('salko', [3]).slice(3), ['Sisäteltta open', 'Myrskynarut -']);
});

test('the list opens sorted by group, and equal items are in order of name', () => {
  const grouped = createInventory([
    item(1, 'Untuvatakki', { group: 'vaatteet', attributes: 'talvi' }),
    item(2, 'Teltta', { group: 'yöpyminen', attributes: 'kesä, talvi' }),
    item(3, 'Kiila', { partOf: 2 }),
    item(4, 'Kaarikepit', { partOf: 2, group: 'yöpyminen' }),
    item(5, 'Sadetakki', { group: 'vaatteet', attributes: 'kesä' }),
    item(6, 'Ämpäri'),
    item(7, 'Kamina', { group: 'yöpyminen' }),
    item(8, 'Kartta'),
  ]);

  assert.deepEqual(shape(visibleRows(grouped, all, defaultSort)), [
    'Sadetakki',
    'Untuvatakki',
    'Kamina',
    'Teltta',
    '  Kaarikepit',
    '  Kiila',
    'Kartta',
    'Ämpäri',
  ]);
  // The items without a group stay last, by name, when the order is turned.
  assert.deepEqual(
    visibleRows(grouped, all, { key: 'group', descending: true }).filter(row => row.depth === 0).map(row => row.item.name),
    ['Kamina', 'Teltta', 'Sadetakki', 'Untuvatakki', 'Kartta', 'Ämpäri'],
  );
  // The group is searched like the other texts of an item.
  assert.deepEqual(shape(visibleRows(grouped, { search: 'vaatteet', attribute: null }, defaultSort)), ['Sadetakki', 'Untuvatakki']);
  const pair = createInventory([item(1, 'Sukset', { weightGrams: 900 }), item(2, 'Kamina', { weightGrams: 900 })]);
  assert.deepEqual(shape(visibleRows(pair, all, { key: 'weight', descending: true })), ['Kamina', 'Sukset']);
});

test('within a group the items are in order of kind and then of name, and the kind is searched', () => {
  const shoes = createInventory([
    item(1, 'matalavartinen Altra', { group: 'vaatetus', kind: 'kenkä' }),
    item(2, 'untuvatakki', { group: 'vaatetus', kind: 'takki' }),
    item(3, 'kova vaelluskenkä', { group: 'vaatetus', kind: 'Kenkä' }),
    item(4, 'villasukat', { group: 'vaatetus' }),
    item(5, 'kartta', { kind: 'kartta' }),
    item(6, 'aurinkolasit', { group: 'vaatetus' }),
  ]);
  const names = (key: 'group' | 'kind' | 'name', descending = false) =>
    visibleRows(shoes, all, { key, descending }).map(row => row.item.name);

  assert.deepEqual(names('group'), ['kova vaelluskenkä', 'matalavartinen Altra', 'untuvatakki', 'aurinkolasit', 'villasukat', 'kartta']);
  // Sorted by kind, the items without one stay last in both directions.
  assert.deepEqual(names('kind'), ['kartta', 'kova vaelluskenkä', 'matalavartinen Altra', 'untuvatakki', 'aurinkolasit', 'villasukat']);
  assert.deepEqual(names('kind', true), ['untuvatakki', 'kova vaelluskenkä', 'matalavartinen Altra', 'kartta', 'aurinkolasit', 'villasukat']);
  assert.deepEqual(names('name').slice(0, 2), ['aurinkolasit', 'kartta']);
  assert.deepEqual(shape(visibleRows(shoes, { ...all, search: 'kenkä altra' }, byName)), ['matalavartinen Altra']);
  assert.deepEqual(shape(visibleRows(shoes, { ...all, search: 'takki' }, byName)), ['untuvatakki']);
  assert.deepEqual(allKinds(shoes), ['kartta', 'kenkä', 'Kenkä', 'takki']);
});

test('the form offers the standard groups and the other groups in use', () => {
  const grouped = createInventory([
    item(1, 'Teltta', { group: 'Majoitus' }),
    item(2, 'Kanootti', { group: 'veneily' }),
    item(3, 'Kartta'),
    item(4, 'Laastari', { group: 'hygienia ja terveys' }),
    item(5, 'Kamina', { group: 'Majoitus' }),
  ]);

  // A group goes from those in use when its last item leaves it.
  assert.deepEqual(allGroups(grouped), ['hygienia ja terveys', 'Majoitus', 'veneily']);
  assert.deepEqual(allGroups(createInventory([item(1, 'Kartta')])), []);
  // The standard groups are there with or without items, and a group in use in another case is the standard one.
  assert.deepEqual(groupChoices(createInventory([])), [...standardGroups].sort((a, b) => a.localeCompare(b, 'fi')));
  const groups = groupChoices(grouped);
  assert.deepEqual(groups, [
    'elektroniikka',
    'hygienia ja terveys',
    'leiri ja tauko',
    'liikkuminen ja kuljetus',
    'majoitus',
    'nukkuminen',
    'ruoka ja juoma',
    'ruokailu',
    'työkalut ja tarvikkeet',
    'vaatteet ja asusteet',
    'veneily',
  ]);
  assert.deepEqual(groups.filter(group => !standardGroups.includes(group)), ['veneily']);

  assert.deepEqual(matchingChoices(groups, ' JA '), [
    'hygienia ja terveys',
    'leiri ja tauko',
    'liikkuminen ja kuljetus',
    'ruoka ja juoma',
    'työkalut ja tarvikkeet',
    'vaatteet ja asusteet',
  ]);
  assert.deepEqual(matchingChoices(groups, 'sukellus'), []);
  assert.equal(chosenSpelling(groups, ' Majoitus '), 'majoitus');
  assert.equal(chosenSpelling(groups, ' Sukellus '), 'Sukellus');
  assert.equal(chosenSpelling(groups, 'majoitu'), 'majoitu');
  assert.equal(chosenSpelling(groups, ''), '');
});

test('the wholes above a part are listed from the nearest one outwards', () => {
  const ids = (id: number) => wholesAbove(inventory, inventory.byId.get(id)!).map(whole => whole.id);

  assert.deepEqual(ids(4), [3, 1]);
  assert.deepEqual(ids(1), []);
});

test('paths and the tree order name parts under their wholes', () => {
  assert.equal(pathOf(inventory, inventory.byId.get(4)!), 'Kotateltta › Sisäteltta › Myrskynarut');
  assert.deepEqual(inTreeOrder(inventory).map(entry => entry.id), [8, 9, 1, 5, 2, 3, 4, 6, 7]);
});
