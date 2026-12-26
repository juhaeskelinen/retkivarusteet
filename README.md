# Retkivarusteet

Pieni ohjelma retkeilyvarusteiden kirjanpitoon. Ohjelma käynnistää koneelle paikallisen palvelimen ja avaa
käyttöliittymän selaimeen. Varusteet tallentuvat yhteen SQLite-tietokantatiedostoon.

Palvelin tarvitsee vain Noden version 24.15 tai uudemman: SQLite on Noden sisäänrakennettu moduuli
`node:sqlite`, eikä palvelimella ole npm-riippuvuuksia. Käyttöliittymä on tehty Reactilla ja
Fluent UI React 9 -komponenteilla, ja Vite kääntää sen kansioon `dist/`, josta palvelin tarjoilee sen.

## Asennus

Kerran ennen ensimmäistä käynnistystä, projektin juuressa:

```
npm install
npm run build
```

`npm install` hakee käyttöliittymän kirjastot ja käännöstyökalut kansioon `node_modules/` (346 Mt, tällä
koneella 7,5 minuuttia), ja `npm run build` kääntää käyttöliittymän. Kumpikaan kansio ei ole
versionhallinnassa. Jos käännös puuttuu, ohjelma käynnistyy silti ja sen sivu kertoo nämä komennot.

## Käynnistys

Kaksoisnapsauta [Kaynnista.cmd](./Kaynnista.cmd) tai aja projektin juuressa:

```
npm start
```

Ohjelma tulostaa osoitteensa ja tietokantatiedoston polun ja avaa oletusselaimeen sivun
`http://localhost:5087`. Ohjelma pysähtyy näppäimillä Ctrl+C tai sulkemalla komentoikkunan. Selaimen
välilehden sulkeminen ei pysäytä sitä.

Ohjelma lukee kaikki tiedostonsa käynnistyessään, myös käännetyn käyttöliittymän. Käynnissä oleva ohjelma
toimii siis ennallaan, vaikka tiedostot levyllä vaihtuvat uudempaan versioon, ja muutokset tulevat voimaan,
kun ohjelma käynnistetään uudelleen.

### Uudelleenkäynnistys

Käynnissä olevan ohjelman saa käynnistymään uudelleen levyllä olevasta versiosta komennolla:

```
node src/restart.js
```

Valitsin `--port <portti>` kertoo portin, jos se ei ole oletus `5087`.

Kun käyttöliittymän lähdekoodia (`ui/`) on muutettu, se pitää kääntää ennen uudelleenkäynnistystä.
Molemmat tekee yhdellä kertaa:

```
npm run apply
```

- Ohjelma sulkee tietokannan ja käynnistyy uudelleen samaan ikkunaan. Selainta se ei avaa toista kertaa.
- Jos uusi versio muuttaa tietokannan rakennetta, rakenne päivittyy tässä käynnistyksessä.
- Avoin selainsivu latautuu itse uudelleen, kun siihen palataan, ellei lomake ole auki. Paluu sivulle
  hakee muutenkin tuoreet tiedot.
- Ennen uudelleenkäynnistystä ladattu sivu voi lukea tietoja mutta ei muuttaa niitä. Jos lomake on auki,
  tallennus hylätään ilmoituksella ja lomake jää näkyviin, jotta kirjoitetun voi kopioida talteen ennen
  sivun lataamista.
- Uudelleenkäynnistys toimii, kun ohjelma on käynnistetty `Kaynnista.cmd`:llä, `npm start`:lla tai
  komennolla `node src/main.js`.

Ohjelma ei käynnisty uudelleen itsestään, kun tiedostot muuttuvat. Se on tarkoituksellista: keskeneräinen
muutos, erityisesti tietokannan rakenteen muutos, ei saa päästä oikeaan tietokantaan. Komento ajetaan,
kun muutos on valmis ja testattu.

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
- Varusteen nimen napsautus listassa avaa varusteen muokattavaksi.
- Lomakkeen **Tallenna** tallentaa ja sulkee lomakkeen. **Tallenna ja lisää seuraava** tallentaa ja jättää
  lomakkeen auki seuraavaa varustetta varten: kentät tyhjenevät, mutta kategoriat ja kokonaisuus, jonka osa
  varuste on, säilyvät, ja lomake näyttää, mikä varuste tallennettiin. Näppäimet Ctrl+Enter tekevät saman.
  Painike näkyy vain uutta varustetta lisättäessä.
- Jokaisen rivin lopussa on kolme kuvakepainiketta: plus lisää varusteelle osan, kynä avaa varusteen
  muokattavaksi ja roskakori poistaa sen. Poisto kysyy vahvistuksen.
- Lomake sulkeutuu **Peruuta**-painikkeesta ja Esc-näppäimellä. Napsautus lomakkeen viereen ei sulje sitä.
- Enter tallentaa lomakkeen mistä tahansa sen tekstikentästä. Kentässä **Huomautukset** Enter tekee
  rivinvaihdon.
- Hakukenttä hakee nimestä, kategorioista, merkistä, säilytyspaikasta ja huomautuksista. Useampi sana
  rajaa hakua: kaikkien sanojen pitää löytyä.
- Kategoriavalikko rajaa listan varusteisiin, joilla on valittu kategoria, tai varusteisiin, joilla ei
  ole kategoriaa.
- Sarakeotsikon napsautus lajittelee sarakkeen mukaan, toinen napsautus kääntää järjestyksen. Tyhjät arvot
  jäävät aina loppuun.
- Alareunan yhteenveto kertoo näkyvien varusteiden lukumäärän, kappalemäärän, yhteispainon ja arvon.
  Abstraktit varusteet eivät ole luvuissa mukana, katso "Abstrakti varuste".

### Kategoriat

Varusteella voi olla monta kategoriaa, esimerkiksi `vakiovaruste` ja `talvi`. Lomakkeen kenttään
**Kategoriat** kirjoitetaan kategoria ja painetaan pilkkua tai kentän vieressä olevaa painiketta **Lisää**,
jolloin se siirtyy merkiksi kentän yläpuolelle. Kenttä ehdottaa käytössä olevia kategorioita, ja
ehdotuksen valinta lisää sen. Kategoria poistetaan napsauttamalla merkkiä. Enter ei lisää kategoriaa vaan
tallentaa lomakkeen, kuten muissakin kentissä. Kenttään kirjoitettu mutta lisäämätön teksti tulee mukaan
tallennettaessa. Kategorian nimessä ei voi olla pilkkua.

