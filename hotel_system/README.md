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

Tämä on kehitysprototyyppi. Varausrajapinnassa ei vielä ole kirjautumista tai käyttöoikeuksien tarkistusta, joten älä käytä siinä oikeiden asiakkaiden henkilötietoja ennen tunnistautumisen ja tietosuojakäytäntöjen toteutusta.
