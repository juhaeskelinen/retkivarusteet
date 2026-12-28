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
- Rivin napsautus listassa missä tahansa sarakkeessa avaa varusteen muokattavaksi. Rivin painikkeet
  tekevät oman tehtävänsä: nuoli avaa ja sulkee osat, ja plus nimen sarakkeen lopussa lisää osan. Tekstin valitseminen hiirellä vetämällä ei avaa lomaketta. Näppäimistöllä
  lomake avataan varusteen nimestä, joka on linkki.
- Kun lomake sulkeutuu, lista siirtyy varusteeseen, joka oli viimeksi lomakkeella: rivi vieritetään
  näkyviin, kohdistus siirtyy sen nimeen ja rivi on merkitty taustavärillä. Näin paikka listassa ei
  katoa, vaikka varuste olisi uusi tai siirtynyt järjestyksessä. Sama tapahtuu, kun lomake perutaan.
  Merkintä pysyy, kunnes toinen varuste avataan lomakkeelle tai sivu ladataan uudelleen. Jos varuste ei
  ole listassa haun tai rajauksen takia, lista ei siirry.
- Lomakkeen **Tallenna** tallentaa ja sulkee lomakkeen. **Tallenna ja lisää seuraava** tallentaa ja jättää
  lomakkeen auki seuraavaa varustetta varten: kentät tyhjenevät, mutta ryhmä ja kokonaisuus, jonka osa
  varuste on, säilyvät, ja lomake näyttää, mikä varuste tallennettiin. Laji ja ominaisuudet eivät säily. Näppäimet
  Ctrl+Enter tekevät saman. Painike näkyy vain uutta varustetta lisättäessä.
- Rivillä on yksi toimintopainike: plus sarakkeen **Nimi** lopussa lisää varusteelle osan. Muu tehdään
  varusteen lomakkeella, joka aukeaa riviä napsauttamalla. Erillistä toimintosaraketta rivin lopussa ei
  ole.
- Varuste poistetaan sen lomakkeen painikkeesta **Poista**, joka on lomakkeen alareunassa vasemmalla.
  Poisto kysyy vahvistuksen. Jos vahvistus perutaan, lomake jää auki ja siihen kirjoitettu säilyy. Uuden
  varusteen lomakkeella painiketta ei ole.
- Lomake sulkeutuu **Peruuta**-painikkeesta ja Esc-näppäimellä. Napsautus lomakkeen viereen ei sulje sitä.
- Enter tallentaa lomakkeen mistä tahansa sen tekstikentästä. Kentässä **Huomautukset** Enter tekee
  rivinvaihdon. Kentissä **Ryhmä** ja **Laji** Enter valitsee valikosta nimen, johon on siirrytty
  nuolinäppäimillä; muuten se tallentaa lomakkeen sielläkin.
- Hakukenttä hakee nimestä, ryhmästä, lajista, ominaisuuksista, merkistä, säilytyspaikasta ja huomautuksista.
  Useampi sana rajaa hakua: kaikkien sanojen pitää löytyä.
- Ominaisuusvalikko rajaa listan varusteisiin, joilla on valittu ominaisuus, tai varusteisiin, joilla ei
  ole ominaisuuksia. Valikossa on jokainen käytössä oleva ominaisuus kerran, vaikka varusteen kenttään
  olisi kirjattu useita.
- Listan sarakkeet ovat **Ryhmä**, **Laji**, **Nimi**, **Merkki / malli**, **Ominaisuudet**, **Paino**,
  **Säilytyspaikka** ja **Huomautukset**. Hankintapäivä ja hinta ovat vain
  lomakkeella. Lista on aluksi ryhmän
  mukaisessa järjestyksessä. Sarakeotsikon napsautus lajittelee sarakkeen mukaan,
  toinen napsautus kääntää järjestyksen. Tyhjät arvot jäävät aina loppuun, ja sarakkeen mukaan
  samanarvoiset varusteet, esimerkiksi saman ryhmän varusteet, ovat lajin ja sen jälkeen nimen mukaisessa
  järjestyksessä. Lajittomat ovat silloin lajillisten jälkeen.
