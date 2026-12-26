// Requests to the program. The page remembers which run of the program served it and tells that with
// every request, so that the program can refuse changes from a page that was loaded before a restart.

import type { Item, Photo } from './model.ts';

/** The program has restarted since this page was loaded, and the page must be loaded again. */
export class RestartedError extends Error {}

export type ItemFields = Omit<Item, 'id' | 'photos'>;

export interface Loaded {
  dataFile: string;
  items: Item[];
  /** True when the program is not the run that served this page. */
  restarted: boolean;
}

let instance: string | null = null;

async function request(method: string, path: string, body?: unknown): Promise<unknown> {
  const isImage = body instanceof Blob;
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = isImage ? body.type : 'application/json';
  if (instance) headers['X-Instance'] = instance;

  let response: Response;
  try {
    response = await fetch(path, {
      method,
      headers,
      body: body === undefined ? undefined : isImage ? body : JSON.stringify(body),
    });
  } catch {
    throw new Error('Ohjelmaan ei saada yhteyttä. Onko se vielä käynnissä?');
  }
  if (response.status === 204) return null;
  const data = (await response.json().catch(() => null)) as { error?: string } | null;
  if (response.status === 409) {
    throw new RestartedError(data?.error ?? 'Ohjelma on käynnistynyt uudelleen. Lataa sivu uudelleen.');
  }
  if (!response.ok) throw new Error(data?.error ?? `Palvelin vastasi virheellä ${response.status}.`);
  return data;
}

export async function loadItems(): Promise<Loaded> {
  const data = (await request('GET', 'api/items')) as { dataFile: string; instance: string; items: Item[] };
  const restarted = instance !== null && data.instance !== instance;
  if (!restarted) instance = data.instance;
  return { dataFile: data.dataFile, items: data.items, restarted };
}

export const addItem = (fields: ItemFields) => request('POST', 'api/items', fields) as Promise<Item>;

export const updateItem = (id: number, fields: ItemFields) =>
  request('PUT', `api/items/${id}`, fields) as Promise<Item>;

export const removeItem = (id: number) => request('DELETE', `api/items/${id}`);

export const addPhoto = (itemId: number, image: Blob, caption: string) =>
  request('POST', `api/items/${itemId}/photos?caption=${encodeURIComponent(caption)}`, image) as Promise<Photo>;

export const renamePhoto = (id: number, caption: string) =>
  request('PUT', `api/photos/${id}`, { caption }) as Promise<Photo>;

export const removePhoto = (id: number) => request('DELETE', `api/photos/${id}`);

export const photoUrl = (id: number) => `api/photos/${id}`;

export const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** What the page says about a failure that nothing handled, so that it never just goes blank. */
export const unexpectedMessage = (reason: unknown) =>
  `Odottamaton virhe: ${messageOf(reason)}. Lataa sivu uudelleen. Jos virhe toistuu, käynnistä ohjelma uudelleen.`;
