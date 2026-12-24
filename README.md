# Retkivarusteet

Pieni ohjelma retkeilyvarusteiden kirjanpitoon. Ohjelma käynnistää koneelle paikallisen palvelimen ja avaa
käyttöliittymän selaimeen. Varusteet tallentuvat yhteen SQLite-tietokantatiedostoon.

Ohjelma tarvitsee vain Noden version 24.15 tai uudemman. Siinä ei ole npm-riippuvuuksia eikä
käännösvaihetta: SQLite on Noden sisäänrakennettu moduuli `node:sqlite`.

## Käynnistys

Kaksoisnapsauta [Kaynnista.cmd](./Kaynnista.cmd) tai aja projektin juuressa:

```
npm start
```

Ohjelma tulostaa osoitteensa ja tietokantatiedoston polun ja avaa oletusselaimeen sivun
`http://localhost:5087`. Ohjelma pysähtyy näppäimillä Ctrl+C tai sulkemalla komentoikkunan. Selaimen
välilehden sulkeminen ei pysäytä sitä.

Ohjelmatiedostojen muutokset tulevat voimaan vasta, kun ohjelma käynnistetään uudelleen. Käynnissä oleva
ohjelma tarjoilee kuitenkin käyttöliittymän tiedostot levyltä, joten päivityksen jälkeen vanha käynnissä
oleva ohjelma ja uusi käyttöliittymä eivät sovi yhteen ennen uudelleenkäynnistystä.

Valitsimet annetaan `Kaynnista.cmd`:lle tai `node src/main.js`:lle, esimerkiksi
`node src/main.js --port 5088`. `npm start`:n kautta niitä ei kannata antaa: PowerShellissa
`npm start -- --port 5088` ei välitä valitsimia ohjelmalle, vaikka cmd:ssä se toimii.

| Valitsin | Merkitys | Oletus |
|---|---|---|
| `--data <tiedosto>` | SQLite-tietokannan polku | `data/varusteet.db` projektin juuressa |
| `--port <portti>` | Portti, jota palvelin kuuntelee | `5087` |
| `--no-browser` | Älä avaa selainta käynnistyksessä | selain avataan |

## Käyttö

- **Lisää varuste** avaa lomakkeen. Vain nimi on pakollinen.
- Lomakkeen **Tallenna** tallentaa ja sulkee lomakkeen. **Tallenna ja lisää seuraava** tallentaa ja jättää
  lomakkeen auki seuraavaa varustetta varten: kentät tyhjenevät, mutta kategoria ja kokonaisuus, jonka osa
  varuste on, säilyvät, ja lomake näyttää, mikä varuste tallennettiin. Näppäimet Ctrl+Enter tekevät saman.
  Painike näkyy vain uutta varustetta lisättäessä.
- Jokaisen rivin lopussa on kolme painiketta: `+` lisää varusteelle osan, `✎` avaa varusteen muokattavaksi
  ja `✕` poistaa sen. Poisto kysyy vahvistuksen.
- Hakukenttä hakee nimestä, kategoriasta, merkistä, säilytyspaikasta ja huomautuksista. Useampi sana
  rajaa hakua: kaikkien sanojen pitää löytyä.
- Kategoriavalikko rajaa listan yhteen kategoriaan.
- Sarakeotsikon napsautus lajittelee sarakkeen mukaan, toinen napsautus kääntää järjestyksen. Tyhjät arvot
  jäävät aina loppuun.
- Alareunan yhteenveto kertoo näkyvien varusteiden lukumäärän, kappalemäärän, yhteispainon ja arvon.

### Osat ja yhdessä käytettävät varusteet

Varusteiden välillä on kaksi suhdetta:

- **Osa** kulkee aina kokonaisuutensa mukana, esimerkiksi ulkoteltta, sisäteltta ja salko ovat
  kaminateltan osia. Osa on oma varusteensa, jolla on omat tietonsa, ja osalla voi olla omia osia.
