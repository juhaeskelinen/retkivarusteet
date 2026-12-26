import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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
    categories: ['Majoitus'],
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
      categories: ['Majoitus'],
      brand: 'Hilleberg Akto',
      weightGrams: 1700,
      quantity: 1,
      location: 'Häkkivarasto',
      purchased: '2021-05-14',
      price: 599.9,
      notes: 'Kiilat pussissa',
      partOf: null,
      isAbstract: false,
      photos: [],
      usedWith: [],
    },
    {
      id: 2,
      name: 'Lusikka',
      categories: [],
      brand: '',
      weightGrams: null,
      quantity: 2,
      location: '',
      purchased: null,
      price: 4,
      notes: '',
      partOf: null,
      isAbstract: false,
      photos: [],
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
    { name: 'Teltta', categories: 'talvi' },
    { name: 'Teltta', categories: ['talvi', 5] },
    { name: 'Teltta', categories: ['vakiovaruste, talvi'] },
    null,
  ];

  for (const item of invalid) {
    assert.throws(() => store.add(item), ValidationError, JSON.stringify(item));
  }
  assert.deepEqual(store.list(), []);
});

test('an item can be in several categories, and update replaces them', () => {
  const store = open();
  const crampons = store.add({ name: 'Jääraudat', categories: [' talvi ', 'vakiovaruste', 'talvi', ''] });
  store.add({ name: 'Naskalit', categories: ['talvi'] });

  assert.deepEqual(crampons.categories, ['talvi', 'vakiovaruste']);

  store.update(1, { name: 'Jääraudat', categories: ['kiipeily'] });
  store.remove(2);

  assert.deepEqual(reopen().list().map(item => [item.name, item.categories]), [['Jääraudat', ['kiipeily']]]);
});

const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 4, 5]);
const webp = Uint8Array.from([...Buffer.from('RIFF'), 0, 0, 0, 0, ...Buffer.from('WEBP'), 6]);

test('photos are listed with their item and read one at a time', () => {
  const store = open();
  store.add({ name: 'Teltta' });
  store.add({ name: 'Keitin' });
  const product = store.addPhoto(1, png, '  Tuotekuva ');
  const receipt = store.addPhoto(1, jpeg, 'Ostokuitti');
  store.addPhoto(2, webp);

  assert.deepEqual([product, receipt], [{ id: 1, caption: 'Tuotekuva' }, { id: 2, caption: 'Ostokuitti' }]);
  assert.deepEqual(store.updatePhoto(2, { caption: 'Kuitti 2021' }), { id: 2, caption: 'Kuitti 2021' });
  assert.equal(store.removePhoto(1), true);

  const reopened = reopen();
  assert.deepEqual(reopened.list().map(item => [item.name, item.photos]), [
    ['Teltta', [{ id: 2, caption: 'Kuitti 2021' }]],
    ['Keitin', [{ id: 3, caption: '' }]],
  ]);
  const read = reopened.getPhoto(2);
  assert.equal(read.mediaType, 'image/jpeg');
  assert.deepEqual([...read.content], [...jpeg]);
  assert.equal(reopened.getPhoto(3).mediaType, 'image/webp');
});

test('a photo needs an existing item and an image file', () => {
  const store = open();
  store.add({ name: 'Teltta' });

  assert.equal(store.addPhoto(99, png, 'Tuotekuva'), null);
  for (const content of [new TextEncoder().encode('ei kuva'), new Uint8Array(), 'kuva', null]) {
    assert.throws(() => store.addPhoto(1, content, 'Tuotekuva'), ValidationError);
  }
  assert.throws(() => store.addPhoto(1, png, 5), ValidationError);
  assert.equal(store.getPhoto(1), null);
  assert.equal(store.updatePhoto(1, { caption: 'Kuitti' }), null);
  assert.equal(store.removePhoto(1), false);
  assert.deepEqual(store.list()[0].photos, []);
});

test('removing an item removes its photos and those of its parts', () => {
  const store = open();
  store.add({ name: 'Teltta' });
  store.add({ name: 'Salko', partOf: 1 });
  store.add({ name: 'Keitin' });
  store.addPhoto(1, png, 'Tuotekuva');
  store.addPhoto(2, png, 'Tuotekuva');
  store.addPhoto(3, png, 'Tuotekuva');

  store.remove(1);

  assert.deepEqual([store.getPhoto(1), store.getPhoto(2)], [null, null]);
  assert.deepEqual(store.list().map(item => [item.name, item.photos]), [['Keitin', [{ id: 3, caption: 'Tuotekuva' }]]]);
});

// The structure of version 1, as it was created in databases that are in use. It never changes.
const versionOneSchema = `
  CREATE TABLE items (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL CHECK (trim(name) <> ''),
    category TEXT NOT NULL DEFAULT '',
    brand TEXT NOT NULL DEFAULT '',
    weight_grams INTEGER CHECK (weight_grams >= 0),
    quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 0),
    location TEXT NOT NULL DEFAULT '',
    purchased TEXT CHECK (purchased IS date(purchased)),
    price REAL CHECK (price >= 0),
    notes TEXT NOT NULL DEFAULT '',
    part_of INTEGER REFERENCES items (id) ON DELETE CASCADE CHECK (part_of <> id)
  ) STRICT;
  CREATE INDEX items_part_of ON items (part_of);
  CREATE TABLE links (
    item_id INTEGER NOT NULL REFERENCES items (id) ON DELETE CASCADE,
    other_id INTEGER NOT NULL REFERENCES items (id) ON DELETE CASCADE,
    PRIMARY KEY (item_id, other_id),
    CHECK (item_id < other_id)
  ) STRICT, WITHOUT ROWID;
  CREATE INDEX links_other ON links (other_id);
  PRAGMA user_version = 1;
`;

