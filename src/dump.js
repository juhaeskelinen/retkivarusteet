// Retkivarusteet: tietokannan vedos JSON-muodossa.
//
// Käyttö:
//   node src/dump.js [--data <tiedosto>] [--out <tiedosto>]
//
//   --data <tiedosto>  SQLite-tietokanta. Oletus: data/varusteet.db projektin juuressa.
//   --out <tiedosto>   Kirjoita vedos tähän tiedostoon UTF-8-muodossa. Oletus: tulosta vedos.
//
// Vedoksessa ovat tietokannan rakenneversio ja kaikki taulut riveineen sellaisina kuin ne ovat
// tietokannassa, joten vedos seuraa rakenteen muutoksia itsestään. Rivit ovat pääavaimen mukaisessa
// järjestyksessä, joten kaksi vedosta voi verrata keskenään rivi riviltä. Binääridatan, kuten kuvien,
// tilalla on sen koko ja SHA-256-tiiviste: { "bytes": 123456, "sha256": "…" }.
//
// Tietokanta avataan vain lukemista varten, ja vedoksen voi ottaa ohjelman ollessa käynnissä.

import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { parseArgs } from 'node:util';

const usage = 'Käyttö: node src/dump.js [--data <tiedosto>] [--out <tiedosto>]';
const quote = name => `"${name.replaceAll('"', '""')}"`;

/** Binary values would drown the dump, so each is replaced with its size and hash, which still show changes. */
function readable(row) {
  const summary = bytes => ({ bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') });
  return Object.fromEntries(
    Object.entries(row).map(([column, value]) => [column, value instanceof Uint8Array ? summary(value) : value]),
  );
}

/** Returns the schema version and every table of the database with its rows, without changing the file. */
export function dumpDatabase(file) {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    // One transaction, so that a save made meanwhile cannot leave the tables out of step with each other.
    db.exec('BEGIN');
    const { user_version: schemaVersion } = db.prepare('PRAGMA user_version').get();
    const tables = {};
    const names = db
      .prepare("SELECT name FROM sqlite_schema WHERE type = 'table' AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\' ORDER BY name")
      .all();
    for (const { name } of names) {
      const key = db.prepare('SELECT name FROM pragma_table_info(?) WHERE pk > 0 ORDER BY pk').all(name);
      const order = key.length ? key.map(column => quote(column.name)).join(', ') : 'rowid';
      tables[name] = db.prepare(`SELECT * FROM ${quote(name)} ORDER BY ${order}`).all().map(readable);
    }
    db.exec('COMMIT');
    return { schemaVersion, tables };
  } finally {
    db.close();
  }
}

function fail(message, exitCode) {
  console.error(message);
  process.exit(exitCode);
}

function readOptions() {
  try {
    return parseArgs({ options: { data: { type: 'string' }, out: { type: 'string' } } }).values;
  } catch (error) {
    fail(`${error.message}\n${usage}`, 2);
  }
}

function main() {
  const options = readOptions();
  const file = path.resolve(options.data ?? path.join(import.meta.dirname, '..', 'data', 'varusteet.db'));
  let json;
  try {
    json = `${JSON.stringify(dumpDatabase(file), null, 2)}\n`;
  } catch (error) {
    fail(`Tietokantaa ${file} ei voi lukea: ${error.message}`, 1);
  }
  if (options.out === undefined) {
    process.stdout.write(json);
    return;
  }
  writeFileSync(options.out, json);
  console.log(`Vedos kirjoitettu tiedostoon ${path.resolve(options.out)}`);
}

if (import.meta.main) main();
