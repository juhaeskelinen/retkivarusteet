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

  // An item can be in several categories. The old single value is split at commas, because that is how
  // several categories were typed into it.
  `CREATE TABLE item_categories (
     item_id INTEGER NOT NULL REFERENCES items (id) ON DELETE CASCADE,
     category TEXT NOT NULL CHECK (category <> '' AND category = trim(category) AND instr(category, ',') = 0),
     PRIMARY KEY (item_id, category)
   ) STRICT, WITHOUT ROWID;

   INSERT OR IGNORE INTO item_categories (item_id, category)
   SELECT items.id, trim(part.value)
   FROM items, json_each('[' || replace(json_quote(items.category), ',', '","') || ']') AS part
   WHERE trim(part.value) <> '';

   ALTER TABLE items DROP COLUMN category;`,

  // Photos of an item, such as the product and the receipt. The image is kept in the database, so that the
  // database stays one file and the photos go when the item goes.
  `CREATE TABLE photos (
     id INTEGER PRIMARY KEY,
     item_id INTEGER NOT NULL REFERENCES items (id) ON DELETE CASCADE,
     caption TEXT NOT NULL DEFAULT '',
     media_type TEXT NOT NULL CHECK (media_type IN ('image/jpeg', 'image/png', 'image/webp')),
     content BLOB NOT NULL CHECK (length(content) > 0)
   ) STRICT;
   CREATE INDEX photos_item ON photos (item_id);`,

  // An abstract item stands for any item of its kind, such as "some tarp". It is not a thing in the store.
  `ALTER TABLE items ADD COLUMN is_abstract INTEGER NOT NULL DEFAULT 0 CHECK (is_abstract IN (0, 1));`,

  // The one group an item belongs to, such as clothes. The list is sorted by it, because an item with
  // several values in a field has no single place in an order by that field.
  `ALTER TABLE items ADD COLUMN group_name TEXT NOT NULL DEFAULT '' CHECK (group_name = trim(group_name));`,

  // The categories became the season of an item: one text of values with commas between, in order, such as
  // "summer, winter". It is not a set of its own, so the table of categories goes.
  `ALTER TABLE items ADD COLUMN season TEXT NOT NULL DEFAULT '' CHECK (season = trim(season));

   UPDATE items SET season = coalesce(
     (SELECT group_concat(category, ', ' ORDER BY category) FROM item_categories WHERE item_id = items.id),
     '');

   DROP TABLE item_categories;`,

  // What kind of thing an item is, such as a consumable or something to wear: one text like the season.
  `ALTER TABLE items ADD COLUMN attributes TEXT NOT NULL DEFAULT '' CHECK (attributes = trim(attributes));`,

  // The owner dropped abstract items, and moved the seasons into the attributes by hand. A season that is
  // still there, as in a database restored from an older copy, is moved in the same way and not lost.
  `UPDATE items SET attributes = CASE WHEN attributes = '' THEN season ELSE attributes || ', ' || season END
   WHERE season <> '';

   ALTER TABLE items DROP COLUMN season;
   ALTER TABLE items DROP COLUMN is_abstract;`,

  // What an item is, such as a shoe, when its name tells which one it is: "low-cut Altra".
  `ALTER TABLE items ADD COLUMN kind TEXT NOT NULL DEFAULT '' CHECK (kind = trim(kind));`,
];

