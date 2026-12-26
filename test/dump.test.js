import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, test } from 'node:test';
import { dumpDatabase } from '../src/dump.js';

const script = path.join(import.meta.dirname, '..', 'src', 'dump.js');

// Tables the program itself does not have: the dump follows whatever structure the database has.
const expected = {
  schemaVersion: 7,
  tables: {
    files: [{ id: 1, content: { bytes: 3, sha256: createHash('sha256').update(Buffer.from([1, 2, 3])).digest('hex') } }],
    gear: [
      { id: 1, name: 'Teltta', weight: null },
      { id: 2, name: 'Kamiina, häkä & "öljy"', weight: 6.5 },
    ],
    'odd "name': [{ note: 'b' }, { note: 'a' }],
    pairs: [
      { a: 1, b: 2 },
      { a: 1, b: 3 },
      { a: 2, b: 1 },
    ],
  },
};

let directory;
let file;

beforeEach(() => {
  directory = mkdtempSync(path.join(tmpdir(), 'retkivarusteet-'));
  file = path.join(directory, 'varusteet.db');
  const db = new DatabaseSync(file);
  db.exec(`
    CREATE TABLE gear (id INTEGER PRIMARY KEY, name TEXT, weight REAL);
    CREATE TABLE pairs (a INTEGER, b INTEGER, PRIMARY KEY (a, b)) WITHOUT ROWID;
    CREATE TABLE "odd ""name" (note TEXT);
    CREATE TABLE files (id INTEGER PRIMARY KEY, content BLOB);
    INSERT INTO files VALUES (1, x'010203');
    INSERT INTO gear VALUES (2, 'Kamiina, häkä & "öljy"', 6.5), (1, 'Teltta', NULL);
    INSERT INTO pairs VALUES (2, 1), (1, 3), (1, 2);
    INSERT INTO "odd ""name" VALUES ('b'), ('a');
    PRAGMA user_version = 7;
  `);
  db.close();
});

afterEach(() => rmSync(directory, { recursive: true, force: true }));

test('the dump has the schema version and every table with its rows in key order', () => {
  const before = readFileSync(file);

  assert.deepEqual(JSON.parse(JSON.stringify(dumpDatabase(file))), expected);
  assert.deepEqual(readFileSync(file), before);
});

test('a missing database is an error and is not created', () => {
  const missing = path.join(directory, 'ei-ole.db');

  assert.throws(() => dumpDatabase(missing));
  assert.equal(existsSync(missing), false);
});

test('the command prints the dump, or writes it as UTF-8 to the file given with --out', () => {
  const printed = execFileSync(process.execPath, [script, '--data', file], { encoding: 'utf8' });
  assert.deepEqual(JSON.parse(printed), expected);

  const out = path.join(directory, 'vedos.json');
  execFileSync(process.execPath, [script, '--data', file, '--out', out]);
  assert.equal(readFileSync(out, 'utf8'), printed);
});

test('the command fails with a message when the database cannot be read', () => {
  const result = spawnSync(process.execPath, [script, '--data', path.join(directory, 'ei-ole.db')], { encoding: 'utf8' });

  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /ei-ole\.db ei voi lukea/);
});
