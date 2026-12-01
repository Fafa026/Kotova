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

## 4. Käynnistysohje

Tarvitset Node.js-version 22.12 tai uudemman sekä npm:n.

npm install
npm run dev
npm test
npm run build

Kehityspalvelin näyttää paikallisen osoitteen, yleensä http://localhost:5173/.

### Julkaisu

Demo julkaistaan GitHub Pagesiin GitHub Actions -työnkululla, joka on tiedostossa .github/workflows/deploy.yml. Työnkulku ajaa npm ci, npm test ja npm run build ennen kuin dist-kansio julkaistaan. Viten base-polku on /Kotova/.
