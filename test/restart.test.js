import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import net from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { requestRestart } from '../src/restart.js';

const main = path.join(import.meta.dirname, '..', 'src', 'main.js');

async function freePort() {
  const server = net.createServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();
  server.close();
  await once(server, 'close');
  return port;
}

/** Tries until the check returns something truthy; a check that throws counts as not yet. */
async function waitFor(check, what) {
  for (let attempt = 0; attempt < 100; attempt++) {
    const result = await check().catch(() => null);
    if (result) return result;
    await delay(100);
  }
  throw new Error(`Timed out waiting for ${what}.`);
}

test('the program restarts on request with its data, and stops when the process that started it is gone', async () => {
  const directory = mkdtempSync(path.join(tmpdir(), 'retkivarusteet-'));
  const port = await freePort();
  const items = `http://127.0.0.1:${port}/api/items`;
  const state = () => fetch(items).then(response => response.json());
  const program = spawn(
    process.execPath,
    [main, '--data', path.join(directory, 'varusteet.db'), '--port', String(port), '--no-browser'],
    { stdio: ['ignore', 'pipe', 'pipe'] },
  );
  let output = '';
  program.stdout.on('data', chunk => (output += chunk));
  program.stderr.on('data', chunk => (output += chunk));

  try {
    const first = await waitFor(state, 'the program to start');
    await fetch(items, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Instance': first.instance },
      body: JSON.stringify({ name: 'Teltta' }),
    });

    await requestRestart(port);

    const second = await waitFor(async () => {
      const now = await state();
      return now.instance !== first.instance && now;
    }, 'the program to restart');
    assert.deepEqual(second.items.map(item => item.name), ['Teltta']);
    assert.match(output, /Käynnistetään uudelleen/);
  } finally {
    program.kill();
    // The server must follow the process that started it, or it would keep the port and the database.
    await waitFor(() => fetch(items).then(() => false, () => true), 'the program to stop');
    rmSync(directory, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 });
  }
});

test('asking for a restart where no program is running fails with the reason', async () => {
  const port = await freePort();

  await assert.rejects(requestRestart(port), new RegExp(`Portissa ${port} ei ole käynnissä ohjelmaa`));
});