- **Yhdessä käytettävä** on erillinen varuste, jonka voi jättää pois tai vaihtaa, esimerkiksi kamina
  kaminateltan kanssa. Suhde on molemminpuolinen.

Näin ne toimivat:

- Rivin `+` avaa lomakkeen, jossa uusi varuste on valmiiksi kyseisen varusteen osa. Lomakkeen valinta
  **Osa varusteesta** siirtää varusteen toisen osaksi tai irrottaa sen.
- Lomakkeen kohdassa **Käytetään yhdessä** varusteita lisätään valikosta ja poistetaan merkin `×`:stä.
  Linkki näkyy listassa molempien varusteiden nimen alla.
- Osat näkyvät listassa sisennettyinä kokonaisuutensa alla. Lajittelu järjestää kunkin tason erikseen.
- Haku ja kategoriarajaus näyttävät osuman lisäksi sen osat ja kokonaisuudet, joihin se kuuluu.
- Kokonaisuuden **Paino yht.** on sen oma paino ja osien painot yhteensä, ja se näkyy lihavoituna. Paino
  kirjataan siis joko kokonaisuudelle tai osille, ei molemmille, koska yhteenveto laskee jokaisen rivin
  painon kerran.
- Yhteenvedon "paino puuttuu" laskee varusteet, joilla ei ole painoa eikä osia ja joiden kokonaisuudellekaan
  ei ole kirjattu painoa.
- Kokonaisuuden poisto poistaa myös sen osat. Vahvistus kertoo, montako osaa poistuu.

## Kentät

| Kenttä lomakkeessa | Rajapinnassa | Tietokannassa | Arvo |
|---|---|---|---|
| Nimi | `name` | `items.name` | teksti, pakollinen |
| Kategoria | `category` | `items.category` | teksti |
| Merkki / malli | `brand` | `items.brand` | teksti |
| Paino, g/kpl | `weightGrams` | `items.weight_grams` | kokonaisluku ≥ 0 tai tyhjä |
| Määrä, kpl | `quantity` | `items.quantity` | kokonaisluku ≥ 0, oletus 1 |
| Säilytyspaikka | `location` | `items.location` | teksti |
| Hankittu | `purchased` | `items.purchased` | päivä muodossa `VVVV-KK-PP` tai tyhjä |
| Hinta, €/kpl | `price` | `items.price` | luku ≥ 0 tai tyhjä, pyöristetään sentteihin |
| Huomautukset | `notes` | `items.notes` | teksti |
| Osa varusteesta | `partOf` | `items.part_of` | kokonaisuuden `id` tai tyhjä |
| Käytetään yhdessä | `usedWith` | taulu `links` | lista varusteiden `id`:itä |

Lisäksi jokaisella varusteella on `id`, jonka tietokanta antaa.

## Tietokanta

Tietokanta on yksi SQLite-tiedosto, oletuksena `data/varusteet.db`. Ohjelma luo sen ensimmäisellä
käynnistyksellä. Tiedoston voi avata esimerkiksi DB Browser for SQLite -ohjelmalla.

Tauluja on kaksi:

- `items`: yksi rivi varustetta kohti. `part_of` viittaa kokonaisuuteen, jonka osa varuste on.
- `links`: yksi rivi jokaista yhdessä käytettävien varusteiden paria kohti. `item_id` on parin pienempi
  `id` ja `other_id` suurempi.

Tietokanta valvoo eheyttä itse, myös toisessa ohjelmassa tehdyissä muutoksissa:

- Nimi ei voi olla tyhjä, paino, määrä ja hinta eivät voi olla negatiivisia ja hankintapäivän pitää olla
  oikea päivä.
- `part_of` ja `links` voivat viitata vain olemassa oleviin varusteisiin, eikä varuste voi olla itsensä osa.
- Kun varuste poistetaan, tietokanta poistaa sen osat ja linkit.

Yhtä asiaa tietokanta ei pysty estämään: osien kehää, jossa varuste on toisessa ohjelmassa merkitty oman
osansa osaksi. Ohjelma huomaa kehän ja näyttää virheen, joka nimeää kehässä olevat varusteet.

