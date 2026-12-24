import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { createServer } from '../src/server.js';
import { GearStore } from '../src/store.js';

let directory;
let store;
let server;
let base;

beforeEach(async () => {
  directory = mkdtempSync(path.join(tmpdir(), 'retkivarusteet-'));
  store = new GearStore(path.join(directory, 'varusteet.db'));
  server = createServer(store).listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = `http://127.0.0.1:${server.address().port}`;
});

afterEach(async () => {
  server.closeAllConnections();
  server.close();
  await once(server, 'close');
  store.close();
  rmSync(directory, { recursive: true, force: true });
});

function send(method, route, body) {
  return fetch(base + route, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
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

test('an invalid item is answered with 400 and the reason', async () => {
  const response = await send('POST', '/api/items', { name: '' });

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'Nimi on pakollinen.' });
});

test('a body that is not sent as JSON is refused', async () => {
  const response = await fetch(`${base}/api/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify({ name: 'Teltta' }),
  });

  assert.equal(response.status, 415);
  assert.deepEqual(store.list(), []);
});

test('requests addressed to another host name are refused', async () => {
  const { port } = server.address();
  const request = http.request({ host: '127.0.0.1', port, path: '/api/items', headers: { Host: 'evil.example' } }).end();
  const [response] = await once(request, 'response');
  response.resume();

  assert.equal(response.statusCode, 403);
});

test('the user interface is served and other files are not', async () => {
  const page = await send('GET', '/');
  assert.equal(page.status, 200);
  assert.match(page.headers.get('content-type'), /^text\/html/);
  assert.match(await page.text(), /<title>Retkivarusteet<\/title>/);

  for (const route of ['/app.js', '/style.css']) {
    assert.equal((await send('GET', route)).status, 200, route);
  }
  for (const route of ['/package.json', '/..%2Fsrc%2Fstore.js', '/src/store.js']) {
    assert.equal((await send('GET', route)).status, 404, route);
  }
});
