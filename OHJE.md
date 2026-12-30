# Retkivarusteet: tarkemmat ohjeet

[Alkuun ja asennusohjeeseen](./README.md)

## Käynnistyksen vaihtoehdot

Windowsissa voit käynnistää asennetun ohjelman myös kaksoisnapsauttamalla
[Kaynnista.cmd](./Kaynnista.cmd)-tiedostoa. Ohjelma tulostaa komentoikkunaan selainosoitteen ja
tietokannan polun. Komentoikkunan sulkeminen pysäyttää ohjelman, mutta selaimen välilehden sulkeminen ei.

## Uudelleenkäynnistys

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
  ominaisuuksilla muuta kuin näyttää ne, hakee niistä ja rajaa niillä.

Ryhmä ja laji ovat kumpikin yksi nimi. Pilkku nimessä ei vaikuta lajiin; laji annetaan omassa kentässään.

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
osalla voi olla omia osia. Muuta suhdetta varusteiden välillä ei ole.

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

Aiemmat rakennemuutokset: [rakenneversiot](./KEHITYSHISTORIA.md#tietokannan-rakenneversiot).

### Vedos JSON-muodossa

Tietokannan sisällön saa tekstiksi komennolla:

```
node src/dump.js --out vedos.json
```

| Valitsin | Merkitys | Oletus |
|---|---|---|
| `--data <tiedosto>` | SQLite-tietokannan polku | `data/varusteet.db` projektin juuressa |
| `--out <tiedosto>` | tiedosto, johon vedos kirjoitetaan UTF-8-muodossa | vedos tulostetaan |

Vedos sisältää tietokannan version (`schemaVersion`) ja taulut (`tables`). Siinä ovat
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

Palvelin käyttää Noden sisäänrakennettua `node:sqlite`-moduulia eikä tarvitse npm-kirjastoja.
Käyttöliittymä on tehty Reactilla ja Fluent UI React 9 -komponenteilla. Vite kääntää sen kansioon
`dist/`, josta palvelin tarjoilee sen selaimelle.

```
Kaynnista.cmd        käynnistys kaksoisnapsautuksella
README.md            projektin esittely ja aloitusohje
OHJE.md              tarkemmat käyttö- ja kehitysohjeet sekä sovitut jatkotyöt
KEHITYSHISTORIA.md    aiempien versioiden kokeilut ja päätökset
docs/varustelista.png varustelistan kuva esimerkkitiedoilla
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

Käyttöliittymän lähdekoodi on kansiossa `ui/`.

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

## Seuraavaksi

- **Retkilistat:** valitse varusteet varastolistasta, merkitse pakatut ja käytä aiempaa listaa uuden
  retken pohjana. Painon voi eritellä sen mukaan, mikä on selässä, kuljetusvälineessä tai päällä.
  Myös kantovälineen oma paino lasketaan mukaan.
- **Varustelista:** suodatetut näkymät ja parempi luettavuus leveällä näytöllä.
