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

Julkinen rekisteröityminen luo aina asiakasroolin. Henkilökunta- ja ylläpitäjätileille ei ole vielä hallintanäkymää.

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

## Tietosuoja

Tämä on kehitysprototyyppi. Kirjautuminen ja käyttäjätilit ovat käytössä, mutta varausrajapintaa ei ole vielä rajattu kirjautumisen tai käyttäjäroolien perusteella. Älä käytä siinä oikeiden asiakkaiden henkilötietoja tai julkaise sovellusta internetiin ennen varauskohtaisten käyttöoikeuksien ja tietosuojakäytäntöjen toteutusta.
