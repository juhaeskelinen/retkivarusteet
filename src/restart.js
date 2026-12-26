// Retkivarusteet: käynnissä olevan ohjelman uudelleenkäynnistys.
//
// Käyttö:
//   node src/restart.js [--port <portti>]
//
//   --port <portti>  Portti, jossa ohjelma on käynnissä. Oletus: 5087.
//
// Ohjelma sulkee tietokannan ja käynnistyy uudelleen levyllä olevasta versiosta. Jos uusi versio muuttaa
// tietokannan rakennetta, rakenne päivittyy tässä käynnistyksessä. Avoin selainsivu latautuu itse
// uudelleen, kun siihen palataan.
//
// Aja komento vasta, kun muutos on valmis ja testattu. Ohjelmaa ei käynnistetä uudelleen tiedostojen
// muuttuessa, jotta keskeneräinen muutos ei pääse oikeaan tietokantaan.

import { parseArgs } from 'node:util';

const usage = 'Käyttö: node src/restart.js [--port <portti>]';

/** The exit code with which the program asks the process that started it to start it again. */
export const restartExitCode = 75;

/** Asks the program on the port to restart. Resolves when it has agreed, and rejects with the reason otherwise. */
export async function requestRestart(port) {
  let response;
  try {
    response = await fetch(`http://127.0.0.1:${port}/api/restart`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
  } catch {
    throw new Error(`Portissa ${port} ei ole käynnissä ohjelmaa.`);
  }
  if (response.status === 404) {
    throw new Error(
      `Portissa ${port} oleva ohjelma ei osaa käynnistyä uudelleen. Se on vanhempaa versiota tai käynnistetty ` +
        'ilman tiedostoa src/main.js. Käynnistä se uudelleen käsin.',
    );
  }
  if (!response.ok) throw new Error(`Uudelleenkäynnistys epäonnistui: palvelin vastasi ${response.status}.`);
}

async function main() {
  let port;
  try {
    port = Number(parseArgs({ options: { port: { type: 'string' } } }).values.port ?? 5087);
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Portin pitää olla luku väliltä 1–65535.');
  } catch (error) {
    console.error(`${error.message}\n${usage}`);
    process.exit(2);
  }
  try {
    await requestRestart(port);
    console.log(`Ohjelma portissa ${port} käynnistyy uudelleen.`);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}

if (import.meta.main) await main();
