import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { createServer } from '../src/server.js';
import { GearStore } from '../src/store.js';

let directory;
let ui;
let store;
let server;
let base;
let instance;

beforeEach(async () => {
  directory = mkdtempSync(path.join(tmpdir(), 'retkivarusteet-'));
  // A stand-in for the built user interface, so that the tests do not need a build.
  ui = path.join(directory, 'ui');
  mkdirSync(path.join(ui, 'assets'), { recursive: true });
  writeFileSync(path.join(ui, 'index.html'), '<title>Retkivarusteet</title>');
  writeFileSync(path.join(ui, 'assets', 'app.js'), '// app');
  writeFileSync(path.join(ui, 'assets', 'app.css'), '/* app */');
  store = new GearStore(path.join(directory, 'varusteet.db'));
  server = createServer(store, { directory: ui }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = `http://127.0.0.1:${server.address().port}`;
  ({ instance } = await (await fetch(`${base}/api/items`)).json());
});

afterEach(async () => {
  server.closeAllConnections();
  server.close();
  await once(server, 'close');
  store.close();
  rmSync(directory, { recursive: true, force: true });
});

/** Sends a request the way the page does: with the id of the program run that served it. */
function send(method, route, body, contentType = 'application/json') {
  const isJson = contentType === 'application/json';
  return fetch(base + route, {
    method,
    headers: { 'X-Instance': instance, ...(body === undefined ? {} : { 'Content-Type': contentType }) },
    body: body === undefined || !isJson ? body : JSON.stringify(body),
  });
}

test('items can be added, listed, changed and removed over HTTP', async () => {
  const created = await send('POST', '/api/items', { name: 'Teltta', weightGrams: 1700 });
  assert.equal(created.status, 201);
  assert.equal((await created.json()).id, 1);

  const changed = await send('PUT', '/api/items/1', { name: 'Teltta', weightGrams: 1650, quantity: 1 });
  assert.equal(changed.status, 200);

  const listed = await (await send('GET', '/api/items')).json();
  assert.equal(listed.dataFile, store.file);
  assert.deepEqual(listed.items.map(item => [item.id, item.name, item.weightGrams]), [[1, 'Teltta', 1650]]);

  assert.equal((await send('DELETE', '/api/items/1')).status, 204);
  assert.equal((await send('DELETE', '/api/items/1')).status, 404);
  assert.equal((await send('PUT', '/api/items/1', { name: 'Teltta' })).status, 404);
  assert.deepEqual(store.list(), []);
});

test('photos can be added, read, renamed and removed over HTTP', async () => {
  const image = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
  const upload = (route, contentType, body) => send('POST', route, body, contentType);
  await send('POST', '/api/items', { name: 'Teltta' });

  const added = await upload('/api/items/1/photos?caption=Ostokuitti%20%C3%A4', 'image/jpeg', image);
  assert.equal(added.status, 201);
  assert.deepEqual(await added.json(), { id: 1, caption: 'Ostokuitti ä' });

  const read = await send('GET', '/api/photos/1');
  assert.equal(read.headers.get('content-type'), 'image/png');
  assert.deepEqual([...new Uint8Array(await read.arrayBuffer())], [...image]);

  assert.deepEqual(await (await send('PUT', '/api/photos/1', { caption: 'Kuitti' })).json(), { id: 1, caption: 'Kuitti' });
  assert.deepEqual((await (await send('GET', '/api/items')).json()).items[0].photos, [{ id: 1, caption: 'Kuitti' }]);

  assert.equal((await upload('/api/items/1/photos', 'text/plain', image)).status, 415);
  assert.equal((await upload('/api/items/1/photos', 'image/png', 'ei kuva')).status, 400);
  assert.equal((await upload('/api/items/9/photos', 'image/png', image)).status, 404);

  assert.equal((await send('DELETE', '/api/photos/1')).status, 204);
  assert.equal((await send('GET', '/api/photos/1')).status, 404);
  assert.equal((await send('DELETE', '/api/photos/1')).status, 404);
});

test('an invalid item is answered with 400 and the reason', async () => {
  const response = await send('POST', '/api/items', { name: '' });

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'Nimi on pakollinen.' });
});