### Kuvat

Varusteeseen voi liittää kuvia, esimerkiksi tuotekuvan ja ostokuitin.

- Lomakkeen kohdassa **Kuvat** painike **Lisää kuvia** avaa tiedostovalinnan, josta valitaan yksi tai
  useampi kuvatiedosto. Jokaiselle kuvalle voi kirjoittaa kuvatekstin, ja kenttä ehdottaa tekstejä
  `Tuotekuva` ja `Ostokuitti` sekä aiemmin käytettyjä.
- Kuvan napsautus avaa sen täysikokoisena uuteen välilehteen, ja kuvan kulman rasti poistaa sen.
- Kuvien lisäykset, poistot ja kuvatekstien muutokset tulevat voimaan vasta, kun lomake tallennetaan.
  **Peruuta** hylkää ne.
- Selain pienentää kuvan ennen tallennusta niin, että pidempi sivu on enintään 2000 kuvapistettä, ja
  tallentaa sen JPEG-muodossa. Alkuperäistä tiedostoa ei säilytetä.
- Listassa varusteen nimen vieressä näkyy kuvien lukumäärä.
- Tuetut tiedostot ovat ne kuvamuodot, jotka selain osaa avata. PDF-kuitteja ei voi liittää.

### Osat ja yhdessä käytettävät varusteet

Varusteiden välillä on kaksi suhdetta:

- **Osa** kulkee aina kokonaisuutensa mukana, esimerkiksi ulkoteltta, sisäteltta ja salko ovat
  kaminateltan osia. Osa on oma varusteensa, jolla on omat tietonsa, ja osalla voi olla omia osia.
- **Yhdessä käytettävä** on erillinen varuste, jonka voi jättää pois tai vaihtaa, esimerkiksi kamina
  kaminateltan kanssa. Suhde on molemminpuolinen.

Näin ne toimivat:

- Rivin pluspainike avaa lomakkeen, jossa uusi varuste on valmiiksi kyseisen varusteen osa. Lomakkeen valinta
  **Osa varusteesta** siirtää varusteen toisen osaksi tai irrottaa sen.
- Lomakkeen kohdassa **Käytetään yhdessä** varusteita lisätään valikosta ja poistetaan napsauttamalla merkkiä.
  Linkki näkyy listassa molempien varusteiden nimen alla. Yhdessä käytettävät varusteet ovat sekä listassa
  että lomakkeessa aakkosjärjestyksessä.
- Osat näkyvät listassa sisennettyinä kokonaisuutensa alla. Lajittelu järjestää kunkin tason erikseen.
- Kokonaisuuden nimen edessä on nuoli, josta sen osat saa piiloon ja takaisin näkyviin. Kaikki on auki, kun
  sivu ladataan; tilaa ei tallenneta. Sulkeminen vaikuttaa vain siihen, mitä lista näyttää: yhteenveto
  laskee myös piilossa olevat osat.
- Haku ja kategoriarajaus näyttävät osuman lisäksi sen osat ja kokonaisuudet, joihin se kuuluu.
  Kokonaisuus, joka näkyy vain siksi, että sen osa osuu hakuun, pysyy auki, eikä sitä voi sulkea haun
  aikana.
- Kokonaisuuden **Paino yht.** on sen oma paino ja osien painot yhteensä, ja se näkyy lihavoituna. Paino
  kirjataan siis joko kokonaisuudelle tai osille, ei molemmille, koska yhteenveto laskee jokaisen rivin
  painon kerran.
- Yhteenvedon "paino puuttuu" laskee varusteet, joilla ei ole painoa eikä osia ja joiden kokonaisuudellekaan
  ei ole kirjattu painoa.
- Kokonaisuuden poisto poistaa myös sen osat ja niiden kuvat. Vahvistus kertoo, montako osaa poistuu.

### Abstrakti varuste

Abstrakti varuste tarkoittaa mitä tahansa tietynlaista varustetta, esimerkiksi `tarppi` tarkoittaa
"jokin tarppi". Sillä kuvataan, että hyttysteltta tarvitsee tarpin, mutta mikä tahansa varaston tarppi
käy: varastoon lisätään abstrakti `tarppi` ja se liitetään hyttystelttaan kohdassa **Käytetään yhdessä**.

- Varuste merkitään abstraktiksi lomakkeen valintaruudulla **Abstrakti varuste**.
- Abstrakti varuste näkyy listassa kursiivilla, myös toisen varusteen nimen alla rivillä "Käytetään
  yhdessä".
- Abstraktille varusteelle voi kirjata painon, esimerkiksi perustarpin painon. Paino on tarkoitettu
  pakkauslistan kokonaispainoon, jota ei ole vielä tehty.
- Abstrakti varuste ei ole varastossa oleva esine, joten sitä ei lasketa varaston yhteenvedon lukumäärään,
  kappaleisiin, painoon, arvoon eikä puuttuviin painoihin. Yhteenveto kertoo erikseen, montako abstraktia
  varustetta listassa näkyy. Jos abstrakti varuste on kokonaisuuden osa, sen painoa ei lasketa
  kokonaisuuden sarakkeeseen **Paino yht.**
- Abstraktia varustetta ei sidota oikeisiin varusteisiin: ohjelma ei tiedä eikä tarkista, mikä varaston
  tarppi sen täyttää.

## Kentät

