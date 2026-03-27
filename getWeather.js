const WEATHER_DESCRIPTIONS = {
  0: "Sereno",
  1: "Prevalentemente sereno",
  2: "Parzialmente nuvoloso",
  3: "Coperto",
  45: "Nebbia",
  48: "Nebbia con brina",
  51: "Pioviggine leggera",
  53: "Pioviggine moderata",
  55: "Pioviggine intensa",
  61: "Pioggia debole",
  63: "Pioggia moderata",
  65: "Pioggia forte",
  71: "Neve debole",
  73: "Neve moderata",
  75: "Neve forte",
  80: "Rovesci deboli",
  81: "Rovesci moderati",
  82: "Rovesci forti",
  95: "Temporale"
};
const FORECAST_CACHE_TTL_MS = 30 * 60 * 1000;
const DEFAULT_CACHE_TTL_MS = 5 * 60 * 1000;
const weatherCache = new Map();
const geocodingCache = new Map();

/**
 * Converte un weather code Open-Meteo in una descrizione leggibile.
 *
 * @param {number} weatherCode codice meteo restituito da Open-Meteo
 * @returns {string} descrizione in italiano della condizione meteo
 *
 * @example
 * const description = getWeatherDescription(3);
 * console.log(description); // "Coperto"
 */
function getWeatherDescription(weatherCode) {
  return WEATHER_DESCRIPTIONS[weatherCode] ?? "Condizioni meteo non disponibili";
}

/**
 * Crea una chiave di cache stabile per una richiesta meteo.
 *
 * @param {string} city nome della citta'
 * @param {{
 *   includeHumidity?: boolean,
 *   includeWind?: boolean,
 *   includeObservedAt?: boolean
 * }} options opzioni della richiesta
 * @returns {string} chiave univoca della richiesta
 */
function buildWeatherCacheKey(city, options = {}) {
  return JSON.stringify({
    city: city.trim().toLowerCase(),
    includeHumidity: options.includeHumidity === true,
    includeWind: options.includeWind === true,
    includeObservedAt: options.includeObservedAt === true,
    includePrecipitation: options.includePrecipitation === true
  });
}

/**
 * Crea una chiave di cache stabile per una richiesta basata su coordinate.
 *
 * @param {number} latitude latitudine
 * @param {number} longitude longitudine
 * @param {object} options opzioni della richiesta
 * @returns {string} chiave univoca
 */
function buildCoordinatesCacheKey(latitude, longitude, options = {}) {
  return JSON.stringify({
    latitude: Number(latitude).toFixed(4),
    longitude: Number(longitude).toFixed(4),
    includeHumidity: options.includeHumidity === true,
    includeWind: options.includeWind === true,
    includeObservedAt: options.includeObservedAt === true,
    includePrecipitation: options.includePrecipitation === true
  });
}

/**
 * Converte una data ISO in un'etichetta leggibile in italiano.
 *
 * @param {string} dateString data in formato ISO, ad esempio "2026-03-27"
 * @returns {string} data formattata in italiano
 */
function formatForecastDate(dateString) {
  return new Intl.DateTimeFormat("it-IT", {
    weekday: "short",
    day: "numeric",
    month: "short"
  }).format(new Date(dateString));
}

/**
 * Salva un valore nella cache con una scadenza basata sul tempo.
 *
 * @param {Map<string, {value: unknown, expiresAt: number}>} cache store usato come cache
 * @param {string} key chiave del valore
 * @param {unknown} value valore da memorizzare
 * @param {number} ttlMs durata in millisecondi prima della scadenza
 * @returns {unknown} il valore appena salvato
 *
 * @example
 * setCacheValue(cache, "roma", { temperatureC: 18.7 }, 60000);
 */
function setCacheValue(cache, key, value, ttlMs) {
  cache.set(key, {
    value,
    expiresAt: Date.now() + ttlMs
  });

  return value;
}

