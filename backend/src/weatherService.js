export const SOIL_PH_REFERENCES = {
  sandy: { id: 'sandy', name: 'Sandy Soil', phMin: 5.5, phMax: 7.0 },
  clay: { id: 'clay', name: 'Clay Soil', phMin: 5.5, phMax: 7.5 },
  silt: { id: 'silt', name: 'Silt Soil', phMin: 6.0, phMax: 7.0 },
  loamy: { id: 'loamy', name: 'Loamy Soil', phMin: 5.5, phMax: 7.0 },
  peaty: { id: 'peaty', name: 'Peaty Soil', phMin: 3.0, phMax: 5.5 },
  chalky: { id: 'chalky', name: 'Chalky Soil', phMin: 7.1, phMax: 8.5 },
  red: { id: 'red', name: 'Red Soil', phMin: 5.5, phMax: 7.0 },
  black: { id: 'black', name: 'Black Soil', phMin: 7.2, phMax: 8.5 },
};

export const WEATHER_STALE_THRESHOLD_MS = 30 * 60 * 1000; // 30 minutes

export function isWeatherStale(fetchedAtIso, nowMs = Date.now()) {
  if (!fetchedAtIso) return true;
  const parsed = Date.parse(fetchedAtIso);
  if (!Number.isFinite(parsed)) return true;
  return nowMs - parsed > WEATHER_STALE_THRESHOLD_MS;
}

export function mapWmoWeatherCode(code) {
  const num = Number(code);
  if (num === 0) return { condition: 'Clear Sky', icon: 'sun' };
  if (num === 1 || num === 2) return { condition: 'Partly Cloudy', icon: 'cloud-sun' };
  if (num === 3) return { condition: 'Overcast', icon: 'cloud' };
  if (num === 45 || num === 48) return { condition: 'Fog / Mist', icon: 'cloud-fog' };
  if ([51, 53, 55, 56, 57].includes(num)) return { condition: 'Drizzle', icon: 'cloud-drizzle' };
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(num)) return { condition: 'Rain', icon: 'cloud-rain' };
  if ([71, 73, 75, 77, 85, 86].includes(num)) return { condition: 'Snow', icon: 'cloud-snow' };
  if ([95, 96, 99].includes(num)) return { condition: 'Thunderstorm', icon: 'cloud-lightning' };
  return { condition: 'Variable Clouds', icon: 'cloud' };
}

export function validateCoordinates(latitude, longitude) {
  const lat = Number(latitude);
  const lon = Number(longitude);
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    lat >= -90 &&
    lat <= 90 &&
    lon >= -180 &&
    lon <= 180
  );
}

/**
 * Searches global/Indian places (Village, Town, City, District, State)
 * using Open-Meteo Geocoding with OpenStreetMap Nominatim fallback.
 */
export async function searchLocations(query, fetchFn = fetch) {
  const trimmed = String(query || '').trim();
  if (trimmed.length < 2) {
    return { ok: false, statusCode: 400, error: 'Enter at least 2 characters to search a location.' };
  }

  const results = [];

  // 1. Primary: Open-Meteo Geocoding API (works best with city/village name token first)
  try {
    const primaryToken = trimmed.split(',')[0].trim() || trimmed;
    const omUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(primaryToken)}&count=8&language=en&format=json`;
    const res = await fetchFn(omUrl, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.results)) {
        const lowerQuery = trimmed.toLowerCase();
        for (const item of data.results) {
          if (!validateCoordinates(item.latitude, item.longitude)) continue;
          const parts = [item.name, item.admin2, item.admin1, item.country].filter(Boolean);
          const displayName = parts.join(', ');
          // If user gave comma-separated filters (e.g. "Pune, Maharashtra"), prioritize matching entries
          const matchesExtra =
            lowerQuery === primaryToken.toLowerCase() ||
            displayName.toLowerCase().includes(lowerQuery.split(',')[1]?.trim() || '');
          if (!matchesExtra && data.results.length > 1) continue;

          results.push({
            id: `om-${item.id}`,
            displayName,
            villageOrCity: item.name || '',
            district: item.admin2 || item.admin3 || '',
            state: item.admin1 || '',
            country: item.country || '',
            latitude: Number(item.latitude),
            longitude: Number(item.longitude),
            provider: 'Open-Meteo Geocoding',
          });
        }
      }
    }
  } catch {
    // Fall through to Nominatim
  }

  // 2. Fallback: OpenStreetMap Nominatim (great for Indian villages / districts / full addresses)
  if (results.length === 0) {
    try {
      const nomUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(trimmed)}&format=json&addressdetails=1&limit=8&accept-language=en`;
      const res = await fetchFn(nomUrl, {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'SoilSenseAI/1.0 (agricultural-monitoring-project)',
        },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) {
        return { ok: false, statusCode: 502, error: `Geocoding service returned HTTP ${res.status}.` };
      }
      const items = await res.json();
      if (Array.isArray(items)) {
        for (const item of items) {
          if (!validateCoordinates(item.lat, item.lon)) continue;
          const addr = item.address || {};
          const villageOrCity =
            addr.village || addr.town || addr.city || addr.suburb || item.name || item.display_name?.split(',')[0] || '';
          const district = addr.state_district || addr.county || '';
          const state = addr.state || '';
          const country = addr.country || '';
          results.push({
            id: `osm-${item.place_id}`,
            displayName: item.display_name || [villageOrCity, district, state, country].filter(Boolean).join(', '),
            villageOrCity,
            district,
            state,
            country,
            latitude: Number(item.lat),
            longitude: Number(item.lon),
            provider: 'OpenStreetMap Nominatim',
          });
        }
      }
    } catch (err) {
      return {
        ok: false,
        statusCode: 503,
        error: `Unable to reach geocoding service (${err?.message || 'network unavailable'}).`,
      };
    }
  }

  if (results.length === 0) {
    return {
      ok: false,
      statusCode: 404,
      error: `No valid geographic location found for "${trimmed}". Please check the village, town, city, district, or state name.`,
    };
  }

  return { ok: true, results };
}