| Kenttä lomakkeessa | Rajapinnassa | Tietokannassa | Arvo |
|---|---|---|---|
| Nimi | `name` | `items.name` | teksti, pakollinen |
| Abstrakti varuste | `isAbstract` | `items.is_abstract` | tosi tai epätosi, oletus epätosi; tietokannassa 1 tai 0 |
| Kategoriat | `categories` | taulu `item_categories` | lista tekstejä, ei pilkkuja |
| Merkki / malli | `brand` | `items.brand` | teksti |
| Paino, g/kpl | `weightGrams` | `items.weight_grams` | kokonaisluku ≥ 0 tai tyhjä |
| Määrä, kpl | `quantity` | `items.quantity` | kokonaisluku ≥ 0, oletus 1 |
| Säilytyspaikka | `location` | `items.location` | teksti |
| Hankittu | `purchased` | `items.purchased` | päivä muodossa `VVVV-KK-PP` tai tyhjä |
| Hinta, €/kpl | `price` | `items.price` | luku ≥ 0 tai tyhjä, pyöristetään sentteihin |
| Huomautukset | `notes` | `items.notes` | teksti |
| Osa varusteesta | `partOf` | `items.part_of` | kokonaisuuden `id` tai tyhjä |
| Käytetään yhdessä | `usedWith` | taulu `links` | lista varusteiden `id`:itä |
| Kuvat | `photos` | taulu `photos` | lista kuvien tunnisteita ja kuvatekstejä |

Lisäksi jokaisella varusteella on `id`, jonka tietokanta antaa.

## Tietokanta

Tietokanta on yksi SQLite-tiedosto, oletuksena `data/varusteet.db`. Ohjelma luo sen ensimmäisellä
käynnistyksellä. Tiedoston voi avata esimerkiksi DB Browser for SQLite -ohjelmalla.

Tauluja on neljä:

- `items`: yksi rivi varustetta kohti. `part_of` viittaa kokonaisuuteen, jonka osa varuste on, ja
  `is_abstract` kertoo, onko varuste abstrakti.
- `item_categories`: yksi rivi jokaista varusteen kategoriaa kohti.
- `links`: yksi rivi jokaista yhdessä käytettävien varusteiden paria kohti. `item_id` on parin pienempi
  `id` ja `other_id` suurempi.
- `photos`: yksi rivi kuvaa kohti. Kuva itse on sarakkeessa `content`, joten tietokanta on edelleen yksi
  tiedosto ja kuvat ovat mukana sen kopioissa.

Tietokanta valvoo eheyttä itse, myös toisessa ohjelmassa tehdyissä muutoksissa:

- Nimi ei voi olla tyhjä, paino, määrä ja hinta eivät voi olla negatiivisia ja hankintapäivän pitää olla
  oikea päivä.
- Kategoria ei voi olla tyhjä eikä sisältää pilkkua, eikä varusteella voi olla samaa kategoriaa kahdesti.
- `part_of`, `item_categories`, `links` ja `photos` voivat viitata vain olemassa oleviin varusteisiin,
  eikä varuste voi olla itsensä osa.
- Kun varuste poistetaan, tietokanta poistaa sen osat, kategoriat, kuvat ja linkit.

Yhtä asiaa tietokanta ei pysty estämään: osien kehää, jossa varuste on toisessa ohjelmassa merkitty oman
osansa osaksi. Ohjelma huomaa kehän ja näyttää virheen, joka nimeää kehässä olevat varusteet.

Muuta käytännöstä:

- Ohjelma avaa tietokannan vasta, kun se on saanut porttinsa. Jos toinen ohjelma on jo käynnissä samassa
  portissa, ohjelma ilmoittaa siitä eikä koske tietokantaan.
- Tietokantaa voi muokata toisessa ohjelmassa ohjelman ollessa käynnissä. Muutokset näkyvät, kun sivun
  lataa uudelleen. Jos toisessa ohjelmassa on tallentamattomia muutoksia, tämän ohjelman tallennus
  odottaa kaksi sekuntia ja ilmoittaa sitten, että tietokanta on varattu. Lukeminen toimii silloinkin.
- Ohjelma kopioi tietokannan jokaisella käynnistyksellä tiedostoon `varusteet.db.bak`. Kopiossa on tilanne
  käynnistyshetkellä, kuvat mukaan lukien. Tilanteen saa takaisin pysäyttämällä ohjelman ja kopioimalla
  `varusteet.db.bak`:n tiedoston `varusteet.db` päälle.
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

Ennen kuin ohjelma päivittää olemassa olevan tietokannan, se tallentaa siitä kopion nimellä
`varusteet.db.v<versio>.bak`, esimerkiksi `varusteet.db.v1.bak`, ja kertoo päivityksestä käynnistyessään.
Kopio ei korvaudu myöhemmillä käynnistyksillä. Rakennemuutosta ei voi perua muuten kuin palauttamalla kopio.

Rakenneversiot tähän asti:

| Versio | Muutos |
|---|---|
| 1 | taulut `items` ja `links` |
| 2 | taulu `item_categories`; sarakkeen `items.category` arvo pilkottiin pilkkujen kohdalta kategorioiksi ja sarake poistettiin |
| 3 | taulu `photos` |
| 4 | sarake `items.is_abstract`; olemassa olevat varusteet eivät ole abstrakteja |

### Vedos JSON-muodossa

Tietokannan sisällön saa tekstiksi komennolla:

```
node src/dump.js --out vedos.json
```

| Valitsin | Merkitys | Oletus |
|---|---|---|
| `--data <tiedosto>` | SQLite-tietokannan polku | `data/varusteet.db` projektin juuressa |
| `--out <tiedosto>` | tiedosto, johon vedos kirjoitetaan UTF-8-muodossa | vedos tulostetaan |

Vedos on muotoa `{ "schemaVersion": 3, "tables": { "items": [ … ], "links": [ … ], … } }`. Siinä ovat
tietokannan kaikki taulut riveineen ja sarakkeet tietokannan nimillä, joten uudet taulut ja sarakkeet
tulevat mukaan ilman muutoksia skriptiin. Rivit ovat pääavaimen mukaisessa järjestyksessä, joten kahta
vedosta voi verrata rivi riviltä. Kuvien ja muun binääridatan tilalla on koko ja SHA-256-tiiviste,
esimerkiksi `{ "bytes": 28502, "sha256": "…" }`, joten vedos pysyy luettavana ja kuvan vaihtuminen näkyy
silti vertailussa.

Skripti avaa tietokannan vain lukemista varten, ja vedoksen voi ottaa ohjelman ollessa käynnissä.
Tiedostoon kannattaa kirjoittaa valitsimella `--out`: Windows PowerShell 5.1:n uudelleenohjaus `>` tekee
tiedostosta UTF-16-muotoisen, mitä useimmat JSON-työkalut eivät lue.

