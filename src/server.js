import { randomUUID } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { DataFileError, ValidationError } from './store.js';

/** Where npm run build puts the user interface. */
export const builtDirectory = path.join(import.meta.dirname, '..', 'dist');

const contentTypes = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.map', 'application/json; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.ico', 'image/x-icon'],
  ['.woff2', 'font/woff2'],
]);

const notBuiltPage = `<!doctype html>
<html lang="fi">
<head>
  <meta charset="utf-8">
  <meta name="color-scheme" content="light dark">
  <title>Retkivarusteet</title>
</head>
<body style="font: 15px/1.5 system-ui, sans-serif; margin: 2rem">
  <h1>Käyttöliittymää ei ole käännetty</h1>
  <p>Ohjelma on käynnissä, mutta sen käyttöliittymä puuttuu. Aja ohjelman kansiossa:</p>
  <pre>npm install\nnpm run build</pre>
  <p>Käynnistä ohjelma sen jälkeen uudelleen.</p>
</body>
</html>
`;

/**
 * Reads the built user interface into memory: every file of the directory, with index.html as the front
 * page. A running program then keeps serving the interface it was started with, which matches its own API,
 * even when the files on disk are replaced by a newer build. Without a build the front page tells how to
 * make one.
 */
function readPages(directory) {
  let entries = [];
  try {
    entries = readdirSync(directory, { recursive: true, withFileTypes: true });
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  const pages = new Map();
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const file = path.join(entry.parentPath, entry.name);
    pages.set(`/${path.relative(directory, file).split(path.sep).join('/')}`, {
      contentType: contentTypes.get(path.extname(file).toLowerCase()) ?? 'application/octet-stream',
      content: readFileSync(file),
    });
  }
  const frontPage = pages.get('/index.html');
  pages.delete('/index.html');
  pages.set('/', frontPage ?? { contentType: contentTypes.get('.html'), content: Buffer.from(notBuiltPage) });
  return { pages, isBuilt: frontPage !== undefined };
}

const localHostNames = new Set(['localhost', '127.0.0.1', '[::1]']);
const maxBodyLength = 100_000;
const maxPhotoLength = 10_000_000;

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function sendJson(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(body));
}

// A page on another site could otherwise reach this server by pointing its own host name at 127.0.0.1.
function isAddressedToThisMachine(host) {
  try {
    return localHostNames.has(new URL(`http://${host}`).hostname);
  } catch {
    return false;
  }
}

async function readJson(request) {
  // Browsers do not let other sites send JSON here without asking first, which this server never allows.
  if (!/^application\/json\b/i.test(request.headers['content-type'] ?? '')) {
    throw new HttpError(415, 'Pyynnön sisällön pitää olla JSONia.');
  }
  let body = '';
  request.setEncoding('utf8');
  for await (const chunk of request) {
    body += chunk;
    if (body.length > maxBodyLength) throw new HttpError(413, 'Pyyntö on liian suuri.');
  }
  try {
    return JSON.parse(body);
  } catch {
    throw new HttpError(400, 'Pyynnön sisältö ei ole kelvollista JSONia.');
  }
}

