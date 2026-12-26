import { LocationSearchResult, SelectedLocation, SiteProfile, WeatherData } from '../types/environment';
import { SoilTypeId } from '../data/soilTypesDatabase';

export async function searchLocationsApi(query: string): Promise<{
  ok: boolean;
  results: LocationSearchResult[];
  error?: string;
}> {
  const trimmed = query.trim();
  if (trimmed.length < 2) {
    return { ok: false, results: [], error: 'Enter at least 2 characters (village, town, city, district, or state).' };
  }

  try {
    const res = await fetch(`/api/location/search?q=${encodeURIComponent(trimmed)}`, {
      signal: AbortSignal.timeout(9000),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      return { ok: false, results: [], error: data?.error || `Location search failed (${res.status}).` };
    }
    return { ok: true, results: Array.isArray(data.results) ? data.results : [] };
  } catch (err: any) {
    return {
      ok: false,
      results: [],
      error: err?.message || 'Unable to reach location geocoding service. Check internet or backend connection.',
    };
  }
}

export async function fetchSiteProfileApi(): Promise<{
  ok: boolean;
  profile?: SiteProfile;
  weather?: WeatherData | null;
  error?: string;
}> {
  try {
    const res = await fetch('/api/profile', { signal: AbortSignal.timeout(5000) });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      return { ok: false, error: data?.error || `Failed to load profile (${res.status}).` };
    }
    return { ok: true, profile: data.profile, weather: data.weather ?? null };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Backend database unavailable.' };
  }
}

export async function saveSiteProfileApi(patch: {
  soilType?: SoilTypeId | null;
  manualPh?: number | null;
  location?: SelectedLocation | null;
}): Promise<{ ok: boolean; profile?: SiteProfile; error?: string }> {
  try {
    const res = await fetch('/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
      signal: AbortSignal.timeout(6000),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      return { ok: false, error: data?.error || `Failed to save profile (${res.status}).` };
    }
    return { ok: true, profile: data.profile };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Database connection failed while saving settings.' };
  }
}

export async function refreshWeatherApi(location?: SelectedLocation | null): Promise<{
  ok: boolean;
  weather?: WeatherData | null;
  cachedWeather?: WeatherData | null;
  error?: string;
}> {
  try {
    const res = await fetch('/api/weather/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(location ?? {}),
      signal: AbortSignal.timeout(10000),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      return {
        ok: false,
        weather: data?.weather ?? null,
        cachedWeather: data?.cachedWeather ?? null,
        error: data?.error || `Weather API failed (${res.status}).`,
      };
    }
    return { ok: true, weather: data.weather };
  } catch (err: any) {
    return {
      ok: false,
      error: err?.message || 'Unable to retrieve live weather data. Check your internet connection.',
    };
  }
}
