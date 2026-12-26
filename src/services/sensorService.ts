import { SensorReading, SoilHealthBreakdown } from '../types/sensor';
import { GENERAL_PH_REFERENCE } from './phAnalysisService';

export interface SensorServiceConfig {
  useLiveApi: boolean;
  apiEndpoint: string;
  pollingIntervalMs: number;
}

export const sensorConfig: SensorServiceConfig = {
  useLiveApi: false,
  apiEndpoint: '/api/sensors/latest',
  pollingIntervalMs: 2000,
};

let lastReading: SensorReading = {
  temperature: 27.4,
  humidity: 68,
  soilMoisture: 62,
  ph: 6.7,
  temperatureConnected: true,
  humidityConnected: true,
  phSensorConnected: false,
  phSource: 'manual',
  timestamp: new Date().toISOString(),
  batteryLevel: 87,
  wifiSignal: -62,
};

export function getSimulatedSensorData(scenarioOverride?: Partial<SensorReading>): SensorReading {
  if (scenarioOverride) {
    lastReading = {
      ...lastReading,
      ...scenarioOverride,
      temperatureConnected: true,
      humidityConnected: true,
      timestamp: new Date().toISOString(),
    };
    return { ...lastReading };
  }

  const baseTemp = lastReading.temperature ?? 27.4;
  const baseHum = lastReading.humidity ?? 68;
  const basePh = lastReading.ph ?? 6.7;

  const tempDelta = (Math.random() - 0.49) * 0.15;
  const humDelta = (Math.random() - 0.48) * 0.4;
  const moistDelta = (Math.random() - 0.52) * 0.2;
  const phDelta = (Math.random() - 0.5) * 0.015;

  const newTemp = +(Math.min(42, Math.max(12, baseTemp + tempDelta))).toFixed(1);
  const newHum = +(Math.min(95, Math.max(25, baseHum + humDelta))).toFixed(0);
  const newMoist = +(Math.min(96, Math.max(15, lastReading.soilMoisture + moistDelta))).toFixed(1);
  const newPh = +(Math.min(8.8, Math.max(4.5, basePh + phDelta))).toFixed(2);

  lastReading = {
    temperature: newTemp,
    humidity: newHum,
    soilMoisture: newMoist,
    ph: newPh,
    temperatureConnected: true,
    humidityConnected: true,
    phSensorConnected: false,
    phSource: 'manual',
    timestamp: new Date().toISOString(),
    batteryLevel: lastReading.batteryLevel,
    wifiSignal: -60 - Math.floor(Math.random() * 6),
  };

  return { ...lastReading };
}

