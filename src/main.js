// Retkivarusteet: retkeilyvarusteiden kirjanpito selaimessa.
//
// Käyttö:
//   node src/main.js [--data <tiedosto>] [--port <portti>] [--no-browser]
//
//   --data <tiedosto>  SQLite-tietokanta. Oletus: data/varusteet.db projektin juuressa.
//   --port <portti>    Portti, jota palvelin kuuntelee osoitteessa 127.0.0.1. Oletus: 5087.
//   --no-browser       Älä avaa selainta käynnistyksessä.
//
// Tietokanta avataan vasta, kun portti on saatu, joten ohjelma ei koske tietokantaan, jos toinen ohjelma
// on jo käynnissä samassa portissa. Avatessaan ohjelma:
//   - päivittää tietokannan rakenteen, jos se on vanhempaa versiota, ja tallentaa sitä ennen kopion
//     tiedostoon <tiedosto>.v<versio>.bak
//   - kopioi tietokannan tiedostoon <tiedosto>.bak
//   - tuo ensimmäisen version JSON-tietokannan (varusteet.json tietokannan vieressä), jos tietokannassa
//     ei ole varusteita, ja nimeää tiedoston muotoon varusteet.json.imported.
//
// Ohjelma käynnistyy uudelleen levyllä olevasta versiosta, kun sitä pyydetään komennolla
// node src/restart.js. Ohjelma pysähtyy näppäimillä Ctrl+C.

import { spawn } from 'node:child_process';
import path from 'node:path';
import { restartExitCode } from './restart.js';

const program = path.join(import.meta.dirname, 'serve.js');

/** Runs the program, and starts it again whenever it exits asking for that. */
function run(extraOptions = []) {
  // The fourth channel lets the program notice when this process is gone, so that it never runs on unattended.
  const child = spawn(process.execPath, [program, ...process.argv.slice(2), ...extraOptions], {
    stdio: ['inherit', 'inherit', 'inherit', 'ipc'],
  });
  child.on('exit', code => {
    // After the first start the page is already open in the browser.
    if (code === restartExitCode) run(['--no-browser']);
    else process.exitCode = code ?? 1;
  });
}

run();
