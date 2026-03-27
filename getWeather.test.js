const test = require("node:test");
const assert = require("node:assert/strict");

const {
  clearWeatherCache,
  getCacheValue,
  getFiveDayForecast,
  getOrSetCacheValue,
  getWeather,
  getWeatherForCities,
  setCacheValue
} = require("./getWeather.js");

test.beforeEach(() => {
  clearWeatherCache();
});

test("getWeather richiede solo i campi minimi di default", async () => {
  const originalFetch = global.fetch;
  const calls = [];

  global.fetch = async (url) => {
    calls.push(String(url));

    if (String(url).includes("geocoding-api.open-meteo.com")) {
      return {
        ok: true,
        json: async () => ({
          results: [
            {
              name: "Roma",
              latitude: 41.8933,
              longitude: 12.4829
            }
          ]
        })
      };
    }

    return {
      ok: true,
      json: async () => ({
        current: {
          temperature_2m: 18.7,
          weather_code: 3
        }
      })
    };
  };

  try {
    const result = await getWeather("Roma");

    assert.deepEqual(result, {
      city: "Roma",
      temperatureC: 18.7,
      description: "Coperto"
    });

    assert.equal(calls.length, 2);
    assert.match(calls[0], /name=Roma/);
    assert.match(calls[1], /latitude=41\.8933/);
    assert.match(calls[1], /longitude=12\.4829/);
    assert.match(calls[1], /current=temperature_2m%2Cweather_code/);
    assert.doesNotMatch(calls[1], /relative_humidity_2m/);
    assert.doesNotMatch(calls[1], /wind_speed_10m/);
    assert.doesNotMatch(calls[1], /timezone=auto/);
  } finally {
    global.fetch = originalFetch;
  }
});

test("getWeather usa la cache per evitare richieste duplicate", async () => {
  const originalFetch = global.fetch;
  const calls = [];

  global.fetch = async (url) => {
    calls.push(String(url));

    if (String(url).includes("geocoding-api.open-meteo.com")) {
      return {
        ok: true,
        json: async () => ({
          results: [
            {
              name: "Bologna",
              latitude: 44.4939,
              longitude: 11.3426
            }
          ]
        })
      };
    }

    return {
      ok: true,
      json: async () => ({
        current: {
          temperature_2m: 21.5,
          weather_code: 1
        }
      })
    };
  };

  try {
    const firstResult = await getWeather("Bologna", { cacheTtlMs: 60000 });
    const secondResult = await getWeather("Bologna", { cacheTtlMs: 60000 });

    assert.deepEqual(firstResult, secondResult);
    assert.equal(calls.length, 2);
  } finally {
    global.fetch = originalFetch;
  }
});

test("getWeather richiede i campi extra solo quando servono", async () => {
  const originalFetch = global.fetch;
  const calls = [];

  global.fetch = async (url) => {
    calls.push(String(url));

    if (String(url).includes("geocoding-api.open-meteo.com")) {
      return {
        ok: true,
        json: async () => ({
          results: [
            {
              name: "Roma",
              latitude: 41.8933,
              longitude: 12.4829
            }
          ]
        })
      };
    }

    return {
      ok: true,
      json: async () => ({
        current: {
          temperature_2m: 18.7,
          relative_humidity_2m: 62,
          wind_speed_10m: 11.4,
          precipitation: 2.1,
          weather_code: 3,
          time: "2026-03-27T15:00"
        }
      })
    };
  };

  try {
    const result = await getWeather("Roma", {
      includeHumidity: true,
      includeWind: true,
      includeObservedAt: true,
      includePrecipitation: true
    });

    assert.deepEqual(result, {
      city: "Roma",
      temperatureC: 18.7,
      description: "Coperto",
      humidity: 62,
      windSpeedKmh: 11.4,
      observedAt: "2026-03-27T15:00",
      precipitationMm: 2.1
    });

    assert.equal(calls.length, 2);
    assert.match(calls[1], /relative_humidity_2m/);
    assert.match(calls[1], /wind_speed_10m/);
    assert.match(calls[1], /precipitation/);
    assert.match(calls[1], /timezone=auto/);
  } finally {
    global.fetch = originalFetch;
  }
});

test("getFiveDayForecast restituisce una previsione semplice a 5 giorni", async () => {
  const originalFetch = global.fetch;

  global.fetch = async (url) => {
    const urlString = String(url);

    if (urlString.includes("geocoding-api.open-meteo.com")) {
      return {
        ok: true,
        json: async () => ({
          results: [
            {
              name: "Roma",
              latitude: 41.8933,
              longitude: 12.4829
            }
          ]
        })
      };
    }

    return {
      ok: true,
      json: async () => ({
        daily: {
          time: [
            "2026-03-27",
            "2026-03-28",
            "2026-03-29",
            "2026-03-30",
            "2026-03-31"
          ],
          weather_code: [3, 1, 61, 2, 0],
          temperature_2m_max: [18, 19, 17, 20, 22],
          temperature_2m_min: [10, 11, 9, 12, 13],
          precipitation_sum: [2.1, 0, 4.5, 0.3, 0],
          wind_speed_10m_max: [12, 14, 18, 10, 9]
        }
      })
    };
  };

  try {
    const result = await getFiveDayForecast("Roma");

    assert.equal(result.city, "Roma");
    assert.equal(result.forecast.length, 5);
    assert.deepEqual(result.forecast[0], {
      date: "2026-03-27",
      label: result.forecast[0].label,
      weatherCode: 3,
      description: "Coperto",
      temperatureMaxC: 18,
      temperatureMinC: 10,
      precipitationMm: 2.1,
      windSpeedKmh: 12
    });
  } finally {
    global.fetch = originalFetch;
  }
});

