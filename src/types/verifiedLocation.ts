export type LocationProvider = 'openstreetmap_nominatim';

export interface VerifiedLocation {
  placeId: string | null;
  displayName: string;
  formattedAddress: string;
  latitude: number;
  longitude: number;
  countryCode: 'IN';
  verificationStatus: 'verified';
  provider: LocationProvider;
  createdAt: string;
}

export function isVerifiedIndianLocation(value: unknown): value is VerifiedLocation {
  if (!value || typeof value !== 'object') return false;
  const location = value as Partial<VerifiedLocation>;
  const coordinatesValid =
    typeof location.latitude === 'number' &&
    Number.isFinite(location.latitude) &&
    location.latitude >= -90 &&
    location.latitude <= 90 &&
    typeof location.longitude === 'number' &&
    Number.isFinite(location.longitude) &&
    location.longitude >= -180 &&
    location.longitude <= 180;
  if (
    !coordinatesValid ||
    location.countryCode !== 'IN' ||
    location.verificationStatus !== 'verified' ||
    typeof location.displayName !== 'string' ||
    !location.displayName.trim() ||
    typeof location.formattedAddress !== 'string' ||
    !location.formattedAddress.trim() ||
    typeof location.createdAt !== 'string'
  ) return false;

  if (location.provider === 'openstreetmap_nominatim') {
    return typeof location.placeId === 'string' && location.placeId.trim().length > 0;
  }
  return location.provider === 'openstreetmap_nominatim';
}
