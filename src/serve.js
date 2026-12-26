// The program itself: one run of the server. It is started by main.js, where the usage is described, and
// main.js starts it again when it exits with restartExitCode.

import { spawn } from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { importLegacyJson } from './legacy.js';
import { restartExitCode } from './restart.js';
import { createRequestListener } from './server.js';
import { DataFileError, GearStore } from './store.js';

// When the process that started this one is gone, nothing could restart or stop the program any more.
if (process.channel) {
  process.on('disconnect', () => process.exit(0));
  process.channel.unref();
}

const usage = 'Käyttö: node src/main.js [--data <tiedosto>] [--port <portti>] [--no-browser]';

function fail(message) {
  console.error(message);
  process.exit(2);
}

function readOptions() {
  try {
    return parseArgs({
      options: {
        data: { type: 'string' },
        port: { type: 'string' },
        'no-browser': { type: 'boolean' },
      },
    }).values;
  } catch (error) {
    fail(`${error.message}\n${usage}`);
  }
}

function openBrowser(url) {
  const [command, args] =
    process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]]
    : process.platform === 'darwin' ? ['open', [url]]
    : ['xdg-open', [url]];
  spawn(command, args, { stdio: 'ignore', windowsHide: true }).on('error', () => {}).unref();
}

const options = readOptions();
const port = Number(options.port ?? 5087);
if (!Number.isInteger(port) || port < 1 || port > 65535) fail(`Portin pitää olla luku väliltä 1–65535.\n${usage}`);

const dataFile = options.data ?? path.join(import.meta.dirname, '..', 'data', 'varusteet.db');
const url = `http://localhost:${port}`;
const server = http.createServer();

server.on('error', error => {
  console.error(
    error.code === 'EADDRINUSE'
      ? `Portti ${port} on jo käytössä. Jos ohjelma on jo käynnissä, avaa ${url}`
      : `Käynnistys epäonnistui: ${error.message}`,
  );
  process.exitCode = 1;
});

// The database is opened only once the port is ours. Opening can upgrade its structure, and that must
// never happen beside an older instance that is still running on the same database.
server.listen(port, '127.0.0.1', () => {
  let store;
  try {
    store = new GearStore(dataFile);
    if (store.upgradedFrom !== null) {
      console.log(`Tietokannan rakenne päivitettiin versiosta ${store.upgradedFrom} versioon ${store.version}.`);
      console.log(`Tietokanta ennen päivitystä on tallessa nimellä ${store.file}.v${store.upgradedFrom}.bak`);
    }
    store.backup();
    const imported = importLegacyJson(store);
    if (imported) {
      console.log(`Tuotu ${imported.count} varustetta tiedostosta ${imported.from}`);
      console.log(`Vanha tiedosto on tallessa nimellä ${imported.keptAs}`);
    }
  } catch (error) {
    console.error(error instanceof DataFileError ? error.message : error);
    server.close();
    process.exitCode = 1;
    return;
  }
  // Only the process that started this one can start it again, so without it the request is refused.
  const restart = () => {
    console.log('Käynnistetään uudelleen…');
    store.close();
    process.exit(restartExitCode);
  };
  const listener = createRequestListener(store, {
    onRestart: process.channel ? restart : null,
    onNotBuilt: () => console.log('Käyttöliittymää ei ole käännetty. Aja: npm install ja npm run build'),
  });
  server.on('request', listener);
  console.log(`Retkivarusteet: ${url}`);
  console.log(`Tietokanta:     ${store.file}`);
  console.log('Lopeta painamalla Ctrl+C.');
  if (!options['no-browser']) openBrowser(url);
});
