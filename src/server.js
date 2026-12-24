import { readFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { DataFileError, ValidationError } from './store.js';

const publicDirectory = path.join(import.meta.dirname, '..', 'public');

const pages = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/style.css', ['style.css', 'text/css; charset=utf-8']],
]);

const localHostNames = new Set(['localhost', '127.0.0.1', '[::1]']);
const maxBodyLength = 100_000;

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

async function route(request, response, store) {
  if (!isAddressedToThisMachine(request.headers.host)) {
    throw new HttpError(403, 'Ohjelmaa voi käyttää vain tältä koneelta.');
  }
  const { pathname } = new URL(request.url, 'http://localhost');
  const { method } = request;

  if (pathname === '/api/items') {
    if (method === 'GET') return sendJson(response, 200, { dataFile: store.file, items: store.list() });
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

  const page = pages.get(pathname);
  if (page && method === 'GET') {
    const [file, contentType] = page;
    const content = await readFile(path.join(publicDirectory, file));
    response.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': 'no-cache' });
    response.end(content);
    return;
  }
  throw new HttpError(404, 'Sivua ei löydy.');
}

/** Creates the HTTP server that serves the user interface and the JSON API of one store. */
export function createServer(store) {
  return http.createServer((request, response) => {
    route(request, response, store).catch(error => {
      const expected = error instanceof HttpError || error instanceof ValidationError || error instanceof DataFileError;
      if (!expected) console.error(error);
      const status = error instanceof HttpError ? error.status : error instanceof ValidationError ? 400 : 500;
      if (response.headersSent) response.destroy();
      else sendJson(response, status, { error: error.message });
    });
  });
}