/**
 * Recupera un valore dalla cache solo se non e' scaduto.
 *
 * @param {Map<string, {value: unknown, expiresAt: number}>} cache store usato come cache
 * @param {string} key chiave del valore
 * @returns {unknown | undefined} valore cached oppure {@code undefined} se assente o scaduto
 *
 * @example
 * const cached = getCacheValue(cache, "roma");
 */
function getCacheValue(cache, key) {
  const entry = cache.get(key);

  if (!entry) {
    return undefined;
  }

  if (entry.expiresAt <= Date.now()) {
    cache.delete(key);
    return undefined;
  }

  return entry.value;
}

/**
 * Recupera un valore dalla cache oppure esegue una funzione asincrona e ne memorizza il risultato.
 *
 * @template T
 * @param {Map<string, {value: T, expiresAt: number}>} cache store usato come cache
 * @param {string} key chiave del valore
 * @param {() => Promise<T>} fetcher funzione chiamata se il valore non e' in cache o e' scaduto
 * @param {number} [ttlMs=DEFAULT_CACHE_TTL_MS] durata della cache in millisecondi
 * @returns {Promise<T>} valore cached o appena recuperato
 */
async function getOrSetCacheValue(cache, key, fetcher, ttlMs = DEFAULT_CACHE_TTL_MS) {
  const cachedValue = getCacheValue(cache, key);

  if (cachedValue !== undefined) {
    return cachedValue;
  }

  const value = await fetcher();
  return setCacheValue(cache, key, value, ttlMs);
}

/**
 * Esegue una richiesta HTTP e restituisce il body JSON.
 *
 * @param {string} url URL completo da chiamare
 * @param {string} errorLabel etichetta usata per costruire messaggi d'errore chiari
 * @returns {Promise<object>} contenuto JSON restituito dall'endpoint
 * @throws {Error} se la rete non e' disponibile o la risposta HTTP non e' valida
 *
 * @example
 * const data = await fetchJson("https://example.com/data", "demo");
 */
async function fetchJson(url, errorLabel) {
  let response;

  try {
    response = await fetch(url);
  } catch {
    throw new Error(`Problema di rete durante la chiamata ${errorLabel}.`);
  }

  if (!response.ok) {
    throw new Error(`${errorLabel} fallita: HTTP ${response.status}`);
  }

  return response.json();
}

/**
 * Risolve il nome di una citta' nelle coordinate geografiche tramite l'API Geocoding.
 *
 * @param {string} city nome della citta'
 * @param {number} [cacheTtlMs=DEFAULT_CACHE_TTL_MS] durata della cache geocoding
 * @returns {Promise<{name: string, latitude: number, longitude: number}>} dati base della citta'
 */
async function resolveCity(city, cacheTtlMs = DEFAULT_CACHE_TTL_MS) {
  const normalizedCity = city.trim();
  const cacheKey = normalizedCity.toLowerCase();

  return getOrSetCacheValue(geocodingCache, cacheKey, async () => {
    const geocodingParams = new URLSearchParams({
      name: normalizedCity,
      count: "1",
      language: "it",
      format: "json"
    });

    const geocodingUrl =
      `https://geocoding-api.open-meteo.com/v1/search?${geocodingParams}`;

    const geocodingData = await fetchJson(geocodingUrl, "geocoding");

    if (!Array.isArray(geocodingData.results) || geocodingData.results.length === 0) {
      throw new Error(`Nessuna citta trovata con il nome "${normalizedCity}".`);
    }

    const { name, latitude, longitude } = geocodingData.results[0];
    return { name, latitude, longitude };
  }, cacheTtlMs);
}

/**
 * Recupera il meteo corrente per una localita' gia' risolta in coordinate.
 *
 * @param {{name: string, latitude: number, longitude: number}} location localita' da interrogare
 * @param {object} options opzioni richiesta
 * @returns {Promise<object>} dati meteo correnti
 */
