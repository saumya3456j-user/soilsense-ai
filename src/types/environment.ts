import { SoilTypeId } from '../data/soilTypesDatabase';

export interface SelectedLocation {
  displayName: string;
  villageOrCity: string;
  district: string;
  state: string;
  country: string;
  latitude: number;
  longitude: number;
}

export interface LocationSearchResult extends SelectedLocation {
  id: string;
  provider: string;
}

export interface WeatherData {
  locationName: string;
  latitude: number;
  longitude: number;
  airHumidity: number; // % from Weather API
  airTemperature: number | null; // °C from Weather API
  weatherCondition: string;
  weatherCode: number | null;
  weatherIcon: string;
  windSpeed: number | null;
  weatherTimestamp: string;
  weatherSource: string;
  fetchedAt: string;
  isStale: boolean;
}

export type WeatherStatus = 'idle' | 'loading' | 'ready' | 'stale' | 'unavailable';

export interface SiteProfile {
  soilType: SoilTypeId | null;
  soilPhRefMin: number | null;
  soilPhRefMax: number | null;
  manualPh: number | null;
  location: SelectedLocation | null;
  updatedAt: string | null;
}