test("getWeather fallisce se la citta non esiste", async () => {
  const originalFetch = global.fetch;

  global.fetch = async () => ({
    ok: true,
    json: async () => ({
      results: []
    })
  });

  try {
    await assert.rejects(
      () => getWeather("CittaInesistente"),
      /Nessuna citta trovata con il nome "CittaInesistente"\./
    );
  } finally {
    global.fetch = originalFetch;
  }
});

test("getWeatherForCities recupera piu citta in parallelo", async () => {
  const originalFetch = global.fetch;

  global.fetch = async (url) => {
    const urlString = String(url);

    if (urlString.includes("geocoding-api.open-meteo.com")) {
      if (urlString.includes("Roma")) {
        return {
          ok: true,
          json: async () => ({
            results: [
              {
                name: "Roma",
                latitude: 41.8933,
                longitude: 12.4829
              }
            ]
          })
        };
      }

      return {
        ok: true,
        json: async () => ({
          results: [
            {
              name: "Milano",
              latitude: 45.4642,
              longitude: 9.19
            }
          ]
        })
      };
    }

    if (urlString.includes("latitude=41.8933")) {
      return {
        ok: true,
        json: async () => ({
          current: {
            temperature_2m: 18.7,
            weather_code: 3
          }
        })
      };
    }

    return {
      ok: true,
      json: async () => ({
        current: {
          temperature_2m: 16.2,
          weather_code: 1
        }
      })
    };
  };

  try {
    const results = await getWeatherForCities(["Roma", "Milano"]);

    assert.deepEqual(results, [
      {
        city: "Roma",
        temperatureC: 18.7,
        description: "Coperto"
      },
      {
        city: "Milano",
        temperatureC: 16.2,
        description: "Prevalentemente sereno"
      }
    ]);
  } finally {
    global.fetch = originalFetch;
  }
});

test("getWeather fallisce se l'API meteo risponde con errore", async () => {
  const originalFetch = global.fetch;
  let requestCount = 0;

  global.fetch = async () => {
    requestCount += 1;

    if (requestCount === 1) {
      return {
        ok: true,
        json: async () => ({
          results: [
            {
              name: "Milano",
              latitude: 45.4642,
              longitude: 9.19
            }
          ]
        })
      };
    }

    return {
      ok: false,
      status: 503
    };
  };

  try {
    await assert.rejects(
      () => getWeather("Milano"),
      /meteo fallita: HTTP 503/
    );
  } finally {
    global.fetch = originalFetch;
  }
});

test("getWeather fallisce se i dati meteo sono incompleti", async () => {
  const originalFetch = global.fetch;
  let requestCount = 0;

  global.fetch = async () => {
    requestCount += 1;

    if (requestCount === 1) {
      return {
        ok: true,
        json: async () => ({
          results: [
            {
              name: "Torino",
              latitude: 45.0703,
              longitude: 7.6869
            }
          ]
        })
      };
    }

    return {
      ok: true,
      json: async () => ({
        current: {
          temperature_2m: 14.2,
          weather_code: 1
        }
      })
    };
  };

  try {
    await assert.rejects(
      () => getWeather("Torino", {
        includeHumidity: true,
        includeWind: true,
        includeObservedAt: true,
        includePrecipitation: true
      }),
      /Dati meteo correnti non disponibili\./
    );
  } finally {
    global.fetch = originalFetch;
  }
});

test("getWeather fallisce con messaggio chiaro se manca la rete", async () => {
  const originalFetch = global.fetch;

  global.fetch = async () => {
    throw new Error("network down");
  };

  try {
    await assert.rejects(
      () => getWeather("Napoli"),
      /Problema di rete durante la chiamata geocoding\./
    );
  } finally {
    global.fetch = originalFetch;
  }
});

test("getWeather fallisce se l'input e vuoto", async () => {
  await assert.rejects(
    () => getWeather("   "),
    /Inserisci un nome di citta valido\./
  );
});

test("setCacheValue e getCacheValue gestiscono la scadenza temporale", async () => {
  const cache = new Map();

  setCacheValue(cache, "roma", { city: "Roma" }, 50);
  assert.deepEqual(getCacheValue(cache, "roma"), { city: "Roma" });

  await new Promise((resolve) => setTimeout(resolve, 60));
  assert.equal(getCacheValue(cache, "roma"), undefined);
});

test("getOrSetCacheValue recupera dalla cache finche il valore non scade", async () => {
  const cache = new Map();
  let fetchCount = 0;

  const fetcher = async () => {
    fetchCount += 1;
    return { value: fetchCount };
  };

  const first = await getOrSetCacheValue(cache, "demo", fetcher, 50);
  const second = await getOrSetCacheValue(cache, "demo", fetcher, 50);

  assert.deepEqual(first, { value: 1 });
  assert.deepEqual(second, { value: 1 });
  assert.equal(fetchCount, 1);

  await new Promise((resolve) => setTimeout(resolve, 60));

  const third = await getOrSetCacheValue(cache, "demo", fetcher, 50);
  assert.deepEqual(third, { value: 2 });
  assert.equal(fetchCount, 2);
});
