# Ohjeet tekoälyavustajalle

Retkivarusteet on omistajan henkilökohtainen ohjelma retkeilyvarusteiden kirjanpitoon: paikallinen
Node-palvelin, selainkäyttöliittymä ja SQLite-tietokanta. Rakenne, kentät, rajapinta ja käyttö ovat
tiedostossa [README.md](./README.md). Lue se ensin. Tässä tiedostossa on vain se, mitä siitä ja koodista
ei näe.

## Pysyvät päätökset

- **Palvelin pysyy ilman npm-riippuvuuksia; käyttöliittymä on React + Fluent UI React 9 + Vite.** Omistaja
  valitsi Noden keveyden takia, joten palvelimessa (`src/`) käytetään vain Noden omia moduuleja
  (`node:sqlite`, `node:http`, `node:test`). Käyttöliittymäkirjaston omistaja päätti 26.12.2026, koska hän
  on käyttänyt samaa yhdistelmää ennenkin ja haluaa oppia lisää tästä yhdestä tavasta. Tee käyttöliittymä
  siis Fluentin komponenteilla ja sen dokumentoimilla tavoilla, älä omilla korvikkeilla. npm-paketteja
  lisätään vain käyttöliittymälle ja vain tarpeeseen; palvelimen koodi ei tuo niitä.
- **Käyttöliittymän logiikka pidetään erillään Reactista** tiedostossa [ui/src/model.ts](./ui/src/model.ts),
  jotta sitä voi testata Noden testiajurilla ilman selainta ja ilman testikirjastoja. Node ajaa
  TypeScriptin poistamalla tyypit: tuonneissa on pääte `.ts`, eikä koodissa käytetä `enum`ia tai muuta,
  mitä ei voi poistaa. Tämä ja muut siirrossa tehdyt valinnat ovat README:n kohdassa "Käyttöliittymän
  siirrossa tehdyt valinnat"; omistaja ei ole vielä ottanut niihin kantaa.
- **Tietokannan rakennetta muutetaan vain lisäämällä uusi alkio listaan `migrations`** tiedostossa
  [src/store.js](./src/store.js). Käytössä ollutta alkiota ei muuteta, koska omistajan kanta on jo ajanut
  sen. Rakennetta on tarkoitus laajentaa vähitellen, ja siksi JSON-tiedostosta siirryttiin SQLiteen.
  Päivityksen testi rakentaa vanhan version kannan testiin kopioidusta rakenteesta
  (`versionOneSchema` tiedostossa `test/store.test.js`); lisää uudelle versiolle vastaava testi.
- **Kuvat ovat tietokannassa, eivät tiedostoina.** Näin kanta on yksi tiedosto ja kuvat poistuvat varusteen
  mukana. Selain pienentää kuvan ennen tallennusta, jotta kanta ja sen kopiot eivät paisu. Varustelista
  ei lue kuvien sisältöä, vain tunnisteet ja kuvatekstit.
- **Eheys kuuluu tietokannalle.** Uudet säännöt kirjoitetaan ensisijaisesti skeemaan (CHECK, viiteavaimet,
  ON DELETE CASCADE). Koodin tarkistukset ovat suomenkielisiä virheilmoituksia varten.
- **Tallennuskerros on vaihdettavissa.** Palvelin ja käyttöliittymä tuntevat vain `GearStore`n metodit ja
  rajapinnan kentät (camelCase). Sarakkeiden nimet (snake_case) eivät vuoda tiedoston `src/store.js`
  ulkopuolelle, paitsi vedokseen `src/dump.js`, jonka kuuluukin näyttää kanta sellaisenaan.
- **Kieli:** käyttöliittymä, virheilmoitukset, README ja komentorivityökalujen käyttöohjeet suomeksi.
  Koodi, koodin kommentit ja testien nimet englanniksi.
- **Lomakkeessa Enter tallentaa.** Omistaja varasi 26.12.2026 Enterin koko lomakkeen hyväksymiseen, joten
  mikään kenttä ei käytä sitä omaan tarkoitukseensa. Kategoria lisätään pilkulla tai painikkeesta.
- **Retkilista ja varastolista ovat sama lista.** Omistajan linjaus 26.12.2026: varastolistassa on kaikki
  ja retkelle lähtee osa. Tee listaan tulevat ominaisuudet niin, että ne toimivat molemmissa.