Muuta käytännöstä:

- Tietokantaa voi muokata toisessa ohjelmassa ohjelman ollessa käynnissä. Muutokset näkyvät, kun sivun
  lataa uudelleen. Jos toisessa ohjelmassa on tallentamattomia muutoksia, tämän ohjelman tallennus
  odottaa kaksi sekuntia ja ilmoittaa sitten, että tietokanta on varattu. Lukeminen toimii silloinkin.
- Ohjelma kopioi tietokannan jokaisella käynnistyksellä tiedostoon `varusteet.db.bak`. Kopiossa on tilanne
  ennen käynnistystä. Tilanteen saa takaisin pysäyttämällä ohjelman ja kopioimalla `varusteet.db.bak`:n
  tiedoston `varusteet.db` päälle.
- Jos tiedosto ei ole SQLite-tietokanta tai se on tehty ohjelman uudemmalla versiolla, ohjelma kertoo sen
  käynnistyessään eikä käynnisty. Tiedostoon se ei silloin koske.
- Kansio `data/` on `.gitignore`ssa, joten tietokanta ei ole versionhallinnassa. Tekstimuotoisen
  tilannekuvan saa vedoksella, ks. alla.

### Rakenteen laajentaminen

Tietokannan rakenne on kirjattu tiedoston [src/store.js](./src/store.js) listaan `migrations`. Jokainen
listan alkio on SQL-skripti, joka vie tietokannan yhden version eteenpäin, ja tietokanta muistaa
versionsa (`PRAGMA user_version`). Rakennetta laajennetaan lisäämällä listan loppuun uusi alkio,
esimerkiksi `ALTER TABLE items ADD COLUMN …` tai `CREATE TABLE …`. Ohjelma ajaa puuttuvat alkiot
käynnistyessään, jokaisen omassa transaktiossaan. Jo käytössä ollutta alkiota ei saa muuttaa.

### Vedos JSON-muodossa

Tietokannan sisällön saa tekstiksi komennolla:

```
node src/dump.js --out vedos.json
```

| Valitsin | Merkitys | Oletus |
|---|---|---|
| `--data <tiedosto>` | SQLite-tietokannan polku | `data/varusteet.db` projektin juuressa |
| `--out <tiedosto>` | tiedosto, johon vedos kirjoitetaan UTF-8-muodossa | vedos tulostetaan |

Vedos on muotoa `{ "schemaVersion": 1, "tables": { "items": [ … ], "links": [ … ] } }`. Siinä ovat
tietokannan kaikki taulut riveineen ja sarakkeet tietokannan nimillä, joten uudet taulut ja sarakkeet
tulevat mukaan ilman muutoksia skriptiin. Rivit ovat pääavaimen mukaisessa järjestyksessä, joten kahta
vedosta voi verrata rivi riviltä.

Skripti avaa tietokannan vain lukemista varten, ja vedoksen voi ottaa ohjelman ollessa käynnissä.
Tiedostoon kannattaa kirjoittaa valitsimella `--out`: Windows PowerShell 5.1:n uudelleenohjaus `>` tekee
tiedostosta UTF-16-muotoisen, mitä useimmat JSON-työkalut eivät lue.

Vedos on tarkoitettu luettavaksi ja vertailtavaksi. Sitä ei voi tuoda takaisin tietokantaan.

### Ensimmäisen version JSON-tietokanta

Ohjelman ensimmäinen versio tallensi varusteet tiedostoon `data/varusteet.json`. Jos SQLite-tietokannassa
ei ole yhtään varustetta ja sen vieressä on samanniminen `.json`-tiedosto, ohjelma tuo sen varusteet
käynnistyessään, `id`:t säilyttäen, ja nimeää tiedoston muotoon `varusteet.json.imported`. Tuonti tehdään
vasta, kun ohjelma on saanut porttinsa, eli ei koskaan vanhan käynnissä olevan ohjelman rinnalla. Jos
tiedostoa ei voi tuoda, ohjelma kertoo syyn eikä käynnisty, ja tiedosto jää paikalleen.

