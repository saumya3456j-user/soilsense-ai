import { VerifiedLocation } from '../types/verifiedLocation';

export interface PlacePrediction {
  placeId: string;
  displayName: string;
  formattedAddress: string;
  latitude: number;
  longitude: number;
}

interface NominatimResult {
  place_id?: number | string;
  osm_id?: number | string;
  osm_type?: string;
  display_name?: string;
  name?: string;
  lat?: string;
  lon?: string;
  address?: {
    country_code?: string;
  };
}

const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org';

async function getJson(url: string, signal?: AbortSignal): Promise<NominatimResult[]> {
  const response = await fetch(url, {
    signal,
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) throw new Error(`Location service request failed (${response.status}).`);
  const body = await response.json();
  return Array.isArray(body) ? body : [];
}

export async function fetchIndianPlacePredictions(
  input: string,
  signal?: AbortSignal,
): Promise<PlacePrediction[]> {
  const params = new URLSearchParams({
    q: input,
    format: 'json',
    addressdetails: '1',
    limit: '8',
    countrycodes: 'in',
    'accept-language': 'en',
  });
  const results = await getJson(`${NOMINATIM_BASE}/search?${params}`, signal);
  return results
    .filter((item) => item.address?.country_code?.toLowerCase() === 'in')
    .flatMap((item) => {
      const latitude = Number(item.lat);
      const longitude = Number(item.lon);
      const osmPrefix = item.osm_type?.toLowerCase() === 'relation'
        ? 'R'
        : item.osm_type?.toLowerCase() === 'way'
          ? 'W'
          : item.osm_type?.toLowerCase() === 'node'
            ? 'N'
            : '';
      const placeId = osmPrefix && item.osm_id !== undefined
        ? `${osmPrefix}${item.osm_id}`
        : item.place_id !== undefined ? `N${item.place_id}` : '';
      const displayName = item.name?.trim() || item.display_name?.split(',')[0]?.trim();
      if (!placeId || !displayName || !item.display_name || !Number.isFinite(latitude) || !Number.isFinite(longitude)) return [];
      return [{
        placeId,
        displayName,
        formattedAddress: item.display_name,
        latitude,
        longitude,
      }];
    });
}

export async function verifyIndianPlace(placeId: string): Promise<VerifiedLocation> {
  if (!placeId.trim()) throw new Error('A valid OpenStreetMap place result is required.');
  const params = new URLSearchParams({
    osm_ids: placeId,
    format: 'json',
    addressdetails: '1',
    'accept-language': 'en',
  });
  const results = await getJson(`${NOMINATIM_BASE}/lookup?${params}`);
  const result = results.find((item) => item.address?.country_code?.toLowerCase() === 'in');
  if (!result) throw new Error('This location could not be verified as being in India.');
  return buildVerifiedLocation(result, placeId);
}

export async function reverseGeocodeIndianCoordinates(
  latitude: number,
  longitude: number,
): Promise<VerifiedLocation> {
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
      !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new Error('The browser returned invalid GPS coordinates.');
  }
  const params = new URLSearchParams({
    lat: String(latitude),
    lon: String(longitude),
    format: 'json',
    addressdetails: '1',
    'accept-language': 'en',
  });
  const response = await fetch(`${NOMINATIM_BASE}/reverse?${params}`, {
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) throw new Error(`Location reverse-geocoding failed (${response.status}).`);
  const result = await response.json() as NominatimResult;
  if (result.address?.country_code?.toLowerCase() !== 'in') {
    throw new Error('GPS coordinates could not be verified as being in India.');
  }
  const placeId = result.osm_type && result.osm_id !== undefined
    ? `${result.osm_type.toUpperCase().startsWith('R') ? 'R' : result.osm_type.toUpperCase().startsWith('W') ? 'W' : 'N'}${result.osm_id}`
    : '';
  return buildVerifiedLocation(result, placeId);
}

function buildVerifiedLocation(result: NominatimResult, placeId: string): VerifiedLocation {
  const latitude = Number(result.lat);
  const longitude = Number(result.lon);
  const displayName = result.name?.trim() || result.display_name?.split(',')[0]?.trim();
  if (!displayName || !result.display_name ||
      !Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
      !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new Error('The location provider did not return complete verified details.');
  }
  if (!placeId.trim()) throw new Error('The location provider did not return a place identifier.');
  return {
    placeId,
    displayName,
    formattedAddress: result.display_name,
    latitude,
    longitude,
    countryCode: 'IN',
    verificationStatus: 'verified',
    provider: 'openstreetmap_nominatim',
    createdAt: new Date().toISOString(),
  };
}
