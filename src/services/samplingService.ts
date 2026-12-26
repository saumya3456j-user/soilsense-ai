import { SamplingSession, SamplingLocation, FieldReading, FieldAverage, LocationAverage } from '../types/sampling';
import { calculateSoilHealthScore } from './sensorService';
import { asSensorReading } from '../types/sampling';
import { isVerifiedIndianLocation, VerifiedLocation } from '../types/verifiedLocation';

export const FIELD_SAMPLING_STORAGE_KEY = 'soilsense.fieldSampling.v1';

export function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createSession(fieldName: string, fieldLocation: VerifiedLocation): SamplingSession {
  if (!isVerifiedIndianLocation(fieldLocation)) {
    throw new Error('A verified Indian field location is required to create a sampling session.');
  }
  const now = new Date().toISOString();
  return {
    id: createId('session'),
    version: 1,
    fieldName: fieldName.trim(),
    fieldLocation,
    locations: [],
    createdAt: now,
    updatedAt: now,
    finalCalculatedAt: null,
  };
}

export function loadSessions(): SamplingSession[] {
  try {
    const raw = localStorage.getItem(FIELD_SAMPLING_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item?.version === 1 && Array.isArray(item.locations))
      .map((item) => ({
        ...item,
        // Legacy records remain explicitly unverified; never infer verification from their labels.
        fieldLocation: isVerifiedIndianLocation(item.fieldLocation) ? item.fieldLocation : undefined,
        locations: item.locations.map((location: SamplingLocation) => ({
          ...location,
          locationLabel: typeof location.locationLabel === 'string'
            ? location.locationLabel
            : typeof location.label === 'string' ? location.label : '',
        })),
      }));
  } catch {
    return [];
  }
}

export function saveSessions(sessions: SamplingSession[]): void {
  localStorage.setItem(FIELD_SAMPLING_STORAGE_KEY, JSON.stringify(sessions));
}

export function saveSession(session: SamplingSession): SamplingSession[] {
  if (!isVerifiedIndianLocation(session.fieldLocation)) {
    throw new Error('Select and verify a real location in India before saving this field session.');
  }
  for (const location of session.locations) {
    if (!location.locationLabel?.trim()) {
      throw new Error('Each sampling point must have a non-empty label.');
    }
    if ((location.latitude === undefined) !== (location.longitude === undefined)) {
      throw new Error('Sampling point coordinates must include both latitude and longitude.');
    }
    if (location.latitude !== undefined && location.longitude !== undefined &&
        (!Number.isFinite(location.latitude) || location.latitude < -90 || location.latitude > 90 ||
         !Number.isFinite(location.longitude) || location.longitude < -180 || location.longitude > 180)) {
      throw new Error('Sampling point coordinates are outside valid geographic ranges.');
    }
  }
  const sanitized: SamplingSession = {
    ...session,
    fieldName: session.fieldName.trim(),
    locations: session.locations.map((location) => ({
      ...location,
      readings: location.readings.filter((reading) => reading.source !== 'demo'),
    })),
    updatedAt: new Date().toISOString(),
  };
  const sessions = loadSessions();
  const index = sessions.findIndex((item) => item.id === sanitized.id);
  if (index >= 0) sessions[index] = sanitized;
  else sessions.unshift(sanitized);
  saveSessions(sessions);
  return sessions;
}

export function deleteSession(sessionId: string): SamplingSession[] {
  const sessions = loadSessions().filter((item) => item.id !== sessionId);
  saveSessions(sessions);
  return sessions;
}

export function validateReading(reading: FieldReading): string | null {
  const values = [
    ['Soil moisture', reading.soilMoisture, 0, 100],
    ['Humidity', reading.humidity, 0, 100],
    ['pH', reading.ph, 0, 14],
  ] as const;
  for (const [name, value, min, max] of values) {
    if (value !== null && (!Number.isFinite(value) || value < min || value > max)) {
      return `${name} must be between ${min} and ${max}.`;
    }
  }
  if (reading.temperature !== null &&
      (!Number.isFinite(reading.temperature) || reading.temperature < -40 || reading.temperature > 85)) {
    return 'Temperature must be between -40°C and 85°C.';
  }
  if (reading.soilMoisture === null && reading.temperature === null && reading.humidity === null && reading.ph === null) {
    return 'Enter at least one measured parameter.';
  }
  return null;
}

function average(values: Array<number | null>): number | null {
  const valid = values.filter((value): value is number => value !== null && Number.isFinite(value));
  if (valid.length === 0) return null;
  return valid.reduce((sum, value) => sum + value, 0) / valid.length;
}

export function calculateLocationAverage(location: SamplingLocation): LocationAverage {
  const soilMoisture = average(location.readings.map((reading) => reading.soilMoisture));
  const temperature = average(location.readings.map((reading) => reading.temperature));
  const humidity = average(location.readings.map((reading) => reading.humidity));
  const ph = average(location.readings.map((reading) => reading.ph));
  let score: number | null = null;
  let status = 'Missing data';
  if (soilMoisture !== null) {
    const result = calculateSoilHealthScore(asSensorReading({ soilMoisture, temperature, humidity, ph }));
    score = result.score;
    status = result.status;
  }
  return { location, soilMoisture, temperature, humidity, ph, score, status };
}

export function calculateFieldAverage(session: SamplingSession): FieldAverage {
  const locationAverages = session.locations.map(calculateLocationAverage);
  const valid = locationAverages.filter((item) => item.score !== null && item.soilMoisture !== null);
  const fieldScoreValues = valid.map((item) => item.score as number);
  const fieldScore = fieldScoreValues.length >= 3
    ? fieldScoreValues.reduce((sum, value) => sum + value, 0) / fieldScoreValues.length
    : null;
  return {
    totalLocations: session.locations.length,
    validLocations: valid.length,
    fieldScore: fieldScore === null ? null : Math.round(fieldScore),
    soilMoisture: average(valid.map((item) => item.soilMoisture)),
    temperature: average(valid.map((item) => item.temperature)),
    humidity: average(valid.map((item) => item.humidity)),
    ph: average(valid.map((item) => item.ph)),
    locationAverages,
    calculatedAt: new Date().toISOString(),
  };
}
