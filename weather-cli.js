const { getWeather } = require("./getWeather.js");

/**
 * Esegue la demo meteo da terminale.
 *
 * @param {string[]} [argv=process.argv] argomenti del processo Node
 * @param {{log: Function, error: Function}} [consoleApi=console] implementazione console usata per output e test
 * @param {(city: string) => Promise<{
 *   city: string,
 *   temperatureC: number,
 *   description: string,
 *   humidity: number,
 *   windSpeedKmh: number,
 *   observedAt: string,
 *   precipitationMm: number
 * }>} [getWeatherFn=getWeather] funzione che recupera il meteo
 * @returns {Promise<number>} codice di uscita logico: 0 se ok, 1 in caso di errore
 *
 * @example
 * await main(["node", "weather-cli.js", "Roma"]);
 */
async function main(argv = process.argv, consoleApi = console, getWeatherFn = getWeather) {
  const city = argv.slice(2).join(" ").trim();

  if (!city) {
    consoleApi.error("Uso: npm run weather -- <nome citta>");
    return 1;
  }

  try {
    const result = await getWeatherFn(city, {
      includeHumidity: true,
      includeWind: true,
      includeObservedAt: true,
      includePrecipitation: true
    });
    consoleApi.log(`${result.city}: ${result.temperatureC}°C, ${result.description}`);
    consoleApi.log(`Umidita: ${result.humidity}%`);
    consoleApi.log(`Vento: ${result.windSpeedKmh} km/h`);
    consoleApi.log(`Precipitazioni: ${result.precipitationMm} mm`);
    consoleApi.log(`Osservazione: ${result.observedAt}`);
    return 0;
  } catch (error) {
    consoleApi.error(error.message);
    return 1;
  }
}

if (require.main === module) {
  main().then((exitCode) => {
    process.exitCode = exitCode;
  });
}

module.exports = { main };