Vedos on tarkoitettu luettavaksi ja vertailtavaksi. Sitä ei voi tuoda takaisin tietokantaan.

### Ensimmäisen version JSON-tietokanta

Ohjelman ensimmäinen versio tallensi varusteet tiedostoon `data/varusteet.json`. Jos SQLite-tietokannassa
ei ole yhtään varustetta ja sen vieressä on samanniminen `.json`-tiedosto, ohjelma tuo sen varusteet
käynnistyessään, `id`:t säilyttäen, ja nimeää tiedoston muotoon `varusteet.json.imported`. Tiedoston
yksittäinen `category`-teksti pilkotaan pilkkujen kohdalta kategorioiksi. Tuonti tehdään
vasta, kun ohjelma on saanut porttinsa, eli ei koskaan vanhan käynnissä olevan ohjelman rinnalla. Jos
tiedostoa ei voi tuoda, ohjelma kertoo syyn eikä käynnisty, ja tiedosto jää paikalleen.

### Miksi SQLite

Ensimmäinen versio käytti JSON-tiedostoa, koska tauluja oli yksi. Kun mukaan tulivat osat, yhdessä
käytettävät varusteet, kategorialistat ja kuvat ja rakennetta on tarkoitus laajentaa vähitellen, SQLite
sopii paremmin:

- viittausten eheys ja osien poisto kokonaisuuden mukana ovat tietokannan ominaisuuksia eivätkä ohjelman
  koodia
- rakenteen muutokset tehdään versio kerrallaan
- muutos tallentuu kokonaan tai ei ollenkaan.

Vastineeksi tiedostoa ei voi enää lukea eikä muokata tekstieditorilla, eivätkä muutokset näy gitissä
rivi riviltä. Noden dokumentaation mukaan `node:sqlite` on versiosta 24.15 alkaen julkaisuehdokas
(stability 1.2), ei vielä vakaaksi merkitty.

## HTTP-rajapinta

Käyttöliittymä käyttää näitä osoitteita. Pyyntöjen ja vastausten sisältö on JSONia, paitsi kuvan lisäyksessä
ja luvussa, joissa se on kuvatiedosto. Virhevastaus on muotoa `{ "error": "selitys" }`.

| Pyyntö | Toiminto | Vastaus |
|---|---|---|
| `GET /api/items` | kaikki varusteet | `200` `{ "dataFile": "…", "instance": "…", "items": [ … ] }` |
| `POST /api/items` | lisää varusteen | `201` ja lisätty varuste |
| `PUT /api/items/{id}` | korvaa varusteen tiedot | `200` ja varuste, `404` jos id:tä ei ole |
| `DELETE /api/items/{id}` | poistaa varusteen ja sen osat | `204`, `404` jos id:tä ei ole |
| `POST /api/items/{id}/photos?caption=…` | lisää varusteelle kuvan; sisältönä JPEG-, PNG- tai WebP-tiedosto, enintään 10 Mt | `201` `{ "id": …, "caption": "…" }`, `404` jos varustetta ei ole |
| `GET /api/photos/{id}` | kuvatiedosto | `200` ja kuva, `404` jos id:tä ei ole |
| `PUT /api/photos/{id}` | vaihtaa kuvatekstin, sisältönä `{ "caption": "…" }` | `200` `{ "id": …, "caption": "…" }`, `404` jos id:tä ei ole |
| `DELETE /api/photos/{id}` | poistaa kuvan | `204`, `404` jos id:tä ei ole |
| `POST /api/restart` | käynnistää ohjelman uudelleen, sisältönä `{}` | `202`, `404` jos ohjelmaa ei ole käynnistetty tiedostosta `src/main.js` |

`instance` tunnistaa ohjelman yhden ajokerran. Jokaisessa muuttavassa pyynnössä (`POST`, `PUT`, `DELETE`,
paitsi `/api/restart`) pitää olla otsake `X-Instance`, jonka arvo on viimeksi luettu `instance`. Muuten
vastaus on `409`: pyytäjä on ladattu ennen uudelleenkäynnistystä ja voi olla vanhempaa versiota.

Virheellinen varuste saa vastauksen `400`. Virheellinen on myös varuste, jonka `partOf` tai `usedWith`
viittaa olemattomaan varusteeseen tai siihen itseensä tai tekisi osista kehän, ja kuva, jonka sisältö ei
ole JPEG-, PNG- tai WebP-tiedosto. Varattu tietokanta ja toisessa ohjelmassa tehty osien kehä saavat
vastauksen `500`.

Vastauksissa `usedWith` luettelee linkit molemmilla varusteilla. Lisäyksessä ja muokkauksessa `usedWith`
on varusteen kaikkien linkkien lista: listasta puuttuva linkki poistuu myös toiselta varusteelta. Samoin
`categories` on varusteen kaikkien kategorioiden lista.

Varusteen `photos` on lista muotoa `[{ "id": 1, "caption": "Ostokuitti" }]`. Kuvatiedosto ei ole mukana,
vaan se luetaan osoitteesta `/api/photos/{id}`. Varusteen lisäys ja muokkaus eivät muuta kuvia, vaikka
pyynnössä olisi `photos`. Palvelin tunnistaa kuvan muodon tiedoston alusta eikä luota pyynnön
sisältötyyppiin.

Palvelin kuuntelee vain osoitetta `127.0.0.1`, joten siihen ei pääse muilta koneilta. Se hylkää pyynnöt,
joiden `Host`-otsake ei ole `localhost`, `127.0.0.1` tai `[::1]`, sekä lisäys- ja muokkauspyynnöt, joiden
sisältötyyppi ei ole `application/json` tai kuvan lisäyksessä `image/…`. Selain kysyy palvelimelta luvan,
ennen kuin se päästää toisen verkkosivun lähettämään tällaista sisältöä tai poistopyynnön, eikä palvelin
anna lupaa. Näin muut verkkosivut eivät voi muuttaa tietoja selaimen kautta. Kuvat palvelin merkitsee
vain saman sivuston käyttöön, joten toinen verkkosivu ei voi upottaa niitä. Kirjautumista ei ole:
jokainen, joka käyttää tätä konetta ohjelman ollessa käynnissä, pääsee tietoihin.