- **"Mikä tahansa tarppi käy" kuvataan abstraktilla varusteella, ei sidonnalla.** Omistajan linjaus
  26.12.2026: abstrakti varuste erottuu listassa ulkoasulla ja saa retkilistassa valintaruudun, eikä
  ohjelma tarkista, mikä oikea varuste sen täyttää. Älä rakenna tyyppihierarkiaa tai vaatimusten
  tarkistusta. Abstraktit varusteet lasketaan pakkauslistan painoon, ei varaston yhteenvetoon. Varaston
  puoli on tehty; retkilistan osuus on README:n kohdassa "Abstrakti varuste retkilistassa".

## Työtavat

- Dokumentaatio on osa jokaista muutosta. Päivitä README samassa tehtävässä, myös kohdat "Mitä on
  kokeiltu" ja "Ei kokeiltu". Kirjaa vain se, minkä varmistit. Komentorivityökalun käyttöohje on myös
  tiedoston alussa kommenttina (`src/main.js`, `src/dump.js`).
- Omistajan kuvaamat suunnitelmat ja myöhemmäksi jätetyt asiat kirjataan README:n kohtaan "Seuraavaksi".
  Se on avointen asioiden ainoa lista.
- Testit: `npm test`. Lisää testi uudelle käytökselle. Testit käyttävät väliaikaisia tiedostoja eivätkä
  tarvitse käännettyä käyttöliittymää. Käyttöliittymän muutoksen jälkeen aja myös `npm run typecheck`.
- Käyttöliittymän muutos kokeillaan selaimessa, ei pelkillä testeillä. Omistaja käyttää Firefoxia ja Edgeä.
  Kokeilupalvelin tarjoilee käännöstä, joten aja `npm run build` ja käynnistä kokeilupalvelin uudelleen
  ennen kuin katsot muutosta.
- Leveän näytön luettavuus ja muu ulkoasun uudistus tehdään omistajan kanssa yhdessä, ei omin päin.
- Vastaa suomeksi ja tiiviisti. Kirjoita vastaus kokonaan tehtävän viimeiseen viestiin: aiemmassa
  istunnossa omistaja ei nähnyt tekstiä, joka oli kirjoitettu ennen työkalukutsuja.

## Tilit ja GitHub

Projekti on harjoitus työssä tarvittavia tietokantataitoja varten: täällä saa kokeilla ja erehtyä ilman,
että oikeat sovellukset tai julkaisut kärsivät. Siksi työ ja tämä repo pidetään erillään näin:

- **Paikallinen kehitys tehdään omistajan työtunnuksilla:** koneen, editorin ja avustajan kirjautumiset
  ovat työtilin. Se on tarkoituksellista. Älä yritä vaihtaa niitä.
- **Repoon päätyvä tieto on yksityistä.** Commitin tekijänä on tämän repon oma `git config user.email`,
  omistajan yksityinen osoite, eikä koneen globaali oletus. Tarkista se ennen jokaista commitia.
- **GitHubiin työnnetään vain omistajan yksityiselle tilille ja vain omistajan pyynnöstä.** Tarkista ennen
  jokaista pushia:
  1. `git remote -v`: osoittaako etärepo omistajan yksityisen tilin repoon?
  2. `git credential-manager github list`: millä GitHub-tilillä git on kirjautunut?
  3. Näytä molemmat omistajalle ja pyydä vahvistus, että tili on yksityinen. Jos vahvistusta ei tule tai
     tili on työtili, älä työnnä.
- Älä kirjaudu GitHubiin sisään tai ulos omistajan puolesta. Pyydä omistajaa tekemään se.

## Älä koske

- **Projektiin ei saa tulla mitään työhön liittyvää.** Älä tuo tänne työpaikan koodia, nimiä, osoitteita,
  polkuja tai esimerkkidataa, äläkä vie tämän projektin tiedostoja muihin repoihin.
- **Oikea data on kansiossa `data/`.** Älä aja kokeiluja sitä vasten äläkä muokkaa sen tiedostoja. Vain
  lukeva `src/dump.js` on turvallinen. Kokeile väliaikaisella kopiolla ja eri portissa:
  `node src/main.js --data <väliaikainen kansio>\varusteet.db --port 5097 --no-browser`.
- **Omistajan ohjelma voi olla käynnissä portissa 5087.** Älä tapa sen prosessia. Kun muutos on valmis,
  testattu kopiolla ja dokumentoitu, ota se käyttöön komennolla `npm run apply`, joka kääntää
  käyttöliittymän ja käynnistää ohjelman uudelleen (`node src/restart.js`), ja kerro siitä omistajalle.
  Älä tee sitä kesken työn: uudelleenkäynnistys ottaa käyttöön levyllä olevan version ja ajaa uudet
  migraatiot oikeaan kantaan. **`node src/restart.js` ei ole tilakysely:** ilman valitsinta `--port` se
  käynnistää aina omistajan ohjelman uudelleen. Ohjelman tilan näkee pyynnöllä `GET /api/items`. Jos
  komento kertoo, ettei ohjelma osaa käynnistyä uudelleen, se on käynnistetty ennen tätä ominaisuutta, ja
  omistajan pitää käynnistää se kerran käsin.
