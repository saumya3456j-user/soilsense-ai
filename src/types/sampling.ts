import { SensorReading } from './sensor';
import { VerifiedLocation } from './verifiedLocation';

export type SamplingSource = 'esp32' | 'manual' | 'demo';

export interface FieldReading {
  id: string;
  timestamp: string;
  source: SamplingSource;
  soilMoisture: number | null;
  temperature: number | null;
  humidity: number | null;
  ph: number | null;
  notes: string;
}

export interface SamplingLocation {
  id: string;
  label: string;
  locationLabel: string;
  latitude?: number;
  longitude?: number;
  readings: FieldReading[];
  createdAt: string;
}

export interface SamplingSession {
  id: string;
  version: 1;
  fieldName: string;
  fieldLocation?: VerifiedLocation;
  locations: SamplingLocation[];
  createdAt: string;
  updatedAt: string;
  finalCalculatedAt: string | null;
}

export interface LocationAverage {
  location: SamplingLocation;
  soilMoisture: number | null;
  temperature: number | null;
  humidity: number | null;
  ph: number | null;
  score: number | null;
  status: string;
}

export interface FieldAverage {
  totalLocations: number;
  validLocations: number;
  fieldScore: number | null;
  soilMoisture: number | null;
  temperature: number | null;
  humidity: number | null;
  ph: number | null;
  locationAverages: LocationAverage[];
  calculatedAt: string;
}

export function asSensorReading(reading: {
  soilMoisture: number | null;
  temperature: number | null;
  humidity: number | null;
  ph: number | null;
}): SensorReading {
  return {
    soilMoisture: reading.soilMoisture ?? 0,
    temperature: reading.temperature,
    humidity: reading.humidity,
    ph: reading.ph,
    timestamp: new Date().toISOString(),
  };
}