## Rakenne

```
Kaynnista.cmd        käynnistys kaksoisnapsautuksella
AGENTS.md            ohjeet tekoälyavustajalle: päätökset, työtavat ja sudenkuopat
package.json         komennot (alla) sekä käyttöliittymän kirjastot ja käännöstyökalut
src/main.js          käynnistäjä: käynnistää ohjelman ja käynnistää sen uudelleen pyydettäessä
src/serve.js         ohjelman yksi ajo: valitsimet, portti, tietokannan avaus, selaimen avaus
src/restart.js       komentorivi: käynnissä olevan ohjelman uudelleenkäynnistys
src/server.js        HTTP-palvelin: rajapinta ja käännetyn käyttöliittymän tiedostot
src/store.js         tietokanta: rakenne ja sen versiot, tarkistukset, luku ja tallennus
src/legacy.js        ensimmäisen version JSON-tietokannan tuonti
src/dump.js          komentorivi: tietokannan vedos JSON-muodossa
ui/                  käyttöliittymän lähdekoodi: React, Fluent UI React 9, TypeScript
ui/index.html        sivun runko, josta Vite aloittaa käännöksen
ui/vite.config.ts    käännöksen ja kehityspalvelimen asetukset
ui/tsconfig.json     tyyppitarkistuksen asetukset
ui/src/main.tsx      käynnistää käyttöliittymän sivulle
ui/src/App.tsx       sivu: tietojen haku, haku ja rajaus, yhteenveto, lomakkeen ja vahvistuksen avaus
ui/src/GearTable.tsx     varustelista
ui/src/ItemEditor.tsx    varusteen lomake kuvineen ja tallennus
ui/src/CategoryInput.tsx kategoriakenttä
ui/src/ConfirmDialog.tsx poiston vahvistus
ui/src/ErrorBoundary.tsx ilmoitus, jos käyttöliittymä itse kaatuu
ui/src/model.ts      listan logiikka ilman selainta: puu, haku, lajittelu, painot, yhteenveto
ui/src/api.ts        pyynnöt palvelimelle
ui/src/photo.ts      kuvan pienennys ennen tallennusta
ui/src/format.ts     lukujen ja päivämäärien esitys
test/                palvelimen testit
dist/                käännetty käyttöliittymä, syntyy komennolla npm run build
node_modules/        asennetut kirjastot, syntyy komennolla npm install
data/varusteet.db    tietokanta, syntyy ensimmäisellä käynnistyksellä
```

| Komento | Mitä tekee |
|---|---|
| `npm start` | käynnistää ohjelman |
| `npm run build` | kääntää käyttöliittymän kansioon `dist/` |
| `npm run apply` | kääntää käyttöliittymän ja käynnistää käynnissä olevan ohjelman uudelleen |
| `npm run dev` | käyttöliittymän kehityspalvelin, katso alla |
| `npm run typecheck` | tarkistaa käyttöliittymän TypeScript-tyypit |
| `npm test` | ajaa testit |

## Käyttöliittymän kehitys

Käyttöliittymän lähdekoodi on kansiossa `ui/`. Käännös kesti tällä koneella 1,6 sekuntia heti edellisen
perään ja 15–30 sekuntia, kun edellisestä oli aikaa; Vite ilmoitti itse käännökselle 0,5 s ja 13–15 s.
Käännetty paketti on 539 kt (pakattuna 155 kt).

Käynnissä oleva ohjelma tarjoilee käynnistyshetkensä käännöstä, joten muutos näkyy vasta komennon
`npm run apply` jälkeen. Muutoksia voi seurata myös heti kehityspalvelimesta:

```
npm run dev
```

Se avaa osoitteeseen `http://localhost:5173` käyttöliittymän, joka päivittyy tallennettaessa, ja välittää
rajapintapyynnöt käynnissä olevalle ohjelmalle porttiin 5087. Sivu käyttää siis oikeaa tietokantaa.
Ympäristömuuttuja `RETKIVARUSTEET_API` vaihtaa kohteen, esimerkiksi kokeilukopioon:
`$env:RETKIVARUSTEET_API = 'http://127.0.0.1:5097'`.

Listan logiikka on erillään Reactista tiedostossa `ui/src/model.ts`, jotta sitä voi testata ilman selainta.
Node ajaa TypeScript-tiedostot sellaisinaan poistamalla tyypit, joten testit eivät tarvitse käännöstä.
Siksi tuonneissa on tiedostopääte `.ts` ja koodissa käytetään vain tyyppejä, jotka voi poistaa.

## Testit

```
npm test
```

Testit käyttävät Noden omaa testiajuria ja väliaikaisia tiedostoja. Ne eivät koske oikeaan tietokantaan
eivätkä tarvitse käännettyä käyttöliittymää. Palvelimen testit ovat kansiossa `test/` ja käyttöliittymän
logiikan testit tiedostossa `ui/src/model.test.ts`. React-komponenteilla ei ole testejä; ne kokeillaan
selaimessa.

## Mitä on kokeiltu

Kokeiltu Windowsissa Node 24.19.0:lla SQLite-tietokannan kanssa:

- `npm test`: tietokantakerros, kategoriat ja kuvat, tietokannan omat eheyssäännöt, päivitys versioista 1 ja 3,
  JSON-tuonti, JSON-vedos, HTTP-rajapinta, käännetyn käyttöliittymän tarjoilu, sivu ilman käännöstä,
  uudelleenkäynnistys ja käyttöliittymän listalogiikka.
- `npm run typecheck` ja `npm run build`.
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
- Rakenteen päivitys versiosta 1 versioon 3 ohjelmaa ajamalla, kopiolla oikeasta tietokannasta: pilkulla
  erotetut kategoriat jakautuivat, osat ja linkit säilyivät ja kopio `varusteet.db.v1.bak` syntyi.
- Käynnistys vanhan version tietokannalla, kun portti on toisen ohjelman käytössä: tietokanta jäi
  versioon 1 eikä kopioita syntynyt.