test('a version 1 database is upgraded, keeping a copy of it as it was', () => {
  mkdirSync(path.dirname(file), { recursive: true });
  editDirectly(`${versionOneSchema}
    INSERT INTO items (id, name, category, brand, weight_grams, part_of) VALUES
      (1, 'Jääraudat', 'vakiovaruste, talvi', 'Petzl', 800, NULL),
      (2, 'Teltta', ' yöpyminen ', '', NULL, NULL),
      (3, 'Kiila', '', '', 15, 2),
      (4, 'Naskalit', 'talvi,,talvi , "jää"', '', NULL, NULL);
    INSERT INTO links (item_id, other_id) VALUES (1, 4);
  `);

  const store = open();

  assert.equal(store.upgradedFrom, 1);
  assert.deepEqual(store.list().map(item => [item.id, item.name, item.categories, item.brand, item.weightGrams, item.partOf, item.usedWith]), [
    [1, 'Jääraudat', ['talvi', 'vakiovaruste'], 'Petzl', 800, null, [4]],
    [2, 'Teltta', ['yöpyminen'], '', null, null, []],
    [3, 'Kiila', [], '', 15, 2, []],
    [4, 'Naskalit', ['"jää"', 'talvi'], '', null, null, [1]],
  ]);

  const before = new DatabaseSync(`${file}.v1.bak`, { readOnly: true });
  try {
    assert.equal(before.prepare('PRAGMA user_version').get().user_version, 1);
    assert.equal(before.prepare('SELECT category FROM items WHERE id = 1').get().category, 'vakiovaruste, talvi');
  } finally {
    before.close();
  }

  assert.equal(reopen().upgradedFrom, null);
});

// The structure of version 3, as the upgrades above left it in databases that are in use.
const versionThreeSchema = `
  CREATE TABLE items (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL CHECK (trim(name) <> ''),
    brand TEXT NOT NULL DEFAULT '',
    weight_grams INTEGER CHECK (weight_grams >= 0),
    quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 0),
    location TEXT NOT NULL DEFAULT '',
    purchased TEXT CHECK (purchased IS date(purchased)),
    price REAL CHECK (price >= 0),
    notes TEXT NOT NULL DEFAULT '',
    part_of INTEGER REFERENCES items (id) ON DELETE CASCADE CHECK (part_of <> id)
  ) STRICT;
  CREATE INDEX items_part_of ON items (part_of);
  CREATE TABLE links (
    item_id INTEGER NOT NULL REFERENCES items (id) ON DELETE CASCADE,
    other_id INTEGER NOT NULL REFERENCES items (id) ON DELETE CASCADE,
    PRIMARY KEY (item_id, other_id),
    CHECK (item_id < other_id)
  ) STRICT, WITHOUT ROWID;
  CREATE INDEX links_other ON links (other_id);
  CREATE TABLE item_categories (
    item_id INTEGER NOT NULL REFERENCES items (id) ON DELETE CASCADE,
    category TEXT NOT NULL CHECK (category <> '' AND category = trim(category) AND instr(category, ',') = 0),
    PRIMARY KEY (item_id, category)
  ) STRICT, WITHOUT ROWID;
  CREATE TABLE photos (
    id INTEGER PRIMARY KEY,
    item_id INTEGER NOT NULL REFERENCES items (id) ON DELETE CASCADE,
    caption TEXT NOT NULL DEFAULT '',
    media_type TEXT NOT NULL CHECK (media_type IN ('image/jpeg', 'image/png', 'image/webp')),
    content BLOB NOT NULL CHECK (length(content) > 0)
  ) STRICT;
  CREATE INDEX photos_item ON photos (item_id);
  PRAGMA user_version = 3;
`;

test('a version 3 database is upgraded: its items are not abstract, and everything else is kept', () => {
  mkdirSync(path.dirname(file), { recursive: true });
  editDirectly(`${versionThreeSchema}
    INSERT INTO items (id, name, weight_grams, part_of) VALUES (1, 'Hyttysteltta', 900, NULL), (2, 'Kiila', 15, 1);
    INSERT INTO item_categories (item_id, category) VALUES (1, 'yöpyminen');
    INSERT INTO photos (item_id, caption, media_type, content) VALUES (1, 'Tuotekuva', 'image/png', x'89504e47');
  `);

  const store = open();

  assert.equal(store.upgradedFrom, 3);
  assert.deepEqual(
    store.list().map(item => [item.id, item.name, item.weightGrams, item.partOf, item.categories, item.photos, item.isAbstract]),
    [
      [1, 'Hyttysteltta', 900, null, ['yöpyminen'], [{ id: 1, caption: 'Tuotekuva' }], false],
      [2, 'Kiila', 15, 1, [], [], false],
    ],
  );
  assert.equal(existsSync(`${file}.v3.bak`), true);
});

test('an item can be abstract, and it is used with others like any item', () => {
  const store = open();
  store.add({ name: 'Hyttysteltta' });
  const tarp = store.add({ name: 'tarppi', isAbstract: true, weightGrams: 450, usedWith: [1] });

  assert.equal(tarp.isAbstract, true);
  const reopened = reopen();
  assert.deepEqual(reopened.list().map(item => [item.name, item.isAbstract, item.weightGrams, item.usedWith]), [
    ['Hyttysteltta', false, null, [2]],
    ['tarppi', true, 450, [1]],
  ]);
  assert.equal(reopened.update(2, { name: 'tarppi' }).isAbstract, false);
  assert.throws(() => reopened.add({ name: 'tarppi', isAbstract: 'kyllä' }), ValidationError);
  assert.throws(() => editDirectly("INSERT INTO items (name, is_abstract) VALUES ('tarppi', 2)"), /constraint/i);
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
