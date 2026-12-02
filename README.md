# Kotova

Kotova on selainpohjainen B2B-siivousyrityksen työvuorosuunnittelusovellus. Sovellus käyttää paikallista 100 työntekijän ja 2 000 kohteen determinististä pohjadataa.

## Ominaisuudet

- Viiden näkymän työpöytäkäyttöliittymä
- Alueittain rajattu avoimien vuorojen näkymä
- Työntekijä × päivä -taulukko
- Sisäänrakennettu sijaisvalinta ja raahaa-pudota-valinta
- Poissaolon kirjaaminen ja vuorojen vapauttaminen avoimiksi
- Perus- ja Ruuhkamalli sekä omien mallien paikallistallennus
- Reaaliaikainen pisteytyksen ja karsinnan esikatselu
- Sivutetut työntekijä-, kohde- ja aluetaulukot
- Globaali monikenttähaku

Kaikki tiedot säilyvät selaimessa. Sovellus ei tarvitse kirjautumista tai taustapalvelinta.

## Käynnistäminen

Vaatii Node.js 22.22.2–22.x, 24.15.0–24.x tai 26+.

```sh
npm install
npm run dev
```

Avaa Vite kehityspalvelimen ilmoittama osoite, yleensä `http://localhost:5173/`.

## Testit ja tuotantoversio

```sh
npm test
npm run lint
npm run build
npm run preview
```

Pohjadata generoidaan deterministisesti ilman oikeita henkilötietoja. Asetusmallien muutokset tallentuvat selaimen `localStorage`-muistiin.