async function readImage(request) {
  // Like JSON, an image content type makes browsers ask before another site may send the request.
  if (!/^image\//i.test(request.headers['content-type'] ?? '')) {
    throw new HttpError(415, 'Pyynnön sisällön pitää olla kuva.');
  }
  const chunks = [];
  let length = 0;
  for await (const chunk of request) {
    length += chunk.length;
    if (length > maxPhotoLength) throw new HttpError(413, 'Kuva on liian suuri.');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function route(request, response, { store, pages, instance, onRestart }) {
  if (!isAddressedToThisMachine(request.headers.host)) {
    throw new HttpError(403, 'Ohjelmaa voi käyttää vain tältä koneelta.');
  }
  const { pathname, searchParams } = new URL(request.url, 'http://localhost');
  const { method } = request;

  if (pathname === '/api/restart') {
    if (method !== 'POST') throw new HttpError(405, 'Menetelmä ei ole käytössä.');
    await readJson(request);
    if (!onRestart) throw new HttpError(404, 'Uudelleenkäynnistys ei ole käytössä.');
    response.on('finish', onRestart);
    return sendJson(response, 202, { restarting: true });
  }

  // A page loaded before a restart may belong to an older version that sends other fields, so it may
  // read but not change anything until it is loaded again.
  const changes = method !== 'GET' && pathname.startsWith('/api/');
  if (changes && request.headers['x-instance'] !== instance) {
    throw new HttpError(409, 'Ohjelma on käynnistynyt uudelleen. Lataa sivu uudelleen.');
  }

  if (pathname === '/api/items') {
    if (method === 'GET') return sendJson(response, 200, { dataFile: store.file, instance, items: store.list() });
    if (method === 'POST') return sendJson(response, 201, store.add(await readJson(request)));
    throw new HttpError(405, 'Menetelmä ei ole käytössä.');
  }

  const itemPath = /^\/api\/items\/(\d+)$/.exec(pathname);
  if (itemPath) {
    const id = Number(itemPath[1]);
    if (method === 'PUT') {
      const item = store.update(id, await readJson(request));
      if (!item) throw new HttpError(404, 'Varustetta ei löydy.');
      return sendJson(response, 200, item);
    }
    if (method === 'DELETE') {
      if (!store.remove(id)) throw new HttpError(404, 'Varustetta ei löydy.');
      response.writeHead(204).end();
      return;
    }
    throw new HttpError(405, 'Menetelmä ei ole käytössä.');
  }

  const itemPhotosPath = /^\/api\/items\/(\d+)\/photos$/.exec(pathname);
  if (itemPhotosPath) {
    if (method !== 'POST') throw new HttpError(405, 'Menetelmä ei ole käytössä.');
    const photo = store.addPhoto(Number(itemPhotosPath[1]), await readImage(request), searchParams.get('caption'));
    if (!photo) throw new HttpError(404, 'Varustetta ei löydy.');
    return sendJson(response, 201, photo);
  }

  const photoPath = /^\/api\/photos\/(\d+)$/.exec(pathname);
  if (photoPath) {
    const id = Number(photoPath[1]);
    if (method === 'GET') {
      const photo = store.getPhoto(id);
      if (!photo) throw new HttpError(404, 'Kuvaa ei löydy.');
      response.writeHead(200, {
        'Content-Type': photo.mediaType,
        'Content-Length': photo.content.length,
        'Cache-Control': 'no-cache',
        'X-Content-Type-Options': 'nosniff',
        'Cross-Origin-Resource-Policy': 'same-origin',
      });
      response.end(photo.content);
      return;
    }
    if (method === 'PUT') {
      const photo = store.updatePhoto(id, await readJson(request));
      if (!photo) throw new HttpError(404, 'Kuvaa ei löydy.');
      return sendJson(response, 200, photo);
    }
    if (method === 'DELETE') {
      if (!store.removePhoto(id)) throw new HttpError(404, 'Kuvaa ei löydy.');
      response.writeHead(204).end();
      return;
    }
    throw new HttpError(405, 'Menetelmä ei ole käytössä.');
  }

  const page = pages.get(pathname);
  if (page && method === 'GET') {
    response.writeHead(200, { 'Content-Type': page.contentType, 'Cache-Control': 'no-cache' });
    response.end(page.content);
    return;
  }
  throw new HttpError(404, 'Sivua ei löydy.');
}

/**
 * Returns the request listener that serves the user interface and the JSON API of one store. The user
 * interface is read from the directory once, when the listener is created; onNotBuilt is called then if
 * the directory has no build. onRestart is called after a restart request has been answered; without it
 * such requests are refused.
 */
export function createRequestListener(store, { directory = builtDirectory, onRestart = null, onNotBuilt = null } = {}) {
  const { pages, isBuilt } = readPages(directory);
  if (!isBuilt) onNotBuilt?.();
  // Identifies this run of the program to the pages it serves.
  const context = { store, pages, instance: randomUUID(), onRestart };
  return (request, response) => {
    route(request, response, context).catch(error => {
      const expected = error instanceof HttpError || error instanceof ValidationError || error instanceof DataFileError;
      if (!expected) console.error(error);
      const status = error instanceof HttpError ? error.status : error instanceof ValidationError ? 400 : 500;
      if (response.headersSent) response.destroy();
      else sendJson(response, status, { error: error.message });
    });
  };
}

/** Creates the HTTP server of one store. The options are those of createRequestListener. */
export function createServer(store, options) {
  return http.createServer(createRequestListener(store, options));
}
