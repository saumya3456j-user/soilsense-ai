export type PhSourceMode = 'reference' | 'manual' | 'esp32';

export interface SensorReading {
  temperature: number | null; // in Celsius, null when physical temp sensor is disconnected
  humidity: number | null;    // in %, null when weather/humidity is unavailable
  soilMoisture: number;       // in %, e.g. 62
  moistureRaw?: number | null; // raw 12-bit ADC value from ESP32
  moistureConnected?: boolean;
  ph: number | null;          // scale 0-14 when measured or manual; null when no pH sensor connected
  temperatureConnected?: boolean;
  humidityConnected?: boolean;
  phSensorConnected?: boolean;
  phSource?: PhSourceMode;
  deviceId?: string;
  timestamp: string;          // ISO 8601 string
  batteryLevel?: number;      // % e.g. 87%
  wifiSignal?: number;        // dBm e.g. -62 dBm
}

export type MoistureStatus = 'Dry' | 'Moderate' | 'Optimal' | 'High' | 'Waterlogged';
export type TemperatureStatus = 'Low' | 'Normal' | 'High' | 'Heat Stress' | 'Unavailable';
export type PhStatus = 'Acidic' | 'Optimal' | 'Alkaline' | 'Highly Alkaline';
export type HumidityStatus = 'Dry' | 'Favorable' | 'Excessive' | 'Unavailable';

export interface SoilHealthBreakdown {
  score: number; // 0-100
  status: 'Critical' | 'Suboptimal' | 'Good' | 'Healthy' | 'Exceptional';
  moistureGrade: 'Low' | 'Good' | 'Optimal' | 'High' | 'Critical';
  temperatureGrade: 'Low' | 'Good' | 'Optimal' | 'High' | 'Unavailable';
  phGrade: 'Acidic' | 'Optimal' | 'Alkaline';
  humidityGrade: 'Dry' | 'Good' | 'Excessive' | 'Unavailable';
  summary: string;
}

export interface HistoricalDataPoint {
  time: string;
  moisture: number;
  temperature: number | null;
  humidity: number | null;
  ph: number | null;
}

export type TimeRange = '1h' | '6h' | '24h' | '7d';
export type ActiveMetric = 'moisture' | 'temperature' | 'humidity' | 'ph';

export type DataSourceMode = 'manual' | 'esp32' | 'demo';
export type ESP32ConnectionState =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'error';