- Sarake **Paino** kertoo painon ja määrän yhdessä. Kun varustetta on yksi kappale, sarakkeessa on sen
  paino, esimerkiksi `450 g`. Kun kappaleita on useita, sarakkeessa on niiden yhteispaino ja määrä,
  esimerkiksi `900 g / 2`. Määrällä on painon jälkeen oma paikkansa, joten painot pysyvät allekkain. Jos
  painoa ei ole kirjattu, sarakkeessa on pelkkä määrä, esimerkiksi `/ 3`, ja yhden kappaleen rivillä ei
  mitään. Kappaleen paino näkyy vihjeenä, kun hiiren vie solun päälle, ja lomakkeella. Sarake lajittelee
  yhteispainon mukaan; kappalepainon tai määrän mukaan ei voi enää lajitella. Kokonaisuuden rivillä on sen
  paino osineen lihavoituna, ks. [Osat](#osat).
- Sarakkeen leveyttä säädetään vetämällä sarakeotsikon oikeasta reunasta. Kahva tulee näkyviin, kun
  hiiren vie reunan päälle. Leveydet tallentuvat selaimeen ja ovat voimassa, kun sivu avataan uudelleen
  samassa selaimessa. Listan alle ilmestyvä **Palauta sarakkeiden leveydet** palauttaa oletukset.
  Sarakkeet ovat juuri niin leveitä kuin ne on säädetty: kapeassa ikkunassa lista vierii sivusuunnassa, ja
  saraketta kapeampi sisältö rivittyy tai leikkautuu sarakkeen reunaan.
- Sivu on ikkunan korkuinen, ja vain lista vierii. Sivun yläosa, jossa ovat otsikko, haku, rajaus ja
  **Lisää varuste**, pysyy paikallaan, samoin listan sarakeotsikot ja alareunan yhteenveto. Lista vierii
  omassa alueessaan pysty- ja sivusuunnassa, ja sarakeotsikot liikkuvat sivusuunnassa sarakkeiden mukana.
- Alareunan yhteenveto kertoo näkyvien varusteiden lukumäärän, kappalemäärän, yhteispainon ja arvon.
  Arvo lasketaan hinnoista, vaikka hinta ei ole listan sarakkeena.

### Ryhmä, laji ja ominaisuudet

Varusteen voi luokitella kolmella tavalla:

- **Ryhmä** kertoo, mihin varuste kuuluu, esimerkiksi `majoitus`, `vaatteet ja asusteet` tai `elektroniikka`.
  Varusteella on enintään yksi ryhmä, ja lista on aluksi sen mukaisessa järjestyksessä. Ryhmättömät ovat
  lopussa. Ryhmä valitaan valikosta. Siinä ovat aina kursiivilla kymmenen vakioryhmää: `majoitus`,
  `nukkuminen`, `leiri ja tauko`, `liikkuminen ja kuljetus`, `ruokailu`, `vaatteet ja asusteet`,
  `hygienia ja terveys`, `elektroniikka`, `työkalut ja tarvikkeet` ja `ruoka ja juoma`. Muut käytössä
  olevat ryhmät ovat
  valikossa tavallisella tekstillä. Uusi ryhmä lisätään kirjoittamalla, katso alla. Ohjelma ei muuta
  varusteiden ryhmiä itse.
- **Laji** kertoo, mikä varuste on, esimerkiksi `kenkä`, ja nimi kertoo, mikä niistä: laji `kenkä`, nimi
  `matalavartinen Altra`. Varusteella on enintään yksi laji. Laji valitaan valikosta, jossa ovat käytössä
  olevat lajit, ja uusi lisätään kirjoittamalla. Valmiita lajeja ei ole.
- **Ominaisuudet** kertovat, millainen varuste on ja milloin se otetaan mukaan, esimerkiksi
  `kulutustavara`, `puettava`, `kesä` tai `talvi`. Ominaisuudet ovat vapaata tekstiä, eli niitä voi keksiä
  itse. Useampi erotetaan pilkulla, ja listan voi rajata ominaisuuden mukaan. Ohjelma ei tee
  ominaisuuksilla muuta kuin näyttää ne, hakee niistä ja rajaa niillä. Kentän nimi oli 26.–27.12.2026
  Attribuutit, ja koodissa, rajapinnassa ja tietokannassa se on edelleen `attributes`.

Ryhmä ja laji ovat kumpikin yksi nimi. Ryhmällä oli aiemmin alaryhmät, jotka kirjoitettiin ryhmän perään
pilkulla erotettuina. Omistaja poisti alaryhmät 27.12.2026, kun laji tuli. Pilkulla ei ole enää
ryhmässä erityistä merkitystä.

Nimi tallentuu sellaisena kuin se on kirjoitettu, pilkkuineen. Lomake ei erota nimestä lajia: 27.–28.12.2026
nimi `tarp, Amok` tallentui lajiksi `tarp` ja nimeksi `Amok`, ja omistaja poisti säännön 28.12.2026, koska
se oli liian hankala käyttää. Laji kirjoitetaan tai valitaan kentässä **Laji**.

Ryhmän ja lajin valikot toimivat samalla tavalla. Tässä esimerkkinä ryhmä:

- Valikko avautuu napsauttamalla kenttää tai sen nuolta ja näppäimillä nuoli alas tai ylös. Siinä ovat
  kaikki ryhmät aakkosjärjestyksessä, ja varusteen nykyinen ryhmä on merkitty. Valikko ei aukea, jos
  siinä ei olisi mitään, kuten lajin valikko ennen ensimmäistä lajia.
- Kirjoittaminen rajaa valikon ryhmiin, joissa kirjoitettu teksti esiintyy.
- Uusi ryhmä lisätään kirjoittamalla sen nimi. Valikon ensimmäisenä on silloin **Lisää uusi ryhmä**
  kirjoitetulla nimellä. Uusi ryhmä on valikossa siitä lähtien, kun varuste on tallennettu, ja niin kauan
  kuin jokin varuste kuuluu siihen. Ryhmiä ei tallenneta erikseen: valikko kootaan varusteiden ryhmistä.
- Itse lisätty ryhmä tai laji poistuu valikosta itsestään, kun yksikään varuste ei enää kuulu siihen.
  Erillistä poistoa ei ole. Vakioryhmät ovat valikossa aina ja aina kursiivilla, olipa niissä varusteita
  tai ei. Niitä ei saa pois eikä muutettua käyttöliittymästä.
- Kirjoitettu nimi saa valikossa olevan kirjoitusasun, jos se eroaa vain kirjainkoon osalta: `MAJOITUS`
  tallentuu ryhmäksi `majoitus`.
- Enter valitsee ryhmän, johon on siirrytty nuolinäppäimillä, eikä tallenna lomaketta. Muuten Enter
  tallentaa lomakkeen ja kirjoitettu teksti jää ryhmäksi sellaisenaan: `maj` ja Enter tallentaa ryhmän
  `maj`, ei ryhmää `majoitus`.
- Esc sulkee avoimen valikon ja vasta toisella painalluksella lomakkeen. Sarkain siirtyy seuraavaan
  kenttään eikä valitse valikosta mitään, ellei valikossa ole siirrytty ryhmän kohdalle.

Ominaisuudet ovat tavallinen tekstikenttä: yksi teksti, jossa ominaisuudet ovat pilkulla erotettuina,
esimerkiksi `kesä, kulutustavara`. Kenttä ehdottaa käytössä olevia tekstejä, ja ehdotuksen valinta korvaa
kentän sisällön. Tallennettaessa ohjelma siistii tekstin: se poistaa ylimääräiset välilyönnit ja tyhjät
kohdat ja järjestää ominaisuudet aakkosjärjestykseen, joten `puettava ,kulutustavara` tallentuu muotoon
`kulutustavara, puettava`. Samalla tavalla kirjatut ominaisuudet ovat siis aina sama teksti. Ominaisuudet
eivät ole joukko: jos saman ominaisuuden kirjoittaa kahdesti, se tallentuu kahdesti. Enter tallentaa
lomakkeen, kuten muissakin kentissä.

Varusteen kausi oli aiemmin oma kenttänsä. Omistaja siirsi kaudet ominaisuuksiksi 27.12.2026, ja kenttä
**Kausi** poistettiin.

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

### Osat

Varuste voi kuulua toiseen varusteeseen sen osana. Osa kulkee kokonaisuutensa mukana, esimerkiksi
ulkoteltta, sisäteltta ja salko ovat kaminateltan osia. Osa on oma varusteensa, jolla on omat tietonsa, ja
osalla voi olla omia osia. Muuta suhdetta varusteiden välillä ei ole: suhde **Käytetään yhdessä**
poistettiin 27.12.2026.

Näin osat toimivat:

- Lomakkeen kenttä **Kuuluu varusteeseen** liittää lomakkeen varusteen toisen varusteen osaksi, siirtää
  sen toiseen kokonaisuuteen tai irrottaa sen. Kenttä on lomakkeella samalla rivillä kentän
  **Merkki / malli** kanssa, sen oikealla puolella.
- Lomakkeen painike **Lisää osa varusteeseen** tallentaa lomakkeen varusteen ja avaa uuden lomakkeen sen
  osalle. Osan lomakkeessa **Tallenna ja lisää seuraava** jatkaa saman kokonaisuuden seuraavaan osaan, ja
  **Lisää osa varusteeseen** tekee osalle oman osan. Jos lomakkeessa on virhe, esimerkiksi nimi puuttuu,
  mitään ei tallenneta eikä uutta lomaketta avata.
- Rivin pluspainike listassa avaa suoraan lomakkeen, jossa uusi varuste on valmiiksi kyseisen varusteen osa.
- Osat näkyvät listassa sisennettyinä kokonaisuutensa alla. Lajittelu järjestää kunkin tason erikseen.
- Kokonaisuuden nimen edessä on nuoli, josta sen osat saa näkyviin ja takaisin piiloon. Kaikki
  kokonaisuudet ovat kiinni, kun sivu ladataan; tilaa ei tallenneta. Kun osa tallennetaan lomakkeelta,
  sen kokonaisuus aukeaa, jotta tallennettu osa näkyy. Sulkeminen vaikuttaa vain siihen, mitä lista
  näyttää: yhteenveto laskee myös piilossa olevat osat.
- Haku ja ominaisuuden mukainen rajaus näyttävät osuman lisäksi kokonaisuudet, joihin se kuuluu, ja
  jokaisen listassa olevan kokonaisuuden kaikki osat. Avattu kokonaisuus näkyy siis aina kokonaan, oli
  haku päällä tai ei. Rivit, jotka eivät itse osu hakuun, ovat himmeämmällä tekstillä, jotta osumat
  erottuvat. Kokonaisuus, jonka jokin osa osuu hakuun, on auki, eikä sitä voi sulkea haun aikana.
  Kokonaisuus, joka osuu hakuun itse, on kiinni kuten muutkin, ja sen osat saa näkyviin nuolesta. Samoin
  osuman vieressä oleva osa, jolla on omia osia, on kiinni ja aukeaa nuolesta.
- Yhteenveto laskee haun aikana kaikki listaan kuuluvat rivit, myös himmeät.
- Kokonaisuuden **Paino** listassa on sen paino osineen, ja se näkyy lihavoituna. Painon voi antaa
  kahdella tavalla:
  - **Laskettu:** kokonaisuuden oma paino (**Paino, g/kpl** kertaa määrä) ja osien painot yhteensä. Näin
    on, kun lomakkeen kenttä **Paino osineen, g** on tyhjä. Punnitsematon osa ei silloin ole summassa.
  - **Punnittu:** lomakkeen kenttään **Paino osineen, g** kirjattu paino, esimerkiksi täyden pussin 800 g.
    Se korvaa lasketun summan, joten kaikkia osia ei tarvitse punnita. Kokonaisuuden oma paino, esimerkiksi
    tyhjän pussin 60 g, ja osien painot säilyvät ja näkyvät omilla riveillään, mutta niitä ei lasketa
    kokonaisuuden painoon eikä yhteenvetoon toiseen kertaan. Solun vihje kertoo, että paino on punnittu, ja
    kokonaisuuden oman painon.
- Punnittu paino on koko rivin paino osineen, ei kappaleen: se ei kerry määrällä. Ohjelma ei vertaa sitä
  osien painoihin, joten se voi olla pienempi kuin osien summa, jos luvut on kirjattu niin.
- Punnittu kokonaisuus voi olla toisen kokonaisuuden osa. Ylempi kokonaisuus laskee sen silloin punnitun
  painon mukaan.
- Yhteenveto laskee jokaisen rivin painon kerran. Punnitun kokonaisuuden osia se ei laske lainkaan, koska
  ne ovat jo punnitussa painossa.
- Yhteenvedon "paino puuttuu" laskee varusteet, joilla ei ole painoa eikä osia ja joiden kokonaisuudellekaan
  ei ole kirjattu omaa tai punnittua painoa.
- Kokonaisuuden poisto poistaa myös sen osat ja niiden kuvat. Vahvistus kertoo, montako osaa poistuu.

## Kentät

| Kenttä lomakkeessa | Rajapinnassa | Tietokannassa | Arvo |
|---|---|---|---|
| Nimi | `name` | `items.name` | teksti, pakollinen |
| Ryhmä | `group` | `items.group_name` | teksti: yksi nimi |
| Laji | `kind` | `items.kind` | teksti: yksi nimi |
| Ominaisuudet | `attributes` | `items.attributes` | yksi teksti: ominaisuudet pilkulla erotettuina ja aakkosjärjestyksessä, esimerkiksi `kulutustavara, puettava` |
| Merkki / malli | `brand` | `items.brand` | teksti |
| Paino, g/kpl | `weightGrams` | `items.weight_grams` | kokonaisluku ≥ 0 tai tyhjä |
| Määrä, kpl | `quantity` | `items.quantity` | kokonaisluku ≥ 0, oletus 1 |
| Paino osineen, g | `weightWithPartsGrams` | `items.weight_with_parts_grams` | kokonaisluku ≥ 0 tai tyhjä: varuste osineen punnittuna |
| Säilytyspaikka | `location` | `items.location` | teksti |
| Hankittu | `purchased` | `items.purchased` | päivä muodossa `VVVV-KK-PP` tai tyhjä |
| Hinta, €/kpl | `price` | `items.price` | luku ≥ 0 tai tyhjä, pyöristetään sentteihin |
| Huomautukset | `notes` | `items.notes` | teksti |
| Kuuluu varusteeseen | `partOf` | `items.part_of` | kokonaisuuden `id` tai tyhjä |
| Kuvat | `photos` | taulu `photos` | lista kuvien tunnisteita ja kuvatekstejä |

Lisäksi jokaisella varusteella on `id`, jonka tietokanta antaa.

## Tietokanta

Tietokanta on yksi SQLite-tiedosto, oletuksena `data/varusteet.db`. Ohjelma luo sen ensimmäisellä
käynnistyksellä. Tiedoston voi avata esimerkiksi DB Browser for SQLite -ohjelmalla.

Tauluja on kaksi:

- `items`: yksi rivi varustetta kohti. `part_of` viittaa kokonaisuuteen, jonka osa varuste on,
  `group_name` on varusteen ryhmä, `kind` sen laji ja `attributes` sen ominaisuudet.
- `photos`: yksi rivi kuvaa kohti. Kuva itse on sarakkeessa `content`, joten tietokanta on edelleen yksi
  tiedosto ja kuvat ovat mukana sen kopioissa.

Tietokanta valvoo eheyttä itse, myös toisessa ohjelmassa tehdyissä muutoksissa:

- Nimi ei voi olla tyhjä, paino, määrä ja hinta eivät voi olla negatiivisia ja hankintapäivän pitää olla
  oikea päivä.
- Ryhmän, lajin ja ominaisuuksien alussa ja lopussa ei voi olla välilyöntejä. Ominaisuuksien järjestystä
  tietokanta ei valvo:
  ohjelma järjestää ne tallentaessaan, mutta toisessa ohjelmassa kirjoitettu teksti jää sellaisekseen,
  kunnes varuste tallennetaan ohjelman lomakkeella.
- `part_of` ja `photos` voivat viitata vain olemassa oleviin varusteisiin, eikä varuste voi olla
  itsensä osa.
- Kun varuste poistetaan, tietokanta poistaa sen osat ja kuvat.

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
| 5 | sarake `items.group_name`; olemassa olevilla varusteilla ei ole ryhmää |
| 6 | sarake `items.season`; taulun `item_categories` rivit yhdistettiin varusteen kaudeksi pilkulla erotettuina ja taulu poistettiin. Päivitys järjesti kaudet SQLiten merkkijärjestykseen; ohjelma järjestää ne suomen aakkosjärjestykseen, kun varuste tallennetaan |
| 7 | sarake `items.attributes`; olemassa olevilla varusteilla ei ole ominaisuuksia |
| 8 | sarakkeet `items.season` ja `items.is_abstract` poistettiin. Jos varusteella oli vielä kausi, se lisättiin sen ominaisuuksien loppuun; abstraktista varusteesta tuli tavallinen varuste |
| 9 | sarake `items.kind`; olemassa olevilla varusteilla ei ole lajia. Alaryhmien poisto ei muuttanut rakennetta: ryhmä, jossa on alaryhmiä, on sen jälkeen yksi ryhmän nimi pilkkuineen |
| 10 | taulu `links` poistettiin; siinä olleet yhdessä käytettävien varusteiden parit poistuivat |
| 11 | sarake `items.weight_with_parts_grams`; olemassa olevia varusteita ei ole punnittu osineen |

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
`category`-teksti tulee varusteen ominaisuuksiksi. Tuonti tehdään
vasta, kun ohjelma on saanut porttinsa, eli ei koskaan vanhan käynnissä olevan ohjelman rinnalla. Jos
tiedostoa ei voi tuoda, ohjelma kertoo syyn eikä käynnisty, ja tiedosto jää paikalleen.

### Miksi SQLite

Ensimmäinen versio käytti JSON-tiedostoa, koska tauluja oli yksi. Kun mukaan tulivat osat, yhdessä
käytettävät varusteet ja kuvat ja rakennetta on tarkoitus laajentaa vähitellen, SQLite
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

Virheellinen varuste saa vastauksen `400`. Virheellinen on myös varuste, jonka `partOf`
viittaa olemattomaan varusteeseen tai siihen itseensä tai tekisi osista kehän, ja kuva, jonka sisältö ei
ole JPEG-, PNG- tai WebP-tiedosto. Varattu tietokanta ja toisessa ohjelmassa tehty osien kehä saavat
vastauksen `500`.

Kenttää `usedWith` ei enää ole, ja pyynnössä se ohitetaan.

`weightWithPartsGrams` on varusteen paino osineen punnittuna tai `null`. Jos se puuttuu pyynnöstä, arvo on
`null`. Palvelin vain tallentaa sen; painojen laskenta on käyttöliittymässä (`totalGrams` ja `summarize`
tiedostossa `ui/src/model.ts`).

`group` ja `kind` ovat kumpikin yksi nimi. Palvelin poistaa niistä vain välilyönnit alusta ja lopusta;
kirjoitusasun yhtenäistää käyttöliittymä, ei palvelin.

`attributes` on teksti, ei lista. Palvelin jakaa tekstin pilkkujen kohdalta, poistaa
välilyönnit ja tyhjät kohdat, järjestää arvot aakkosjärjestykseen ja tallentaa ne pilkulla ja välilyönnillä
erotettuina. Vastauksessa on tallennettu teksti. Samaa arvoa ei poisteta, vaikka se olisi tekstissä
kahdesti. Jos `attributes` puuttuu pyynnöstä, varusteella ei ole ominaisuuksia.
Kenttiä `categories`, `season` ja `isAbstract` ei enää ole, ja pyynnössä ne ohitetaan.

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
ui/src/ChoiceCombobox.tsx valikko, johon voi kirjoittaa uuden nimen; ryhmän ja lajin kenttä
ui/src/columnWidths.ts   säädettyjen sarakeleveyksien tallennus selaimeen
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

- `npm test`: tietokantakerros, ominaisuudet ja kuvat, tietokannan omat eheyssäännöt, päivitys versioista 1, 3, 4, 5, 6, 7, 8 ja 9,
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
ohjelmallisesti, eikä sen sivu ollut näkyvissä. Kenttä **Kausi**, abstrakti varuste, alaryhmät ja suhde
**Käytetään yhdessä** on sittemmin
poistettu, ja kenttä **Kuuluu varusteeseen** oli nimeltään Osa varusteesta, joten niitä koskevat kohdat kertovat, mitä kokeiltiin silloin, kun ne olivat ohjelmassa. Kenttä
**Ominaisuudet** oli useimmissa kokeiluissa nimeltään Attribuutit. Kausi
oli lisäksi useimmissa näistä kokeiluista vielä nimeltään
Kategoriat tai Tunnisteet ja kenttä, johon arvot lisättiin yksi kerrallaan merkeiksi. Kohdat, joissa
puhutaan kategorioista, on ajettu sillä kentällä eikä uudelleen nykyisellä tekstikentällä:

- Kokonaisuus kokonaan haussa, 28.12.2026 kopiolla, jossa oli 187 varustetta: haku `naskalit` näytti
  kokonaisuuden `vakiovarustepussi` avattuna ja sen kaikki 14 osaa. Vain `naskalit` oli tavallisella
  tekstillä; kokonaisuus ja muut 13 osaa olivat himmeämmällä. Kokonaisuuden nuoli ei ollut käytössä, ja
  yhteenveto näytti 15 / 187 varustetta. Haku `vakiovarustepussi` näytti kokonaisuuden kiinni, ja nuoli
  avasi sen kaikki 14 osaa himmeinä. Haun tyhjennys palautti koko listan ilman himmeitä rivejä.
  Ominaisuusrajaus `talvi` näytti neljä osumaa ja niiden kokonaisuudet osineen, yhteensä 17 riviä.
- Lajin erottaminen nimestä poistettu, 28.12.2026 kopiolla, jossa oli 185 varustetta: kentän **Nimi**
  alla ei ollut vihjettä. Uusi varuste, jonka nimeksi kirjoitettiin `tarp, Kokeilu` ja jonka laji jäi
  tyhjäksi, tallentui nimellä `tarp, Kokeilu` ilman lajia. Vanha lajiton varuste `teltta, msr
  hyttysteltta` avattiin ja tallennettiin Enterillä koskematta: mikään sen kentistä ei muuttunut.
- Rivin toiminnot 28.12.2026 kopiolla, jossa oli 185 varustetta: listassa ei ollut toimintosaraketta, ja
  rivillä olivat vain osien nuoli, nimi ja **Lisää osa** sarakkeen **Nimi** oikeassa reunassa, joka
  rivillä samassa kohdassa. Lista oli oletusleveyksillä 1251 kuvapistettä leveä. **Lisää osa** avasi osan
  lomakkeen avaamatta varusteen lomaketta, ja Esc palautti kohdistuksen painikkeeseen. Varusteen
  lomakkeella **Poista** oli alareunassa vasemmalla ja **Peruuta** ja **Tallenna** oikealla; uuden
  varusteen ja uuden osan lomakkeella painiketta ei ollut. **Poista** avasi vahvistuksen lomakkeen päälle.
  Esc sulki vain vahvistuksen: lomake oli auki, siihen kirjoitettu huomautus oli tallella ja kohdistus
  oli painikkeessa **Poista**. Enter tekstikentässä tallensi edelleen eikä poistanut. Vahvistettu poisto
  sulki lomakkeen ja poisti varusteen listasta ja kannasta; kokonaisuuden vahvistus kertoi osien määrän,
  ja neljän osan kokonaisuus poistui osineen. Poiston jälkeen sivu ei jäänyt ruudunlukijoilta piiloon.
  Kohdistus jäi poiston jälkeen sivun alkuun, kuten ennenkin.
- Osineen punnittu paino 28.12.2026 kopiolla, jonka rakenne päivittyi versiosta 10 versioon 11 ja jossa
  oli 186 varustetta: kopio `varusteet.db.v10.bak` syntyi, eikä yhdelläkään varusteella ollut punnittua
  painoa. Lomakkeella olivat rivit **Paino, g/kpl** ja **Määrä, kpl**, **Paino osineen, g** ja
  **Säilytyspaikka**, **Hankittu** ja **Hinta**. Pussi, jonka oma paino oli 60 g ja jonka yhdellä osalla
  oli painona 50 g, näkyi ensin lihavoituna `110 g` ja vihjeenä **Paino osineen**. Kun kenttään
  **Paino osineen, g** kirjoitettiin 800 ja lomake tallennettiin Enterillä, rivillä oli lihavoituna
  `800 g`, vihjeenä "Punnittu paino osineen, ilman osia 60 g", ja yhteenvedon paino nousi 0,11 kilosta
  0,80 kiloon. Kun toiselle osalle kirjattiin 2 × 85 g, osan rivillä oli `170 g / 2`, ja pussin paino ja
  yhteenveto pysyivät 800 grammassa. Kun punnittu paino tyhjennettiin, pussin paino oli laskettu `280 g`
  ja yhteenveto 0,28 kg. Negatiivista arvoa selain ei päästänyt tallentamaan.
- Lomakkeen kenttien paikka 27.12.2026 kopiolla, jossa oli 184 varustetta: **Merkki / malli** ja
  **Kuuluu varusteeseen** olivat samalla rivillä vierekkäin ja yhtä leveät, kenttien **Ryhmä** ja **Laji**
  alla ja kentän **Ominaisuudet** yllä. Sarkain siirtyi merkistä kokonaisuuden valintaan ja siitä
  ominaisuuksiin. Merkki ja valittu kokonaisuus tallentuivat Enterillä ja näkyivät, kun lomake avattiin
  uudelleen. Valikko ei levittänyt lomaketta. **Hinta** jäi rivilleen yksin.
- Yhdistetty painosarake 27.12.2026 kopiolla, jossa oli 183 varustetta ja jonka yhdeksälle varusteelle
  annettiin kokeilua varten painoja ja määriä; omistajan aineistossa ei vielä ollut painoja, ja jokaisen
  varusteen määrä oli 1. Sarakkeet olivat **Ryhmä**, **Laji**, **Nimi**, **Merkki / malli**,
  **Ominaisuudet**, **Paino**, **Säilytyspaikka**, **Huomautukset**. Yksi kappale näkyi muodossa `85 g`,
  kaksitoista 60 gramman kappaletta muodossa `720 g / 12` ja vihjeenä `60 g/kpl`, kolme painotonta
  muodossa `/ 3` ja nolla kappaletta muodossa `0 g / 0`. Kokonaisuus, jonka oma paino oli 300 g ja jonka
  osat olivat 2 × 450 g ja 120 g, näkyi lihavoituna `1 320 g` ja vihjeenä **Paino osineen**. Painojen oikea
  reuna oli jokaisella rivillä samassa kohdassa. Sarake lajitteli yhteispainon mukaan, ja osat pysyivät
  kokonaisuutensa alla. Lista oli oletusleveyksillä 1359 kuvapistettä leveä.
- Paikallaan pysyvä yläosa 27.12.2026 kopiolla, jossa oli 183 varustetta, 1024 × 768 kuvapisteen
  ikkunassa: sivu itse ei vierinyt. Kun lista vieritettiin loppuun, sivun yläosa, sarakeotsikot ja
  alareunan yhteenveto pysyivät samoissa kohdissa. Sarakeotsikot peittivät alleen vierivät rivit ja
  lajittelivat edelleen, ja sivusuunnassa vieritettäessä otsikot pysyivät sarakkeidensa kohdalla. Listan
  loppuun järjestynyt uusi varuste vieritettiin näkyviin listan alueen sisällä, ja listan alkuun siirtynyt
  varuste näkyi sarakeotsikoiden alapuolella eikä niiden takana. Kuuden rivin haulla yhteenveto pysyi
  ikkunan alareunassa.
- Viimeksi muokattu varuste ja listan sarakkeet 27.12.2026 kopiolla, jossa oli 183 varustetta. Listan
  lopusta riviä napsauttamalla avattu ja Enterillä tallennettu varuste: kohdistus oli sen nimessä, rivi
  oli näkyvissä ja merkitty. Enter avasi saman varusteen uudelleen; kun sille annettiin ryhmä ja laji,
  jotka siirsivät sen listan alkuun, sivu vieri alkuun ja kohdistus ja merkintä olivat varusteessa. Sivun
  yläreunan painikkeesta lisätty uusi varuste, joka järjestyi listan loppuun, vieritettiin näkyviin niin,
  että sen alle jäi tilaa. Peruttu lomake jätti kohdistuksen ja merkinnän avattuun varusteeseen eikä
  siirtänyt sivua. Suljettuun kokonaisuuteen tallennettu osa: kokonaisuus aukesi ja osa oli näkyvissä,
  kohdistettu ja merkitty. Sivu ei jäänyt ruudunlukijoilta piiloon. Sarakkeet olivat **Ryhmä**, **Laji**,
  **Nimi**, **Merkki / malli**, **Ominaisuudet**, **Paino/kpl**, **Määrä**, **Paino yht.**,
  **Säilytyspaikka**, **Huomautukset**. Lomakkeella annetut hankintapäivä ja hinta tallentuivat, ja
  yhteenvedon arvo kasvoi hinnan verran. Lista oli oletusleveyksillä 1501 kuvapistettä leveä.
- Osat lomakkeelta, suhteen **Käytetään yhdessä** poisto ja lomakkeen kenttien järjestys 27.12.2026
  kopiolla, jonka rakenne päivittyi versiosta 9 versioon 10 ja jossa oli 180 varustetta: kopio
  `varusteet.db.v9.bak` syntyi, 73 osaa olivat tallella, eikä kopiossa ollut yhtään yhdessä käytettävien
  paria, joten parien poistuminen on vain testissä. Lomakkeessa ei ollut kohtaa **Käytetään yhdessä** eikä
  listassa sen riviä. Kentän nimi oli **Kuuluu varusteeseen**, ja **Merkki / malli** oli ennen kenttää
  **Ominaisuudet**. **Lisää osa varusteeseen** tyhjällä nimellä ei tallentanut mitään. Uuden varusteen
  lomakkeelta se tallensi varusteen ja avasi lomakkeen **Lisää osa**, jossa kokonaisuus oli valittuna ja
  muut kentät tyhjät; **Tallenna ja lisää seuraava** jatkoi saman kokonaisuuden seuraavaan osaan, ja
  painike osan lomakkeella teki osalle oman osan. Lista näytti osat kokonaisuuksiensa alla. Olemassa
  olevan varusteen lomakkeelta painike tallensi lomakkeella tehdyn muutoksen ennen osan lomakkeen
  avaamista. Kenttä **Kuuluu varusteeseen** siirsi varusteen toisen osaksi.
- Laji seuraavassa lomakkeessa samana päivänä kopiolla, jossa oli 182 varustetta: **Tallenna ja lisää
  seuraava** säilytti ryhmän ja kokonaisuuden ja jätti lajin tyhjäksi, sekä nimeen kirjoitetun että
  kenttään kirjoitetun lajin jälkeen. Pilkuton nimi tallentui ilman lajia.
- Rivin napsautus ja nimi **Ominaisuudet** kopiolla, jossa oli 170 varustetta. Napsautus rivin kuudessa
  eri sarakkeessa avasi saman varusteen lomakkeen, samoin napsautus rivin viimeisen solun tyhjässä
  kohdassa. Osien nuoli avasi osat avaamatta lomaketta, **Lisää osa** avasi osan lomakkeen, **Poista**
  kysyi vahvistuksen avaamatta lomaketta, ja kynä ja nimi avasivat lomakkeen kerran. Sarakeotsikon
  napsautus lajitteli eikä avannut mitään. Ryhmän tekstin valitseminen hiirellä vetämällä ei avannut
  lomaketta, ja napsautus sen jälkeen avasi. Enter nimen kohdalla avasi lomakkeen. Sarakeotsikossa,
  rajausvalikossa ja lomakkeessa luki Ominaisuudet, eikä sivulla ollut sanaa attribuutti. Veto, joka
  alkaa nimen linkistä ja päättyy muualle riville, avasi lomakkeen.
- Vakioryhmät ja nimen väri kopiolla, jossa oli 172 varustetta: ryhmän valikossa olivat kursiivilla kaikki
  yhdeksän vakioryhmää uusilla nimillään, myös ne seitsemän, joissa oli varusteita, ja tavallisella
  tekstillä muut käytössä olevat ryhmät `kuljetus`, `liikkuminen`, `veneily` ja `yöpyminen`. Varusteen
  nykyinen ryhmä oli merkitty. Lajin valikossa ei ollut kursiivia. Varusteen nimi listassa oli saman
  värinen kuin rivin muu teksti vaaleassa ja tummassa teemassa, alleviivautui hiiren alla väriä
  vaihtamatta ja avasi lomakkeen napsauttamalla.
- Valmiit ryhmät kursiivilla kopiolla, jossa oli 170 varustetta, kun kursiivilla olivat vain käyttämättömät:
  ryhmän valikossa olivat 11 käytössä
  olevaa ryhmää tavallisella tekstillä ja viisi käyttämätöntä valmista ryhmää kursiivilla, aakkosjärjestyksessä
  sekaisin. Kursiivilla näkyvän ryhmän vihje oli "Ehdotus, ei vielä käytössä". Kun `ruoka ja juoma`
  valittiin ja varuste tallennettiin, ryhmä näkyi valikossa tavallisella tekstillä. Lajin valikossa ei
  ollut kursiivia.
- Ryhmän ja lajin poistuminen valikosta kopiolla, jossa oli 170 varustetta, kun valmiita ryhmiä ei
  hetkeen ollut: ryhmän valikossa olivat
  täsmälleen ne 11 ryhmää, joissa oli varusteita. Yhdelle varusteelle
  kirjoitetut uusi ryhmä ja uusi laji olivat tallennuksen jälkeen valikoissa, ja kun ne tyhjennettiin
  varusteelta, ne olivat poissa valikoista.
- Laji nimen edessä kopiolla, jossa oli 170 varustetta, kun lomake vielä siirsi lajin kenttäänsä heti
  pilkkua kirjoitettaessa. Omistaja poisti sen käytöksen 27.12.2026, katso Firefoxin kokeilut alla.
  Näppäin kerrallaan kirjoitettu `tarp,` siirsi
  lajin kenttäänsä ja tyhjensi nimen, kohdistus pysyi nimessä ja kirjoitus jatkui; toinen pilkku jäi
  nimeen. Kerralla syötetty `TARP, Koe-Skjold` jakautui ja tallentui lajiksi `tarp`. **Tallenna ja lisää
  seuraava** toi lajin seuraavaan lomakkeeseen, pilkuton nimi piti sen ja `reppu, Koe-harmaa` vaihtoi sen
  lajiksi `reppu`. Lomakkeella kirjoitettu laji `teltta` ei vaihtunut, kun nimeen kirjoitettiin pilkku.
  Vanha osa `pumppu, suuttimet` avautui ennallaan, ja sen nimen jatkaminen ja painon lisääminen eivät
  siirtäneet lajia. Varusteen `reppu, harmaa` pilkun poisto ja uudelleenkirjoitus siirsi lajin. Nimen
  alkuun kirjoitetut välilyönnit eivät tulleet kenttään.
- Laji ja alaryhmien poisto kopiolla, jonka rakenne päivittyi versiosta 8 versioon 9 ja jossa oli 170
  varustetta: kopio `varusteet.db.v8.bak` syntyi, yhdelläkään varusteella ei ollut lajia eikä alaryhmää ja
  48 varusteen ryhmät olivat tallella. Listan sarakkeet alkoivat **Ryhmä**, **Laji**, **Nimi**, ja osien
  sisennys ja nuoli olivat sarakkeessa **Nimi**. Lomakkeessa olivat rinnakkain **Ryhmä** ja **Laji**, kenttää
  **Alaryhmät** ei ollut, **Ominaisuudet** oli lomakkeen levyinen eikä lomake vierinyt sivusuunnassa.
  Lajin valikko ei auennut, kun lajeja ei ollut, ja Enter tallensi silloin lomakkeen myös nuolinäppäimen
  jälkeen. Kirjoitettu `kenkä` näytti rivin **Lisää uusi laji ”kenkä”**, Ctrl+Enter tallensi ja seuraavassa
  lomakkeessa ryhmä ja laji olivat valmiina ja ominaisuudet tyhjät. `KENKÄ` tallentui lajiksi `kenkä`. Laji
  oli sen jälkeen valikossa ja valittiin hiirellä. Haku sanalla `kenkä` löysi molemmat varusteet, ryhmän
  sisällä lajilliset olivat ennen lajittomia ja lajittelu sarakkeen **Laji** mukaan jätti lajittomat
  loppuun. Ryhmän valikko toimi kuten ennen: avaus napsauttamalla, sarkain valitsematta, rajaus
  kirjoittamalla, valinta nuolella ja Enterillä, Esc. Lista oli oletusleveyksillä 1703 kuvapistettä leveä.
- Kauden ja abstraktin varusteen poisto kopiolla, jonka rakenne päivittyi versiosta 7 versioon 8 ja jossa
  oli 170 varustetta: kopio `varusteet.db.v7.bak` syntyi, ja 14 varusteen ominaisuudet olivat tallella.
  Kopiossa ei ollut yhtään kautta eikä abstraktia varustetta, joten kauden siirtyminen ominaisuuksiin on
  vain testissä. Listassa ei ollut saraketta **Kausi**, kausivalikkoa eikä kursiivia, yhteenvedossa ei
  ollut abstraktien lukua ja lomakkeessa ei ollut kenttää **Kausi** eikä valintaruutua. Kenttä
  **Ominaisuudet** oli lomakkeen levyinen. ` talvi ,puettava` tallentui muotoon `puettava, talvi`, rajaus
  ominaisuudella `talvi` löysi varusteen ja Ctrl+Enter ominaisuuksien kentässä tallensi ja avasi tyhjän
  lomakkeen. Lista oli oletusleveyksillä 1587 kuvapistettä leveä.
- Ryhmän valikko (Fluentin `Combobox`) kopiolla, jossa oli 168 varustetta. Kentän ja nuolen napsautus
  avasi valikon, jossa olivat kaikki 17 ryhmää, eikä mikään ollut valmiiksi korostettu. Sarkain siirtyi
  alaryhmien kenttään valitsematta mitään. Ryhmän napsautus valitsi sen eikä tallentanut lomaketta.
  Kirjoitettu `maj` rajasi valikon riveihin **Lisää uusi ryhmä ”maj”** ja `majoitus`; nuoli alas ja Enter
  valitsivat ryhmän `majoitus` lomaketta tallentamatta. Uudelleen avatussa valikossa `majoitus` oli
  merkitty. Esc sulki valikon ja lomake jäi auki; Esc valikon ollessa kiinni sulki lomakkeen. Enter valikon
  ollessa kiinni tallensi lomakkeen. `MAJOITUS` ja Enter tallensi ryhmän `majoitus`. Uusi ryhmä `sukellus
  ja uinti` tallentui Enterillä ja oli seuraavan lomakkeen valikossa. **Lisää uusi ryhmä** valittiin myös
  hiirellä. Ctrl+Enter ryhmän kentässä tallensi ja avasi seuraavan lomakkeen samalla ryhmällä. Alaryhmä
  ilman ryhmää ei tallentunut. `majoitus, laavut` ryhmän kentässä tallentui ryhmäksi ja alaryhmäksi, ja
  muokkauslomake näytti ne omissa kentissään.
- Lomakkeen leveys samalla kopiolla: kaksi saraketta olivat yhtä leveät, **Osa varusteesta** -valikko
  mahtui sarakkeeseensa eikä lomakkeessa ollut vaakavieritystä. Sitä ennen valikko oli pisimmän
  vaihtoehtonsa levyinen ja lomake vieri sivusuunnassa.
- Ryhmän ehdotukset kopiolla, jossa oli 168 varustetta, kun ryhmä oli vielä tekstikenttä ehdotuslistalla:
  listassa olivat käytössä olevat
  ryhmät ja yhdeksän valmista ryhmää aakkosjärjestyksessä, ja jo käytössä olevat `majoitus` ja
  `elektroniikka` olivat listassa kerran. Kirjoitettu `keittiö ja vesi` tallentui ryhmäksi. Ehdotuslistan
  sisältö luettiin sivulta; valintaa listasta ei kokeiltu.
- Ominaisuudet kopiolla, jonka rakenne päivittyi versiosta 6 versioon 7 ja jossa oli 168 varustetta: kopio
  `varusteet.db.v6.bak` syntyi, yhdelläkään varusteella ei ollut ominaisuuksia ja kuuden varusteen kaudet
  olivat tallella. Teksti ` puettava ,kulutustavara,, ` tallentui Enterillä muotoon `kulutustavara,
  puettava`. Rajausvalikkoon tulivat `kulutustavara` ja `puettava`, rajaus kummallakin löysi oikeat
  varusteet, rajaus ominaisuudella ja kaudella yhtä aikaa vaati molemmat, haku sanalla `puettava` löysi
  varusteet ja lajittelu sarakkeen **Ominaisuudet** mukaan jätti ominaisuudettomat loppuun. **Tallenna ja
  lisää seuraava** tyhjensi ominaisuudet. Lomakkeen kaksi saraketta olivat yhtä leveät.
- Kausi tekstinä kopiolla, jonka rakenne päivittyi versiosta 5 versioon 6 ja jossa oli 173 varustetta:
  kopio `varusteet.db.v5.bak` syntyi, ja kuuden varusteen kaudet `kesä` ja `talvi` olivat tallella.
  Lomakkeessa kausi oli yksi tekstikenttä ilman painiketta **Lisää**. Teksti ` talvi ,kesä,, syksy `
  tallentui Enterillä muotoon `kesä, syksy, talvi`. Rajausvalikkoon tuli `syksy`, rajaus sillä ja
  kaudella `talvi` löysi varusteen, lajittelu sarakkeen **Kausi** mukaan järjesti tekstin mukaan ja
  kauden kahdesti sisältävä teksti `talvi, kesä, talvi` tallentui muotoon `kesä, talvi, talvi` ja säilyi
  **Tallenna ja lisää seuraava** -toiminnossa.

- Sarakkeiden leveys 173 varusteen kopiolla: otsikot ja solut olivat kohdakkain, sarakkeen reunasta
  vetäminen levensi ja kavensi saraketta, kapein leveys oli 50 kuvapistettä ja täyte, kavennetun sarakkeen
  sisältö rivittyi sarakkeen sisään, leveydet säilyivät sivun uudelleenlatauksessa ja **Palauta
  sarakkeiden leveydet** palautti oletukset. Kahvan napsautus ei muuttanut lajittelua, ja otsikon
  napsautus lajitteli kuten ennenkin. 1600 kuvapisteen levyisessä ikkunassa oletusleveydet mahtuivat
  ilman sivuttaisvieritystä, 1024 kuvapisteen ikkunassa eivät.
- Nimi **Kausi** lomakkeessa, listan sarakkeessa ja rajausvalikossa.
- Ryhmä kopiolla, jonka rakenne päivittyi versiosta 4 versioon 5 ja jossa oli 173 varustetta: lista
  avautui ryhmän mukaisessa järjestyksessä, ryhmän sisällä nimen mukaan ja ryhmättömät lopussa nimen
  mukaan, myös järjestystä käännettäessä. Ryhmän kirjaus lomakkeella, sen alun ja lopun välilyöntien
  poistuminen, ehdotuslistan sisältö, ryhmän säilyminen **Tallenna ja lisää seuraava** -toiminnossa ja
  haku ryhmän nimellä.
- Alaryhmät samalla kopiolla: olemassa oleva ryhmä avautui ryhmän kenttään ja alaryhmien kenttä oli tyhjä.
  Alaryhmän kirjaus, useampi taso pilkulla, pilkku ryhmän kentässä, arvon jakautuminen takaisin kahteen
  kenttään lomaketta avattaessa, ehdotukset kirjoitetun ryhmän alta ja selaimen pysäyttämä alaryhmä ilman
  ryhmää. Lista oli taso kerrallaan järjestyksessä `vakiovaruste`, `vakiovaruste, kesä`, `vakiovaruste,
  talvi`, `vakiovaruste, talvi, jää`, myös käännettynä, ja haku löysi varusteet alaryhmän nimellä.
- Lista osineen ja linkkeineen, kuvien määrä nimen vieressä, lajittelu molempiin suuntiin, haku,
  kategoriarajaus myös kategoriattomiin, yhteenveto ja ilmoitus, kun haulla ei löydy mitään.
- Tyhjä tietokanta: ohje aloittamiseen, ja ensimmäisen varusteen lisäys.
- Lisäys ja muokkaus lomakkeen kentillä. Kategoria pilkulla ja painikkeesta **Lisää**, jonka jälkeen
  kohdistus palasi kenttään. Kentästä poistuttaessa teksti jäi kenttään, ja se tallentui kategoriaksi
  lomakkeen mukana. Kategorian poisto merkkiä napsauttamalla ja Delete-näppäimellä, linkin poisto
  napsauttamalla.
- Enter kategoriakentässä ja nimikentässä tallensi lomakkeen. Enter painikkeen **Lisää** kohdalla lisäsi
  kategorian eikä tallentanut.
- Hierarkian nuolet: kokonaisuudet olivat sivun avautuessa kiinni. Avaaminen ja sulkeminen hiirellä sekä
  Enterillä ja välilyönnillä, yhteenvedon pysyminen samana, tilan säilyminen lajittelussa, kokonaisuuden
  pakotettu avautuminen, kun haku osui sen osaan, ja kiinni pysyminen, kun haku tai kategoriarajaus osui
  kokonaisuuteen itseensä. Osan lisääminen suljettuun kokonaisuuteen avasi sen.
- Lajittelu kauden mukaan 173 varusteen kopiolla, kun se oli vielä listan oletusjärjestys: varusteet,
  joilla ei ollut kautta, olivat lopussa nimen mukaan, myös järjestystä käännettäessä.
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
- Tämä ajettiin ennen kuin lista sai hierarkian nuolet, ryhmän ja säädettävät sarakeleveydet ja lomake
  ominaisuudet ja ryhmän valikon. Niitä ei ole kokeiltu Firefoxissa.
- Laji nimen edessä 27.12.2026, kopiolla, jossa oli 175 varustetta. Uuteen lomakkeeseen näppäin kerrallaan
  kirjoitettu `  ilmapumppu, Koe-Widget` pysyi kentässä täsmälleen kirjoitettuna, alun välilyönnit
  mukaan lukien, ja kenttä **Laji** pysyi tyhjänä. **Tallenna ja lisää seuraava** tallensi lajin
  `ilmapumppu` ja nimen `Koe-Widget`. Seuraavassa lomakkeessa laji oli mukana; nimi `puukko, Koe-Mora`
  tallentui lajiksi `puukko`, ja pilkuton nimi sen jälkeen piti mukana tulleen lajin. Lomakkeella
  kirjoitettu laji `teltta` pysyi ja nimi `Koe-kupoli, oranssi` tallentui pilkkuineen. `Koe-pelkka,`
  tallentui nimeksi sellaisenaan. Varuste, joka oli kannassa nimellä `ilmapumppu, Exped Widget` ilman
  lajia, avattiin ja tallennettiin Enterillä muuttamatta mitään: siitä tuli laji `ilmapumppu` ja nimi
  `Exped Widget`. Samoin osasta `pumppu, suuttimet` tuli laji `pumppu` ja nimi `suuttimet`.
- Omistajan 27.12.2026 ilmoittamaa vikaa, jossa uuden varusteen nimeksi kirjoitettu `ilmapumppu, Exped
  Widget` tallentui ilman lajia silloin, kun laji vielä siirrettiin kirjoitettaessa, ei saatu toistettua:
  samassa Firefoxissa laji siirtyi uudella lomakkeella. Syy jäi selvittämättä.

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
- Ominaisuuksien, säilytyspaikan ja kuvatekstin valinta kentän ehdotuslistasta.
  Kirjoittaminen on kokeiltu, ja ehdotuslistojen sisältö on luettu sivulta.
- Ryhmän valikko ruudunlukijalla, tummassa teemassa ja ikkunassa, jossa valikko ei mahdu kentän alle.
- Rakenteen päivitys versiosta 5 versioon 6 tietokannalla, jossa varusteella on monta kautta, ja
  versiosta 7 versioon 8 tietokannalla, jossa on kausia tai abstrakteja varusteita, ohjelmaa ajamalla.
  Oikeassa tietokannassa jokaisella oli ensin enintään yksi kausi ja lopuksi ei yhtään. Molemmat ovat
  testissä.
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
- Leveällä näytöllä varustelista on raskas lukea. Tämä korjataan yhdessä omistajan kanssa. Sarakkeiden
  leveyttä voi nyt säätää, eivätkä sarakkeet enää veny ikkunan levyisiksi. Oletusleveyksillä lista on
  1251 kuvapistettä leveä, joten sitä kapeammassa ikkunassa se vierii sivusuunnassa.
- Sarakkeiden leveyttä ei voi säätää näppäimistöllä, eikä sarakkeita voi piilottaa tai järjestää
  uudelleen. Näitä ei ole pyydetty.
- Rivin toiminnot. Rivin lopun toimintopainikkeet olivat omistajan mukaan kankeat, ja hän valitsi
  28.12.2026 ehdotetuista vaihtoehdoista sen, joka on nyt tehty: toimintosarake pois, **Poista**
  lomakkeelle ja yksi **Lisää osa** -painike nimen sarakkeeseen. Nämä ehdotetut vaihtoehdot jäivät
  tekemättä, eikä niitä tehdä pyytämättä:
  - painikkeet näkyvissä vain, kun riviä osoitetaan tai se on kohdistettu
  - toimintosarake kiinnitettynä listan alueen oikeaan reunaan
  - kolmen pisteen valikko riville ja sama valikko hiiren oikealla painikkeella
  - rivien valinta valintaruuduilla ja toiminnot sivun yläosaan; tämä sopisi retkilistan poimintaan.

  Lähteinä olivat IBM:n Carbonin ja Red Hatin PatternFlyn taulukko-ohjeet, Nielsen Norman Groupin ohje
  kontekstivalikoista ja Fluent 2:n valikko-ohje.
- Suodatetut näkymät.
- Retkilista, jossa ovat yhdelle retkelle valitut varusteet. Listan pitää voida monistaa uuden retken
  pohjaksi, ja siinä pitää olla valintaruudut, joilla merkitään, mitä on jo pakattu. Omistajan linjaus
  26.12.2026: yhden retken lista ja varastolista ovat samantapaisia listoja. Varastolistassa on kaikki,
  ja retkelle lähtee vain osa. Retkilista tehdään siis samalla listalla kuin varasto, ei erillisenä
  näkymänä omine toimintoineen.
- Retkilistassa varusteelle merkitään, miten se kulkee tällä retkellä: selässä, ahkiossa tai muussa
  kuljetusvälineessä vai päällä. Lista kertoo silloin, paljonko kukin kantotapa kuormittaa. Omistajan
  toive 27.12.2026, keskustelusta, jossa vakioryhmiä verrattiin LighterPackin ryhmiin. Linjaukset:
  - Kantovälineen paino kuuluu kuormaan. Rinkan, ahkion tai kanootin sisällön painoa ei lasketa ilman
    välineen omaa painoa, eikä LighterPackin "Big Three" -lukua tehdä.
  - Merkintä on retkikohtainen. Varaston ominaisuus `puettava` kertoo vain, että varuste on puettavaa
    lajia, ei sitä, onko se tällä retkellä päällä.
  - Toteutustapaa ei ole sovittu.
- Hierarkian nuolten tila ja valittu lajittelu eivät säily sivun latauksen yli, eikä kaikkia kokonaisuuksia
  voi avata tai sulkea kerralla. Näitä ei ole pyydetty.
- Käyttöliittymän siirto kirjastoon React + Fluent UI React 9 + Vite on tehty 26.12.2026 niin, että
  käyttöliittymä tekee saman kuin ennen. Uudet asiat, joita varten siirto tehtiin, ovat tämän listan
  muut kohdat: leveän näytön luettavuus, retkilista ja suodatetut näkymät. Hierarkian nuolet on tehty.
- Fluentin kohdistuksen palautus ei toimi Firefoxissa pelkän hiiren käytön jälkeen, katso "Mitä on
  kokeiltu". Sitä ei ole korjattu.

### Ryhmän jatko

Omistajan havainto 26.12.2026 oli, että kun kategorioita on monta, niiden mukainen järjestys on melko
satunnainen. Ratkaisuksi omistaja valitsi ryhmän erikseen ja sen jälkeen ryhmälle alaryhmät, jotka olivat
ryhmän kanssa yhtä arvoa pilkulla erotettuina. Entisistä kategorioista tuli ensin varusteen kausi, ja
27.12.2026 omistaja siirsi kaudet ominaisuuksiksi ja kenttä **Kausi** poistettiin. Samana päivänä tuli
laji ja omistaja poisti alaryhmät. Nämä on tehty: katso
"Ryhmä, laji ja ominaisuudet" kohdassa "Käyttö". Tekemättä ja sopimatta:

- Suurimmalla osalla varusteista ei ole ryhmää, ja ne ovat listan lopussa nimen mukaan. Omistaja kirjaa
  ryhmät itse.
- Ryhmät eivät ole listassa otsikoituja, avattavia osioita, vaan sarake, jonka mukaan lista on
  järjestyksessä.
- Listaa ei voi rajata ryhmän mukaan valikosta. Haku ryhmän nimellä löytää ryhmän varusteet.
- Osalla on oma ryhmänsä, eikä se peri kokonaisuutensa ryhmää.

Omistaja toi 27.12.2026 Googlen ehdotuksen retkeilyvarusteiden luokittelusta. Siinä on kolme tasoa, ja ne
vastaavat tämän ohjelman kenttiä näin:

| Ehdotuksessa | Tässä ohjelmassa |
|---|---|
| pääkategoria, 8–9 vakioryhmää | **Ryhmä** ja sen kymmenen vakioryhmää, joiden nimet omistaja on muuttanut omikseen tai lisännyt |
| tagit käyttötarkoitukselle ja kaudelle (`talvi`, `sade`, `leiri`) | **Ominaisuudet** |
| liput `is_worn` ja `is_consumable` | **Ominaisuudet** `puettava` ja `kulutustavara` |

Ehdotuksen mukaan pääryhmiä ei kannata tehdä liikaa, esimerkiksi erikseen valaistus, ensiapu ja
sadevaatteet, koska rajaukset ja kaaviot pirstoutuvat. Tekemättä ja sopimatta:

- Varusteiden nykyisiä ryhmiä ei ole muutettu. Tietokannassa oli 27.12.2026 ryhmät `elektroniikka`,
  `ensiapu`, `hygienia`, `kengät`, `kuljetus`, `majoitus`, `työkalut`, `vaatetus`, `vaatteet`,
  `vakiovaruste`, `veneily` ja `yöpyminen`, ja 124 varusteella 168:sta ei ollut ryhmää. Osa näistä on
  ehdotuksen ryhmien osia tai rinnakkaisia nimiä, esimerkiksi `vaatetus` ja `vaatteet` ryhmälle `vaatetus
  ja asusteet`. Yhdistäminen on omistajan päätös.
- Vakioryhmät on kirjoitettu koodiin (`standardGroups` tiedostossa `ui/src/model.ts`), eikä niitä voi
  muokata käyttöliittymästä. Ne olivat ensin Googlen ehdotuksen yhdeksän ryhmää. Omistaja muutti neljä
  nimeä 27.12.2026: `keittiö ja vesi` on `ruokailu`, `hygienia ja ensiapu` on `hygienia ja terveys`,
  `kantovälineet` on `liikkuminen ja kuljetus` ja `navigointi ja työkalut` on `työkalut ja tarvikkeet`.
  Samalla hän päätti, että vakioryhmät ovat valikossa aina ja aina kursiivilla, jolloin ohjelman ei
  tarvitse katsoa, onko ryhmä käytössä. Avustaja poisti ryhmät samana päivänä hetkeksi, kun omistaja
  kysyi, miten käyttämättömän ryhmän saa pois, ja omistaja pyysi ne takaisin. Omistaja lisäsi 28.12.2026
  kymmenennen vakioryhmän `leiri ja tauko`. Samana päivänä hän huomautti, että nimessä `vaatetus ja
  asusteet` sanat ovat eri muodossa, ja vakioryhmän nimi on nyt `vaatteet ja asusteet`. Uuden nimen
  valitsi avustaja. Tietokannassa oli silloin 11 varustetta ryhmässä `vaatetus ja asusteet`. Omistajan
  pyynnöstä niiden ryhmä vaihdettiin samana päivänä uuteen nimeen rajapinnan kautta; muut kentät eivät
  muuttuneet, ja kannasta otettiin sitä ennen kopio `data/varusteet.db.ennen-ryhman-vaihtoa.bak`.
- Tietokannassa oli 27.12.2026 vakioryhmien lisäksi ryhmät `kuljetus`, `liikkuminen`, `veneily` ja
  `yöpyminen`. Niiden yhdistäminen vakioryhmiin on omistajan päätös.
- Omistajan määrittely 27.12.2026: ryhmä on joukko, josta valitaan valikosta ja johon pitää voida lisätä.
  Valikko on tehty Fluentin `Combobox`-komponentilla, johon voi kirjoittaa. Joukkoa ei tallenneta
  erikseen, vaan se kootaan vakioryhmistä ja varusteiden ryhmistä. Siksi ryhmää ei voi nimetä
  uudelleen yhdellä kertaa kaikilta varusteilta, ja itse lisätty ryhmä katoaa valikosta, kun
  viimeinen varuste poistuu siitä. Oma taulu ryhmille korjaisi nämä; siitä ei ole sovittu.
- Ryhmän kenttään voi yhä kirjoittaa minkä tahansa tekstin. Kesken jäänyt nimi, kuten `maj`, tallentuu
  Enterillä uudeksi ryhmäksi, koska Enter on varattu lomakkeen tallennukselle.
- Ehdotuksessa liput erottelevat rinkan peruspainon, päällä kannettavan painon ja kulutustavarat.
  Yhteenveto ei tee tätä erottelua, katso "Ominaisuuksien jatko".

### Lajin jatko

Omistajan määrittely 27.12.2026: listassa on ensin ryhmä ja sen jälkeen laji, ja varusteet jaotellaan
niin, että laji on `kenkä` ja nimi `matalavartinen Altra`. Tehty on kenttä, sarake, haku ja lajittelu,
katso "Ryhmä, laji ja ominaisuudet" kohdassa "Käyttö". Tekemättä ja sopimatta:

- **Nimi.** Omistaja pyysi ehdottamaan parempaa nimeä, jos sellainen löytyy, nyt tai myöhemmin. Avustajan
  ehdotus on **Tyyppi**: retkeilyssä "laji" tarkoittaa helposti harrastuslajia, kuten hiihtoa tai
  melontaa, ja sellainen jaottelu voi tulla myöhemmin retkille. Nimeä ei ole vaihdettu. Koodissa,
  rajapinnassa ja tietokannassa kenttä on `kind`, joten vaihto koskee vain käyttöliittymän tekstejä ja
  tätä ohjetta.
- Nimestä ei eroteta lajia. Omistajan määrittely 27.12.2026 oli, että nimi `tarp, Amok` tarkoittaa lajia
  `tarp` ja nimeä `Amok`. Avustaja teki säännön ensin niin, että laji siirtyi kenttäänsä heti pilkkua
  kirjoitettaessa; omistaja piti kirjoitetun tekstin muuttamista kesken kirjoittamisen törkeänä, ja jako
  siirrettiin tallennukseen. Silloin se jakoi myös vanhan lajittoman varusteen, jonka nimessä oli pilkku,
  esimerkiksi osan `pumppu, suuttimet`. Omistaja poisti koko säännön 28.12.2026, koska se oli liian
  hankala käyttää. Sääntöä käytettäessä jakautuneita nimiä ei ole palautettu.
- Nimistä, joissa laji on mukana, ohjelma ei erota lajia.
- Avustajan valintoja, joita ei ole sovittu: laji valitaan samanlaisesta valikosta kuin ryhmä, ja saman
  ryhmän sisällä lajilliset varusteet ovat ennen lajittomia.
- Laji ei säily **Tallenna ja lisää seuraava** -toiminnossa. Avustaja teki sen ensin säilyväksi; omistajan
  mukaan 27.12.2026 viimeksi käytetty laji on lähes aina väärä ja tyhjä on parempi.
- Lajeja ei tallenneta erikseen, vaan valikko kootaan varusteiden lajeista. Lajia ei siksi voi nimetä
  uudelleen kaikilta varusteilta kerralla.
- Listaa ei voi rajata lajin mukaan valikosta. Haku lajin nimellä löytää lajin varusteet.
- Laji ei ole sidottu ryhmään: sama laji voi olla eri ryhmissä, eikä lajin valinta ehdota ryhmää.
- Osa ei peri kokonaisuutensa lajia.

### Ominaisuuksien jatko

Omistajan määrittely 26.12.2026: varusteilla voi olla ominaisuuksia, kuten kulutustavara ja puettava.
Tehty on kenttä, sarake, haku ja rajaus, katso "Ryhmä, laji ja ominaisuudet" kohdassa "Käyttö". Ominaisuudet ovat
omistajan aiemmin kaudelle määrittelemässä muodossa: yksi teksti, jossa arvot ovat pilkulla erotettuina
ja jonka ohjelma järjestää ennen tallennusta, ei joukko eikä erillinen taulu. Omistaja siirsi kaudet
ominaisuuksiksi 27.12.2026. Tekemättä ja sopimatta:

- Ominaisuudella ei ole vaikutusta mihinkään. Esimerkiksi kulutustavaran täydennystarvetta, määrän
  seurantaa tai eri kohtelua retkilistassa ja puettavan painon erottelua repun painosta ei ole tehty.
  Näistä ei ole sovittu mitään. Omistajan 27.12.2026 tuomassa Googlen ehdotuksessa ominaisuudet
  erottelisivat yhteenvedossa rinkan peruspainon, päällä kannettavan painon ja kulutustavarat.
- Ominaisuudet ovat vapaata tekstiä eikä valmis lista. Ohjelma ei yhdistä eri tavoin kirjoitettuja
  ominaisuuksia, kuten `Puettava` ja `puettava`, eikä poista kahdesti kirjoitettua.
- Osa ei peri kokonaisuutensa ominaisuuksia, eivätkä ominaisuudet säily **Tallenna ja lisää seuraava**
  -toiminnossa. Jälkimmäinen on avustajan valinta: väärin periytynyt ominaisuus jäisi helposti
  huomaamatta.
- Kentän ehdotuslista ehdottaa kokonaisia käytössä olevia tekstejä, ei yksittäistä ominaisuutta pilkun
  jälkeen.
- Listaa voi rajata vain yhdellä ominaisuudella kerrallaan, esimerkiksi ei yhtä aikaa `kesä` ja
  `vakiovaruste`. Haku kahdella sanalla löytää varusteet, joissa molemmat esiintyvät.

### Abstrakti varuste on poistettu

Ohjelmassa oli 26.–27.12.2026 abstrakti varuste: varuste, joka tarkoitti mitä tahansa tietynlaista
varustetta, esimerkiksi `tarppi` tarkoitti "jokin tarppi". Omistaja päätti 27.12.2026 poistaa
ominaisuuden. Valintaruutu, kursiivi listassa, yhteenvedon erillinen luku ja sarake `items.is_abstract`
on poistettu, eikä retkilistaan tule abstrakteja rivejä. Sitä, miten "hyttysteltta tarvitsee jonkin
tarpin" kuvataan, ei ole sovittu uudelleen. Myös suhde **Käytetään yhdessä** poistettiin 27.12.2026;
varusteiden välillä on vain osan ja kokonaisuuden suhde.

### Käyttöliittymän siirrossa tehdyt valinnat

Avustaja teki nämä valinnat siirron yhteydessä. Niitä ei ole sovittu omistajan kanssa, ja ne voi muuttaa:

- **TypeScript.** Tyyppitarkistus löytää väärin käytetyt komponentit ennen selainta.
- **Käännetty käyttöliittymä ei ole versionhallinnassa.** Kansio `dist/` syntyy komennolla
  `npm run build`. Ohjelma käynnistyy ilman sitäkin, ja sen sivu kertoo tarvittavat komennot.
- **Listan logiikalla on testit, komponenteilla ei.** Logiikka on erotettu tiedostoon `ui/src/model.ts`,
  jota Noden testiajuri ajaa ilman selainta ja ilman lisäkirjastoja.
- **Poiston vahvistus on Fluentin dialogi** selaimen oman kysymysikkunan sijaan.
- **Listan sarakkeilla on oletusleveydet**, joita omistaja voi säätää. Aluksi sarakkeet mitoittuivat
  sisällön mukaan; se vaihtui, kun leveyden säätö lisättiin. Oletusleveydet ovat avustajan valitsemia.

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
