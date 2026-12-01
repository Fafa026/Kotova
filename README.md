# Kotova

Siivousvuorojen toiminnanohjauksen demo

## 1. Kokeile näin

Demolinkki: https://fafa026.github.io/Kotova/

Lähdekoodi: https://github.com/Fafa026/Kotova

Kirjautumista tai demotunnuksia ei tarvita. Kaikki tiedot ovat keksittyjä.

Kolmen minuutin kokeilupolku

1. Avaa Vuorot-näkymä ja valitse sairastumisen käsittely.
2. Merkitse Liisa sairaaksi ja katso korvaajaehdotukset.
3. Hyväksy Oona korvaajaksi.
4. Muokkaa toista vuoroa ja yritä osoittaa siihen Aisha, joka työskentelee samaan aikaan. Sovellus näyttää päällekkäisyysvirheen.
5. Avaa muutosloki ja peru viimeisin onnistunut muutos.
6. Paina lopuksi Nollaa demodata, jos haluat palauttaa alkutilanteen.

## 2. Ratkaistu ongelma

Demo kokoaa siivousvuorot ja tilaukset samaan näkymään, jotta työnjohtaja voi havaita tekijättömät vuorot ja tehdä päiväkohtaisia muutoksia. Poissaolon yhteydessä sovellus ehdottaa sopivia korvaajia ja tarkistaa osaamisen, päällekkäisyydet, työajan sekä lepoajan. Tiedot ovat kuvitteellisia, eikä sovellus yhdisty yrityksen tuotantojärjestelmiin.

## 3. Ominaisuudet

- Päivä-, viikko- ja kuukausinäkymä sekä vuorojen lisäys, muokkaus ja poisto.
- Sairauspoissaolon kirjaus ja korvaajaehdotukset.
- Työntekijöiden taitojen ja työvuorotoiveiden huomiointi.
- Päällekkäisyyden, osaamisen, 8 tunnin työpäivän ja 11 tunnin lepoajan tarkistukset.
- Tilausten hallinta, yksittäisen tilauksen vuoroitus ja sopimusvuorojen generointi.
- Muutosloki ja viimeisimmän muutoksen peruminen.
- Esimerkkidata palautuu selaimen tallennustilan puuttuessa tai rikkoutuessa.

## 4. Käynnistysohje

Tarvitset Node.js-version 22.22.2–22.x, 24.15.0–24.x tai 26 tai uudemman sekä npm:n.

```sh
npm install
npm run dev
npm test
npm run build
```

Kehityspalvelin näyttää paikallisen osoitteen, yleensä http://localhost:5173/.

### Julkaisu

Demo julkaistaan GitHub Pagesiin GitHub Actions -työnkululla, joka on tiedostossa .github/workflows/deploy.yml. Työnkulku ajaa npm ci, npm test ja npm run build ennen kuin dist-kansio julkaistaan. Viten base-polku on /Kotova/.

## 5. Tärkeimmät valinnat

- **Ei backendia:** demo toimii ilman palvelintiliä, oikeita henkilötietoja tai yhteyttä tuotantojärjestelmiin. Tallennus on vain kyseisen selaimen `localStorage`-muistissa.
- **Puhtaat funktiot:** sopimusvuorojen generointi, kalenterin laskenta ja vuoron kelpoisuuden tarkistukset ovat käyttöliittymästä erillään, jotta niitä voidaan testata ilman selainta.
- **Korvaajien pisteytys:** kelpoisuustarkistukset rajaavat ensin pois sairaat työntekijät, ne jotka eivät ole vapaana vuoron aikana, vailla vaadittua osaamista olevat sekä työaika- tai päällekkäisyysehtoja rikkovat ehdokkaat. Jäljelle jäävät ehdokkaat järjestetään kohteen tuttuuden ja työmäärän tasaisuuden perusteella.

## 6. Projektin rakenne

- `src/components/` — vuorot, tilaukset, työtoiveet ja viikkonäkymä.
- `src/domain/` — aikataulu-, validointi-, korvaaja- ja sopimuslogiikka.
- `src/data/` — kuvitteelliset lähtötiedot ja selaintallennus.
- `src/tests/` — Vitest-testit.
- `public/` — staattiset ikonit.
- `vanha-versio/` — aiempi itsenäinen HTML/CSS/JavaScript-demo.
- `.github/workflows/` — testaus- ja GitHub Pages -julkaisutyönkulku.

## 7. Testaus

`npm test` ajaa 46 Vitest-testiä. Ne kattavat vuorojen kelpoisuuden ja korvaajaehdotukset, sopimusvuorojen luonnin ja synkronoinnin, peruuttamisen, poikkeuspäivät, kalenterin viikkonumeroinnin, tallennuksen ja esimerkkidatan. `npm run lint` ja `npm run build` on myös ajettu.

Selaimessa kokeiltiin sairastumisen ja korvaajan työnkulku, virheellinen vuoro-osoitus ja peruminen sekä tilauslomakkeen virheilmoitus. Näppäimistökäyttöä kokeiltiin lomakkeessa sekä viikko- ja kuukausinäkymässä. Näkymän leveyksiä tarkistettiin selaimessa 1440, 768 ja 375 pikselissä; tarkistusta ei tehty oikeilla laitteilla. Ruudunlukijatestausta ei tehty.

## 8. Tunnetut rajoitteet ja keskeneräiset asiat

- Ei oikeaa tietokantaa; tiedot säilyvät vain paikallisen selaimen `localStorage`-muistissa.
- Ei työntekijäilmoituksia, laskutusta tai kalenterisynkronointia.
- Ei usean päivän sairausjaksojen käsittelyä.
