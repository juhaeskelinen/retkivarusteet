import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { importLegacyJson } from '../src/legacy.js';
import { DataFileError, GearStore } from '../src/store.js';

// The file written by the first version of the program, before parts and links existed.
const firstVersionFile = JSON.stringify({
  items: [
    { id: 1, name: 'Istuinalusta', category: 'vakiovaruste', brand: 'vihreä', weightGrams: null, quantity: 1, location: '', purchased: null, price: null, notes: '' },
    { id: 3, name: 'kaminateltta', category: 'yöpyminen, talvi', brand: '', weightGrams: 5200, quantity: 2, location: 'varasto', purchased: '2020-06-01', price: 349.5, notes: 'kotateltta' },
  ],
}, null, 2);

let directory;
let store;
let json;

beforeEach(() => {
  directory = mkdtempSync(path.join(tmpdir(), 'retkivarusteet-'));
  store = new GearStore(path.join(directory, 'varusteet.db'));
  json = path.join(directory, 'varusteet.json');
});

afterEach(() => {
  store.close();
  rmSync(directory, { recursive: true, force: true });
});

test('the JSON database next to an empty database is imported and set aside', () => {
  writeFileSync(json, `\uFEFF${firstVersionFile}`);

  assert.deepEqual(importLegacyJson(store), { count: 2, from: json, keptAs: `${json}.imported` });
  assert.deepEqual(store.list().map(item => [item.id, item.name, item.categories, item.weightGrams, item.quantity, item.purchased, item.price, item.partOf, item.usedWith]), [
    [1, 'Istuinalusta', ['vakiovaruste'], null, 1, null, null, null, []],
    [3, 'kaminateltta', ['talvi', 'yöpyminen'], 5200, 2, '2020-06-01', 349.5, null, []],
  ]);
  assert.equal(existsSync(json), false);
  assert.equal(readFileSync(`${json}.imported`, 'utf8'), `\uFEFF${firstVersionFile}`);
  assert.equal(importLegacyJson(store), null);
});

test('nothing is imported into a database that already has items', () => {
  store.add({ name: 'Keitin' });
  writeFileSync(json, firstVersionFile);

  assert.equal(importLegacyJson(store), null);
  assert.deepEqual(store.list().map(item => item.name), ['Keitin']);
  assert.equal(existsSync(json), true);
});

test('a JSON database that cannot be imported is reported and left in place', () => {
  for (const content of ['{ "items": [', '{ "varusteet": [] }', '{ "items": [ { "id": 1, "name": "Teltta" }, { "id": 2 } ] }']) {
    writeFileSync(json, content);

    assert.throws(() => importLegacyJson(store), DataFileError, content);
    assert.equal(readFileSync(json, 'utf8'), content);
    assert.deepEqual(store.list(), []);
  }
});
