const test = require("node:test");
const assert = require("node:assert/strict");

const { main } = require("./weather-cli.js");

test("main stampa i dati meteo quando l'input e valido", async () => {
  const output = [];
  const errors = [];

  const fakeConsole = {
    log: (message) => output.push(message),
    error: (message) => errors.push(message)
  };

  const fakeGetWeather = async () => ({
    city: "Roma",
    temperatureC: 18.7,
    description: "Coperto",
    humidity: 62,
    windSpeedKmh: 11.4,
    precipitationMm: 2.1,
    observedAt: "2026-03-27T15:00"
  });

  const exitCode = await main(
    ["node", "weather-cli.js", "Roma"],
    fakeConsole,
    fakeGetWeather
  );

  assert.equal(exitCode, 0);
  assert.deepEqual(errors, []);
  assert.deepEqual(output, [
    "Roma: 18.7°C, Coperto",
    "Umidita: 62%",
    "Vento: 11.4 km/h",
    "Precipitazioni: 2.1 mm",
    "Osservazione: 2026-03-27T15:00"
  ]);
});

test("main mostra il messaggio d'uso se manca la citta", async () => {
  const output = [];
  const errors = [];

  const fakeConsole = {
    log: (message) => output.push(message),
    error: (message) => errors.push(message)
  };

  const exitCode = await main(
    ["node", "weather-cli.js"],
    fakeConsole,
    async () => ({})
  );

  assert.equal(exitCode, 1);
  assert.deepEqual(output, []);
  assert.deepEqual(errors, ["Uso: npm run weather -- <nome citta>"]);
});

test("main stampa l'errore del servizio meteo", async () => {
  const output = [];
  const errors = [];

  const fakeConsole = {
    log: (message) => output.push(message),
    error: (message) => errors.push(message)
  };

  const fakeGetWeather = async () => {
    throw new Error("Nessuna citta trovata con il nome \"Atlantide\".");
  };

  const exitCode = await main(
    ["node", "weather-cli.js", "Atlantide"],
    fakeConsole,
    fakeGetWeather
  );

  assert.equal(exitCode, 1);
  assert.deepEqual(output, []);
  assert.deepEqual(errors, ["Nessuna citta trovata con il nome \"Atlantide\"."]);
});