- Uudelleenkäynnistys `Kaynnista.cmd`:llä käynnistetylle ohjelmalle komennolla `node src/restart.js`:
  ohjelma nousi uudelleen samaan ikkunaan ja tiedot säilyivät.
- `node src/restart.js` kertoi syyn, kun portissa ei ollut ohjelmaa ja kun portissa oli vanhempi
  ohjelmaversio.
- `npm run apply` käänsi käyttöliittymän ja käynnisti ohjelman uudelleen. Ohjelma, joka oli käynnistetty
  ilman käännöstä ja näytti sivullaan asennuskomennot, tarjoili sen jälkeen käyttöliittymän.

Käyttöliittymä Chromium-pohjaisessa selaimessa, kopiolla oikeasta tietokannasta. Selainta ohjattiin
ohjelmallisesti, eikä sen sivu ollut näkyvissä:

- Lista osineen ja linkkeineen, kuvien määrä nimen vieressä, lajittelu molempiin suuntiin, haku,
  kategoriarajaus myös kategoriattomiin, yhteenveto ja ilmoitus, kun haulla ei löydy mitään.
- Tyhjä tietokanta: ohje aloittamiseen, ja ensimmäisen varusteen lisäys.
- Lisäys ja muokkaus lomakkeen kentillä. Kategoria pilkulla ja painikkeesta **Lisää**, jonka jälkeen
  kohdistus palasi kenttään. Kentästä poistuttaessa teksti jäi kenttään, ja se tallentui kategoriaksi
  lomakkeen mukana. Kategorian poisto merkkiä napsauttamalla ja Delete-näppäimellä, linkin poisto
  napsauttamalla.
- Enter kategoriakentässä ja nimikentässä tallensi lomakkeen. Enter painikkeen **Lisää** kohdalla lisäsi
  kategorian eikä tallentanut.
- Hierarkian nuolet: kokonaisuuden sulkeminen ja avaaminen hiirellä sekä Enterillä ja välilyönnillä,
  yhteenvedon pysyminen samana, tilan säilyminen lajittelussa, kokonaisuuden pakotettu avautuminen, kun
  haku osui sen osaan, ja suljettuna pysyminen, kun haku osui kokonaisuuteen itseensä.
- Abstrakti varuste kopiolla, jonka rakenne päivittyi versiosta 3 versioon 4: aiemmat varusteet eivät
  olleet abstrakteja ja kopio `varusteet.db.v3.bak` syntyi. Abstrakti `tarppi` painolla ja liitettynä
  hyttystelttaan näkyi kursiivilla omalla rivillään ja teltan nimen alla, ei muuttanut yhteenvedon
  lukuja ja näkyi yhteenvedossa erikseen. Valintaruudun poisto palautti sen lukuihin. **Tallenna ja lisää
  seuraava** ei siirtänyt merkintää seuraavaan varusteeseen.
- **Tallenna ja lisää seuraava** painikkeesta ja näppäimillä Ctrl+Enter: kategoriat ja kokonaisuus
  säilyivät ja lomake kertoi tallennetun varusteen. Muokkauslomakkeessa painiketta ei ole eikä Ctrl+Enter
  tee mitään.
- Nimen napsautus avasi lomakkeen varusteen tiedoilla. Valikosta **Osa varusteesta** puuttuivat varuste
  itse ja sen osat. Rivin pluspainike avasi lomakkeen, jossa kokonaisuus oli valittuna.
- Linkki näkyi tallennuksen jälkeen molemmilla varusteilla ja poistui molemmilta. Kolme käänteisessä
  aakkosjärjestyksessä lisättyä linkkiä näkyi aakkosjärjestyksessä lomakkeessa ja listassa.
- Kuvat tällä koneella tehdyillä testikuvilla: 3000 × 1500 kuvapisteen PNG tallentui 2000 × 1000
  kuvapisteen JPEG:nä, kuvateksti, kuvien määrä listassa, kuvatekstin muutos, poisto ja sen
  hylkääminen peruutuksessa, kaksi kuvaa kerralla ja ilmoitus tiedostosta, joka ei ole kuva. Kun toisen
  kuvan lähetys katkaistiin, lomake jäi auki, ja uusi yritys ei lisännyt varustetta toista kertaa.
- Poisto: vahvistus, sen peruutus Esc-näppäimellä ja kokonaisuuden poisto kuuden osansa kanssa.
- Pakollinen nimi: selain pysäytti tyhjän nimen, ja pelkistä välilyönneistä palvelimen ilmoitus näkyi
  lomakkeessa.
- Lomake sulkeutui Esc-näppäimellä. Napsautus lomakkeen viereen ei sulkenut sitä eikä vienyt kohdistusta
  kentästä. Sulkemisen jälkeen kohdistus palasi painikkeeseen, josta lomake avattiin, eikä sivu jäänyt
  ruudunlukijoilta piiloon.
- Hidastettu tallennus: toinen napsautus tallennuksen aikana ei lisännyt varustetta kahdesti.
- Ennen uudelleenkäynnistystä ladattu sivu: poisto hylättiin ja sivu latautui itse uudelleen, ja avoimen
  lomakkeen tallennus hylättiin ilmoituksella niin, että lomake jäi näkyviin.
- Sivulle paluu haki muuttuneet tiedot, jätti avoimen lomakkeen rauhaan ja latasi sivun uudelleen, kun
  ohjelma oli käynnistynyt uudelleen. Paluu jäljiteltiin, koska sivu ei ollut näkyvissä.
- Odottamaton virhe näkyi sivulla ilmoituksena. Virhe jäljiteltiin selaimen virhetapahtumalla.
- Tumma teema: lista. Teeman vaihto sivun ollessa auki tuli testiselaimessa näkyviin vasta viiveellä.
- Kehityspalvelin `npm run dev` kokeilukopiota vasten: lista, lisäys ja poisto.

Käyttöliittymä Firefox 153:ssa ilman näkyvää ikkunaa, ohjelmallisesti ohjattuna:

- Lista, lisäys lomakkeen kentillä ja kuvalla (2600 × 1300 kuvapisteen PNG tallentui 2000 × 1000
  kuvapisteen JPEG:nä), muokkauslomakkeen tiedot, Esc ja poisto vahvistuksineen.
