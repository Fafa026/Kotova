# Kotova

Siivousvuorojen toiminnanohjauksen demo.

## Demo ja lähdekoodi

* Demo https://fafa026.github.io/Kotova/
* Lähdekoodi https://github.com/Fafa026/Kotova

Kirjautumista ei tarvita. Kaikki tiedot ovat keksittyjä. Demo ei ole yhteydessä oikeisiin järjestelmiin.

Demo avautuu kuluvan viikon maanantaihin, koska esimerkkitilanteet ovat sillä viikolla. Tämä päivä -painike vie nykyiseen päivään.

## Ratkaistu ongelma

Siivousyrityksen työnjohtaja joutuu korjaamaan vuorot käsin, kun työntekijä sairastuu tai tilaus muuttuu. Se vie aikaa ja virheitä tulee helposti.

Demo näyttää vaikutetut vuorot ja ehdottaa korvaajat perusteluineen. Se estää virheelliset osoitukset ja kertoo syyn. Jokainen muutos kirjataan lokiin, ja viimeisimmän muutoksen voi perua.

## Kokeile näin

1. Avaa Vuorot-näkymä ja paina Poikkeustilanne sairaus.
2. Merkitse työntekijä sairaaksi ja katso korvaajaehdotukset.
3. Hyväksy yksi ehdotus.
4. Yritä osoittaa vuoroon työntekijä, jolla on samaan aikaan toinen vuoro. Sovellus estää osoituksen ja kertoo syyn.
5. Avaa muutosloki ja peru viimeisin muutos.
6. Paina Nollaa, jos haluat palauttaa alkutilanteen.

## Mitä demo sisältää

* Päivän vuoronäkymä sekä viikkolista ja kuukausinäkymä.
* Vuorojen lisäys, muokkaus ja poisto.
* Työntekijöiden osaamiset ja työvuorotoiveet.
* Sairauspoissaolon kirjaus ja korvaajaehdotukset.
* Tilausten hallinta, kertatilaukset ja sopimustilaukset.
* Sopimukset toistuvat viikoittain, joka toinen viikko tai kuukausittain. Poikkeuspäivät ohitetaan.
* Vuorojen automaattinen luonti ilman kaksoiskappaleita.
* Tarkistukset osaamiselle, päällekkäisyyksille, 8 tunnin päivärajalle ja 11 tunnin lepoajalle.
* Muutosloki ja viimeisimmän muutoksen peruminen.
* Esimerkkidatan nollaus.

## Tärkeimmät valinnat

**Ei backendiä.** Demo toimii suoraan selaimessa ilman palvelinta, tunnuksia tai oikeita tietoja. Tiedot tallentuvat selaimen localStorage-muistiin.

**Puhtaat funktiot.** Tarkistukset, korvaajalogiikka ja sopimusvuorojen luonti ovat erillään käyttöliittymästä. Niitä voi testata ilman selainta.

**Korvaajien pisteytys.** Ensin poistetaan ehdokkaat, jotka ovat sairaana tai poissa. Samoin poistetaan ne, jotka eivät ole vapaina vuoron aikana, eivät osaa tehtävää tai rikkoisivat työaika- tai lepoaikarajan. Loput järjestetään sen mukaan, onko työntekijä tuttu kohteessa ja kuinka tasaisesti työ jakautuu.

**Samat tarkistukset kaikille vuoroille.** Käsin tehty ja automaattisesti luotu vuoro käyvät läpi samat säännöt. Jos tarkistus epäonnistuu, vuoro jää tilaan Ei tekijää ja muiden vuorojen luonti jatkuu.

**Toivottu työntekijä.** Tilauksessa toive voi olla pelkkä toive tai pakollinen. Pelkkä toive ei estä muiden ehdottamista. Pakollinen toive estää automaattisen osoituksen, jos työntekijä ei ole saatavilla.

## Käynnistä paikallisesti

Tarvitset Node.js 22 tai uudemman ja npm:n.

```sh
npm install
npm run dev
```

Kehityspalvelin näyttää paikallisen osoitteen, yleensä http://localhost:5173/.

Testit, laaduntarkistus ja tuotantoversio ajetaan näin.

```sh
npm test
npm run lint
npm run build
```

Demo julkaistaan GitHub Pagesiin työnkululla `.github/workflows/deploy.yml`.

## Projektin rakenne

* `src/components/` käyttöliittymän sivut ja osat. Tilausten ja viikkonäkymän osat ovat omissa alikansioissaan.
* `src/domain/` tietotyypit sekä kalenteri-, tilaus-, vuoro- ja korvaajalogiikka.
* `src/data/` esimerkkitiedot, päivämäärien generointi ja selaintallennus.
* `src/state/` sovelluksen tila ja muutostoiminnot.
* `src/hooks/` uudelleenkäytettävät React-koukut.
* `src/tests/` Vitest-testit.

## Testaus

`npm test` ajaa 46 testiä, ja ne menevät läpi. Testit kattavat päällekkäisyydet, osaamisvaatimukset, 8 tunnin päivärajan ja 11 tunnin lepoajan. Lisäksi ne kattavat korvaajaehdotukset, sopimusvuorojen laskennan, poikkeuspäivät, vuodenvaihteen, kaksoiskappaleiden eston, perumisen ja tallennuksen.

Myös `npm run lint` ja `npm run build` on ajettu.

Sairastumisen työnkulku, lomakkeen virheilmoitukset ja näppäimistökäyttö kokeiltiin selaimessa. Asettelu tarkistettiin selaimessa työpöydällä sekä 768 ja 375 pikselin leveyksillä. Oikeilla laitteilla ei testattu. Ruudunlukijatestausta ei tehty.

## Tunnetut rajaukset

* Tiedot ovat vain kyseisen selaimen localStorage-muistissa. Nollaa-painike palauttaa alkutilanteen.
* Ei tietokantaa eikä kirjautumista.
* Ei ilmoituksia työntekijöille tai asiakkaille.
* Ei laskutusta eikä kalenterisynkronointia.
* Usean päivän sairausjaksoja ei käsitellä.

## ZIP-paketin käyttö

ZIP-paketti ei sisällä `node_modules`- eikä `dist`-kansiota. Pura paketti ja aja nämä komennot.

```sh
npm install
npm run dev
```
