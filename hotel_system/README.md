# Hotel Demo

## Kehityskäyttö

Tarvitset Node.js 24:n ja npm:n.

```powershell
npm ci
npm run dev
```

Komento käynnistää käyttöliittymän Vite-palvelimella sekä API-palvelimen. Vite välittää `/api`-pyynnöt API:lle.

## Varausten tallennus

Varaukset tallennetaan Node.js:n `node:sqlite`-moduulilla SQLite-tietokantaan tiedostoon `data/hotel.sqlite`. Tietokanta luodaan automaattisesti. Kehityskäytön tietokanta on `.gitignore`-tiedostossa, eikä sitä tallenneta Git-repositorioon. Node voi näyttää käynnistyessä SQLite-moduulin kokeellisuudesta kertovan varoituksen.

## Käyttäjätilit

Asiakas voi luoda tilin ja kirjautua sisään. Salasanasta tallennetaan vain satunnaisella suolalla laskettu scrypt-tiiviste. Kirjautuminen käyttää satunnaista, tietokantaan tiivisteenä tallennettavaa istuntotunnistetta sekä HttpOnly- ja SameSite-cookiea; tuotantotilassa cookie merkitään myös Secure-attribuutilla. Istunto vanhenee seitsemän päivän kuluttua.

Julkinen rekisteröityminen luo asiakasroolin, mutta tässä koulutehtävän esittelyversiossa mikä tahansa sisäänkirjautunut tili voi avata `/staff`-sivun ja hallita kaikkia varauksia. Varausrajapinta edellyttää edelleen kirjautumista; julkinen saatavuushaku palauttaa vain varattujen huoneiden tunnisteet. Tämä käyttöoikeusmalli on tarkoitettu vain koulutehtävän esittelyyn, ei tuotantokäyttöön.

Luo henkilökuntatili paikallisessa kehityksessä komennolla:

```powershell
npm run create-staff -- henkilosto@example.com
```

Dockerissa käytössä olevaan tietokantaan henkilökuntatili luodaan näin:

```powershell
docker compose exec hotel-system node server/accounts/createStaff.js henkilosto@example.com
```

Komento luo vahvan alkusalasanan ja näyttää sen kerran. Toimita salasana tilin käyttäjälle turvallisesti. Vanhoihin tai henkilökunnan luomiin varauksiin ei arvata asiakasomistajaa; ne näkyvät henkilökunnalle, kunnes niiden omistajuus sovitaan erikseen.

## Sivut

- Etusivu (`/`) sisältää huonehaun.
- Huoneet (`/rooms`) näyttää saatavilla olevat huoneet ja niiden esittelysivut (`/rooms/<id>`).
- Varaukset (`/reservations`) sisältää varausten tarkastelun ja hallinnan.
- Henkilökunnan kirjautuminen (`/staff/login`) on erillinen asiakastilin kirjautumisesta. Esittelyversiossa kaikki sisäänkirjautuneet tilit voivat käyttää henkilökunnan työtilaa (`/staff`) ja hallita kaikkia varauksia.
- Oma tili (`/account`) sisältää kirjautumisen ja asiakastilin luonnin.

```powershell
npm test
npm run build
npm run lint
```

Dockerilla sovellus ja pysyvä tietokantavolyymi käynnistetään komennolla:

```powershell
docker compose up --build
```

Sovellus on osoitteessa `http://localhost:3000`. Tietokanta säilyy Docker-volyymissa myös kontin uudelleenluonnin jälkeen.

## Jenkins CI/CD

Repositorion juuressa oleva `Jenkinsfile` suorittaa seuraavat vaiheet Jenkinsissa:

1. Hakee projektin Git-repositoriosta.
2. Asentaa riippuvuudet komennolla `npm ci`.
3. Suorittaa testit komennolla `npm test`.
4. Tarkistaa lähdekoodin komennolla `npm run lint`.
5. Kääntää sovelluksen komennolla `npm run build`.
6. Rakentaa Docker-imagen ja käynnistää sovelluksen Docker Composella.

Jenkins-agentilla tulee olla Node.js 24, npm ja Docker Compose. Windowsilla Docker Desktopin on oltava käynnissä ja Jenkins-palvelulla oikeus käyttää Dockeria. Linuxilla npm ja Docker Compose on oltava samalla PATHilla kuin Jenkins-agentilla.

Jenkinsin asetuksissa tee uusi `Pipeline`-tavallinen tehtävä. Valitse:

- **Git** versionhallinnaksi.
- Repositorion Git-osoite ja valinnainen tunnistautumistapa.
- **Pipeline script from SCM** ja SCM:nä Git.
- Polku `Jenkinsfile`-tiedostoon.

Aseta webhook tai ajoitus, jos tehtävä halutaan käynnistää automaattisesti Git-pushin yhteydessä. Käynnistä ensin `Build Now` ja tarkista Console Output sekä Jenkinsin stage-näkymä.

## Tietosuoja

Tämä on kehitysprototyyppi. Varausten käyttöoikeudet ja kirjautuminen on toteutettu, mutta tämä ei yksin takaa lain tai kaikkien tietosuojavelvoitteiden täyttymistä. Älä julkaise sovellusta internetiin tai käytä oikeita asiakastietoja ennen tuotantoympäristön, tietojen säilytys- ja poistokäytäntöjen sekä sovellettavien tietosuojavelvoitteiden arviointia.
