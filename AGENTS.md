# Ohjeet tekoälyavustajalle

Retkivarusteet on omistajan henkilökohtainen ohjelma retkeilyvarusteiden kirjanpitoon: paikallinen
Node-palvelin, selainkäyttöliittymä ja SQLite-tietokanta. Lue ensin [README.md](./README.md).
Rakenne, kentät, rajapinta ja tarkemmat käyttöohjeet ovat [OHJE.md](./OHJE.md)-tiedostossa.
Tässä tiedostossa on vain se, mitä ohjeista ja koodista ei näe.

## Pysyvät päätökset

- **Älä muuta sitä, mitä ihminen kirjoittaa, kesken kirjoittamisen.** Omistajan sääntö 27.12.2026, ja hänen
  mukaansa jokaisen tekoälyn pitäisi ymmärtää tämä. Kenttään kirjoitettu teksti on kirjoittajan, kunnes
  hän tallentaa lomakkeen. Älä siirrä, jaa, siisti, korjaa tai tyhjennä kentän sisältöä näppäilyn aikana
  äläkä siirrä kohdistinta. Jäsennä, jaa ja siisti syöte vasta, kun lomake tallennetaan. Ehdotus
  toteutuu vain, kun käyttäjä valitsee sen. Avustaja rikkoi tätä tekemällä lomakkeen, joka siirsi lajin
  nimestä omaan kenttäänsä heti pilkkua kirjoitettaessa ja hylkäsi nimen alkuun kirjoitetut välilyönnit;
  omistaja ei ollut pyytänyt sitä. Sama sääntö on omistajan pyynnöstä kirjattu tämän koneen yleisiin
  ohjeisiin tiedostoihin `%USERPROFILE%\.copilot\copilot-instructions.md` ja
  `%APPDATA%\Code\User\prompts\omistajan-saannot.instructions.md`.
- **Palvelin pysyy ilman npm-riippuvuuksia; käyttöliittymä on React + Fluent UI React 9 + Vite.** Omistaja
  valitsi Noden keveyden takia, joten palvelimessa (`src/`) käytetään vain Noden omia moduuleja
  (`node:sqlite`, `node:http`, `node:test`). Käyttöliittymäkirjaston omistaja päätti 26.12.2026, koska hän
  on käyttänyt samaa yhdistelmää ennenkin ja haluaa oppia lisää tästä yhdestä tavasta. Tee käyttöliittymä
  siis Fluentin komponenteilla ja sen dokumentoimilla tavoilla, älä omilla korvikkeilla. npm-paketteja
  lisätään vain käyttöliittymälle ja vain tarpeeseen; palvelimen koodi ei tuo niitä.