test('a body that is not sent as JSON is refused', async () => {
  const response = await send('POST', '/api/items', JSON.stringify({ name: 'Teltta' }), 'text/plain');

  assert.equal(response.status, 415);
  assert.deepEqual(store.list(), []);
});

test('a page loaded before a restart can read but not change anything', async () => {
  const stale = headers => fetch(`${base}/api/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({ name: 'Teltta' }),
  });

  for (const headers of [{}, { 'X-Instance': 'edellinen-ajo' }]) {
    const response = await stale(headers);
    assert.equal(response.status, 409);
    assert.match((await response.json()).error, /Lataa sivu uudelleen/);
  }
  assert.equal((await fetch(`${base}/api/items`)).status, 200);
  assert.deepEqual(store.list(), []);
});

test('a restart request is answered first and acted on after, and refused when nothing can restart the program', async () => {
  const restart = route => fetch(route, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  assert.equal((await restart(`${base}/api/restart`)).status, 404);

  let asked = 0;
  const other = createServer(store, { onRestart: () => asked++ }).listen(0, '127.0.0.1');
  await once(other, 'listening');
  try {
    const response = await restart(`http://127.0.0.1:${other.address().port}/api/restart`);
    assert.equal(response.status, 202);
    assert.deepEqual(await response.json(), { restarting: true });
    assert.equal(asked, 1);
  } finally {
    other.closeAllConnections();
    other.close();
    await once(other, 'close');
  }
});

test('requests addressed to another host name are refused', async () => {
  const { port } = server.address();
  const request = http.request({ host: '127.0.0.1', port, path: '/api/items', headers: { Host: 'evil.example' } }).end();
  const [response] = await once(request, 'response');
  response.resume();

  assert.equal(response.statusCode, 403);
});

/** Starts another server on the same store, hands its address to the callback and stops it afterwards. */
async function withServer(options, use) {
  const other = createServer(store, options).listen(0, '127.0.0.1');
  await once(other, 'listening');
  try {
    await use(`http://127.0.0.1:${other.address().port}`);
  } finally {
    other.closeAllConnections();
    other.close();
    await once(other, 'close');
  }
}

test('a running server keeps the user interface it started with when the files on disk change', async () => {
  await withServer({ directory: ui }, async address => {
    writeFileSync(path.join(ui, 'index.html'), 'uusi sivu');
    writeFileSync(path.join(ui, 'assets', 'new.js'), '// uusi');

    assert.equal(await (await fetch(`${address}/`)).text(), '<title>Retkivarusteet</title>');
    assert.equal((await fetch(`${address}/assets/new.js`)).status, 404);
  });
});

test('the built user interface is served with its content types and other files are not', async () => {
  const page = await send('GET', '/');
  assert.equal(page.status, 200);
  assert.match(page.headers.get('content-type'), /^text\/html/);
  assert.match(await page.text(), /<title>Retkivarusteet<\/title>/);

  for (const [route, contentType] of [['/assets/app.js', /^text\/javascript/], ['/assets/app.css', /^text\/css/]]) {
    const file = await send('GET', route);
    assert.equal(file.status, 200, route);
    assert.match(file.headers.get('content-type'), contentType, route);
  }
  for (const route of ['/index.html', '/package.json', '/..%2Fsrc%2Fstore.js', '/src/store.js', '/assets/..%2F..%2Fvarusteet.db']) {
    assert.equal((await send('GET', route)).status, 404, route);
  }
});

test('without a build the program still runs, and the front page tells how to make one', async () => {
  let reported = 0;
  await withServer({ directory: path.join(directory, 'ei-ole'), onNotBuilt: () => reported++ }, async address => {
    const page = await fetch(`${address}/`);
    assert.equal(page.status, 200);
    assert.match(await page.text(), /npm run build/);
    assert.equal((await fetch(`${address}/api/items`)).status, 200);
  });
  assert.equal(reported, 1);
});
