import { HistoricalDataPoint, TimeRange } from '../types/sensor';

// Generate realistic realistic time-series points with small continuous variations
export function generateHistory(points: number, startHoursAgo: number, baseMoisture = 62, baseTemp = 27.4, baseHum = 68, basePh = 6.7): HistoricalDataPoint[] {
  const result: HistoricalDataPoint[] = [];
  const now = Date.now();
  const stepMs = (startHoursAgo * 3600 * 1000) / points;

  let currentM = baseMoisture;
  let currentT = baseTemp;
  let currentH = baseHum;
  let currentP = basePh;

  for (let i = points; i >= 0; i--) {
    const timestamp = new Date(now - i * stepMs);
    
    // diurnal wave for temperature and humidity
    const hourOfDay = timestamp.getHours() + timestamp.getMinutes() / 60;
    const diurnalFactor = Math.sin(((hourOfDay - 9) / 24) * 2 * Math.PI); // peak around 3 PM

    // Add mild random walk + diurnal curve
    currentT = +(baseTemp + diurnalFactor * 3.5 + (Math.random() - 0.5) * 0.4).toFixed(1);
    currentH = +(baseHum - diurnalFactor * 6.0 + (Math.random() - 0.5) * 0.8).toFixed(0);
    // Moisture slowly depletes during day, slight random jitter
    const moistureDrift = -((points - i) / points) * 3.0 + (Math.random() - 0.5) * 0.6;
    currentM = +(baseMoisture + moistureDrift).toFixed(1);
    currentP = +(basePh + (Math.sin(i / 10) * 0.08) + (Math.random() - 0.5) * 0.04).toFixed(2);

    let timeLabel = '';
    if (startHoursAgo <= 1) {
      timeLabel = timestamp.toLocaleTimeString([], { minute: '2-digit', second: '2-digit' });
    } else if (startHoursAgo <= 24) {
      timeLabel = timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
    } else {
      timeLabel = `${timestamp.toLocaleDateString([], { weekday: 'short' })} ${timestamp.getHours()}:00`;
    }

    result.push({
      time: timeLabel,
      moisture: Math.max(10, Math.min(95, currentM)),
      temperature: Math.max(5, Math.min(45, currentT)),
      humidity: Math.max(20, Math.min(98, currentH)),
      ph: Math.max(4.0, Math.min(9.0, currentP)),
    });
  }

  return result;
}

export const MOCK_HISTORY_PRESETS: Record<TimeRange, HistoricalDataPoint[]> = {
  '1h': generateHistory(12, 1),
  '6h': generateHistory(18, 6),
  '24h': generateHistory(24, 24),
  '7d': generateHistory(28, 168),
};

export interface AnalyticsSummary {
  avgMoisture: number;
  avgTemperature: number;
  highestTemperature: number;
  lowestMoisture: number;
  avgPh: number;
  avgHumidity: number;
  totalWaterAppliedLiters: number;
  sensorReadingsCount: number;
  systemUptimePercentage: number;
}

export const MOCK_ANALYTICS: Record<'daily' | 'weekly' | 'monthly', AnalyticsSummary> = {
  daily: {
    avgMoisture: 61.8,
    avgTemperature: 26.9,
    highestTemperature: 31.4,
    lowestMoisture: 56.2,
    avgPh: 6.68,
    avgHumidity: 66.4,
    totalWaterAppliedLiters: 120,
    sensorReadingsCount: 2880,
    systemUptimePercentage: 99.8,
  },
  weekly: {
    avgMoisture: 63.2,
    avgTemperature: 25.8,
    highestTemperature: 33.1,
    lowestMoisture: 52.0,
    avgPh: 6.72,
    avgHumidity: 68.1,
    totalWaterAppliedLiters: 740,
    sensorReadingsCount: 20160,
    systemUptimePercentage: 99.6,
  },
  monthly: {
    avgMoisture: 64.5,
    avgTemperature: 24.9,
    highestTemperature: 34.8,
    lowestMoisture: 48.5,
    avgPh: 6.65,
    avgHumidity: 70.3,
    totalWaterAppliedLiters: 3200,
    sensorReadingsCount: 86400,
    systemUptimePercentage: 99.4,
  },
};
