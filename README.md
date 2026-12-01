# Kotova — siivousvuorojen toiminnanohjausdemon demo

## 1. Kokeile näin

**Demolinkki (täydennä julkaisun jälkeen):** `https://<käyttäjä>.github.io/<repositorio>/`

**Lähdekoodi:** tämä paikallinen Git-repositorio. Julkinen lähdekoodilinkki syntyy, kun repositorio julkaistaan GitHubiin alla olevilla komennoilla.

Kirjautumista tai demotunnuksia ei tarvita.

**Kolmen minuutin kokeilupolku**

1. Avaa **Vuorot** ja valitse **Poikkeustilanne: sairaus**.
2. Merkitse Liisa sairaaksi ja tarkista korvaajaehdotukset.
3. Hyväksy Oona korvaajaksi.
4. Muokkaa toista vuoroa ja yritä osoittaa siihen samaan aikaan jo työskentelevä Aisha. Sovellus näyttää päällekkäisyysvirheen.
5. Avaa muutosloki ja peru viimeisin onnistunut muutos.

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

Tarvitset Node.js-version **22.19 tai uudemman 22.x-version** tai **24.x-version tai uudemman** sekä npm:n.

```powershell
npm install
npm run dev
npm test
npm run build
```

Kehityspalvelin näyttää paikallisen osoitteen (yleensä `http://localhost:5173/`). Testit ja tuotantokäännös voi ajaa erikseen.

### Julkaisu GitHub Pagesiin

1. Luo GitHubissa tyhjä repositorio (esimerkiksi `kotova-demo`) äläkä lisää sinne aloitus-README:tä.
2. Yhdistä tämä paikallinen repositorio uuteen GitHub-repositorioon ja lähetä `main`-haara:

   ```powershell
   git branch -M main
   git remote add origin https://github.com/KAYTTAJA/REPOSITORIO.git
   git push -u origin main
   ```

3. Valitse repositoriossa **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. Varmista **Actions**-välilehdeltä, että `Test and deploy` -ajo onnistuu. Työnkulku ajaa `npm ci`, `npm test` ja `npm run build` ennen `dist`-kansion julkaisemista.
5. Ensimmäisen onnistuneen ajon jälkeen demolinkki näkyy **Settings → Pages** -sivulla. GitHub-projektisivun alihakemisto huomioidaan Viten base-polussa.

## 5. Tärkeimmät valinnat

- **Ei backendia:** demo toimii ilman palvelintiliä, oikeita henkilötietoja tai yhteyttä tuotantojärjestelmiin. Tallennus on vain kyseisen selaimen `localStorage`-muistissa.
- **Puhtaat funktiot:** sopimusvuorojen generointi, kalenterin laskenta ja vuoron kelpoisuuden tarkistukset ovat käyttöliittymästä erillään, jotta niitä voidaan testata ilman selainta.
- **Korvaajien pisteytys:** kelpoisuustarkistukset rajaavat ensin pois sairaat, vapaalla olevat, vailla vaadittua osaamista olevat tai työaika- ja päällekkäisyysehdot rikkovat työntekijät. Jäljelle jäävät ehdokkaat järjestetään kohteen tuttuuden ja työmäärän tasaisuuden perusteella.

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
- Reitti- ja siirtymäajat ovat esimerkkitietoja, eivät kartta- tai liikennetietoa.
- Julkista GitHub Pages -demolinkkiä ei voi vahvistaa ennen projektin julkaisemista omaan GitHub-repositorioon.
