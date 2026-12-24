import { mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export class ValidationError extends Error {}
export class DataFileError extends Error {}

// Each entry upgrades the database by one version, and PRAGMA user_version records how many have run.
// To extend the structure, append an entry. Never change one that has already been used on real data.
const migrations = [
  `CREATE TABLE items (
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
   CREATE INDEX links_other ON links (other_id);`,
];

const columnNames = ['name', 'category', 'brand', 'weight_grams', 'quantity', 'location', 'purchased', 'price', 'notes', 'part_of'];
const columnValues = item => [
  item.name, item.category, item.brand, item.weightGrams, item.quantity,
  item.location, item.purchased, item.price, item.notes, item.partOf,
];
const placeholders = count => Array(count).fill('?').join(', ');

const sqliteBusy = 5;
const sqliteConstraint = 19;

function text(value, label) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') throw new ValidationError(`${label} pitää olla tekstiä.`);
  return value.trim();
}

function wholeNumber(value, label) {
  if (!Number.isInteger(value) || value < 0) {
    throw new ValidationError(`${label} pitää olla kokonaisluku, vähintään 0.`);
  }
  return value;
}

function date(value) {
  const parsed = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00Z`) : null;
  // The round trip rejects days that do not exist, such as 30 February.
  if (!parsed || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    throw new ValidationError('Hankintapäivän pitää olla muodossa VVVV-KK-PP.');
  }
  return value;
}

function price(value) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new ValidationError('Hinnan pitää olla luku, vähintään 0.');
  }
  return Math.round(value * 100) / 100;
}

function reference(value, label) {
  if (!Number.isInteger(value) || value < 1) throw new ValidationError(`${label} pitää olla varusteen id.`);
  return value;
}

function references(value) {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) {
    throw new ValidationError('Yhdessä käytettävien varusteiden (usedWith) pitää olla lista id:itä.');
  }
  return [...new Set(value.map(id => reference(id, 'Yhdessä käytettävän varusteen (usedWith)')))];
}

/** Returns the stored fields of an item, without id, or throws ValidationError. */
export function normalizeItem(input) {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    throw new ValidationError('Varusteen tiedot puuttuvat.');
  }
  const name = text(input.name, 'Nimen');
  if (!name) throw new ValidationError('Nimi on pakollinen.');
  return {
    name,
    category: text(input.category, 'Kategorian'),
    brand: text(input.brand, 'Merkin'),
    weightGrams: input.weightGrams == null ? null : wholeNumber(input.weightGrams, 'Painon'),
    quantity: input.quantity == null ? 1 : wholeNumber(input.quantity, 'Määrän'),
    location: text(input.location, 'Säilytyspaikan'),
    purchased: input.purchased == null || input.purchased === '' ? null : date(input.purchased),
    price: input.price == null ? null : price(input.price),
    notes: text(input.notes, 'Huomautusten'),
    partOf: input.partOf == null ? null : reference(input.partOf, 'Kokonaisuuden (partOf)'),
    usedWith: references(input.usedWith),
  };
}

/**
 * The database is one SQLite file. Parts point to their whole with items.part_of, and a link between
 * two items used together is one row in links. Items are returned with usedWith listing the link on both.
 */
export class GearStore {
  #db;

  constructor(file) {
    this.file = path.resolve(file);
    mkdirSync(path.dirname(this.file), { recursive: true });
    try {
      this.#db = new DatabaseSync(this.file, { timeout: 2000 });
      this.#migrate();
    } catch (error) {
      if (this.#db?.isOpen) this.#db.close();
      if (error instanceof DataFileError) throw error;
      throw new DataFileError(`Tietokantaa ${this.file} ei voi avata: ${error.message}`);
    }
  }

  close() {
    this.#db.close();
  }

  list() {
    return this.#transaction(() => {
      this.#checkNoLoops();
      return this.#read();
    }, 'DEFERRED');
  }

  add(input) {
    const fields = normalizeItem(input);
    return this.#transaction(() => {
      this.#checkReferences(null, fields);
      const { lastInsertRowid } = this.#db
        .prepare(`INSERT INTO items (${columnNames.join(', ')}) VALUES (${placeholders(columnNames.length)})`)
        .run(...columnValues(fields));
      const id = Number(lastInsertRowid);
      this.#setLinks(id, fields.usedWith);
      return this.#read().find(item => item.id === id);
    });
  }

  /** Returns the updated item, or null when the id is unknown. */
  update(id, input) {
    const fields = normalizeItem(input);
    return this.#transaction(() => {
      if (!this.#exists(id)) return null;
      this.#checkReferences(id, fields);
      const assignments = columnNames.map(column => `${column} = ?`).join(', ');
      this.#db.prepare(`UPDATE items SET ${assignments} WHERE id = ?`).run(...columnValues(fields), id);
      this.#setLinks(id, fields.usedWith);
      return this.#read().find(item => item.id === id);
    });
  }

  /** Removes the item; the database removes its parts and links with it. Returns false when the id is unknown. */
  remove(id) {
    return this.#transaction(() => this.#db.prepare('DELETE FROM items WHERE id = ?').run(id).changes > 0);
  }

  /**
   * Adds items that already have ids, as a whole or not at all. Used to bring in the JSON database of
   * the first version. Returns the number of items added.
   */
  importItems(inputs) {
    const items = inputs.map((input, index) => {
      try {
        const fields = normalizeItem(input);
        return { id: reference(input.id, 'Kentän id'), ...fields };
      } catch (error) {
        if (!(error instanceof ValidationError)) throw error;
        throw new DataFileError(`${index + 1}. varuste: ${error.message}`);
      }
    });
    this.#transaction(() => {
      // A part may come before its whole, so references are checked when the transaction ends.
      this.#db.exec('PRAGMA defer_foreign_keys = ON');
      const insert = this.#db.prepare(
        `INSERT INTO items (id, ${columnNames.join(', ')}) VALUES (${placeholders(columnNames.length + 1)})`,
      );
      for (const item of items) insert.run(item.id, ...columnValues(item));
      const link = this.#db.prepare('INSERT OR IGNORE INTO links (item_id, other_id) VALUES (?, ?)');
      for (const item of items) {
        for (const other of item.usedWith) link.run(Math.min(item.id, other), Math.max(item.id, other));
      }
      this.#checkNoLoops();
    });
    return items.length;
  }

  /** Writes a consistent copy of the database next to it, replacing the previous copy. Returns its path. */
  backup() {
    const copy = `${this.file}.bak`;
    rmSync(copy, { force: true });
    this.#db.prepare('VACUUM INTO ?').run(copy);
    return copy;
  }

  #migrate() {
    const { user_version: version } = this.#db.prepare('PRAGMA user_version').get();
    if (version > migrations.length) {
      throw new DataFileError(`Tietokanta ${this.file} on tehty ohjelman uudemmalla versiolla.`);
    }
    for (let next = version; next < migrations.length; next++) {
      this.#transaction(() => {
        this.#db.exec(migrations[next]);
        this.#db.exec(`PRAGMA user_version = ${next + 1}`);
      });
    }
  }

  #transaction(action, mode = 'IMMEDIATE') {
    try {
      this.#db.exec(`BEGIN ${mode}`);
      const result = action();
      this.#db.exec('COMMIT');
      return result;
    } catch (error) {
      if (this.#db.isTransaction) this.#db.exec('ROLLBACK');
      throw this.#explain(error);
    }
  }

  #explain(error) {
    const code = error.errcode & 0xff;
    if (code === sqliteBusy) {
      return new DataFileError(
        `Tietokanta ${this.file} on varattu toiselle ohjelmalle. Tallenna tai peru muutokset siinä ja yritä uudelleen.`,
      );
    }
    if (code === sqliteConstraint) return new DataFileError(`Tietokannan eheyssääntö esti muutoksen: ${error.message}`);
    return error;
  }

  #read() {
    const usedWith = new Map();
    const link = (from, to) => usedWith.set(from, [...(usedWith.get(from) ?? []), to]);
    for (const row of this.#db.prepare('SELECT item_id, other_id FROM links').all()) {
      link(row.item_id, row.other_id);
      link(row.other_id, row.item_id);
    }
    return this.#db
      .prepare(
        `SELECT id, name, category, brand, weight_grams AS weightGrams, quantity, location, purchased, price,
                notes, part_of AS partOf
         FROM items ORDER BY id`,
      )
      .all()
      .map(row => ({ ...row, usedWith: (usedWith.get(row.id) ?? []).sort((a, b) => a - b) }));
  }

  #exists(id) {
    return this.#db.prepare('SELECT 1 FROM items WHERE id = ?').get(id) !== undefined;
  }

  /** Tells whether the item is the given whole or one of the wholes above it. */
  #isWholeOrAbove(id, whole) {
    const found = this.#db
      .prepare(
        `WITH RECURSIVE above (id) AS (
           SELECT ?
           UNION
           SELECT items.part_of FROM items JOIN above ON items.id = above.id WHERE items.part_of IS NOT NULL
         )
         SELECT 1 FROM above WHERE id = ?`,
      )
      .get(whole, id);
    return found !== undefined;
  }

  /** Checks the relations of a changed item, or of a new one when id is null. */
  #checkReferences(id, fields) {
    for (const other of fields.usedWith) {
      if (other === id) throw new ValidationError('Varustetta ei voi merkitä käytettäväksi itsensä kanssa.');
      if (!this.#exists(other)) throw new ValidationError(`Yhdessä käytettävää varustetta ${other} ei ole.`);
    }
    if (fields.partOf === null) return;
    if (!this.#exists(fields.partOf)) throw new ValidationError(`Kokonaisuutta ${fields.partOf} ei ole.`);
    if (id !== null && this.#isWholeOrAbove(id, fields.partOf)) {
      throw new ValidationError('Varuste ei voi olla itsensä tai oman osansa osa.');
    }
  }

  /** The schema cannot stop a loop of parts made in another program, and such items would not be shown at all. */
  #checkNoLoops() {
    const lost = this.#db
      .prepare(
        `WITH RECURSIVE placed (id) AS (
           SELECT id FROM items WHERE part_of IS NULL
           UNION ALL
           SELECT items.id FROM items JOIN placed ON items.part_of = placed.id
         )
         SELECT name FROM items WHERE id NOT IN (SELECT id FROM placed) ORDER BY id`,
      )
      .all();
    if (lost.length) {
      const names = lost.map(row => row.name).join(', ');
      throw new DataFileError(
        `Tietokannassa ${this.file} on osien kehä, jossa varuste on oman osansa osa: ${names}. Korjaa sarake part_of.`,
      );
    }
  }

  #setLinks(id, others) {
    this.#db.prepare('DELETE FROM links WHERE item_id = ? OR other_id = ?').run(id, id);
    const insert = this.#db.prepare('INSERT INTO links (item_id, other_id) VALUES (?, ?)');
    for (const other of others) insert.run(Math.min(id, other), Math.max(id, other));
  }
}
