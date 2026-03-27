# Weather Dashboard

App meteo responsive con confronto tra due citta, geolocalizzazione, preferiti, forecast a 5 giorni e supporto multilingua, costruita con JavaScript, Java e Open-Meteo.

## Panoramica

Questo progetto unisce due parti:

- una web app in JavaScript con interfaccia moderna, autocomplete, geolocalizzazione e confronto tra due citta
- una base Java organizzata in modo pulito, con client Open-Meteo, service, model e test JUnit

L'obiettivo del repository e' mostrare un progetto semplice ma completo, con attenzione non solo alle API meteo, ma anche a UX, test, documentazione e buone pratiche.

## Funzionalita

- Ricerca del meteo attuale per una o due citta
- Confronto affiancato dei risultati
- Geolocalizzazione dal browser
- Autocomplete con suggerimenti citta
- Previsioni a 5 giorni
- Preferiti salvati nel browser
- Supporto italiano/inglese
- Caching in memoria per ridurre richieste ripetute
- CLI JavaScript da terminale
- Modulo Java con test unitari e di integrazione

## Stack

- Frontend: HTML, CSS, JavaScript vanilla
- API meteo: Open-Meteo
- Server locale per la demo browser: Node.js
- Test JavaScript: `node --test`
- Modulo Java: Java 21 + Maven + JUnit 5

## Demo Rapida

Clona il repository ed entra nella cartella del progetto:

```bash
cd weather-app
```

Avvia la web app:

```bash
npm run serve
```

Poi apri:

```text
http://127.0.0.1:3000
```

Per eseguire la CLI:

```bash
npm run weather -- Roma
```

## Script Disponibili

```bash
npm test
npm run test:watch
npm run weather -- Roma
npm run serve
```

## Struttura Del Progetto

```text
weather-dashboard/
├── .vscode/                      # Configurazioni locali VS Code
├── lib/                          # Eventuali librerie Java manuali
├── resources/                    # Risorse statiche o file di supporto
├── src/
│   ├── main/java/it/giulia/weatherapp/
│   │   ├── app/                  # Entry point Java
│   │   ├── client/               # Chiamate HTTP verso Open-Meteo
│   │   ├── model/                # Modelli dati
│   │   ├── service/              # Logica applicativa
│   │   └── util/                 # Utility Java
│   └── test/java/it/giulia/weatherapp/
│       ├── client/               # Test client Java
│       └── service/              # Test service Java
├── getWeather.js                 # Modulo principale JavaScript
├── getWeather.test.js            # Test JavaScript del modulo meteo
├── weather-cli.js                # CLI da terminale
├── weather-cli.test.js           # Test CLI
├── index.html                    # Interfaccia web
├── i18n.js                       # Testi tradotti
├── server.js                     # Server locale per la demo browser
├── package.json                  # Script npm
├── pom.xml                       # Build Maven per la parte Java
├── SECURITY.md                   # Note sicurezza e privacy
└── THIRD_PARTY_LICENSES.md       # Licenze delle dipendenze usate
```

## Web App

La parte frontend permette di:

- inserire fino a due citta
- usare un bottone posizione per compilare un campo con la localita corrente
- visualizzare temperatura, umidita, vento e precipitazioni
- vedere un forecast semplice a 5 giorni
- salvare e riutilizzare citta preferite
- cambiare lingua tra italiano e inglese

La UI e' ottimizzata per desktop e mobile e usa una barra compatta dopo la ricerca per aggiornare rapidamente i risultati.

## Modulo JavaScript

Il file [getWeather.js](/Users/giulia/Ai/weather-app/getWeather.js) espone funzioni utili sia per la UI sia per l'uso diretto:

- `getWeather(city, options)`
- `getWeatherForCities(cities, options)`
- `getWeatherByCoordinates(latitude, longitude, options)`
- `getFiveDayForecast(city)`
- `getFiveDayForecastByCoordinates(latitude, longitude, options)`

### Comportamento principale

- richiesta minima di default solo con i campi necessari
- campi extra opzionali per umidita, vento, precipitazioni e orario
- gestione errori per input non valido, rete, citta non trovata e risposte incomplete
- cache con TTL configurabile

### Esempi

```javascript
const weather = await getWeather("Roma");

const detailed = await getWeather("Milano", {
  includeHumidity: true,
  includeWind: true,
  includeObservedAt: true,
  includePrecipitation: true
});

const forecast = await getFiveDayForecast("Cagliari");

const multiple = await getWeatherForCities(["Roma", "Milano"]);
```

## CLI

La CLI in [weather-cli.js](/Users/giulia/Ai/weather-app/weather-cli.js) permette una prova veloce da terminale.

Esempio:

```bash
npm run weather -- Roma
```

Output atteso:

- nome citta
- temperatura
- descrizione del tempo
- umidita
- vento
- precipitazioni
- orario osservazione

## Test

### JavaScript

Esegui tutti i test JavaScript:

```bash
npm test
```

Oppure:

```bash
node --test getWeather.test.js weather-cli.test.js
```

Copertura principale:

- richieste minime e richieste dettagliate
- gestione cache e TTL
- forecast a 5 giorni
- piu citta in parallelo
- gestione errori
- comportamento della CLI

### Java

Esegui i test unitari Maven:

```bash
mvn -Dmaven.repo.local=.m2 test
```

Esegui anche gli integration test:

```bash
mvn -Dmaven.repo.local=.m2 -Pintegration-tests verify
```

Copertura principale:

- `WeatherService`
- `OpenMeteoClient`
- test HTTP mockati
- test di integrazione reali verso Open-Meteo

## Architettura Java

La parte Java e' organizzata per responsabilita:

- `app/Main.java`: punto di ingresso
- `client/OpenMeteoClient.java`: comunicazione HTTP con Open-Meteo
- `service/WeatherService.java`: coordinamento della logica applicativa
- `model/WeatherData.java`: modello dati

Questa struttura e' pensata per essere chiara in VS Code e facile da estendere.

## Sicurezza E Privacy

- Open-Meteo, in questo progetto, non richiede API key
- preferiti e preferenze utente vengono salvati nel browser solo con consenso
- la geolocalizzazione viene usata solo dopo autorizzazione del browser
- le coordinate non vengono persistite in modo permanente

Approfondimenti:

- [SECURITY.md](/Users/giulia/Ai/weather-app/SECURITY.md)
- [THIRD_PARTY_LICENSES.md](/Users/giulia/Ai/weather-app/THIRD_PARTY_LICENSES.md)

## Note Su API E Performance

- le richieste base recuperano solo i campi meteo necessari
- i campi extra vengono richiesti solo quando la UI o la CLI ne hanno bisogno
- il caching in memoria evita chiamate duplicate ravvicinate
- il confronto multi-citta usa richieste parallele

## Limiti Attuali

- la geolocalizzazione dipende dai permessi del browser
- la web app richiede accesso rete per ottenere dati live da Open-Meteo
- alcune parti della UI non hanno ancora test browser end-to-end

## Possibili Miglioramenti

- test UI automatici lato browser
- icone meteo dedicate invece di emoji
- salvataggio preferiti piu avanzato
- supporto a piu provider meteo
- deploy online della demo

## Maven Coordinates

La parte Java usa ora metadati Maven piu professionali:

- `groupId`: `it.giulia.weatherapp`
- `artifactId`: `weather-dashboard`
- `name`: `Weather Dashboard`

## Licenza E Dipendenze

Il progetto usa dipendenze molto leggere. Per il dettaglio delle licenze verificate:

- [THIRD_PARTY_LICENSES.md](/Users/giulia/Ai/weather-app/THIRD_PARTY_LICENSES.md)