- Kohdistus palasi lomakkeen sulkemisen jälkeen avanneeseen painikkeeseen vain, kun näppäimistöllä oli
  liikuttu Tab-näppäimellä. Pelkän hiiren käytön jälkeen se jäi sivun alkuun. Sivu ei jäänyt
  ruudunlukijoilta piiloon.
- Tämä ajettiin ennen kuin kategoriakenttä sai painikkeen **Lisää**, lista hierarkian nuolet ja lomake
  abstraktin varusteen valintaruudun. Niitä ei ole kokeiltu Firefoxissa.

Kokeiltu aiemmilla versioilla, ei ajettu uudelleen käyttöliittymän vaihdon jälkeen:

- Käynnistys `Kaynnista.cmd`:llä oletusasetuksilla: Firefox avautui ja latasi sivun.
- Virheilmoitukset, kun valitsin on väärä.

Ei kokeiltu:

- Käyttöliittymä näkyvässä selainikkunassa ihmisen käyttämänä, eikä Edgessä.
- Ruudunlukija ja käyttö pelkällä näppäimistöllä alusta loppuun.
- Kapea ikkuna ja puhelimen selain.
- Sivun lataus itsestään uudelleenkäynnistyksen jälkeen oikeassa näkyvässä selainikkunassa.
- Sivu, jonka ohjelma näyttää ilman käännöstä, selaimessa. Sen sisältö on luettu ohjelmalta.
- Asennus tyhjään kansioon ohjeen mukaan: `npm install` ja `npm run build` on ajettu vain tässä kansiossa.
- Uudelleenkäynnistys, kun ohjelma on käynnistetty `npm start`:lla. Testi käynnistää ohjelman komennolla
  `node src/main.js`, jota `npm start` ajaa.
- Oikeat puhelinkuvat: suuret tiedostot, kuvan kääntö kameran asentotiedon mukaan ja muodot, joita selain
  ei avaa, kuten HEIC.
- Kategorian, säilytyspaikan ja kuvatekstin valinta kentän ehdotuslistasta. Kirjoittaminen on kokeiltu.
- Tietokannan koko ja käynnistyksen varmuuskopion kesto, kun kuvia on paljon.
- DB Browser for SQLite tämän tietokannan kanssa. Varattu tietokanta jäljiteltiin toisella yhteydellä.
- Varmuuskopion ja päivitystä edeltävän kopion palautus ohjeen mukaan. Testit avaavat kopiot tietokantana
  ja löytävät niistä tiedot.
- Muut Node-versiot kuin 24.19.0.
- macOS ja Linux. Selaimen avaus on niille kirjoitettu mutta ajamatta.
- Tumma teema lomakkeessa, ja teeman vaihto sivun ollessa auki näkyvässä ikkunassa.
- Suuret tietokannat. Ohjelma lukee kaikki varusteet jokaisella pyynnöllä, mikä sopii satoihin tai
  tuhansiin varusteisiin.
- Saman varusteen muokkaus kahdessa välilehdessä yhtä aikaa. Viimeksi tallennettu lomake jää voimaan.

## Seuraavaksi

Omistajan kirjaamat, myöhemmin tehtävät asiat. Näitä ei toteuteta ennen kuin ne on suunniteltu omistajan
kanssa:

- Repoa ei ole vielä työnnetty GitHubiin. Omistaja selvittää ensin kirjautumisen yksityisellä
  GitHub-tilillään, eikä ennen sitä työnnetä.
- Leveällä näytöllä varustelista on raskas lukea. Tämä korjataan yhdessä omistajan kanssa. Hierarkian
  nuolet veivät nimisarakkeesta lisää tilaa: 1024 kuvapisteen levyisessä ikkunassa taulukko ei kokeilussa
  enää mahtunut kokonaan vaan vieri sivusuunnassa 20 kuvapistettä.
- Suodatetut näkymät.
- Retkilista, jossa ovat yhdelle retkelle valitut varusteet. Listan pitää voida monistaa uuden retken
  pohjaksi, ja siinä pitää olla valintaruudut, joilla merkitään, mitä on jo pakattu. Omistajan linjaus
  26.12.2026: yhden retken lista ja varastolista ovat samantapaisia listoja. Varastolistassa on kaikki,
  ja retkelle lähtee vain osa. Retkilista tehdään siis samalla listalla kuin varasto, ei erillisenä
  näkymänä omine toimintoineen.
- Hierarkian nuolten tila ei säily sivun latauksen yli, eikä kaikkia voi avata tai sulkea kerralla.
  Näitä ei ole pyydetty.
- Käyttöliittymän siirto kirjastoon React + Fluent UI React 9 + Vite on tehty 26.12.2026 niin, että
  käyttöliittymä tekee saman kuin ennen. Uudet asiat, joita varten siirto tehtiin, ovat tämän listan
  muut kohdat: leveän näytön luettavuus, retkilista ja suodatetut näkymät. Hierarkian nuolet on tehty.
- Fluentin kohdistuksen palautus ei toimi Firefoxissa pelkän hiiren käytön jälkeen, katso "Mitä on
  kokeiltu". Sitä ei ole korjattu.

### Abstrakti varuste retkilistassa

Abstraktin varusteen varaston puoli on tehty 26.12.2026, katso "Abstrakti varuste" kohdassa "Käyttö".
Retkilistan osuus on tekemättä. Omistajan linjaukset siihen:

- Retki- ja pakkauslistassa abstrakti varuste näkyy valintaruudun kanssa kuten muutkin rivit. Ruutu
  merkitään, kun jokin tarppi on pakattu.
- Abstraktit varusteet lasketaan pakkauslistan painoon, ei varaston painoon. Abstraktille tarpille
  kirjataan esimerkiksi perustarpin paino, jotta retken kokonaispaino on oikeassa suuruusluokassa.
- Hyttysteltta liitetään abstraktiin tarppiin suhteella **Käytetään yhdessä**.
- Abstraktia varustetta ei sidota oikeisiin tarppeihin. Koska käyttöliittymä näyttää, että rivi on
  abstrakti, ohjelman ei tarvitse tarkistaa, mikä tarppi sen täyttää.

