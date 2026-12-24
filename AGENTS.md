# Ohjeet tekoälyavustajalle

Retkivarusteet on omistajan henkilökohtainen ohjelma retkeilyvarusteiden kirjanpitoon: paikallinen
Node-palvelin, selainkäyttöliittymä ja SQLite-tietokanta. Rakenne, kentät, rajapinta ja käyttö ovat
tiedostossa [README.md](./README.md). Lue se ensin. Tässä tiedostossa on vain se, mitä siitä ja koodista
ei näe.

## Pysyvät päätökset

- **Ei npm-riippuvuuksia eikä käännösvaihetta.** Omistaja valitsi Noden keveyden takia. Käytä Noden omia
  moduuleja (`node:sqlite`, `node:http`, `node:test`). Ehdota riippuvuutta vain, jos ilman ei pärjätä,
  ja kysy ensin.
- **Tietokannan rakennetta muutetaan vain lisäämällä uusi alkio listaan `migrations`** tiedostossa
  [src/store.js](./src/store.js). Käytössä ollutta alkiota ei muuteta, koska omistajan kanta on jo ajanut
  sen. Rakennetta on tarkoitus laajentaa vähitellen, ja siksi JSON-tiedostosta siirryttiin SQLiteen.
- **Eheys kuuluu tietokannalle.** Uudet säännöt kirjoitetaan ensisijaisesti skeemaan (CHECK, viiteavaimet,
  ON DELETE CASCADE). Koodin tarkistukset ovat suomenkielisiä virheilmoituksia varten.
- **Tallennuskerros on vaihdettavissa.** Palvelin ja käyttöliittymä tuntevat vain `GearStore`n metodit ja
  rajapinnan kentät (camelCase). Sarakkeiden nimet (snake_case) eivät vuoda tiedoston `src/store.js`
  ulkopuolelle, paitsi vedokseen `src/dump.js`, jonka kuuluukin näyttää kanta sellaisenaan.
- **Kieli:** käyttöliittymä, virheilmoitukset, README ja komentorivityökalujen käyttöohjeet suomeksi.
  Koodi, koodin kommentit ja testien nimet englanniksi.

## Työtavat

- Dokumentaatio on osa jokaista muutosta. Päivitä README samassa tehtävässä, myös kohdat "Mitä on
  kokeiltu" ja "Ei kokeiltu". Kirjaa vain se, minkä varmistit. Komentorivityökalun käyttöohje on myös
  tiedoston alussa kommenttina (`src/main.js`, `src/dump.js`).
- Omistajan kuvaamat suunnitelmat ja myöhemmäksi jätetyt asiat kirjataan README:n kohtaan "Seuraavaksi".
  Se on avointen asioiden ainoa lista.
- Testit: `npm test`. Lisää testi uudelle käytökselle. Testit käyttävät väliaikaisia tiedostoja.
- Käyttöliittymän muutos kokeillaan selaimessa, ei pelkillä testeillä. Omistaja käyttää Firefoxia.
- Leveän näytön luettavuus ja muu ulkoasun uudistus tehdään omistajan kanssa yhdessä, ei omin päin.
- Vastaa suomeksi ja tiiviisti. Kirjoita vastaus kokonaan tehtävän viimeiseen viestiin: aiemmassa
  istunnossa omistaja ei nähnyt tekstiä, joka oli kirjoitettu ennen työkalukutsuja.

## Älä koske

- **Projektiin ei saa tulla mitään työhön liittyvää.** Tämä on omistajan henkilökohtainen harjoitus, joka
  säilytetään hänen yksityisellä GitHub-tilillään. Älä tuo tänne työpaikan koodia, nimiä, osoitteita,
  polkuja tai esimerkkidataa, äläkä vie tämän projektin tiedostoja muihin repoihin. Tarkista ennen
  commitia, että tekijänä on tämän repon oma `git config user.email` eikä koneen globaali oletus.
- **Oikea data on kansiossa `data/`.** Älä aja kokeiluja sitä vasten äläkä muokkaa sen tiedostoja. Vain
  lukeva `src/dump.js` on turvallinen. Kokeile väliaikaisella kopiolla ja eri portissa:
  `node src/main.js --data <väliaikainen kansio>\varusteet.db --port 5097 --no-browser`.
- **Omistajan ohjelma voi olla käynnissä portissa 5087.** Älä pysäytä sitä. Kerro omistajalle, kun
  muutos vaatii uudelleenkäynnistyksen.
- Uusi migraatio kokeillaan ensin kopiolla oikeasta kannasta. Käynnistyksen varmuuskopio
  `varusteet.db.bak` korvautuu jokaisella käynnistyksellä, joten se ei riitä turvaksi.
- Siivoa kokeilujen jäljet: väliaikaiset kansiot ja käynnistämäsi prosessit.

## Sudenkuopat

- Käynnissä oleva ohjelma lukee käyttöliittymän tiedostot (`public/`) levyltä joka pyynnöllä, mutta
  palvelinkoodi (`src/`) on ladattu käynnistyksessä. Jos muutat molempia, omistajan avoin sivu hajoaa
  uudelleenlatauksessa, kunnes ohjelma käynnistetään uudelleen. Näin kävi kerran.
- Windows PowerShell 5.1: `npm start -- --port 5088` ei välitä valitsimia ohjelmalle, ja `>` kirjoittaa
  UTF-16-tiedoston. Anna valitsimet `node src/main.js`:lle ja kirjoita tiedostot ohjelman omalla
  valitsimella.
- Käynnissä oleva ohjelma pitää kantatiedoston auki, joten esimerkiksi `Get-FileHash` ei voi lukea sitä.
  Muuttumattomuuden voi tarkistaa aikaleimasta ja koosta.
- `Documents` on pilveen synkronoituva kansio. Pidä projekti ja data poissa sieltä.
- Projekti on oma git-reponsa, ja kansio `data/` on `.gitignore`ssa: omistajan data ei kuulu
  versionhallintaan. Tee commit vain, kun omistaja pyytää.

## Tämän tiedoston ylläpito

Päivitä tämä tiedosto, kun päätös tai työtapa muuttuu tai löytyy uusi sudenkuoppa. Älä kopioi tänne
README:n sisältöä äläkä kirjaa istuntojen historiaa.
