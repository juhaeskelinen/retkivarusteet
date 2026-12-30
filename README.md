# Retkivarusteet

Retkivarusteet on paikallinen selainohjelma retkeilyvarusteiden kirjanpitoon. Pidä kirjaa siitä,
mitä varusteita sinulla on, missä ne ovat ja paljonko ne painavat. Voit esimerkiksi merkitä
varustepussin osat ja kirjata pussin painon tyhjänä ja täytenä.

Varustetiedot ja kuvat tallentuvat omalle koneellesi SQLite-tietokantaan. Pilvipalvelua tai
käyttäjätiliä ei tarvita.

![Varustelista esimerkkitiedoilla. Keittimen osat näkyvät sisennettyinä.](./docs/varustelista.png)

## Asennus ja käynnistys

Tarvitset **Node.js 24.15:n tai uudemman**. Aja projektin kansiossa:

```sh
npm install
npm run build
npm start
```

Ohjelma avautuu selaimessa osoitteeseen `http://localhost:5087`. Valitse **Lisää varuste**.
Seuraavalla kerralla riittää `npm start`. Pysäytä ohjelma komentoikkunassa näppäimillä **Ctrl+C**.

## Lisätietoa

- [Käyttöohje](./OHJE.md#käyttö) ja [varmuuskopiot](./OHJE.md#tietokanta)
- [Projektin rakenne ja kehityskomennot](./OHJE.md#rakenne)
- [Kehityshistoria](./KEHITYSHISTORIA.md)