### Miksi SQLite

Ensimmäinen versio käytti JSON-tiedostoa, koska tauluja oli yksi. Kun mukaan tulivat osat ja yhdessä
käytettävät varusteet ja rakennetta on tarkoitus laajentaa vähitellen, SQLite sopii paremmin:

- viittausten eheys ja osien poisto kokonaisuuden mukana ovat tietokannan ominaisuuksia eivätkä ohjelman
  koodia
- rakenteen muutokset tehdään versio kerrallaan
- muutos tallentuu kokonaan tai ei ollenkaan.

Vastineeksi tiedostoa ei voi enää lukea eikä muokata tekstieditorilla, eivätkä muutokset näy gitissä
rivi riviltä. Noden dokumentaation mukaan `node:sqlite` on versiosta 24.15 alkaen julkaisuehdokas
(stability 1.2), ei vielä vakaaksi merkitty.

## HTTP-rajapinta

Käyttöliittymä käyttää näitä osoitteita. Pyyntöjen ja vastausten sisältö on JSONia, ja virhevastaus on
muotoa `{ "error": "selitys" }`.

| Pyyntö | Toiminto | Vastaus |
|---|---|---|
| `GET /api/items` | kaikki varusteet | `200` `{ "dataFile": "…", "items": [ … ] }` |
| `POST /api/items` | lisää varusteen | `201` ja lisätty varuste |
| `PUT /api/items/{id}` | korvaa varusteen tiedot | `200` ja varuste, `404` jos id:tä ei ole |
| `DELETE /api/items/{id}` | poistaa varusteen ja sen osat | `204`, `404` jos id:tä ei ole |

Virheellinen varuste saa vastauksen `400`. Virheellinen on myös varuste, jonka `partOf` tai `usedWith`
viittaa olemattomaan varusteeseen tai siihen itseensä tai tekisi osista kehän. Varattu tietokanta ja
toisessa ohjelmassa tehty osien kehä saavat vastauksen `500`.

Vastauksissa `usedWith` luettelee linkit molemmilla varusteilla. Lisäyksessä ja muokkauksessa `usedWith`
on varusteen kaikkien linkkien lista: listasta puuttuva linkki poistuu myös toiselta varusteelta.

Palvelin kuuntelee vain osoitetta `127.0.0.1`, joten siihen ei pääse muilta koneilta. Se hylkää pyynnöt,
joiden `Host`-otsake ei ole `localhost`, `127.0.0.1` tai `[::1]`, sekä lisäys- ja muokkauspyynnöt, joiden
sisältötyyppi ei ole `application/json`. Selain kysyy palvelimelta luvan, ennen kuin se päästää toisen
verkkosivun lähettämään JSONia tai poistopyynnön, eikä palvelin anna lupaa. Näin muut verkkosivut eivät voi
muuttaa tietoja selaimen kautta. Kirjautumista ei ole: jokainen, joka käyttää tätä konetta ohjelman ollessa
käynnissä, pääsee tietoihin.

## Rakenne

```
Kaynnista.cmd        käynnistys kaksoisnapsautuksella
AGENTS.md            ohjeet tekoälyavustajalle: päätökset, työtavat ja sudenkuopat
package.json         npm start ja npm test
src/main.js          komentorivi: valitsimet, palvelimen käynnistys, varmuuskopio, selaimen avaus
src/server.js        HTTP-palvelin: rajapinta ja käyttöliittymän tiedostot
src/store.js         tietokanta: rakenne ja sen versiot, tarkistukset, luku ja tallennus
src/legacy.js        ensimmäisen version JSON-tietokannan tuonti
src/dump.js          komentorivi: tietokannan vedos JSON-muodossa
public/              käyttöliittymä: index.html, app.js, style.css
test/                testit
data/varusteet.db    tietokanta, syntyy ensimmäisellä käynnistyksellä
```

## Testit

```
npm test
```

Testit käyttävät Noden omaa testiajuria ja väliaikaisia tiedostoja. Ne eivät koske oikeaan tietokantaan.

