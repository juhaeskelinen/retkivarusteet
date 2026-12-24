// Retkivarusteet: retkeilyvarusteiden kirjanpito selaimessa.
//
// Käyttö:
//   node src/main.js [--data <tiedosto>] [--port <portti>] [--no-browser]
//
//   --data <tiedosto>  SQLite-tietokanta. Oletus: data/varusteet.db projektin juuressa.
//   --port <portti>    Portti, jota palvelin kuuntelee osoitteessa 127.0.0.1. Oletus: 5087.
//   --no-browser       Älä avaa selainta käynnistyksessä.
//
// Käynnistyessään ohjelma kopioi tietokannan tiedostoon <tiedosto>.bak. Jos tietokannassa ei ole
// varusteita ja sen vieressä on ensimmäisen version JSON-tietokanta samalla nimellä (varusteet.json),
// ohjelma tuo sen varusteet ja nimeää tiedoston muotoon varusteet.json.imported.
//
// Ohjelma pysähtyy näppäimillä Ctrl+C.

import { spawn } from 'node:child_process';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { importLegacyJson } from './legacy.js';
import { createServer } from './server.js';
import { DataFileError, GearStore } from './store.js';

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

function openStore() {
  try {
    return new GearStore(options.data ?? path.join(import.meta.dirname, '..', 'data', 'varusteet.db'));
  } catch (error) {
    if (!(error instanceof DataFileError)) throw error;
    console.error(error.message);
    process.exit(1);
  }
}

const store = openStore();
const url = `http://localhost:${port}`;
const server = createServer(store);

server.on('error', error => {
  console.error(
    error.code === 'EADDRINUSE'
      ? `Portti ${port} on jo käytössä. Jos ohjelma on jo käynnissä, avaa ${url}`
      : `Käynnistys epäonnistui: ${error.message}`,
  );
  process.exitCode = 1;
});

// The copy and the import wait until the port is ours, so they never run beside another running instance.
server.listen(port, '127.0.0.1', () => {
  try {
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
  console.log(`Retkivarusteet: ${url}`);
  console.log(`Tietokanta:     ${store.file}`);
  console.log('Lopeta painamalla Ctrl+C.');
  if (!options['no-browser']) openBrowser(url);
});