async function fetchCurrentWeatherForLocation(location, options = {}) {
  const includeHumidity = options.includeHumidity === true;
  const includeWind = options.includeWind === true;
  const includeObservedAt = options.includeObservedAt === true;
  const includePrecipitation = options.includePrecipitation === true;

  const currentFields = ["temperature_2m", "weather_code"];

  if (includeHumidity) {
    currentFields.push("relative_humidity_2m");
  }

  if (includeWind) {
    currentFields.push("wind_speed_10m");
  }

  if (includePrecipitation) {
    currentFields.push("precipitation");
  }

  const weatherParamsConfig = {
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    current: currentFields.join(",")
  };

  if (includeObservedAt) {
    weatherParamsConfig.timezone = "auto";
  }

  const weatherParams = new URLSearchParams(weatherParamsConfig);
  const weatherUrl = `https://api.open-meteo.com/v1/forecast?${weatherParams}`;
  const weatherData = await fetchJson(weatherUrl, "meteo");
  const current = weatherData.current;

  if (
    !current ||
    current.temperature_2m == null ||
    current.weather_code == null
  ) {
    throw new Error("Dati meteo correnti non disponibili.");
  }

  if (includeHumidity && current.relative_humidity_2m == null) {
    throw new Error("Dati meteo correnti non disponibili.");
  }

  if (includeWind && current.wind_speed_10m == null) {
    throw new Error("Dati meteo correnti non disponibili.");
  }

  if (includeObservedAt && !current.time) {
    throw new Error("Dati meteo correnti non disponibili.");
  }

  if (includePrecipitation && current.precipitation == null) {
    throw new Error("Dati meteo correnti non disponibili.");
  }

  const result = {
    city: location.name,
    temperatureC: current.temperature_2m,
    description: getWeatherDescription(current.weather_code)
  };

  if (includeHumidity) {
    result.humidity = current.relative_humidity_2m;
  }

  if (includeWind) {
    result.windSpeedKmh = current.wind_speed_10m;
  }

  if (includeObservedAt) {
    result.observedAt = current.time;
  }

  if (includePrecipitation) {
    result.precipitationMm = current.precipitation;
  }

  return result;
}

/**
 * Recupera la previsione a 5 giorni per una localita' gia' risolta in coordinate.
 *
 * @param {{name: string, latitude: number, longitude: number}} location localita' da interrogare
 * @returns {Promise<{city: string, forecast: Array<object>}>} previsione meteo
 */
async function fetchFiveDayForecastForLocation(location) {
  const forecastParams = new URLSearchParams({
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    daily: [
      "weather_code",
      "temperature_2m_max",
      "temperature_2m_min",
      "precipitation_sum",
      "wind_speed_10m_max"
    ].join(","),
    forecast_days: "5",
    timezone: "auto"
  });

  const forecastUrl = `https://api.open-meteo.com/v1/forecast?${forecastParams}`;
  const forecastData = await fetchJson(forecastUrl, "previsione meteo");
  const daily = forecastData.daily;

  if (
    !daily ||
    !Array.isArray(daily.time) ||
    !Array.isArray(daily.weather_code) ||
    !Array.isArray(daily.temperature_2m_max) ||
    !Array.isArray(daily.temperature_2m_min) ||
    !Array.isArray(daily.precipitation_sum) ||
    !Array.isArray(daily.wind_speed_10m_max)
  ) {
    throw new Error("Previsione meteo non disponibile.");
  }

  return {
    city: location.name,
    forecast: daily.time.map((date, index) => ({
      date,
      label: formatForecastDate(date),
      weatherCode: daily.weather_code[index],
      description: getWeatherDescription(daily.weather_code[index]),
      temperatureMaxC: daily.temperature_2m_max[index],
      temperatureMinC: daily.temperature_2m_min[index],
      precipitationMm: daily.precipitation_sum[index],
      windSpeedKmh: daily.wind_speed_10m_max[index]
    }))
  };
}