- **Käyttöliittymän logiikka pidetään erillään Reactista** tiedostossa [ui/src/model.ts](./ui/src/model.ts),
  jotta sitä voi testata Noden testiajurilla ilman selainta ja ilman testikirjastoja. Node ajaa
  TypeScriptin poistamalla tyypit: tuonneissa on pääte `.ts`, eikä koodissa käytetä `enum`ia tai muuta,
  mitä ei voi poistaa. Muut siirrossa tehdyt valinnat ovat
  [kehityshistoriassa](./KEHITYSHISTORIA.md#käyttöliittymän-siirrossa-tehdyt-valinnat).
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
  mikään kenttä ei käytä sitä omaan tarkoitukseensa. Ainoa poikkeus ovat ryhmän ja lajin valikot: Enter
  valitsee nimen, johon on siirrytty nuolinäppäimillä, kuten valikoissa yleensä. Fluentin `Combobox` käyttäisi
  Enteriä myös valikon avaamiseen ja sulkemiseen; `ui/src/ChoiceCombobox.tsx` ottaa näppäimen silloin
  lomakkeelle. Älä poista sitä käsittelyä.
- **Varusteella on yksi ryhmä.** Omistajan valinta 26.12.2026: lista on järjestyksessä
  ryhmän mukaan, koska monta arvoa saavalla kentällä varusteella ei ole yhtä paikkaa järjestyksessä.
  Ryhmä on yksi nimi. Sillä oli 26.–27.12.2026 alaryhmät, jotka seurasivat ryhmää pilkulla erotettuina
  (`vakiovaruste, kesä`). Omistaja poisti alaryhmät 27.12.2026, kun laji tuli. Älä tuo niitä takaisin.
- **Listassa on ensin ryhmä, sitten laji ja sitten nimi.** Omistajan määrittely 27.12.2026: laji kertoo,
  mikä varuste on, ja nimi, mikä niistä (laji `kenkä`, nimi `matalavartinen Altra`). Kenttä on
  rajapinnassa `kind` ja tietokannassa `items.kind`. Omistaja pyysi ehdottamaan nimelle "laji" parempaa,
  jos sellainen löytyy, myös myöhemmin; avustajan ehdotus **Tyyppi** on [kehityshistoriassa](./KEHITYSHISTORIA.md#lajin-jatko),
  eikä nimeä ole vaihdettu. Osien sisennys ja avausnuoli ovat sarakkeessa **Nimi**, vaikka se ei ole
  ensimmäinen.
- **Nimestä ei eroteta lajia.** Omistaja määritteli 27.12.2026, että nimi `tarp, Amok` tarkoittaa lajia
  `tarp` ja nimeä `Amok`, ja poisti säännön 28.12.2026, koska se oli liian hankala käyttää. Nimi
  tallentuu sellaisena kuin se on kirjoitettu, pilkkuineen. Älä tuo jakoa takaisin, älä muunna olemassa
  olevia nimiä äläkä palauta säännön aikana jakautuneita nimiä pyytämättä.
- **Ominaisuudet ovat teksti, ei joukko.** Omistajan määrittely 26.12.2026: varusteilla voi olla
  ominaisuuksia, kuten kulutustavara ja puettava. Ne ovat merkkijono, jossa arvot ovat pilkulla
  erotettuina ja jotka järjestetään aakkosjärjestykseen ennen tietokantaan kirjoittamista. Lomakkeessa
  se on tavallinen tekstikenttä ilman merkkejä ja ilman painiketta **Lisää**. Älä tee siitä listaa,
  joukkoa tai omaa tauluaan äläkä poista toistuvia arvoja pyytämättä. Kenttä on rajapinnassa
  `attributes` ja tietokannassa `items.attributes`. Käyttöliittymässä kentän nimi on omistajan
  päätöksellä 27.12.2026 **Ominaisuudet**; sitä ennen se oli Attribuutit. Omistaja ei ole määritellyt, mitä ominaisuus saa
  aikaan, joten älä rakenna niiden varaan toimintaa pyytämättä.
- **Listan rivi avaa varusteen.** Omistajan määrittely 27.12.2026: napsautus missä tahansa sarakkeessa
  avaa lomakkeen. Rivin painikkeet (osien nuoli ja **Lisää osa**) ja nimen linkki tekevät oman tehtävänsä (`openOnClick` tiedostossa
  `ui/src/GearTable.tsx` ohittaa napsautukset niihin). Nimen linkki pidetään, koska se on näppäimistön
  reitti lomakkeeseen.
- **Kausi on ominaisuus, ei oma kenttänsä.** Omistaja määritteli tekstimuodon alun perin kentälle
  **Kausi** (aiemmin kategoriat ja tunnisteet; `categories`, taulu `item_categories` rakenneversioissa
  2–5, `items.season` versioissa 6–7). Hän siirsi kaudet ominaisuuksiksi 27.12.2026, ja kenttä
  poistettiin rakenneversiossa 8. Älä tuo sitä takaisin.
- **Ryhmä valitaan valikosta, johon voi lisätä.** Omistajan määrittely 27.12.2026: ryhmä on joukko, josta
  valitaan valikosta, ja joukkoon pitää voida lisätä. Uusi ryhmä lisätään kirjoittamalla. Joukkoa ei
  tallenneta erikseen: itse lisätty ryhmä poistuu valikosta, kun yksikään varuste ei kuulu siihen.
- **Vakioryhmät ovat valikossa aina ja aina kursiivilla.** Omistajan määrittely 27.12.2026: `majoitus`,
  `nukkuminen`, `liikkuminen ja kuljetus`, `ruokailu`, `vaatteet ja asusteet`, `hygienia ja terveys`,
  `elektroniikka`, `työkalut ja tarvikkeet` ja `ruoka ja juoma`, ja 28.12.2026 lisätty `leiri ja tauko`
  (`standardGroups` tiedostossa `ui/src/model.ts`). `vaatteet ja asusteet` oli 28.12.2026 asti `vaatetus
  ja asusteet`: omistaja huomautti, että sanat olivat eri muodossa, ja avustaja valitsi uuden nimen.
  Varusteiden ryhmät vaihdettiin vasta, kun omistaja pyysi sitä erikseen. Kursiivi ei riipu siitä, onko ryhmässä varusteita: omistaja halusi, ettei sitä
  tarvitse katsoa. Nimet ovat omistajan omat; lista oli ensin Googlen ehdotus, ja omistaja muutti siitä
  neljä nimeä. Avustaja poisti listan kerran kysymättä ja omistaja pyysi sen takaisin: älä poista
  vakioryhmiä, älä muuta niiden nimiä, älä pakota varusteita niihin äläkä muuta omistajan kirjaamia
  ryhmiä pyytämättä.
- **Varusteen nimi listassa on perustekstin värinen.** Omistajan määrittely 27.12.2026. Nimi on edelleen
  linkki, koska se on näppäimistön reitti lomakkeeseen, mutta ei sininen.
- **Vastaa kysymykseen ensin.** Omistaja ei näe tekstiä, joka kirjoitetaan ennen työkalukutsuja, eikä
  kyselylomake aina tavoita häntä. Kun hän kysyy jotain, koko vastaus ja mahdolliset vaihtoehdot
  kirjoitetaan vuoron viimeiseen viestiin. Älä viittaa vaihtoehtoihin, joita siinä ei ole.
- **Varusteiden välillä on vain osan ja kokonaisuuden suhde.** Omistajan määrittely 27.12.2026: suhde
  **Käytetään yhdessä** poistettiin (taulu `links`, kenttä `usedWith`, rakenneversio 10). Lomakkeen kenttä
  **Kuuluu varusteeseen** liittää varusteen kokonaisuuteen, ja painike **Lisää osa varusteeseen**
  tallentaa lomakkeen ja avaa lomakkeen uudelle osalle. Älä tuo toista suhdetta takaisin pyytämättä.
- **Seuraavaan lomakkeeseen siirtyvät vain ryhmä ja kokonaisuus.** Omistajan mukaan 27.12.2026 viimeksi
  käytetty laji on seuraavalle varusteelle lähes aina väärä, joten laji jää tyhjäksi. Ominaisuudet eivät
  siirry myöskään.
- **Avattu kokonaisuus näkyy aina kokonaan.** Omistajan määrittely 28.12.2026: jos kokonaisuus on avattu,
  sen pitää näkyä kokonaan riippumatta siitä, onko haku päällä. Haku ja rajaus eivät siis jätä listassa
  olevan kokonaisuuden osia pois (`visibleRows` tiedostossa `ui/src/model.ts`); ennen ne näyttivät
  osuman kokonaisuudesta vain hakuun osuvat osat. Hakuun osumattomat rivit ovat himmeämmällä tekstillä
  (`match` rivillä, `aside` tiedostossa `ui/src/GearTable.tsx`); himmennys oli tekijän lisäys, ja omistaja
  hyväksyi sen 28.12.2026, joten älä poista sitä. Tekijän valinta, jota omistaja ei ole määritellyt:
  yhteenveto laskee myös himmeät rivit.
- **Rivillä on vain Lisää osa; muu on lomakkeella.** Omistajan valinta 28.12.2026: rivin lopun
  toimintosarake oli kankea, joten se poistettiin. **Poista** on lomakkeella ja **Lisää osa** sarakkeen
  **Nimi** lopussa. Älä tuo toimintosaraketta, muokkauspainiketta tai rivin poistopainiketta takaisin
  pyytämättä. Tekijän valintoja: painike on sarakkeen oikeassa reunassa eikä heti nimen perässä, jotta
  painikkeet ovat allekkain, ja se on rivin tekstejä vaaleampi; vahvistus avautuu lomakkeen päälle
  (`removing` tiedostossa `ui/src/App.tsx`), ja lomake sulkeutuu vasta, kun poisto vahvistetaan.
- **Kokonaisuuden voi punnita osineen.** Omistajan määrittely 28.12.2026: hän kirjaa painon pussille
  tyhjänä, joillekin osille ja pussille täytenä. Tyhjän paino on **Paino, g/kpl** (`weightGrams`) ja täyden
  **Paino osineen, g** (`weightWithPartsGrams`, rakenneversio 11). Punnittu paino korvaa lasketun summan
  (`totalGrams`), eikä yhteenveto laske punnitun kokonaisuuden osia (`countedGrams` tiedostossa
  `ui/src/model.ts`). Osien omat painot säilyvät ja näkyvät. Älä pakota valitsemaan kokonaisuuden ja osien
  painon väliltä. Tekijän valintoja, joita omistaja ei määritellyt: kentän nimi, se että punnittu paino
  on koko rivin paino eikä kerry määrällä, ja se että ohjelma ei vertaa sitä osien summaan.
- **Paino ja määrä ovat listassa yksi sarake.** Omistajan määrittely 27.12.2026: pelkkä paino, kun määrä
  on 1, ja "paino yhteensä / määrä", kun kappaleita on useita, esimerkiksi `900 g / 2`. Sarakkeita
  **Paino/kpl**, **Määrä** ja **Paino yht.** ei enää ole; älä tuo niitä takaisin pyytämättä. Sarake lajittelee
  yhteispainon mukaan (`SortKey` `weight`). Omistaja ei määritellyt näitä, vaan ne ovat tekijän valintoja:
  määrällä on painon jälkeen oma paikkansa, jotta painot pysyvät allekkain (`pieces` tiedostossa
  `ui/src/GearTable.tsx`); painoton usean kappaleen varuste näkyy muodossa `/ 3`; kokonaisuuden paino on
  paino osineen kuten ennen sarakkeessa **Paino yht.**; kappalepaino on solun vihjeessä.
- **Vain lista vierii.** Omistajan toive 27.12.2026: sivun yläosa painikkeineen ei vieri. Sivu on ikkunan
  korkuinen (`page` tiedostossa `ui/src/App.tsx`), lista vierii omassa alueessaan (`scroller` tiedostossa
  `ui/src/GearTable.tsx`) ja sen sarakeotsikot pysyvät alueen yläreunassa (`position: sticky`). Myös
  alareunan yhteenveto pysyy paikallaan. Fluentissa ei ole tähän omaa komponenttia; tämä on asettelua
  Fluentin taulukon ympärillä.
- **Lista siirtyy viimeksi lomakkeella olleeseen varusteeseen.** Omistajan toive 27.12.2026: kun lomake
  sulkeutuu, varusteen rivi vieritetään näkyviin ja kohdistus siirtyy sen nimeen (`closings` ja `marked`
  tiedostossa `ui/src/GearTable.tsx`). Rivi on lisäksi merkitty Fluentin rivin taustavärillä
  (`appearance="neutral"`), koska selain näyttää kohdistuskehyksen vain näppäimistöä käytettäessä; merkintä
  on avustajan lisäys.
- **Listassa ei ole hankintapäivää eikä hintaa.** Omistajan määrittely 27.12.2026: ne ovat vain
  lomakkeella. Listassa ja lomakkeella **Merkki / malli** on ennen kenttää **Ominaisuudet**. Lomakkeella
  **Merkki / malli** ja **Kuuluu varusteeseen** ovat samalla rivillä vierekkäin (omistajan määrittely
  27.12.2026). Kenttä **Paino osineen, g** on painon ja määrän jälkeen, kentän **Säilytyspaikka** vieressä;
  paikka on tekijän valinta.
- **Retkilista ja varastolista ovat sama lista.** Omistajan linjaus 26.12.2026: varastolistassa on kaikki
  ja retkelle lähtee osa. Tee listaan tulevat ominaisuudet niin, että ne toimivat molemmissa.
- **Abstraktia varustetta ei ole.** Ohjelmassa oli 26.–27.12.2026 abstrakti varuste ("mikä tahansa
  tarppi käy"), joka erottui listassa kursiivilla eikä ollut varaston yhteenvedossa. Omistaja päätti
  27.12.2026 poistaa ominaisuuden, ja se poistettiin rakenneversiossa 8. Älä tuo sitä takaisin äläkä
  rakenna tilalle tyyppihierarkiaa tai vaatimusten tarkistusta pyytämättä.

## Työtavat

- Dokumentaatio on osa jokaista muutosta. Päivitä README ja tarkemmat ohjeet siltä osin kuin nykyinen
  toiminta muuttuu. Kirjaa kokeilut ja niiden rajaukset [kehityshistoriaan](./KEHITYSHISTORIA.md#mitä-on-kokeiltu),
  ei README:hen. Komentorivityökalun käyttöohje on myös
  tiedoston alussa kommenttina (`src/main.js`, `src/dump.js`).
- Omistajan kuvaamat suunnitelmat ja myöhemmäksi jätetyt asiat kirjataan
  [OHJE.md:n kohtaan Seuraavaksi](./OHJE.md#seuraavaksi). Se on avointen asioiden ainoa lista.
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
- Älä anna `FluentProvider`-elementille asettelutyylejä. Fluent kopioi sen luokat elementteihin, jotka se
  tekee sivun loppuun valikoille ja dialogeille. Kun luokassa oli `min-height: 100vh`, ryhmän valikon
  elementti peitti koko ikkunan ja nieli hiiren napsautukset: valikko ei avautunut hiirellä, vaikka
  näppäimillä avautui. Sivun asettelu on siksi omassa `div`-elementissään tiedostossa `ui/src/App.tsx`.
- Lomakkeen ruudukon sarakkeet ovat `minmax(0, 1fr)`, jotta ne ovat yhtä leveät. Silloin sarakkeessa oleva
  `Select` pitää päästää kapenemaan (`min-width: 0` sekä juurelle että `select`-osalle), muuten se on
  pisimmän vaihtoehtonsa levyinen ja lomake vierii sivusuunnassa.
- Selaintesteissä `getByRole('option')` löytää myös `Select`-valikoiden vaihtoehdot. Ryhmän valikon rivit
  ovat `.fui-Option`, ja ne ovat sivulla piilotettuina myös silloin, kun valikko on kiinni mutta kentässä on
  kohdistus: tarkista näkyvyys elementistä `.fui-Listbox`.
- Listan sarakkeiden leveyden säätö (`useTableColumnSizing_unstable`) olettaa, että solun leveyteen ei
  kuulu täyte. Älä anna listan soluille `box-sizing: border-box`: otsikot ja solut eivät silloin osu
  kohdakkain. Lista on tehty ilman taulukkoelementtejä (`noNativeElements`), joten rivit ja solut ovat
  `div`-elementtejä rooleineen, eivätkä `tr`- ja `td`-valitsimet löydä niitä.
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