/**
 * Retrieves real-time weather (specifically Relative Air Humidity %) from Open-Meteo.
 * Never fabricates or falls back to random/hardcoded humidity.
 */
export async function fetchCurrentWeather({ latitude, longitude, locationName }, fetchFn = fetch) {
  if (!validateCoordinates(latitude, longitude)) {
    return { ok: false, statusCode: 400, error: 'Invalid geographic coordinates for weather lookup.' };
  }

  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(latitude)}` +
    `&longitude=${encodeURIComponent(longitude)}` +
    `&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=auto`;

  let res;
  try {
    res = await fetchFn(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    });
  } catch (err) {
    return {
      ok: false,
      statusCode: 503,
      error: `Weather API unreachable (${err?.message || 'network failure'}).`,
    };
  }

  if (!res.ok) {
    return {
      ok: false,
      statusCode: 502,
      error: `Weather API returned HTTP ${res.status}.`,
    };
  }

  let data;
  try {
    data = await res.json();
  } catch {
    return { ok: false, statusCode: 502, error: 'Weather API returned malformed JSON.' };
  }

  const current = data?.current;
  const rawHum = current?.relative_humidity_2m;
  if (rawHum === null || rawHum === undefined || !Number.isFinite(Number(rawHum))) {
    return {
      ok: false,
      statusCode: 502,
      error: 'Weather API response did not include relative air humidity (%).',
    };
  }

  const airHumidity = Math.max(0, Math.min(100, Number(Number(rawHum).toFixed(1))));
  const airTemperature =
    current?.temperature_2m !== null &&
    current?.temperature_2m !== undefined &&
    Number.isFinite(Number(current.temperature_2m))
      ? Number(Number(current.temperature_2m).toFixed(1))
      : null;

  const windSpeed =
    current?.wind_speed_10m !== null &&
    current?.wind_speed_10m !== undefined &&
    Number.isFinite(Number(current.wind_speed_10m))
      ? Number(Number(current.wind_speed_10m).toFixed(1))
      : null;

  const weatherCode =
    current?.weather_code !== null && current?.weather_code !== undefined
      ? Number(current.weather_code)
      : null;

  const { condition, icon } = mapWmoWeatherCode(weatherCode);
  const weatherTimestamp =
    typeof current?.time === 'string' && !Number.isNaN(Date.parse(current.time))
      ? new Date(current.time).toISOString()
      : new Date().toISOString();

  return {
    ok: true,
    weather: {
      locationName: locationName || `${Number(latitude).toFixed(3)}, ${Number(longitude).toFixed(3)}`,
      latitude: Number(latitude),
      longitude: Number(longitude),
      airHumidity,
      airTemperature,
      weatherCondition: condition,
      weatherCode,
      weatherIcon: icon,
      windSpeed,
      weatherTimestamp,
      weatherSource: 'Open-Meteo Live Weather API',
      fetchedAt: new Date().toISOString(),
    },
  };
}
