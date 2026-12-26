import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SOIL_PH_REFERENCES,
  fetchCurrentWeather,
  isWeatherStale,
  searchLocations,
} from '../src/weatherService.js';

test('all 8 soil types expose the exact agricultural pH reference ranges', () => {
  assert.deepEqual(
    Object.values(SOIL_PH_REFERENCES).map((s) => [s.name, s.phMin, s.phMax]),
    [
      ['Sandy Soil', 5.5, 7.0],
      ['Clay Soil', 5.5, 7.5],
      ['Silt Soil', 6.0, 7.0],
      ['Loamy Soil', 5.5, 7.0],
      ['Peaty Soil', 3.0, 5.5],
      ['Chalky Soil', 7.1, 8.5],
      ['Red Soil', 5.5, 7.0],
      ['Black Soil', 7.2, 8.5],
    ]
  );
});

test('searchLocations rejects short queries and handles unreachable geocoding gracefully', async () => {
  const shortRes = await searchLocations('a');
  assert.equal(shortRes.ok, false);
  assert.equal(shortRes.statusCode, 400);

  const offlineFetch = async () => {
    throw new Error('ENOTFOUND geocoding-api.open-meteo.com');
  };
  const netErrRes = await searchLocations('Pune, Maharashtra', offlineFetch);
  assert.equal(netErrRes.ok, false);
  assert.equal(netErrRes.statusCode, 503);
});

test('searchLocations returns 404 when no location matches an invalid place name', async () => {
  const emptyFetch = async () => ({
    ok: true,
    json: async () => ({ results: [] }),
  });
  const res = await searchLocations('XyzInvalidPlaceName99999', emptyFetch);
  assert.equal(res.ok, false);
  assert.equal(res.statusCode, 404);
});

test('fetchCurrentWeather parses real Open-Meteo payload and never fabricates missing humidity', async () => {
  const validFetch = async () => ({
    ok: true,
    json: async () => ({
      current: {
        time: '2026-12-12T10:00',
        temperature_2m: 28.4,
        relative_humidity_2m: 61,
        weather_code: 1,
        wind_speed_10m: 9.2,
      },
    }),
  });

  const okRes = await fetchCurrentWeather(
    { latitude: 18.5204, longitude: 73.8567, locationName: 'Pune, Maharashtra' },
    validFetch
  );
  assert.equal(okRes.ok, true);
  assert.equal(okRes.weather.airHumidity, 61);
  assert.equal(okRes.weather.airTemperature, 28.4);
  assert.equal(okRes.weather.weatherCondition, 'Partly Cloudy');
  assert.equal(okRes.weather.weatherSource, 'Open-Meteo Live Weather API');

  // Missing relative_humidity_2m must fail loudly instead of returning fake/average humidity
  const missingHumFetch = async () => ({
    ok: true,
    json: async () => ({
      current: {
        time: '2026-12-12T10:00',
        temperature_2m: 28.4,
        weather_code: 0,
      },
    }),
  });
  const missingRes = await fetchCurrentWeather({ latitude: 18.52, longitude: 73.85 }, missingHumFetch);
  assert.equal(missingRes.ok, false);
  assert.match(missingRes.error, /humidity/i);
});

test('fetchCurrentWeather handles invalid coordinates, API 503, and lost internet', async () => {
  const badCoord = await fetchCurrentWeather({ latitude: 999, longitude: 73 });
  assert.equal(badCoord.ok, false);
  assert.equal(badCoord.statusCode, 400);

  const apiError = await fetchCurrentWeather(
    { latitude: 18.52, longitude: 73.85 },
    async () => ({ ok: false, status: 503 })
  );
  assert.equal(apiError.ok, false);
  assert.equal(apiError.statusCode, 502);

  const networkLost = await fetchCurrentWeather(
    { latitude: 18.52, longitude: 73.85 },
    async () => {
      throw new TypeError('fetch failed');
    }
  );
  assert.equal(networkLost.ok, false);
  assert.equal(networkLost.statusCode, 503);
});

test('isWeatherStale flags readings older than 30 minutes', () => {
  const now = Date.parse('2026-12-12T10:00:00.000Z');
  assert.equal(isWeatherStale('2026-12-12T09:45:00.000Z', now), false);
  assert.equal(isWeatherStale('2026-12-12T09:20:00.000Z', now), true);
  assert.equal(isWeatherStale(null, now), true);
});
