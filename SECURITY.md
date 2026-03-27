# Security And Privacy Notes

## API Keys And Environment Variables

Questo progetto usa Open-Meteo, che attualmente non richiede una API key.
Per questo motivo non ci sono segreti da esporre nel frontend.

Se in futuro userai un provider che richiede una chiave:

- salva la chiave in un file `.env`
- non committare mai `.env` nel repository
- usa `.env.example` come riferimento della struttura
- leggi i segreti solo lato server
- non inserire mai chiavi o token in `index.html` o in script eseguiti dal browser

## Dati Gestiti Dall'App

L'app gestisce solo dati minimi:

- nomi delle citta preferite
- preferenze di consenso
- coordinate della geolocalizzazione durante l'uso della sessione

## Misure Applicate

- consenso esplicito prima di salvare preferiti nel browser
- consenso esplicito prima di usare la geolocalizzazione
- nessuna persistenza delle coordinate in `localStorage`
- nessuna gestione di credenziali, account o token utente

## Crittografia

In questo progetto non vengono memorizzati dati sensibili lato client, quindi non esiste un caso reale che richieda cifratura locale.

Se il progetto verra esteso con dati personali o credenziali:

- usa HTTPS in produzione
- cifra i dati lato server
- memorizza il minimo indispensabile
- definisci una politica chiara di retention e cancellazione

## Buone Pratiche Consigliate

- valida sempre l'input utente
- gestisci gli errori API in modo esplicito
- evita di loggare dati non necessari
- verifica dipendenze e licenze prima di adottare codice suggerito dall'IA