/**
 * Recupera i dati meteo correnti di una citta' usando le API Geocoding e Forecast di Open-Meteo.
 *
 * <p>La funzione:
 * valida l'input,
 * converte il nome della citta' in coordinate geografiche,
 * recupera solo i campi meteo richiesti
 * e restituisce un oggetto semplice da usare in CLI o interfacce web.</p>
 *
 * @param {string} city nome della citta' da cercare
 * @param {{
 *   includeHumidity?: boolean,
 *   includeWind?: boolean,
  *   includeObservedAt?: boolean,
 *   includePrecipitation?: boolean,
  *   cacheTtlMs?: number,
  *   useCache?: boolean
 * }} [options={}] opzioni che permettono di richiedere solo i dati necessari
 * @returns {Promise<{
 *   city: string,
  *   temperatureC: number,
  *   description: string,
  *   humidity?: number,
  *   windSpeedKmh?: number,
 *   observedAt?: string,
 *   precipitationMm?: number
 * }>} dati meteo correnti della citta' trovata
 * @throws {Error} se l'input e' vuoto, la citta' non esiste, l'API fallisce
 * o la risposta non contiene i campi richiesti
 *
 * @example
 * const weather = await getWeather("Roma");
 * console.log(weather.temperatureC);
 * console.log(weather.description);
 *
 * @example
 * const detailedWeather = await getWeather("Roma", {
 *   includeHumidity: true,
 *   includeWind: true,
 *   includeObservedAt: true
 * });
 */
async function getWeather(city, options = {}) {
  const normalizedCity = city?.trim();
  const includeHumidity = options.includeHumidity === true;
  const includeWind = options.includeWind === true;
  const includeObservedAt = options.includeObservedAt === true;
  const includePrecipitation = options.includePrecipitation === true;
  const useCache = options.useCache !== false;
  const cacheTtlMs = options.cacheTtlMs ?? DEFAULT_CACHE_TTL_MS;

  if (!normalizedCity) {
    throw new Error("Inserisci un nome di citta valido.");
  }

  const cacheKey = buildWeatherCacheKey(normalizedCity, {
    includeHumidity,
    includeWind,
    includeObservedAt,
    includePrecipitation
  });

  const fetchWeather = async () => {
    const location = await resolveCity(normalizedCity, cacheTtlMs);
    return fetchCurrentWeatherForLocation(location, options);
  };

  if (!useCache) {
    return fetchWeather();
  }

  return getOrSetCacheValue(weatherCache, cacheKey, fetchWeather, cacheTtlMs);
}

/**
 * Recupera il meteo corrente partendo da coordinate geografiche.
 *
 * @param {number} latitude latitudine
 * @param {number} longitude longitudine
 * @param {{
 *   name?: string,
 *   includeHumidity?: boolean,
 *   includeWind?: boolean,
 *   includeObservedAt?: boolean,
 *   includePrecipitation?: boolean,
 *   cacheTtlMs?: number,
 *   useCache?: boolean
 * }} [options={}] opzioni della richiesta
 * @returns {Promise<object>} dati meteo correnti
 */
async function getWeatherByCoordinates(latitude, longitude, options = {}) {
  const location = {
    name: options.name || "Posizione attuale",
    latitude,
    longitude
  };
  const useCache = options.useCache !== false;
  const cacheTtlMs = options.cacheTtlMs ?? DEFAULT_CACHE_TTL_MS;
  const cacheKey = `coords:${buildCoordinatesCacheKey(latitude, longitude, options)}`;

  if (!useCache) {
    return fetchCurrentWeatherForLocation(location, options);
  }

  return getOrSetCacheValue(
    weatherCache,
    cacheKey,
    () => fetchCurrentWeatherForLocation(location, options),
    cacheTtlMs
  );
}

/**
 * Recupera una previsione meteo semplice a 5 giorni.
 *
 * @param {string} city nome della citta' da cercare
 * @param {{cacheTtlMs?: number, useCache?: boolean}} [options={}] opzioni di caching
 * @returns {Promise<{
 *   city: string,
 *   forecast: Array<{
 *     date: string,
 *     label: string,
 *     weatherCode: number,
 *     description: string,
 *     temperatureMaxC: number,
 *     temperatureMinC: number,
 *     precipitationMm: number,
 *     windSpeedKmh: number
 *   }>
 * }>} previsione meteo a 5 giorni in formato semplice
 *
 * @example
 * const forecast = await getFiveDayForecast("Roma");
 * console.log(forecast.forecast[0].temperatureMaxC);
 */
