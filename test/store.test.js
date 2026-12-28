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

const wholes = store => store.list().map(item => [item.id, item.name, item.partOf]);

test('added items survive closing and reopening the database', () => {
  const store = open();
  const tent = store.add({
    name: '  Teltta ',
    group: ' Yöpyminen ',
    kind: ' teltta ',
    attributes: ' puettava,Kulutustavara ',
    brand: 'Hilleberg Akto',
    weightGrams: 1700,
    weightWithPartsGrams: 2100,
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
      group: 'Yöpyminen',
      kind: 'teltta',
      attributes: 'Kulutustavara, puettava',
      brand: 'Hilleberg Akto',
      weightGrams: 1700,
      weightWithPartsGrams: 2100,
      quantity: 1,
      location: 'Häkkivarasto',
      purchased: '2021-05-14',
      price: 599.9,
      notes: 'Kiilat pussissa',
      partOf: null,
      photos: [],
    },
    {
      id: 2,
      name: 'Lusikka',
      group: '',
      kind: '',
      attributes: '',
      brand: '',
      weightGrams: null,
      weightWithPartsGrams: null,
      quantity: 2,
      location: '',
      purchased: null,
      price: 4,
      notes: '',
      partOf: null,
      photos: [],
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
    { name: 'Teltta', weightWithPartsGrams: -1 },
    { name: 'Teltta', quantity: -1 },
    { name: 'Teltta', price: -5 },
    { name: 'Teltta', price: '12' },
    { name: 'Teltta', purchased: '14.5.2021' },
    { name: 'Teltta', purchased: '2021-02-30' },
    { name: 'Teltta', notes: 5 },
    { name: 'Teltta', partOf: 'Kamina' },
    { name: 'Teltta', attributes: ['puettava'] },
    { name: 'Teltta', attributes: 5 },
    { name: 'Teltta', kind: ['teltta'] },
    null,
  ];

  for (const item of invalid) {
    assert.throws(() => store.add(item), ValidationError, JSON.stringify(item));
  }
  assert.deepEqual(store.list(), []);
});

test('the attributes of an item are one text, stored with its values in alphabetical order', () => {
  const store = open();
  const crampons = store.add({ name: 'Jääraudat', attributes: ' talvi ,kesä,, Kulutustavara ' });

  assert.equal(crampons.attributes, 'kesä, Kulutustavara, talvi');
  // It is not a set: what is typed twice is kept twice.
  assert.equal(store.update(1, { name: 'Jääraudat', attributes: 'talvi, kesä, talvi' }).attributes, 'kesä, talvi, talvi');
  assert.equal(reopen().list()[0].attributes, 'kesä, talvi, talvi');
  assert.equal(stores.at(-1).update(1, { name: 'Jääraudat', attributes: 'syksy 10, syksy 9' }).attributes, 'syksy 9, syksy 10');
  assert.equal(stores.at(-1).update(1, { name: 'Jääraudat' }).attributes, '');
  // What the program no longer has is ignored when it is sent.
  const sent = { name: 'Jääraudat', season: 'talvi', isAbstract: true, usedWith: [1] };
  assert.deepEqual(Object.keys(stores.at(-1).update(1, sent)).sort(), [
    'attributes', 'brand', 'group', 'id', 'kind', 'location', 'name', 'notes', 'partOf', 'photos', 'price', 'purchased', 'quantity',
    'weightGrams', 'weightWithPartsGrams',
  ]);
  assert.throws(() => editDirectly("INSERT INTO items (name, attributes) VALUES ('Kiila', ' kesä')"), /constraint/i);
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
  assert.deepEqual(store.list().map(item => [item.id, item.name, item.attributes, item.brand, item.weightGrams, item.partOf]), [
    [1, 'Jääraudat', 'talvi, vakiovaruste', 'Petzl', 800, null],
    [2, 'Teltta', 'yöpyminen', '', null, null],
    [3, 'Kiila', '', '', 15, 2],
    [4, 'Naskalit', '"jää", talvi', '', null, null],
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

test('a version 3 database is upgraded, and everything in it is kept', () => {
  mkdirSync(path.dirname(file), { recursive: true });
  editDirectly(`${versionThreeSchema}
    INSERT INTO items (id, name, weight_grams, part_of) VALUES (1, 'Hyttysteltta', 900, NULL), (2, 'Kiila', 15, 1);
    INSERT INTO item_categories (item_id, category) VALUES (1, 'yöpyminen');
    INSERT INTO photos (item_id, caption, media_type, content) VALUES (1, 'Tuotekuva', 'image/png', x'89504e47');
  `);

  const store = open();

  assert.equal(store.upgradedFrom, 3);
  assert.deepEqual(
    store.list().map(item => [item.id, item.name, item.weightGrams, item.partOf, item.attributes, item.photos]),
    [
      [1, 'Hyttysteltta', 900, null, 'yöpyminen', [{ id: 1, caption: 'Tuotekuva' }]],
      [2, 'Kiila', 15, 1, '', []],
    ],
  );
  assert.equal(existsSync(`${file}.v3.bak`), true);
});

// The structure of version 4: version 3 with the column that the upgrade above adds.
const versionFourSchema = `${versionThreeSchema.replace('PRAGMA user_version = 3;', '')}
  ALTER TABLE items ADD COLUMN is_abstract INTEGER NOT NULL DEFAULT 0 CHECK (is_abstract IN (0, 1));
  PRAGMA user_version = 4;
`;

test('a version 4 database is upgraded: its items have no group, and an abstract item becomes an item like the others', () => {
  mkdirSync(path.dirname(file), { recursive: true });
  editDirectly(`${versionFourSchema}
    INSERT INTO items (id, name, is_abstract) VALUES (1, 'Hyttysteltta', 0), (2, 'tarppi', 1);
    INSERT INTO item_categories (item_id, category) VALUES (1, 'kesä'), (1, 'yöpyminen');
    INSERT INTO links (item_id, other_id) VALUES (1, 2);
  `);

  const store = open();

  assert.equal(store.upgradedFrom, 4);
  assert.deepEqual(
    store.list().map(item => [item.id, item.name, item.group, item.attributes]),
    [
      [1, 'Hyttysteltta', '', 'kesä, yöpyminen'],
      [2, 'tarppi', '', ''],
    ],
  );
  assert.equal(existsSync(`${file}.v4.bak`), true);
  assert.equal(store.update(1, { name: 'Hyttysteltta', group: 'Yöpyminen' }).group, 'Yöpyminen');
  // The group is one name, kept as it is typed apart from the spaces around it.
  assert.equal(store.update(1, { name: 'Hyttysteltta', group: ' Hygienia ja terveys ' }).group, 'Hygienia ja terveys');
  assert.equal(store.update(1, { name: 'Hyttysteltta', group: '  ' }).group, '');
  assert.throws(() => store.add({ name: 'Kiila', group: 5 }), ValidationError);
  assert.throws(() => editDirectly("INSERT INTO items (name, group_name) VALUES ('Kiila', ' vaatteet')"), /constraint/i);
});

// The structure of version 5: version 4 with the column that the upgrade above adds.
const versionFiveSchema = `${versionFourSchema.replace('PRAGMA user_version = 4;', '')}
  ALTER TABLE items ADD COLUMN group_name TEXT NOT NULL DEFAULT '' CHECK (group_name = trim(group_name));
  PRAGMA user_version = 5;
`;

test('a version 5 database is upgraded: the categories of an item become its attributes in one text', () => {
  mkdirSync(path.dirname(file), { recursive: true });
  editDirectly(`${versionFiveSchema}
    INSERT INTO items (id, name, group_name, part_of) VALUES
      (1, 'Naskalit', 'vakiovaruste', NULL), (2, 'Teltta', 'yöpyminen', NULL), (3, 'Kiila', '', 2), (4, 'Kartta', '', NULL);
    INSERT INTO item_categories (item_id, category) VALUES (1, 'talvi'), (2, 'talvi'), (2, 'kesä'), (3, 'kesä');
    INSERT INTO links (item_id, other_id) VALUES (1, 4);
  `);

  const store = open();

  assert.equal(store.upgradedFrom, 5);
  assert.deepEqual(store.list().map(item => [item.id, item.name, item.group, item.attributes, item.partOf]), [
    [1, 'Naskalit', 'vakiovaruste', 'talvi', null],
    [2, 'Teltta', 'yöpyminen', 'kesä, talvi', null],
    [3, 'Kiila', '', 'kesä', 2],
    [4, 'Kartta', '', '', null],
  ]);
  assert.equal(existsSync(`${file}.v5.bak`), true);
  assert.throws(() => editDirectly('SELECT * FROM item_categories'), /no such table/);
});

// The structure of version 6: version 5 with what the upgrade above does.
const versionSixSchema = `${versionFiveSchema.replace('PRAGMA user_version = 5;', '')}
  ALTER TABLE items ADD COLUMN season TEXT NOT NULL DEFAULT '' CHECK (season = trim(season));
  DROP TABLE item_categories;
  PRAGMA user_version = 6;
`;

test('a version 6 database is upgraded: the season of an item becomes its attributes', () => {
  mkdirSync(path.dirname(file), { recursive: true });
  editDirectly(`${versionSixSchema}
    INSERT INTO items (id, name, group_name, season, part_of) VALUES
      (1, 'Sadetakki', 'vaatteet', 'kesä, talvi', NULL), (2, 'Huppu', '', '', 1);
  `);

  const store = open();

  assert.equal(store.upgradedFrom, 6);
  assert.deepEqual(store.list().map(item => [item.id, item.name, item.group, item.attributes, item.partOf]), [
    [1, 'Sadetakki', 'vaatteet', 'kesä, talvi', null],
    [2, 'Huppu', '', '', 1],
  ]);
  assert.equal(existsSync(`${file}.v6.bak`), true);
});

// The structure of version 7: version 6 with the column that the upgrade above adds.
const versionSevenSchema = `${versionSixSchema.replace('PRAGMA user_version = 6;', '')}
  ALTER TABLE items ADD COLUMN attributes TEXT NOT NULL DEFAULT '' CHECK (attributes = trim(attributes));
  PRAGMA user_version = 7;
`;

test('a version 7 database is upgraded: the season and the abstract mark go, and a season left is kept as attributes', () => {
  mkdirSync(path.dirname(file), { recursive: true });
  editDirectly(`${versionSevenSchema}
    INSERT INTO items (id, name, group_name, season, attributes, is_abstract, weight_grams, part_of) VALUES
      (1, 'Sadetakki', 'vaatteet', '', 'kesä, puettava', 0, 300, NULL),
      (2, 'Naskalit', '', 'talvi', '', 0, NULL, NULL),
      (3, 'Hyttysvoide', '', 'kesä', 'kulutustavara', 0, NULL, NULL),
      (4, 'tarppi', '', '', '', 1, 450, NULL),
      (5, 'Huppu', '', '', '', 0, NULL, 1);
    INSERT INTO links (item_id, other_id) VALUES (2, 4);
    INSERT INTO photos (item_id, caption, media_type, content) VALUES (1, 'Tuotekuva', 'image/png', x'89504e47');
  `);

  const store = open();

  assert.equal(store.upgradedFrom, 7);
  assert.deepEqual(
    store.list().map(item => [item.id, item.name, item.group, item.attributes, item.weightGrams, item.partOf, item.photos.length]),
    [
      [1, 'Sadetakki', 'vaatteet', 'kesä, puettava', 300, null, 1],
      [2, 'Naskalit', '', 'talvi', null, null, 0],
      [3, 'Hyttysvoide', '', 'kulutustavara, kesä', null, null, 0],
      [4, 'tarppi', '', '', 450, null, 0],
      [5, 'Huppu', '', '', null, 1, 0],
    ],
  );
  assert.equal('season' in store.list()[0] || 'isAbstract' in store.list()[0], false);
  assert.equal(existsSync(`${file}.v7.bak`), true);
  assert.throws(() => editDirectly('SELECT season FROM items'), /no such column/);
  assert.throws(() => editDirectly('SELECT is_abstract FROM items'), /no such column/);
  // The attributes are tidied and put in order, and a value typed twice is kept twice.
  const tidied = store.update(1, { name: 'Sadetakki', attributes: ' puettava ,kulutustavara,, puettava ' });
  assert.equal(tidied.attributes, 'kulutustavara, puettava, puettava');
});

// The structure of version 8: version 7 without the columns that the upgrade above drops.
const versionEightSchema = `${versionSevenSchema.replace('PRAGMA user_version = 7;', '')}
  ALTER TABLE items DROP COLUMN season;
  ALTER TABLE items DROP COLUMN is_abstract;
  PRAGMA user_version = 8;
`;

test('a version 8 database is upgraded: its items have no kind, and everything else is kept', () => {
  mkdirSync(path.dirname(file), { recursive: true });
  editDirectly(`${versionEightSchema}
    INSERT INTO items (id, name, group_name, attributes, part_of) VALUES
      (1, 'matalat altrat', 'kengät', 'kesä', NULL), (2, 'pohjalliset', '', '', 1);
    INSERT INTO links (item_id, other_id) VALUES (1, 2);
  `);

  const store = open();

  assert.equal(store.upgradedFrom, 8);
  assert.deepEqual(store.list().map(item => [item.id, item.name, item.group, item.kind, item.attributes, item.partOf]), [
    [1, 'matalat altrat', 'kengät', '', 'kesä', null],
    [2, 'pohjalliset', '', '', '', 1],
  ]);
  assert.equal(existsSync(`${file}.v8.bak`), true);
  // The kind is one text, kept as it is typed apart from the spaces around it.
  assert.equal(store.update(1, { name: 'matalavartinen Altra', kind: ' Kengät, matalat ' }).kind, 'Kengät, matalat');
  assert.equal(store.update(1, { name: 'matalavartinen Altra' }).kind, '');
  assert.throws(() => editDirectly("INSERT INTO items (name, kind) VALUES ('Saapas', ' kenkä')"), /constraint/i);
});

// The structure of version 9: version 8 with the column that the upgrade above adds.
const versionNineSchema = `${versionEightSchema.replace('PRAGMA user_version = 8;', '')}
  ALTER TABLE items ADD COLUMN kind TEXT NOT NULL DEFAULT '' CHECK (kind = trim(kind));
  PRAGMA user_version = 9;
`;

test('a version 9 database is upgraded: the links between items go, and everything else is kept', () => {
  mkdirSync(path.dirname(file), { recursive: true });
  editDirectly(`${versionNineSchema}
    INSERT INTO items (id, name, group_name, kind, attributes, part_of) VALUES
      (1, 'kotateltta', 'majoitus', 'teltta', 'talvi', NULL), (2, 'salko', '', '', '', 1), (3, 'kamina', 'majoitus', '', '', NULL);
    INSERT INTO links (item_id, other_id) VALUES (1, 3);
    INSERT INTO photos (item_id, caption, media_type, content) VALUES (3, 'Tuotekuva', 'image/png', x'89504e47');
  `);

  const store = open();

  assert.equal(store.upgradedFrom, 9);
  assert.deepEqual(store.list().map(item => [item.id, item.name, item.group, item.kind, item.attributes, item.partOf, item.photos.length]), [
    [1, 'kotateltta', 'majoitus', 'teltta', 'talvi', null, 0],
    [2, 'salko', '', '', '', 1, 0],
    [3, 'kamina', 'majoitus', '', '', null, 1],
  ]);
  assert.equal('usedWith' in store.list()[0], false);
  assert.equal(existsSync(`${file}.v9.bak`), true);
  assert.throws(() => editDirectly('SELECT * FROM links'), /no such table/);
  // The stove is made a part of the tent, which is what there is in place of the link.
  assert.equal(store.update(3, { name: 'kamina', partOf: 1 }).partOf, 1);
});

// The structure of version 10: version 9 without the table that the upgrade above drops.
const versionTenSchema = `${versionNineSchema.replace('PRAGMA user_version = 9;', '')}
  DROP TABLE links;
  PRAGMA user_version = 10;
`;

test('a version 10 database is upgraded: no item has been weighed with its parts, and everything else is kept', () => {
  mkdirSync(path.dirname(file), { recursive: true });
  editDirectly(`${versionTenSchema}
    INSERT INTO items (id, name, kind, weight_grams, quantity, part_of) VALUES
      (1, 'vakiovarustepussi', 'kokoelma', 60, 1, NULL), (2, 'naskalit', '', 85, 2, 1), (3, 'käsivoide', '', NULL, 1, 1);
  `);

  const store = open();
  const weights = () => store.list().map(item => [item.id, item.name, item.weightGrams, item.weightWithPartsGrams, item.quantity, item.partOf]);

  assert.equal(store.upgradedFrom, 10);
  assert.deepEqual(weights(), [
    [1, 'vakiovarustepussi', 60, null, 1, null],
    [2, 'naskalit', 85, null, 2, 1],
    [3, 'käsivoide', null, null, 1, 1],
  ]);
  assert.equal(existsSync(`${file}.v10.bak`), true);
  // The bag is weighed full. Its own weight and those of its parts stay as they are.
  assert.equal(store.update(1, { name: 'vakiovarustepussi', weightGrams: 60, weightWithPartsGrams: 800 }).weightWithPartsGrams, 800);
  assert.deepEqual(weights().map(row => row.slice(2, 4)), [[60, 800], [85, null], [null, null]]);
  assert.throws(() => editDirectly('UPDATE items SET weight_with_parts_grams = -1 WHERE id = 1'), /constraint/i);
});

test('parts point to their whole', () => {
  const store = open();
  store.add({ name: 'Kaminateltta' });
  store.add({ name: 'Ulkoteltta', partOf: 1 });
  store.add({ name: 'Kamina' });

  assert.deepEqual(wholes(reopen()), [
    [1, 'Kaminateltta', null],
    [2, 'Ulkoteltta', 1],
    [3, 'Kamina', null],
  ]);
});

test('removing a whole removes its parts and their parts', () => {
  const store = open();
  store.add({ name: 'Kaminateltta' });
  store.add({ name: 'Kamina' });
  store.add({ name: 'Salko', partOf: 1 });
  store.add({ name: 'Pesä', partOf: 2 });
  store.add({ name: 'Pesän arina', partOf: 4 });

  assert.equal(store.remove(2), true);
  assert.deepEqual(wholes(store), [
    [1, 'Kaminateltta', null],
    [3, 'Salko', 1],
  ]);
});

test('a whole that is missing, the item itself or one of its own parts is rejected', () => {
  const store = open();
  store.add({ name: 'Kaminateltta' });
  store.add({ name: 'Ulkoteltta', partOf: 1 });
  store.add({ name: 'Vetoketju', partOf: 2 });
  const before = wholes(store);

  assert.throws(() => store.add({ name: 'Salko', partOf: 99 }), ValidationError);
  assert.throws(() => store.update(1, { name: 'Kaminateltta', partOf: 1 }), ValidationError);
  assert.throws(() => store.update(1, { name: 'Kaminateltta', partOf: 3 }), ValidationError);
  assert.deepEqual(wholes(store), before);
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
    { id: 10, name: 'Kaminateltta' },
    { id: 20, name: 'Kamina' },
  ]);

  assert.equal(count, 3);
  assert.deepEqual(wholes(store), [
    [10, 'Kaminateltta', null],
    [12, 'Ulkoteltta', 10],
    [20, 'Kamina', null],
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