## Mitä on kokeiltu

Kokeiltu Windowsissa Node 24.19.0:lla SQLite-tietokannan kanssa:

- `npm test`: tietokantakerros, tietokannan omat eheyssäännöt, JSON-tuonti, JSON-vedos ja HTTP-rajapinta.
- JSON-vedos oikeasta tietokannasta ohjelman ollessa käynnissä: `--out` kirjoitti UTF-8-tiedoston, jossa
  ääkköset olivat oikein, ja tietokantatiedosto jäi ennalleen. Windows PowerShell 5.1:n `>` tuotti
  UTF-16-tiedoston.
- JSON-tuonti ohjelmaa ajamalla, kopiolla oikeasta ensimmäisen version tiedostosta: varusteet tulivat
  tietokantaan, tiedosto nimettiin uudelleen, toinen käynnistys ei tuonut mitään ja varmuuskopio syntyi.
- Käynnistys, kun portti on toisen ohjelman käytössä: ohjelma ilmoitti asiasta eikä tuonut mitään.
- Käynnistys, kun `--data` osoittaa tiedostoon, joka ei ole tietokanta, ja kun JSON-tiedostoa ei voi tuoda:
  ohjelma kertoi syyn eikä käynnistynyt, ja tiedostot jäivät ennalleen.
- Varattu tietokanta toisella yhteydellä jäljiteltynä: luku onnistui, tallennus hylättiin kahden sekunnin
  jälkeen ja onnistui, kun toinen yhteys oli tallentanut.
- Käyttöliittymä Chromium-pohjaisessa selaimessa: lista osineen kolmella tasolla, lisäys, osan lisäys,
  **Tallenna ja lisää seuraava** painikkeesta ja näppäimillä Ctrl+Enter sekä muokkauslomakkeen avaus.

Kokeiltu samalla käyttöliittymällä ja rajapinnalla ennen SQLiteen siirtymistä, ei ajettu uudelleen sen
jälkeen:

- Chromium-pohjaisessa selaimessa: muokkaus, poisto ja sen peruutus, kokonaisuuden poisto osineen, haku,
  kategoriarajaus, lajittelu, yhteenveto, tyhjä tietokanta sekä linkin poisto ja palautus lomakkeella.
- Firefox 153 ilman näkyvää ikkunaa: lista osineen ja linkkeineen piirtyi oikein ilman virheitä. Lomaketta
  ei käytetty Firefoxissa.
- Käynnistys `Kaynnista.cmd`:llä oletusasetuksilla: Firefox avautui ja latasi sivun.
- Virheilmoitukset, kun valitsin on väärä.

Ei kokeiltu:

- DB Browser for SQLite tämän tietokannan kanssa. Varattu tietokanta jäljiteltiin toisella yhteydellä.
- Rakenteen päivitys versiosta toiseen. Rakenneversioita on vasta yksi.
- Varmuuskopion palautus ohjeen mukaan. Testi avaa kopion tietokantana ja löytää siitä varusteet.
- Muut Node-versiot kuin 24.19.0.
- macOS ja Linux. Selaimen avaus on niille kirjoitettu mutta ajamatta.
- Tumma teema. Tyylit seuraavat selaimen väriteemaa, mutta vain vaalea on katsottu.
- Suuret tietokannat. Ohjelma lukee kaikki varusteet jokaisella pyynnöllä, mikä sopii satoihin tai
  tuhansiin varusteisiin.
- Saman varusteen muokkaus kahdessa välilehdessä yhtä aikaa. Viimeksi tallennettu lomake jää voimaan.

## Seuraavaksi

Omistajan kirjaama, myöhemmin yhdessä korjattava asia:

- Leveällä näytöllä varustelista on raskas lukea.

Ehdotuksia, joita ei ole sovittu:

- retkikohtaiset pakkauslistat ja niiden yhteispaino
- kokonaisuuden osien piilotus ja näyttö listassa
- vienti CSV-tiedostoksi taulukkolaskentaa varten
- varusteen kunto ja huoltohistoria
