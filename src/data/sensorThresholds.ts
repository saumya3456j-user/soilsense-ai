import {
  DEFAULT_CALIBRATION,
  DEFAULT_MOISTURE_CONFIG,
  DEFAULT_TEMPERATURE_CONFIG,
  GROWTH_STAGE_LABELS,
  classifyMoistureBand,
  classifyTemperatureBand,
  rawAdcToMoisturePercent,
  resolveDynamicTargets,
} from '../shared/thresholdAlertCore.js';

export type {
  CalibrationConfig,
  MoistureThresholdConfig,
  TemperatureThresholdConfig,
  GrowthStageId,
  BandClassification,
  DynamicThresholdTargets,
} from '../shared/thresholdAlertCore.js';

export {
  DEFAULT_CALIBRATION,
  DEFAULT_MOISTURE_CONFIG,
  DEFAULT_TEMPERATURE_CONFIG,
  GROWTH_STAGE_LABELS,
  classifyMoistureBand,
  classifyTemperatureBand,
  rawAdcToMoisturePercent,
  resolveDynamicTargets,
};

export interface SensorThresholdBand {
  label: string;
  min: number;
  max: number;
  inclusiveMax?: boolean;
  status: string;
}

export interface SensorThresholdConfig {
  name: string;
  unit: string;
  referenceMin: number;
  referenceMax: number;
  idealMin: number;
  idealMax: number;
  physicallyMeasured: boolean;
  bands: SensorThresholdBand[];
}

export const SENSOR_THRESHOLDS: {
  moisture: SensorThresholdConfig;
  temperature: SensorThresholdConfig;
  ph: SensorThresholdConfig;
  humidity: SensorThresholdConfig;
} = {
  moisture: {
    name: 'Soil Moisture',
    unit: '%',
    referenceMin: 0,
    referenceMax: 100,
    idealMin: 30,
    idealMax: 60,
    physicallyMeasured: true,
    bands: [
      { label: '0–19%', min: 0, max: 19, status: 'Very Dry' },
      { label: '20–29%', min: 20, max: 29, status: 'Low' },
      { label: '30–60%', min: 30, max: 60, status: 'Moderate' },
      { label: '61–80%', min: 61, max: 80, status: 'High' },
      { label: '81–100%', min: 81, max: 100, status: 'Very High' },
    ],
  },
  temperature: {
    name: 'Soil Temperature',
    unit: '°C',
    referenceMin: -20,
    referenceMax: 85,
    idealMin: 15,
    idealMax: 30,
    physicallyMeasured: true,
    bands: [
      { label: 'Below 5°C', min: -20, max: 5, status: 'Very Cold' },
      { label: '5–10°C', min: 5, max: 10, status: 'Cold' },
      { label: '10–15°C', min: 10, max: 15, status: 'Cool' },
      { label: '15–30°C', min: 15, max: 30, status: 'Moderate' },
      { label: '30–35°C', min: 30, max: 35, status: 'Warm' },
      { label: '35–40°C', min: 35, max: 40, status: 'Hot' },
      { label: 'Above 40°C', min: 40, max: 85, status: 'Very Hot' },
    ],
  },
  ph: {
    name: 'Soil pH',
    unit: 'pH',
    referenceMin: 0,
    referenceMax: 14,
    idealMin: 6.0,
    idealMax: 7.5,
    physicallyMeasured: false,
    bands: [
      { label: 'Below 4.5', min: 0, max: 4.5, status: 'Extremely acidic' },
      { label: '4.5–5.5', min: 4.5, max: 5.5, status: 'Strongly acidic' },
      { label: '5.5–6.5', min: 5.5, max: 6.5, status: 'Moderately to slightly acidic' },
      { label: '6.5–7.5', min: 6.5, max: 7.5, status: 'Neutral range' },
      { label: '7.5–8.5', min: 7.5, max: 8.5, status: 'Alkaline' },
      { label: 'Above 8.5', min: 8.5, max: 14, status: 'Strongly alkaline' },
    ],
  },
  humidity: {
    name: 'Air Humidity (Weather API)',
    unit: '%',
    referenceMin: 0,
    referenceMax: 100,
    idealMin: 40,
    idealMax: 85,
    physicallyMeasured: false,
    bands: [
      { label: 'Below 40%', min: 0, max: 40, status: 'Dry' },
      { label: '40–85%', min: 40, max: 85, status: 'Favorable' },
      { label: 'Above 85%', min: 85, max: 100, status: 'Excessive' },
    ],
  },
};

export function classifyMoisture(value: number): string {
  return classifyMoistureBand(value).status;
}

export function classifyTemperature(value: number): string {
  return classifyTemperatureBand(value).status;
}

export function classifyPh(value: number): string {
  if (value < 4.5) return 'Extremely acidic';
  if (value < 5.5) return 'Strongly acidic';
  if (value < 6.5) return 'Moderately to slightly acidic';
  if (value <= 7.5) return 'Neutral range';
  if (value <= 8.5) return 'Alkaline';
  return 'Strongly alkaline';
}

export function classifyHumidity(value: number): string {
  if (value < 40) return 'Dry';
  if (value <= 85) return 'Favorable';
  return 'Excessive';
}