export async function fetchRealSensorData(endpoint: string): Promise<SensorReading> {
  const response = await fetch(endpoint, {
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch from ESP32 endpoint: ${response.statusText}`);
  }
  const data = await response.json();
  const hasTemp = data.temperature !== null && data.temperature !== undefined && Number.isFinite(Number(data.temperature));
  const hasHum = data.humidity !== null && data.humidity !== undefined && Number.isFinite(Number(data.humidity));
  const phSensorConnected = Boolean(data.phSensorConnected);
  const hasPh = phSensorConnected && data.ph !== null && data.ph !== undefined && Number.isFinite(Number(data.ph));

  return {
    deviceId: data.deviceId || 'ESP32-SOILSENSE-01',
    temperature: hasTemp ? Number(data.temperature) : null,
    humidity: hasHum ? Number(data.humidity) : null,
    soilMoisture: Number(data.soilMoisture),
    ph: hasPh ? Number(data.ph) : null,
    temperatureConnected: hasTemp,
    humidityConnected: hasHum,
    phSensorConnected,
    phSource: hasPh ? 'esp32' : 'reference',
    timestamp: data.timestamp || new Date().toISOString(),
    batteryLevel: data.batteryLevel ?? 95,
    wifiSignal: data.wifiRssi ?? data.wifiSignal ?? -65,
  };
}

export function calculateSoilHealthScore(
  reading: SensorReading,
  effectivePhOverride?: number
): SoilHealthBreakdown {
  const { soilMoisture, temperature, humidity } = reading;
  const activePh = reading.ph ?? effectivePhOverride ?? GENERAL_PH_REFERENCE;

  // Moisture score (optimal: 55-75%)
  let moistureScore = 100;
  let moistureGrade: SoilHealthBreakdown['moistureGrade'] = 'Optimal';
  if (soilMoisture < 35) {
    moistureScore = Math.max(20, (soilMoisture / 35) * 60);
    moistureGrade = 'Critical';
  } else if (soilMoisture < 55) {
    moistureScore = 70 + ((soilMoisture - 35) / 20) * 20;
    moistureGrade = 'Low';
  } else if (soilMoisture <= 75) {
    moistureScore = 95 + ((soilMoisture - 55) / 20) * 5;
    moistureGrade = 'Optimal';
  } else if (soilMoisture <= 85) {
    moistureScore = 80 - ((soilMoisture - 75) / 10) * 20;
    moistureGrade = 'High';
  } else {
    moistureScore = Math.max(15, 60 - (soilMoisture - 85) * 4);
    moistureGrade = 'Critical';
  }

  // Temperature score (optimal: 18 - 28°C)
  let tempScore = 75;
  let temperatureGrade: SoilHealthBreakdown['temperatureGrade'] = 'Unavailable';
  if (temperature !== null) {
    if (temperature < 12) {
      tempScore = Math.max(30, (temperature / 12) * 65);
      temperatureGrade = 'Low';
    } else if (temperature < 18) {
      tempScore = 75 + ((temperature - 12) / 6) * 20;
      temperatureGrade = 'Good';
    } else if (temperature <= 28) {
      tempScore = 95 + ((28 - temperature) / 10) * 5;
      temperatureGrade = 'Optimal';
    } else if (temperature <= 34) {
      tempScore = 80 - ((temperature - 28) / 6) * 25;
      temperatureGrade = 'High';
    } else {
      tempScore = Math.max(20, 55 - (temperature - 34) * 6);
      temperatureGrade = 'High';
    }
  }

  // pH score (optimal: 6.0 - 7.5)
  let phScore = 100;
  let phGrade: SoilHealthBreakdown['phGrade'] = 'Optimal';
  if (activePh < 5.5) {
    phScore = Math.max(25, 60 - (5.5 - activePh) * 25);
    phGrade = 'Acidic';
  } else if (activePh < 6.0) {
    phScore = 75 + ((activePh - 5.5) / 0.5) * 20;
    phGrade = 'Acidic';
  } else if (activePh <= 7.5) {
    phScore = 95 + ((7.5 - Math.abs(activePh - 6.75)) / 7.5) * 5;
    phGrade = 'Optimal';
  } else if (activePh <= 8.2) {
    phScore = 80 - ((activePh - 7.5) / 0.7) * 20;
    phGrade = 'Alkaline';
  } else {
    phScore = Math.max(20, 60 - (activePh - 8.2) * 30);
    phGrade = 'Alkaline';
  }

  // Humidity score
  let humScore = 80;
  let humidityGrade: SoilHealthBreakdown['humidityGrade'] = 'Unavailable';
  if (humidity !== null) {
    if (humidity < 40) {
      humScore = 65;
      humidityGrade = 'Dry';
    } else if (humidity > 85) {
      humScore = 70;
      humidityGrade = 'Excessive';
    } else {
      humScore = 95;
      humidityGrade = 'Good';
    }
  }

  const totalScore = Math.round(
    moistureScore * 0.40 +
    phScore * 0.30 +
    tempScore * 0.20 +
    humScore * 0.10
  );

  let status: SoilHealthBreakdown['status'] = 'Healthy';
  let summary = 'Current soil conditions are favorable for most crops based on active readings.';

  if (totalScore >= 88) {
    status = 'Exceptional';
    summary = 'Measured soil moisture and thermal parameters are in prime condition for nutrient uptake.';
  } else if (totalScore >= 75) {
    status = 'Healthy';
    summary = 'Current soil conditions are favorable for most crops. Moisture levels sit within the recommended range.';
  } else if (totalScore >= 60) {
    status = 'Good';
    summary = 'Moderate soil parameters detected. Monitor moisture and pH to maintain optimal crop yield.';
  } else if (totalScore >= 45) {
    status = 'Suboptimal';
    summary = 'Soil parameters deviate from the ideal zone. Review irrigation schedule or soil amendments.';
  } else {
    status = 'Critical';
    summary = 'Soil conditions indicate severe stress. Immediate attention to moisture or pH is advised.';
  }

  return {
    score: Math.max(10, Math.min(100, totalScore)),
    status,
    moistureGrade,
    temperatureGrade,
    phGrade,
    humidityGrade,
    summary,
  };
}