Avustajan ehdotukset, joita ei ole sovittu:

- Kun retkelle valitaan varuste, sen kanssa yhdessä käytettävät abstraktit varusteet tulevat listalle
  mukaan.
- Retken paino lasketaan kahdesti, jos retkellä on sekä abstrakti tarppi että oikea tarppi, koska ohjelma
  ei tiedä niiden kuuluvan yhteen. Abstrakti rivi pitää silloin poistaa retkeltä. Retkilistaan voisi
  tehdä toiminnon, joka vaihtaa abstraktin rivin valittuun varaston varusteeseen.

### Käyttöliittymän siirrossa tehdyt valinnat

Avustaja teki nämä valinnat siirron yhteydessä. Niitä ei ole sovittu omistajan kanssa, ja ne voi muuttaa:

- **TypeScript.** Tyyppitarkistus löytää väärin käytetyt komponentit ennen selainta.
- **Käännetty käyttöliittymä ei ole versionhallinnassa.** Kansio `dist/` syntyy komennolla
  `npm run build`. Ohjelma käynnistyy ilman sitäkin, ja sen sivu kertoo tarvittavat komennot.
- **Listan logiikalla on testit, komponenteilla ei.** Logiikka on erotettu tiedostoon `ui/src/model.ts`,
  jota Noden testiajuri ajaa ilman selainta ja ilman lisäkirjastoja.
- **Poiston vahvistus on Fluentin dialogi** selaimen oman kysymysikkunan sijaan.
- **Listan sarakkeet mitoittuvat sisällön mukaan** kuten ennenkin, eivät Fluentin oletuksen mukaan
  tasalevyisiksi. Leveän näytön luettavuus on edelleen avoin asia.

### Käyttöliittymäkirjaston vaihtoehdot

Valinnan perusteena ollut vertailu ajalta ennen siirtoa.
Selvitetty 26.12.2026. Ajat on mitattu tällä koneella pienellä koesivulla väliaikaisessa kansiossa, ja
ne sisältävät Noden käynnistyksen. Ulkoasuja ei ole verrattu silmämääräisesti. Tämän ohjelman omat
luvut ovat kohdissa "Asennus" ja "Käyttöliittymän kehitys".

| Vaihtoehto | Käännös | Mitä tuo valmiina | Rajoitukset |
|---|---|---|---|
| React + Fluent UI React 9 + Vite | ensimmäinen 27 s, sen jälkeen noin 2 s; asennus 4,5 min ja 264 Mt | Microsoftin ulkoasu; taulukko, puu avausnuolineen, tunnistevalitsin kategorioille, dialogi, valintaruudut | käyttöliittymä kirjoitetaan uudelleen Reactilla; koepaketti 544 kt |
| Fluent UI Web Components 3 | ei pakollinen: valmis 267 kt:n tiedosto; esbuildilla noin 1 s | Microsoftin ulkoasu nykyiseen JavaScriptiin; puu, dialogi, valintaruutu, pudotusvalikko, kentät | 42 komponenttia; ei taulukkoa eikä tunnistevalitsinta |
| Tailwind CSS 4 | noin 1 s, itse käännös 45 ms; asennus 27 Mt | tyyliluokat, oma ulkoasu; tuloksena 8,5 kt CSS:ää | ei komponentteja: puu, dialogi ja tunnisteet jäävät omaksi koodiksi |
| Tailwind + daisyUI | noin 1 s | lisäksi valmiit tyylit painikkeille, taulukolle, dialogille ja merkeille; 41 kt CSS:ää | vain tyylit, ei toimintaa |
| Web Awesome 3 | ei tarvita | 81 komponenttia: puu avausnuolineen, tunnistekenttä, dialogi, valintaruutu, kuvien katselu | oma ulkoasu, ei Microsoftin; ei taulukkokomponenttia; tiedostot noin 10 Mt; kuvakkeet haetaan oletuksena verkosta |
| Pico CSS 2 | ei tarvita | siistit oletustyylit lomakkeille ja taulukoille, 81 kt | ei komponentteja |

Kaikki ovat MIT-lisenssillä. Lähteet: kirjastojen asennusohjeet ja npm-paketit versioina tailwindcss
4.3.5, daisyui 5.8.3, @fluentui/web-components 3.3.0, @fluentui/react-components 9.75.3,
@awesome.me/webawesome 3.16.0 ja @picocss/pico 2.1.1. Tailwindin selaimessa ajettava versio on
ohjeensa mukaan tarkoitettu vain kehitykseen.

Ehdotuksia, joita ei ole sovittu:

- retkilistan yhteispaino
- vienti CSV-tiedostoksi taulukkolaskentaa varten
- varusteen kunto ja huoltohistoria
- PDF-kuittien liittäminen

Yleisistä varustelistojen suunnitteluohjeista verratut asiat, joita ei ole toteutettu eikä sovittu:

- Yhteenveto sivun yläreunassa ja painon jako perus-, päällä pidettävään ja kuluvaan painoon sekä
  kategoriakohtainen kaavio. Nykyinen yhteenveto on sivun alareunassa ja näyttää lukumäärän, kappaleet,
  yhteispainon ja arvon. Jako vaatisi varusteelle tiedon siitä, onko se päällä pidettävä tai kuluva.
- Varusteiden ryhmittely kategorioittain avattaviin ja suljettaviin osioihin tiiviillä riveillä. Tämä
  liittyy leveän näytön luettavuuteen. Koska varusteella voi olla monta kategoriaa, se näkyisi usean
  ryhmän alla.
- Retkilistan kaksi tilaa: suunnittelu ja pakkaaminen isoin valintaruuduin. Omistajan suunnittelemat
  pakkausmerkinnät kattavat tästä valintaruudut.
- Varusteiden veto retkilistalle varaston puolelta. Tämä tietokanta on se varasto.
- Julkinen vain luku -näkymä ilman kirjautumista. Ei sovi nykyiseen ohjelmaan sellaisenaan, koska
  palvelin vastaa vain tältä koneelta. Lähin vastine olisi vienti staattiseksi HTML-sivuksi.
