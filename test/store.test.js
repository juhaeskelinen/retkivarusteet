import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, test } from 'node:test';
import { DataFileError, GearStore, ValidationError } from '../src/store.js';

let directory;
let file;
const stores = [];

beforeEach(() => {
  directory = mkdtempSync(path.join(tmpdir(), 'retkivarusteet-'));
  file = path.join(directory, 'data', 'varusteet.db');
});

afterEach(() => {
  while (stores.length) stores.pop().close();
  rmSync(directory, { recursive: true, force: true });
});

function open() {
  const store = new GearStore(file);
  stores.push(store);
  return store;
}

function reopen() {
  stores.pop().close();
  return open();
}

/** Changes the database the way another program such as DB Browser would. */
function editDirectly(sql) {
  const db = new DatabaseSync(file);
  try {
    db.exec(sql);
  } finally {
    db.close();
  }
}

const relations = store => store.list().map(item => [item.id, item.name, item.partOf, item.usedWith]);

test('added items survive closing and reopening the database', () => {
  const store = open();
  const tent = store.add({
    name: '  Teltta ',
    category: 'Majoitus',
    brand: 'Hilleberg Akto',
    weightGrams: 1700,
    location: 'Häkkivarasto',
    purchased: '2021-05-14',
    price: 599.9,
    notes: 'Kiilat pussissa',
  });
  const spoon = store.add({ name: 'Lusikka', quantity: 2, price: 4 });

  assert.equal(tent.id, 1);
  assert.equal(spoon.id, 2);
  assert.deepEqual(reopen().list(), [
    {
      id: 1,
      name: 'Teltta',
      category: 'Majoitus',
      brand: 'Hilleberg Akto',
      weightGrams: 1700,
      quantity: 1,
      location: 'Häkkivarasto',
      purchased: '2021-05-14',
      price: 599.9,
      notes: 'Kiilat pussissa',
      partOf: null,
      usedWith: [],
    },
    {
      id: 2,
      name: 'Lusikka',
      category: '',
      brand: '',
      weightGrams: null,
      quantity: 2,
      location: '',
      purchased: null,
      price: 4,
      notes: '',
      partOf: null,
      usedWith: [],
    },
  ]);
});

test('update replaces the fields of one item and keeps its id', () => {
  const store = open();
  store.add({ name: 'Makuupussi', weightGrams: 900, notes: 'Vanha' });
  store.add({ name: 'Keitin' });

  const updated = store.update(1, { name: 'Makuupussi', weightGrams: 870 });

  assert.deepEqual([updated.id, updated.weightGrams, updated.notes], [1, 870, '']);
  assert.deepEqual(store.list().map(item => [item.id, item.name, item.weightGrams]), [
    [1, 'Makuupussi', 870],
    [2, 'Keitin', null],
  ]);
  assert.equal(store.update(99, { name: 'Ei ole' }), null);
});

test('remove deletes only the given item', () => {
  const store = open();
  store.add({ name: 'Otsalamppu' });
  store.add({ name: 'Kompassi' });

  assert.equal(store.remove(1), true);
  assert.equal(store.remove(1), false);
  assert.deepEqual(store.list().map(item => item.name), ['Kompassi']);
});

test('invalid items are rejected and nothing is stored', () => {
  const store = open();
  const invalid = [
    {},
    { name: '   ' },
    { name: 'Teltta', weightGrams: -1 },
    { name: 'Teltta', weightGrams: 1.5 },
    { name: 'Teltta', quantity: -1 },
    { name: 'Teltta', price: -5 },
    { name: 'Teltta', price: '12' },
    { name: 'Teltta', purchased: '14.5.2021' },
    { name: 'Teltta', purchased: '2021-02-30' },
    { name: 'Teltta', notes: 5 },
    { name: 'Teltta', partOf: 'Kamina' },
    { name: 'Teltta', usedWith: 2 },
    { name: 'Teltta', usedWith: [0] },
    null,
  ];

  for (const item of invalid) {
    assert.throws(() => store.add(item), ValidationError, JSON.stringify(item));
  }
  assert.deepEqual(store.list(), []);
});

test('parts point to their whole and a link shows on both items', () => {
  const store = open();
  store.add({ name: 'Kaminateltta' });
  store.add({ name: 'Ulkoteltta', partOf: 1 });
  const stove = store.add({ name: 'Kamina', usedWith: [1, 1] });

  assert.deepEqual(stove.usedWith, [1]);
  assert.deepEqual(relations(reopen()), [
    [1, 'Kaminateltta', null, [3]],
    [2, 'Ulkoteltta', 1, []],
    [3, 'Kamina', null, [1]],
  ]);
});

test('update makes the links of an item exactly the ones given', () => {
  const store = open();
  store.add({ name: 'Kaminateltta' });
  store.add({ name: 'Kamina', usedWith: [1] });
  store.add({ name: 'Kipinäsuoja', usedWith: [1] });

  store.update(1, { name: 'Kaminateltta', usedWith: [2] });

  assert.deepEqual(relations(store), [
    [1, 'Kaminateltta', null, [2]],
    [2, 'Kamina', null, [1]],
    [3, 'Kipinäsuoja', null, []],
  ]);
});