async function getFiveDayForecast(city, options = {}) {
  const normalizedCity = city?.trim();
  const useCache = options.useCache !== false;
  const cacheTtlMs = options.cacheTtlMs ?? FORECAST_CACHE_TTL_MS;

  if (!normalizedCity) {
    throw new Error("Inserisci un nome di citta valido.");
  }

  const cacheKey = `forecast:${normalizedCity.toLowerCase()}`;

  const fetchForecast = async () => {
    const location = await resolveCity(normalizedCity, cacheTtlMs);
    return fetchFiveDayForecastForLocation(location);
  };

  if (!useCache) {
    return fetchForecast();
  }

  return getOrSetCacheValue(weatherCache, cacheKey, fetchForecast, cacheTtlMs);
}

/**
 * Recupera la previsione a 5 giorni partendo da coordinate geografiche.
 *
 * @param {number} latitude latitudine
 * @param {number} longitude longitudine
 * @param {{name?: string, cacheTtlMs?: number, useCache?: boolean}} [options={}] opzioni richiesta
 * @returns {Promise<object>} previsione meteo
 */
async function getFiveDayForecastByCoordinates(latitude, longitude, options = {}) {
  const location = {
    name: options.name || "Posizione attuale",
    latitude,
    longitude
  };
  const useCache = options.useCache !== false;
  const cacheTtlMs = options.cacheTtlMs ?? FORECAST_CACHE_TTL_MS;
  const cacheKey = `forecast:coords:${Number(latitude).toFixed(4)}:${Number(longitude).toFixed(4)}`;

  if (!useCache) {
    return fetchFiveDayForecastForLocation(location);
  }

  return getOrSetCacheValue(
    weatherCache,
    cacheKey,
    () => fetchFiveDayForecastForLocation(location),
    cacheTtlMs
  );
}

/**
 * Recupera i dati meteo per piu' citta' in parallelo.
 *
 * @param {string[]} cities elenco di citta' da cercare
 * @param {{
 *   includeHumidity?: boolean,
 *   includeWind?: boolean,
 *   includeObservedAt?: boolean,
 *   cacheTtlMs?: number,
 *   useCache?: boolean
 * }} [options={}] opzioni condivise per tutte le richieste
 * @returns {Promise<Array<{
 *   city: string,
 *   temperatureC: number,
 *   description: string,
 *   humidity?: number,
 *   windSpeedKmh?: number,
 *   observedAt?: string
 * }>>} risultati nello stesso ordine delle citta' richieste
 *
 * @example
 * const citiesWeather = await getWeatherForCities(["Roma", "Milano"]);
 */
async function getWeatherForCities(cities, options = {}) {
  if (!Array.isArray(cities) || cities.length === 0) {
    throw new Error("Inserisci almeno una citta.");
  }

  return Promise.all(cities.map((city) => getWeather(city, options)));
}

/**
 * Svuota la cache meteo in memoria.
 */
function clearWeatherCache() {
  weatherCache.clear();
  geocodingCache.clear();
}

if (typeof module !== "undefined") {
  module.exports = {
    DEFAULT_CACHE_TTL_MS,
    buildWeatherCacheKey,
    clearWeatherCache,
    getCacheValue,
    getOrSetCacheValue,
    getFiveDayForecast,
    getFiveDayForecastByCoordinates,
    getWeather,
    getWeatherByCoordinates,
    getWeatherForCities,
    formatForecastDate,
    resolveCity,
    setCacheValue
  };
}

if (typeof window !== "undefined") {
  window.getFiveDayForecast = getFiveDayForecast;
  window.getFiveDayForecastByCoordinates = getFiveDayForecastByCoordinates;
  window.getWeather = getWeather;
  window.getWeatherByCoordinates = getWeatherByCoordinates;
  window.getWeatherForCities = getWeatherForCities;
}
