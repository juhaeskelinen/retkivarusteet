import { existsSync, readFileSync, renameSync } from 'node:fs';
import path from 'node:path';
import { DataFileError } from './store.js';

/** The JSON database had one category text per item, with several categories typed with commas between. */
function withCategoryList(item) {
  if (typeof item?.category !== 'string') return item;
  return { ...item, categories: item.category.split(',') };
}

/**
 * Brings the items of the JSON database of the first version into a SQLite database that has no items yet.
 * The JSON file is looked for next to the database under the same name, and renamed once it is imported
 * so that it is not taken for the live data. Returns what was done, or null when there was nothing to import.
 */
export function importLegacyJson(store) {
  const { dir, name } = path.parse(store.file);
  const file = path.join(dir, `${name}.json`);
  if (file === store.file || !existsSync(file) || store.list().length > 0) return null;

  let count;
  try {
    const data = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
    if (!Array.isArray(data?.items)) throw new DataFileError('items-taulukko puuttuu.');
    count = store.importItems(data.items.map(withCategoryList));
  } catch (error) {
    if (!(error instanceof DataFileError || error instanceof SyntaxError)) throw error;
    throw new DataFileError(`Vanhaa tietokantaa ${file} ei voi tuoda: ${error.message}`);
  }
  const keptAs = `${file}.imported`;
  renameSync(file, keptAs);
  return { count, from: file, keptAs };
}
