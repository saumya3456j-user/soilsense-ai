export interface CalibrationConfig {
  dryValue: number;
  wetValue: number;
  disconnectedMinRaw?: number;
  disconnectedMaxRaw?: number;
}

export interface MoistureThresholdConfig {
  veryDryMax: number;
  lowMax: number;
  moderateMax: number;
  highMax: number;
  hysteresis: number;
  consecutiveRequired: number;
}

export interface TemperatureThresholdConfig {
  veryColdMax: number;
  coldMax: number;
  coolMax: number;
  moderateMax: number;
  warmMax: number;
  hotMax: number;
  hysteresis: number;
  consecutiveRequired: number;
}

export type GrowthStageId = 'germination' | 'vegetative' | 'flowering' | 'maturity';

export interface BandClassification {
  valid: boolean;
  status: string;
  severity: 'Critical' | 'Warning' | 'Info' | 'Healthy';
  tone: 'rose' | 'amber' | 'emerald' | 'sky' | 'purple' | 'indigo' | 'neutral';
  isAlertable: boolean;
}

export interface DynamicThresholdTargets {
  sourceLabel: string;
  isCropSpecific: boolean;
  cropName?: string;
  moistureMin: number;
  moistureMax: number;
  temperatureMin: number;
  temperatureMax: number;
  soilNote: string;
  growthStageLabel: string;
}

export interface StabilityAlertEntry {
  id: string;
  alertKey: string;
  category: 'Moisture' | 'Temperature';
  status: string;
  severity: 'Critical' | 'Warning' | 'Info' | 'Healthy';
  state: 'active' | 'recovered';
  title: string;
  message: string;
  actionRequired?: string;
  metric: string;
  triggeredAt: string;
  resolvedAt: string | null;
  read: boolean;
}

export declare const DEFAULT_CALIBRATION: {
  dryValue: number;
  wetValue: number;
  disconnectedMinRaw: number;
  disconnectedMaxRaw: number;
};

export declare const DEFAULT_MOISTURE_CONFIG: MoistureThresholdConfig;
export declare const DEFAULT_TEMPERATURE_CONFIG: TemperatureThresholdConfig;
export declare const GROWTH_STAGE_LABELS: Record<GrowthStageId, string>;

export declare function rawAdcToMoisturePercent(
  rawAdc: number,
  dryValue?: number,
  wetValue?: number
): {
  valid: boolean;
  sensorConnected: boolean;
  percentage: number | null;
  rawAdc?: number;
  error?: string;
};

export declare function classifyMoistureBand(
  value: number | null | undefined,
  config?: MoistureThresholdConfig
): BandClassification;

export declare function classifyTemperatureBand(
  value: number | null | undefined,
  config?: TemperatureThresholdConfig
): BandClassification;

export declare function resolveDynamicTargets(params?: {
  crop?: any;
  growthStage?: GrowthStageId;
  soilType?: any;
  moistureConfig?: MoistureThresholdConfig;
  temperatureConfig?: TemperatureThresholdConfig;
}): DynamicThresholdTargets;

export declare class AlertStabilityEngine {
  getState(): { activeAlerts: StabilityAlertEntry[]; history: StabilityAlertEntry[] };
  evaluate(
    reading: { soilMoisture?: number | null; temperature?: number | null },
    options?: {
      moistureConfig?: MoistureThresholdConfig;
      temperatureConfig?: TemperatureThresholdConfig;
      crop?: any;
      growthStage?: GrowthStageId;
      soilType?: any;
      weather?: any;
      timestamp?: string;
    }
  ): {
    moistureStatus: BandClassification;
    temperatureStatus: BandClassification;
    targets: DynamicThresholdTargets;
    activeAlerts: StabilityAlertEntry[];
    events: Array<{ kind: 'triggered' | 'recovered'; alert: StabilityAlertEntry }>;
    history: StabilityAlertEntry[];
  };
}
