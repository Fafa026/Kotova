# Kotova

Siivousvuorojen ja tilausten suunnittelun käyttöliittymädemo.

## Demo ja lähdekoodi

- Demo: https://fafa026.github.io/Kotova/
- Lähdekoodi: https://github.com/Fafa026/Kotova

Kirjautumista ei tarvita. Demossa käytetään kuvitteellisia tietoja, eikä se ole yhteydessä tuotantojärjestelmiin.

Vuorot-näkymä avautuu kuluvan viikon maanantaihin, koska esimerkkitilanteet ovat kyseisellä viikolla. **Tämä päivä** -painike siirtää valinnan nykyiseen päivään.

## Mitä demo sisältää

- Päivän vuoronäkymän sekä viikko- ja kuukausikalenterin.
- Vuorojen lisäämisen, muokkaamisen ja poistamisen.
- Työntekijöiden taitojen ja työvuorotoiveiden näkymät.
- Sairauspoissaolon kirjaamisen ja korvaajaehdotukset.
- Tilausten hallinnan ja vahvistettujen tilausten vuoroituksen.
- Vuorosuunnittelun tarkistuksia, kuten osaamisen, päällekkäisyyksien, työajan ja lepoajan huomioimisen.
- Muutoshistorian ja viimeisimmän muutoksen perumisen.

## Käynnistä paikallisesti

Tarvitset Node.js-version 22.22.2–22.x, 24.15.0–24.x tai 26 tai uudemman sekä npm:n.

```sh
npm install
npm run dev
```

Kehityspalvelin tulostaa paikallisen osoitteen, yleensä http://localhost:5173/.

Testit, laaduntarkistus ja tuotantoversion muodostaminen:

```sh
npm test
npm run lint
npm run build
```

Demo julkaistaan GitHub Pagesiin työnkululla `.github/workflows/deploy.yml`.

## Projektin rakenne

- `src/components/` — käyttöliittymän sivut ja osat; tilausten ja viikkonäkymän osat on ryhmitelty alikansioihin.
- `src/domain/` — sovelluksen tietotyypit sekä kalenteri-, tilaus-, vuoro- ja korvaajalogiikka.
- `src/data/` — esimerkkitiedot, päivämäärät ja selaintallennuksen käsittely.
- `src/state/` — sovelluksen demotila ja siihen kohdistuvat muutostoiminnot.
- `src/hooks/` — uudelleenkäytettävät React-koukut, kuten näkymän vaihto ja valintaikkunan hallinta.
- `src/tests/` — Vitest-testit.

## Testaus

`npm test` suoritettiin: **46 testiä meni läpi**. Myös `npm run lint` ja `npm run build` suoritettiin.

Sovellus tarkistettiin selaimessa työpöytänäkymässä sekä 768 ja 375 pikselin leveyksillä. Tarkistusta ei tehty oikeilla laitteilla. Ruudunlukijatestausta ei tehty.

## Tunnetut rajaukset

- Tiedot tallennetaan paikallisesti selaimen `localStorage`-muistiin.
- Demo ei sisällä tietokantaa, laskutusta, työntekijäilmoituksia eikä ulkoista kalenterisynkronointia.

## ZIP-paketin käyttö

ZIP-paketti ei sisällä `node_modules`- eikä `dist`-kansiota. Asenna riippuvuudet ja käynnistä sovellus komennoilla:

```sh
npm install
npm run dev
```