- Uusi migraatio kokeillaan ensin kopiolla oikeasta kannasta. Kopio otetaan avaamalla kanta vain lukua
  varten ja ajamalla `VACUUM INTO '<kopio>'`; tiedoston kopiointi voi epäonnistua, kun ohjelma on käynnissä.
  Ohjelma tallentaa itse kopion ennen päivitystä (`varusteet.db.v<versio>.bak`), mutta käynnistyksen
  varmuuskopio `varusteet.db.bak` korvautuu jokaisella käynnistyksellä.
- Siivoa kokeilujen jäljet: väliaikaiset kansiot ja käynnistämäsi prosessit.

## Sudenkuopat

- Ohjelma lukee sekä palvelinkoodin (`src/`) että käännetyn käyttöliittymän (`dist/`) käynnistyessään,
  joten käynnissä oleva ohjelma ei näe levyn muutoksia. Käyttöliittymän lähdekoodin (`ui/`) muutos näkyy
  vasta käännöksen ja uudelleenkäynnistyksen jälkeen. Ennen tätä käyttöliittymä luettiin levyltä joka
  pyynnöllä, ja omistajan avoin sivu hajosi kahdesti, kun vanha palvelin tarjoili uutta käyttöliittymää.
- `npm run dev` välittää rajapintapyynnöt oletuksena omistajan ohjelmalle porttiin 5087 eli oikeaan
  kantaan. Aseta kokeiluissa `RETKIVARUSTEET_API` osoittamaan kokeilupalvelimeesi.
- Fluentin dialogit: kun dialogi oli sivun ainoa Fluentin kohdistuksenhallintaa (Tabster) käyttävä osa ja
  se poistettiin sivulta, juurielementtiin jäi `aria-hidden="true"` ja koko sivu jäi ruudunlukijoilta
  piiloon. `useRestoreFocusTarget` tiedostossa `ui/src/App.tsx` pitää hallinnan elossa; älä poista sitä.
  Tarkista dialogin sulkemisen jälkeen, ettei elementillä `#root` ole `aria-hidden`-attribuuttia. Se
  poistuu noin neljännessekunnin viiveellä, mikä hämää myös selaintestejä, jotka hakevat elementtejä roolin
  mukaan heti sulkemisen jälkeen.
- Painike, jolla on kohdistus, ei saa muuttua `disabled`-tilaan: kohdistus katoaa eikä palaa listaan
  dialogin sulkeuduttua. Käytä Fluentin `disabledFocusable`-ominaisuutta.
- Ohjelmaa ei käynnistetä uudelleen tiedostojen muuttuessa (ei `node --watch`), koska silloin
  keskeneräinen migraatio ajettaisiin oikeaan kantaan ensimmäisestä tallennuksesta.
- Selainsivu lähettää muutospyynnöissä otsakkeen `X-Instance`. Kun kokeilet rajapintaa käsin, lue arvo
  ensin vastauksesta `GET /api/items`; muuten muutos hylätään vastauksella `409`.
- Windows PowerShell 5.1: `npm start -- --port 5088` ei välitä valitsimia ohjelmalle, ja `>` kirjoittaa
  UTF-16-tiedoston. Anna valitsimet `node src/main.js`:lle ja kirjoita tiedostot ohjelman omalla
  valitsimella.
- Käynnissä oleva ohjelma pitää kantatiedoston auki, joten esimerkiksi `Get-FileHash` ei voi lukea sitä.
  Muuttumattomuuden voi tarkistaa aikaleimasta ja koosta.
- `Documents` on pilveen synkronoituva kansio. Pidä projekti ja data poissa sieltä.
- Projekti on oma git-reponsa. Kansiot `data/`, `node_modules/` ja `dist/` ovat `.gitignore`ssa: omistajan
  data ei kuulu versionhallintaan, ja kaksi muuta syntyvät komennoilla. `package-lock.json` kuuluu
  versionhallintaan. Tee commit vain, kun omistaja pyytää.
- Windows PowerShell 5.1 tulkitsee `@`-alkuisen paketin nimen väärin: kirjoita se lainausmerkkeihin,
  esimerkiksi `npm install '@fluentui/react-components'`.

## Tämän tiedoston ylläpito

Päivitä tämä tiedosto, kun päätös tai työtapa muuttuu tai löytyy uusi sudenkuoppa. Älä kopioi tänne
README:n sisältöä äläkä kirjaa istuntojen historiaa.
