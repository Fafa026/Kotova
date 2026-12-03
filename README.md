# Kotova

Kotova on selainpohjainen B2B-siivousyrityksen työvuorosuunnittelusovellus. Sovellus käyttää paikallista 40 työntekijän ja 30 asiakkaan/kohteen determinististä pohjadataa.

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
- Aloitussivu ja viisi paikallisesti tallennettavaa opastettua tehtävää

Kaikki tiedot säilyvät selaimessa. Sovellus ei tarvitse kirjautumista tai taustapalvelinta.

## Postinumeroaineiston lähde

Kuntien ja alueiden postinumerot on laadittu Postin julkaiseman sivun
[Postinumerot ja postinumeroalueet Suomessa](https://www.posti.fi/postinumeroalueet)
perusteella. Sivulla kerrotaan, että postinumerot ovat viisinumeroisia ja
että samoja kuntarajoja ylittäviä postinumeroita sekä useita numeroita
samassa kunnassa on käytössä.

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