test('removing a whole removes its parts, their parts and the links to them', () => {
  const store = open();
  store.add({ name: 'Kaminateltta' });
  store.add({ name: 'Kamina', usedWith: [1] });
  store.add({ name: 'Salko', partOf: 1 });
  store.add({ name: 'Pesä', partOf: 2 });
  store.add({ name: 'Pesän arina', partOf: 4, usedWith: [1] });

  assert.equal(store.remove(2), true);
  assert.deepEqual(relations(store), [
    [1, 'Kaminateltta', null, []],
    [3, 'Salko', 1, []],
  ]);
});

test('relations to missing items, to the item itself or in a loop are rejected', () => {
  const store = open();
  store.add({ name: 'Kaminateltta' });
  store.add({ name: 'Ulkoteltta', partOf: 1 });
  store.add({ name: 'Vetoketju', partOf: 2 });
  const before = relations(store);

  assert.throws(() => store.add({ name: 'Salko', partOf: 99 }), ValidationError);
  assert.throws(() => store.add({ name: 'Kamina', usedWith: [99] }), ValidationError);
  assert.throws(() => store.update(1, { name: 'Kaminateltta', partOf: 1 }), ValidationError);
  assert.throws(() => store.update(1, { name: 'Kaminateltta', partOf: 3 }), ValidationError);
  assert.throws(() => store.update(1, { name: 'Kaminateltta', usedWith: [1] }), ValidationError);
  assert.deepEqual(relations(store), before);
});

test('a loop of parts made in another program is reported with the items in it', () => {
  const store = open();
  store.add({ name: 'Kaminateltta' });
  store.add({ name: 'Ulkoteltta', partOf: 1 });
  store.add({ name: 'Kamina' });
  editDirectly('UPDATE items SET part_of = 2 WHERE id = 1');

  assert.throws(
    () => store.list(),
    error => error instanceof DataFileError && /Kaminateltta, Ulkoteltta\./.test(error.message),
  );
});

test('the database itself refuses values and references that are not valid', () => {
  open().add({ name: 'Teltta' });

  for (const sql of [
    "INSERT INTO items (name) VALUES ('  ')",
    "INSERT INTO items (name, part_of) VALUES ('Salko', 99)",
    "INSERT INTO items (name, weight_grams) VALUES ('Salko', -1)",
    "INSERT INTO items (name, purchased) VALUES ('Salko', '14.5.2021')",
    'UPDATE items SET part_of = 1 WHERE id = 1',
    'INSERT INTO links (item_id, other_id) VALUES (1, 1)',
  ]) {
    assert.throws(() => editDirectly(sql), /constraint failed/, sql);
  }
});

test('a file that is not a database is reported and left untouched', () => {
  const store = open();
  store.close();
  stores.pop();
  writeFileSync(file, '{ "items": [] }');

  assert.throws(() => new GearStore(file), DataFileError);
  assert.equal(readFileSync(file, 'utf8'), '{ "items": [] }');
});

test('a database made by a newer version of the program is refused', () => {
  open();
  editDirectly('PRAGMA user_version = 99');

  assert.throws(() => new GearStore(file), DataFileError);
});

test('backup writes a copy that opens as a database with the same items', () => {
  const store = open();
  store.add({ name: 'Teltta' });
  const copy = store.backup();
  store.add({ name: 'Keitin' });
  store.backup();

  assert.equal(copy, `${file}.bak`);
  assert.equal(existsSync(copy), true);
  file = copy;
  assert.deepEqual(open().list().map(item => item.name), ['Teltta', 'Keitin']);
});

test('items with ids are imported as a whole or not at all', () => {
  const store = open();
  const count = store.importItems([
    { id: 12, name: 'Ulkoteltta', partOf: 10 },
    { id: 10, name: 'Kaminateltta', usedWith: [20] },
    { id: 20, name: 'Kamina', usedWith: [10] },
  ]);

  assert.equal(count, 3);
  assert.deepEqual(relations(store), [
    [10, 'Kaminateltta', null, [20]],
    [12, 'Ulkoteltta', 10, []],
    [20, 'Kamina', null, [10]],
  ]);
  assert.equal(store.add({ name: 'Salko' }).id, 21);

  const broken = [
    [{ id: 30, name: 'Keitin' }, { id: 31, name: '' }],
    [{ id: 30, name: 'Keitin' }, { name: 'Kattila' }],
    [{ id: 30, name: 'Keitin' }, { id: 31, name: 'Kattila', partOf: 99 }],
    [{ id: 30, name: 'Keitin' }, { id: 30, name: 'Kattila' }],
    [{ id: 30, name: 'Keitin', partOf: 31 }, { id: 31, name: 'Kattila', partOf: 30 }],
  ];
  for (const items of broken) {
    assert.throws(() => store.importItems(items), DataFileError, JSON.stringify(items));
  }
  assert.deepEqual(store.list().map(item => item.id), [10, 12, 20, 21]);
});