const columnNames = [
  'name', 'group_name', 'kind', 'attributes', 'brand', 'weight_grams', 'quantity', 'location', 'purchased', 'price', 'notes',
  'part_of',
];
const columnValues = item => [
  item.name, item.group, item.kind, item.attributes, item.brand, item.weightGrams, item.quantity,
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

/** The values of a text that has commas between them, trimmed and without the empty ones. */
function listed(value, label) {
  return text(value, label)
    .split(',')
    .map(part => part.trim())
    .filter(Boolean);
}

const alphabetical = new Intl.Collator('fi-FI', { numeric: true, sensitivity: 'base' });

/**
 * The attributes of an item are one text of values with commas between, such as "consumable, summer". The
 * values are stored in alphabetical order, so that the same values are the same text whatever order they
 * were typed in. The text is not a set: a value typed twice is kept twice.
 */
function sortedList(value, label) {
  return listed(value, label).sort(alphabetical.compare).join(', ');
}

const startsWith = (bytes, signature, offset = 0) => signature.every((byte, index) => bytes[offset + index] === byte);
const ascii = word => [...word].map(letter => letter.charCodeAt(0));

/** Tells the image format from the first bytes of the file, or returns null when it is not a known one. */
function imageType(bytes) {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return 'image/jpeg';
  if (startsWith(bytes, [0x89, ...ascii('PNG'), 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png';
  if (startsWith(bytes, ascii('RIFF')) && startsWith(bytes, ascii('WEBP'), 8)) return 'image/webp';
  return null;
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
    group: text(input.group, 'Ryhmän'),
    kind: text(input.kind, 'Lajin'),
    attributes: sortedList(input.attributes, 'Ominaisuuksien'),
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
 * The database is one SQLite file. Parts point to their whole with items.part_of, and a link between two
 * items used together is one row in links. Items are returned with usedWith listing the link on both items.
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

  /**
   * Removes the item; the database removes its parts, photos and links with it. Returns false
   * when the id is unknown.
   */
  remove(id) {
    return this.#transaction(() => this.#db.prepare('DELETE FROM items WHERE id = ?').run(id).changes > 0);
  }

  /**
   * Stores a photo of an item from the bytes of a JPEG, PNG or WebP file. Returns its id and caption, or
   * null when the item is unknown.
   */
  addPhoto(itemId, content, caption) {
    const mediaType = content instanceof Uint8Array ? imageType(content) : null;
    if (!mediaType) throw new ValidationError('Tiedosto ei ole JPEG-, PNG- tai WebP-kuva.');
    const title = text(caption, 'Kuvatekstin');
    return this.#transaction(() => {
      if (!this.#exists(itemId)) return null;
      const { lastInsertRowid } = this.#db
        .prepare('INSERT INTO photos (item_id, caption, media_type, content) VALUES (?, ?, ?, ?)')
        .run(itemId, title, mediaType, content);
      return { id: Number(lastInsertRowid), caption: title };
    });
  }

  /** Returns the image as { mediaType, content }, or null when the id is unknown. */
  getPhoto(id) {
    const row = this.#db.prepare('SELECT media_type AS mediaType, content FROM photos WHERE id = ?').get(id);
    return row ? { ...row } : null;
  }

  /** Changes the caption. Returns the photo's id and caption, or null when the id is unknown. */
  updatePhoto(id, input) {
    const caption = text(input?.caption, 'Kuvatekstin');
    return this.#transaction(() => {
      const changed = this.#db.prepare('UPDATE photos SET caption = ? WHERE id = ?').run(caption, id).changes > 0;
      return changed ? { id, caption } : null;
    });
  }

  /** Returns false when the id is unknown. */
  removePhoto(id) {
    return this.#transaction(() => this.#db.prepare('DELETE FROM photos WHERE id = ?').run(id).changes > 0);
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
    return this.#copyTo(`${this.file}.bak`);
  }

  #copyTo(copy) {
    rmSync(copy, { force: true });
    this.#db.prepare('VACUUM INTO ?').run(copy);
    return copy;
  }

  #migrate() {
    const { user_version: version } = this.#db.prepare('PRAGMA user_version').get();
    if (version > migrations.length) {
      throw new DataFileError(`Tietokanta ${this.file} on tehty ohjelman uudemmalla versiolla.`);
    }
    this.version = migrations.length;
    this.upgradedFrom = version > 0 && version < migrations.length ? version : null;
    // A structure change cannot be undone, so the database is kept as it was before the upgrade.
    if (this.upgradedFrom !== null) this.#copyTo(`${this.file}.v${version}.bak`);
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
    const append = (lists, id, value) => lists.set(id, [...(lists.get(id) ?? []), value]);
    const usedWith = new Map();
    for (const row of this.#db.prepare('SELECT item_id, other_id FROM links').all()) {
      append(usedWith, row.item_id, row.other_id);
      append(usedWith, row.other_id, row.item_id);
    }
    // Only what is needed to list the photos; the images are read one at a time with getPhoto.
    const photos = new Map();
    for (const row of this.#db.prepare('SELECT id, item_id, caption FROM photos ORDER BY id').all()) {
      append(photos, row.item_id, { id: row.id, caption: row.caption });
    }
    return this.#db
      .prepare(
        `SELECT id, name, group_name AS "group", kind, attributes, brand, weight_grams AS weightGrams, quantity, location,
                purchased, price, notes, part_of AS partOf
         FROM items ORDER BY id`,
      )
      .all()
      .map(row => ({
        ...row,
        photos: photos.get(row.id) ?? [],
        usedWith: (usedWith.get(row.id) ?? []).sort((a, b) => a - b),
      }));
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
