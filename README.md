# Kotova

Työnjohdon demo siivousyrityksen sijaishakuun.

## Demo ja lähdekoodi

* Demo https://fafa026.github.io/Kotova/
* Lähdekoodi https://github.com/Fafa026/Kotova

Kirjautumista ei tarvita. Kaikki tiedot ovat keksittyjä. Demo ei ole yhteydessä oikeisiin järjestelmiin.

## Ratkaistu ongelma

Kun siivooja sairastuu, työnjohtaja joutuu etsimään sijaisen käsin. Hän tarkistaa, kuka on vapaana, ehtiikö hän paikalle ja ylittyykö työaika. Se vie aikaa ja virheitä tulee helposti.

Demo vapauttaa sairastuneen vuorot avoimiksi käynneiksi. Sovellus rajaa pois ehdokkaat, jotka eivät kelpaa, ja järjestää loput pisteiden mukaan. Jokaisen ehdokkaan pisteet näkyvät erittelynä. Hylätyistä ehdokkaista näkyy syy.

## Kokeile näin

Sovellus aukeaa aloitussivulle. Siellä on viisi tehtävää. Ne merkitään tehdyiksi automaattisesti, kun teet toiminnon. Niitä ei voi merkitä käsin.

1. Ilmoita sairastuminen. Paina Ilmoita poissaolo ja tallenna poissaolo.
2. Etsi sijainen. Avaa Työvuorolista, valitse avoin käynti ja anna se sopivalle sijaiselle.
3. Anna vuoroja viidelle eri työntekijälle. Laskuri näyttää edistymisen.
4. Vertaa malleja. Avaa Asetukset, vaihda mallia tai liikuta pisteytyksen liukusäädintä ja katso, miten järjestys muuttuu.
5. Hae dataa. Käytä yläpalkin hakua.

Jos haluat aloittaa alusta, paina Nollaa demo.

## Mitä demo sisältää

* Aloitus. Esittely, datasta lasketut määrät ja viisi ohjattua tehtävää.
* Työvuorolista. Avoimet käynnit, aluevälilehdet, viikon valinta ja poissaolon ilmoittaminen. Käynnin voi antaa sijaiselle klikkaamalla tai raahaamalla.
* Työntekijät. Lista ja haku.
* Kohteet. Lista kohteista ja asiakkaista, haku ja asiakkaan poistaminen.
* Asetukset. Kaksi valmista mallia, enimmäissiirtymä, ylityön salliminen, kolme pisteytyksen liukusäädintä ja esikatselu, joka päivittyy heti.

Sovellus tarkistaa jokaisen osoituksen. Se estää päällekkäisen vuoron, liian pitkän siirtymäajan ja poissaolevan työntekijän. Ylityö on estetty, ellei se ole sallittu mallissa.

Esimerkkidatassa on 40 työntekijää, joista 12 on kiertäviä sijaisia, 30 kohdetta ja asiakasta sekä 20 avointa käyntiä nollauksen jälkeen. Data on tarkoituksella pieni, jotta demoa on helppo käyttää.

## Tärkeimmät valinnat

**Ei backendiä.** Demo toimii suoraan selaimessa ilman palvelinta, tunnuksia tai oikeita tietoja.

**Puhtaat funktiot.** Pisteytys ja tarkistukset ovat erillään käyttöliittymästä. Niitä voi testata ilman selainta.

**Sama pisteytys kaikkialla.** Työvuorolista ja asetusten esikatselu käyttävät samaa laskentaa.

**Selitettävät päätökset.** Ensin poistetaan ehdokkaat, jotka rikkovat kovia rajoja, ja syy tallennetaan. Loput pisteytetään viidellä tekijällä: siirtymä, sijaisen rooli, kohteen tuntemus, yhteinen kieli ja päivän kuorma. Kolmea niistä voi säätää liukusäätimellä, ja ne ovat siirtymä, tuttuus ja kuorma. Rooli ja kieli ovat kiinteät.

**Tehtävät täyttyvät toiminnoista.** Aloitussivun tehtävät lasketaan tapahtumista. Hylätty toiminto ei täytä tehtävää.

## Käynnistä paikallisesti

Tarvitset Node.js 22:n tai uudemman ja npm:n.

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

* `src/components/` käyttöliittymän sivut ja osat.
* `src/domain/` pisteytys, tarkistukset ja muu logiikka.
* `src/data/` esimerkkidata ja ohjatut tehtävät.
* `src/hooks/` uudelleenkäytettävät koukut, kuten reititys.
* `src/tests/` Vitest-testit.

## Testaus

`npm test` ajaa 40 testiä, ja ne menevät läpi. Testit kattavat pisteytyksen järjestyksen ja erittelyn, aloitustehtävien etenemisen, näkymät ja reitityksen, demon nollauksen sekä datan yksilöllisyyden. Myös `npm run lint` ja `npm run build` on ajettu.

Aloitustehtävät kokeiltiin selaimessa alusta loppuun. Aloitussivun asettelu tarkistettiin 768 pikselin leveydellä. Ruudunlukijatestausta, eri selainten testausta ja testausta oikeilla laitteilla ei tehty.

## Tunnetut rajaukset

* Vain aloitustehtävien merkinnät tallentuvat selaimeen. Vuoro-, poissaolo- ja asetusmuutokset säilyvät vain istunnon ajan.
* Asetusmalleja tai liukusäätimien arvoja ei voi tallentaa.
* Osoitteet ovat keksittyjä, eivätkä ne välttämättä vastaa oikeita postinumeroalueita.
* Ei tietokantaa, kirjautumista, ilmoituksia, laskutusta eikä kalenterisynkronointia.

## ZIP-paketin käyttö

ZIP-paketti ei sisällä `node_modules`- eikä `dist`-kansiota. Pura paketti ja aja nämä komennot.

```sh
npm install
npm run dev
```
