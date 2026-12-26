import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  SensorReading,
  SoilHealthBreakdown,
  HistoricalDataPoint,
  TimeRange,
  DataSourceMode,
  ESP32ConnectionState,
  PhSourceMode,
} from '../types/sensor';
import { CropEvaluation, CropProfile } from '../types/crop';
import { IrrigationAnalysis } from '../types/irrigation';
import { SystemAlert } from '../types/alert';
import { getSimulatedSensorData, calculateSoilHealthScore, fetchRealSensorData } from '../services/sensorService';
import { evaluateCrops } from '../services/cropAdvisor';
import { analyzeIrrigation } from '../services/irrigationService';
import { evaluateAlerts } from '../services/alertService';
import { MOCK_HISTORY_PRESETS, generateHistory } from '../data/mockSensorHistory';
import { AGRO_REGIONS, AgroRegion } from '../data/regionsDatabase';
import { CROPS_DATABASE } from '../data/cropsDatabase';
import {
  buildSoilPhAnalysis,
  GENERAL_PH_REFERENCE,
  SoilPhAnalysis,
} from '../services/phAnalysisService';
import {
  getSoilTypeById,
  SoilTypeId,
  SoilTypeProfile,
} from '../data/soilTypesDatabase';
import {
  SelectedLocation,
  WeatherData,
  WeatherStatus,
} from '../types/environment';
import {
  fetchSiteProfileApi,
  refreshWeatherApi,
  saveSiteProfileApi,
} from '../services/locationWeatherService';
import {
  AlertStabilityEngine,
  BandClassification,
  CalibrationConfig,
  DEFAULT_CALIBRATION,
  DEFAULT_MOISTURE_CONFIG,
  DEFAULT_TEMPERATURE_CONFIG,
  DynamicThresholdTargets,
  GrowthStageId,
  MoistureThresholdConfig,
  StabilityAlertEntry,
  TemperatureThresholdConfig,
  classifyMoistureBand,
  classifyTemperatureBand,
  resolveDynamicTargets,
} from '../shared/thresholdAlertCore.js';

export type DemoScenario = 'optimal' | 'drought' | 'waterlogged' | 'heatwave' | 'acidic';

const WEATHER_STALE_MS = 30 * 60 * 1000;
const WEATHER_REFRESH_MS = 10 * 60 * 1000;

interface SensorContextType {
  // Telemetry & Analysis
  currentReading: SensorReading;
  previousReading: SensorReading | null;
  healthScore: SoilHealthBreakdown;
  cropEvaluations: CropEvaluation[];
  irrigationAnalysis: IrrigationAnalysis;
  alerts: SystemAlert[];
  unreadAlertsCount: number;
  timeRange: TimeRange;
  historyData: HistoricalDataPoint[];
  lastUpdatedSecondsAgo: number;

  // Thresholds, Calibration & Intelligent Alert Stability
  moistureConfig: MoistureThresholdConfig;
  temperatureConfig: TemperatureThresholdConfig;
  calibration: CalibrationConfig;
  growthStage: GrowthStageId;
  setGrowthStage: (stage: GrowthStageId) => void;
  updateThresholdConfig: (patch: {
    moisture?: Partial<MoistureThresholdConfig>;
    temperature?: Partial<TemperatureThresholdConfig>;
  }) => Promise<void>;
  resetThresholdDefaults: () => Promise<void>;
  updateCalibration: (cal: CalibrationConfig) => Promise<void>;
  moistureClassification: BandClassification;
  temperatureClassification: BandClassification;
  dynamicTargets: DynamicThresholdTargets;
  alertHistory: StabilityAlertEntry[];

  // Soil Type, Location & Live Weather Air Humidity
  soilTypeId: SoilTypeId | null;
  selectedSoilType: SoilTypeProfile | null;
  setSoilTypeId: (soilType: SoilTypeId | null) => Promise<void>;
  selectedLocation: SelectedLocation | null;
  selectLocation: (location: SelectedLocation) => Promise<void>;
  clearLocation: () => Promise<void>;
  weatherData: WeatherData | null;
  weatherStatus: WeatherStatus;
  weatherError: string | null;
  refreshWeather: (overrideLoc?: SelectedLocation | null) => Promise<void>;
  profileError: string | null;

  // Soil pH & Crop-Aware Analysis (3 strictly separated sources)
  phSource: PhSourceMode;
  effectivePh: number;
  manualPh: number | null;
  sensorPh: number | null;
  setManualPh: (ph: number | null) => void;
  selectedCropId: string | null;
  setSelectedCropId: (cropId: string | null) => void;
  selectedCrop: CropProfile | null;
  phAnalysis: SoilPhAnalysis;

  // Data Source Modes
  dataSourceMode: DataSourceMode;
  isStreaming: boolean;
  setDataSourceMode: (mode: DataSourceMode) => void;

  // Regional selection
  selectedRegion: AgroRegion;
  setSelectedRegion: (region: AgroRegion) => void;

  // ESP32 Hardware
  esp32ConnectionState: ESP32ConnectionState;
  esp32Endpoint: string;
  esp32ErrorMessage: string | null;
  esp32LastReceivedAt: string | null;
  backendOnline: boolean;
  connectESP32: (endpoint: string) => Promise<{ success: boolean; message: string }>;
  disconnectESP32: () => void;

  // Manual & Demo Actions
  demoMode: boolean;
  setDemoMode: (enabled: boolean) => void;
  activeScenario: DemoScenario;
  applyScenario: (scenario: DemoScenario) => void;
  setManualValues: (values: Partial<SensorReading>) => void;
  updateManualReading: (values: Partial<SensorReading>) => void;
  setTimeRange: (range: TimeRange) => void;
  markAlertAsRead: (id: string) => void;
  clearAllAlerts: () => void;
  refreshNow: () => void;
}

const SensorContext = createContext<SensorContextType | undefined>(undefined);

const SCENARIO_PRESETS: Record<DemoScenario, Partial<SensorReading>> = {
  optimal: { soilMoisture: 52.0, temperature: 24.2, humidity: 62, ph: 6.65 },
  drought: { soilMoisture: 16.5, temperature: 36.2, humidity: 38, ph: 7.35 },
  waterlogged: { soilMoisture: 88.5, temperature: 19.5, humidity: 91, ph: 6.1 },
  heatwave: { soilMoisture: 24.0, temperature: 41.2, humidity: 32, ph: 6.9 },
  acidic: { soilMoisture: 48.0, temperature: 22.0, humidity: 65, ph: 5.1 },
};

function toHistoryPoint(reading: {
  timestamp?: string;
  soilMoisture: number;
  temperature: number | null;
  humidity: number | null;
  ph: number | null;
}): HistoricalDataPoint {
  const ts = reading.timestamp ? new Date(reading.timestamp) : new Date();
  return {
    time: ts.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    moisture: Number(reading.soilMoisture),
    temperature:
      reading.temperature !== null && reading.temperature !== undefined
        ? Number(reading.temperature)
        : null,
    humidity:
      reading.humidity !== null && reading.humidity !== undefined ? Number(reading.humidity) : null,
    ph: reading.ph !== null && reading.ph !== undefined ? Number(reading.ph) : null,
  };
}

export const SensorProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dataSourceMode, setDataSourceModeState] = useState<DataSourceMode>('manual');
  const [esp32ConnectionState, setEsp32ConnectionState] =
    useState<ESP32ConnectionState>('disconnected');
  const [esp32Endpoint, setEsp32Endpoint] = useState<string>('http://10.91.178.8/sensors');
  const [esp32ErrorMessage, setEsp32ErrorMessage] = useState<string | null>(null);
  const [esp32LastReceivedAt, setEsp32LastReceivedAt] = useState<string | null>(null);
  const [backendOnline, setBackendOnline] = useState<boolean>(false);

  const [selectedRegion, setSelectedRegion] = useState<AgroRegion>(AGRO_REGIONS[0]);
  const [selectedCropId, setSelectedCropId] = useState<string | null>('wheat');
  const [growthStage, setGrowthStage] = useState<GrowthStageId>('vegetative');

  const [moistureConfig, setMoistureConfig] = useState<MoistureThresholdConfig>(DEFAULT_MOISTURE_CONFIG);
  const [temperatureConfig, setTemperatureConfig] = useState<TemperatureThresholdConfig>(DEFAULT_TEMPERATURE_CONFIG);
  const [calibration, setCalibration] = useState<CalibrationConfig>(DEFAULT_CALIBRATION);
  const [alertHistory, setAlertHistory] = useState<StabilityAlertEntry[]>([]);
  const stabilityEngineRef = useRef<AlertStabilityEngine>(new AlertStabilityEngine());

  // Soil type, location, weather, and optional manual lab pH
  const [soilTypeId, setSoilTypeIdState] = useState<SoilTypeId | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<SelectedLocation | null>(null);
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
  const [weatherStatus, setWeatherStatus] = useState<WeatherStatus>('idle');
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [manualPh, setManualPhState] = useState<number | null>(null);

  const [currentReading, setCurrentReading] = useState<SensorReading>(() => ({
    soilMoisture: 48.0,
    moistureRaw: null,
    moistureConnected: true,
    temperature: 26.5,
    humidity: null,
    ph: null,
    temperatureConnected: true,
    humidityConnected: false,
    phSensorConnected: false,
    phSource: 'reference',
    timestamp: new Date().toISOString(),
  }));
  const [previousReading, setPreviousReading] = useState<SensorReading | null>(null);

  const [demoMode, setDemoModeState] = useState<boolean>(false);
  const [activeScenario, setActiveScenario] = useState<DemoScenario>('optimal');

  const [timeRange, setTimeRange] = useState<TimeRange>('24h');
  const [historyData, setHistoryData] = useState<HistoricalDataPoint[]>(
    () => MOCK_HISTORY_PRESETS['24h']
  );
  const [esp32History, setEsp32History] = useState<HistoricalDataPoint[]>([]);
  const [alerts, setAlerts] = useState<SystemAlert[]>([]);
  const [lastUpdatedSecondsAgo, setLastUpdatedSecondsAgo] = useState<number>(0);

  const selectedLocationRef = useRef<SelectedLocation | null>(selectedLocation);
  selectedLocationRef.current = selectedLocation;

  const selectedCrop = useMemo(
    () => (selectedCropId ? CROPS_DATABASE.find((c) => c.id === selectedCropId) ?? null : null),
    [selectedCropId]
  );

  const selectedSoilType = useMemo(() => getSoilTypeById(soilTypeId), [soilTypeId]);

  const sensorPh = useMemo(() => {
    if (
      dataSourceMode === 'esp32' &&
      currentReading.phSensorConnected &&
      currentReading.ph !== null
    ) {
      return currentReading.ph;
    }
    return null;
  }, [dataSourceMode, currentReading.ph, currentReading.phSensorConnected]);

  const phSource: PhSourceMode = useMemo(() => {
    if (sensorPh !== null) return 'esp32';
    if (manualPh !== null) return 'manual';
    if ((dataSourceMode === 'manual' || dataSourceMode === 'demo') && currentReading.ph !== null) {
      return 'manual';
    }
    return 'reference';
  }, [sensorPh, manualPh, dataSourceMode, currentReading.ph]);

  const effectivePh = useMemo(() => {
    if (sensorPh !== null) return sensorPh;
    if (manualPh !== null) return manualPh;
    if ((dataSourceMode === 'manual' || dataSourceMode === 'demo') && currentReading.ph !== null) {
      return currentReading.ph;
    }
    if (selectedSoilType) {
      return Number(((selectedSoilType.phMin + selectedSoilType.phMax) / 2).toFixed(2));
    }
    return GENERAL_PH_REFERENCE;
  }, [sensorPh, manualPh, dataSourceMode, currentReading.ph, selectedSoilType]);

  const phAnalysis = useMemo(() => {
    const actualInput =
      phSource === 'esp32'
        ? sensorPh
        : phSource === 'manual'
        ? manualPh ?? currentReading.ph
        : null;
    return buildSoilPhAnalysis(actualInput, phSource, selectedCrop ?? undefined, selectedSoilType);
  }, [phSource, sensorPh, manualPh, currentReading.ph, selectedCrop, selectedSoilType]);

  const agronomicReading: SensorReading = useMemo(
    () => ({
      ...currentReading,
      humidity:
        weatherData?.airHumidity ??
        (dataSourceMode === 'demo' ? currentReading.humidity : null),
      humidityConnected:
        weatherData !== null || (dataSourceMode === 'demo' && currentReading.humidity !== null),
    }),
    [currentReading, weatherData, dataSourceMode]
  );

  const moistureClassification = useMemo(
    () => classifyMoistureBand(agronomicReading.soilMoisture, moistureConfig),
    [agronomicReading.soilMoisture, moistureConfig]
  );

  const temperatureClassification = useMemo(
    () => classifyTemperatureBand(agronomicReading.temperature, temperatureConfig),
    [agronomicReading.temperature, temperatureConfig]
  );

  const dynamicTargets = useMemo(
    () =>
      resolveDynamicTargets({
        crop: selectedCrop,
        growthStage,
        soilType: selectedSoilType,
        moistureConfig,
        temperatureConfig,
      }),
    [selectedCrop, growthStage, selectedSoilType, moistureConfig, temperatureConfig]
  );

  const persistThresholdConfig = useCallback(
    async (nextM: MoistureThresholdConfig, nextT: TemperatureThresholdConfig) => {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ thresholdConfig: { moisture: nextM, temperature: nextT } }),
      }).catch(() => null);
      if (!res || !res.ok) {
        setProfileError('Saved locally, but could not persist thresholds to database.');
      } else {
        setProfileError(null);
      }
    },
    []
  );

  const updateThresholdConfig = useCallback(
    async (patch: {
      moisture?: Partial<MoistureThresholdConfig>;
      temperature?: Partial<TemperatureThresholdConfig>;
    }) => {
      const nextM = { ...moistureConfig, ...(patch.moisture || {}) };
      const nextT = { ...temperatureConfig, ...(patch.temperature || {}) };
      setMoistureConfig(nextM);
      setTemperatureConfig(nextT);
      await persistThresholdConfig(nextM, nextT);
    },
    [moistureConfig, temperatureConfig, persistThresholdConfig]
  );

  const resetThresholdDefaults = useCallback(async () => {
    setMoistureConfig(DEFAULT_MOISTURE_CONFIG);
    setTemperatureConfig(DEFAULT_TEMPERATURE_CONFIG);
    await persistThresholdConfig(DEFAULT_MOISTURE_CONFIG, DEFAULT_TEMPERATURE_CONFIG);
  }, [persistThresholdConfig]);

  const updateCalibration = useCallback(async (cal: CalibrationConfig) => {
    setCalibration(cal);
    setProfileError(null);
    const res = await fetch('/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ calibration: cal }),
    }).catch(() => null);
    if (!res || !res.ok) {
      setProfileError('Failed to save calibration to database.');
    }
  }, []);

  const refreshWeather = useCallback(
    async (overrideLoc?: SelectedLocation | null) => {
      const target = overrideLoc !== undefined ? overrideLoc : selectedLocationRef.current;
      if (!target) {
        setWeatherData(null);
        setWeatherStatus('idle');
        setWeatherError(null);
        return;
      }

      setWeatherStatus('loading');
      setWeatherError(null);

      const res = await refreshWeatherApi(target);
      if (res.ok && res.weather) {
        setWeatherData(res.weather);
        setWeatherStatus(res.weather.isStale ? 'stale' : 'ready');
        setWeatherError(null);
      } else {
        if (res.cachedWeather) {
          setWeatherData({ ...res.cachedWeather, isStale: true });
          setWeatherStatus('stale');
        } else {
          setWeatherStatus('unavailable');
        }
        setWeatherError(res.error || 'Weather data unavailable.');
      }
    },
    []
  );

  const setSoilTypeId = useCallback(async (soilType: SoilTypeId | null) => {
    setSoilTypeIdState(soilType);
    setProfileError(null);
    const saved = await saveSiteProfileApi({ soilType });
    if (!saved.ok) {
      setProfileError(saved.error || 'Could not persist soil type in database.');
    }
  }, []);

  const selectLocation = useCallback(
    async (location: SelectedLocation) => {
      setSelectedLocation(location);
      setProfileError(null);
      const saved = await saveSiteProfileApi({ location });
      if (!saved.ok) {
        setProfileError(saved.error || 'Could not persist location in database.');
      }
      await refreshWeather(location);
    },
    [refreshWeather]
  );

  const clearLocation = useCallback(async () => {
    setSelectedLocation(null);
    setWeatherData(null);
    setWeatherStatus('idle');
    setWeatherError(null);
    const saved = await saveSiteProfileApi({ location: null });
    if (!saved.ok) {
      setProfileError(saved.error || 'Could not clear location in database.');
    }
  }, []);

  const setManualPh = useCallback((ph: number | null) => {
    if (ph === null) {
      setManualPhState(null);
      setCurrentReading((prev) => ({
        ...prev,
        ph: prev.phSensorConnected ? prev.ph : null,
        phSource: prev.phSensorConnected ? 'esp32' : 'reference',
      }));
      saveSiteProfileApi({ manualPh: null }).then((r) => {
        if (!r.ok) setProfileError(r.error || 'Could not save pH to database.');
      });
      return;
    }
    const clamped = Number(Math.max(0, Math.min(14, ph)).toFixed(2));
    setManualPhState(clamped);
    setCurrentReading((prev) => ({
      ...prev,
      ph: prev.phSensorConnected ? prev.ph : clamped,
      phSource: prev.phSensorConnected ? 'esp32' : 'manual',
    }));
    saveSiteProfileApi({ manualPh: clamped }).then((r) => {
      if (!r.ok) setProfileError(r.error || 'Could not save manual pH to database.');
    });
  }, []);

  const healthScore = useMemo(
    () => calculateSoilHealthScore(agronomicReading, effectivePh),
    [agronomicReading, effectivePh]
  );
  const cropEvaluations = useMemo(
    () =>
      evaluateCrops(
        agronomicReading,
        selectedRegion,
        phSource === 'manual' ? manualPh ?? undefined : undefined,
        selectedSoilType
      ),
    [agronomicReading, selectedRegion, phSource, manualPh, selectedSoilType]
  );
  const irrigationAnalysis = useMemo(
    () => analyzeIrrigation(agronomicReading, selectedSoilType),
    [agronomicReading, selectedSoilType]
  );

  const applyBackendTelemetry = useCallback((reading: any) => {
    if (!reading) return;
    const hasTemp =
      reading.temperature !== null &&
      reading.temperature !== undefined &&
      Number.isFinite(Number(reading.temperature));
    const hasHum =
      reading.humidity !== null &&
      reading.humidity !== undefined &&
      Number.isFinite(Number(reading.humidity));
    const hasPh =
      Boolean(reading.phSensorConnected) &&
      reading.ph !== null &&
      reading.ph !== undefined &&
      Number.isFinite(Number(reading.ph));

    const normalized: SensorReading = {
      deviceId: reading.deviceId || 'ESP32-SOILSENSE-01',
      soilMoisture: Number(reading.soilMoisture),
      moistureRaw:
        reading.moistureRaw !== null && reading.moistureRaw !== undefined
          ? Number(reading.moistureRaw)
          : null,
      moistureConnected: reading.moistureConnected === undefined ? true : Boolean(reading.moistureConnected),
      temperature: hasTemp ? Number(reading.temperature) : null,
      humidity: hasHum ? Number(reading.humidity) : null,
      ph: hasPh ? Number(reading.ph) : null,
      temperatureConnected: hasTemp,
      humidityConnected: hasHum,
      phSensorConnected: Boolean(reading.phSensorConnected),
      phSource: hasPh ? 'esp32' : 'reference',
      wifiSignal: reading.wifiRssi ?? reading.wifiSignal ?? undefined,
      batteryLevel: reading.batteryLevel ?? undefined,
      timestamp: reading.timestamp || new Date().toISOString(),
    };

    setCurrentReading((prev) => {
      setPreviousReading(prev);
      return normalized;
    });
    setEsp32LastReceivedAt(normalized.timestamp);
    setLastUpdatedSecondsAgo(0);

    const point = toHistoryPoint(normalized);
    setEsp32History((prev) => [...prev, point].slice(-120));
  }, []);

  const applyLoadedProfile = useCallback((profile: any, weather: WeatherData | null) => {
    if (profile) {
      setSoilTypeIdState((profile.soilType as SoilTypeId | null) ?? null);
      setManualPhState(
        profile.manualPh !== null && profile.manualPh !== undefined
          ? Number(profile.manualPh)
          : null
      );
      setSelectedLocation(profile.location ?? null);
      if (profile.calibration) {
        setCalibration({
          dryValue: Number(profile.calibration.dryValue ?? 3000),
          wetValue: Number(profile.calibration.wetValue ?? 1300),
        });
      }
      if (profile.thresholdConfig?.moisture) {
        setMoistureConfig({ ...DEFAULT_MOISTURE_CONFIG, ...profile.thresholdConfig.moisture });
      }
      if (profile.thresholdConfig?.temperature) {
        setTemperatureConfig({ ...DEFAULT_TEMPERATURE_CONFIG, ...profile.thresholdConfig.temperature });
      }
    }
    if (weather) {
      setWeatherData(weather);
      setWeatherStatus(weather.isStale ? 'stale' : 'ready');
    }
  }, []);

  useEffect(() => {
    fetchSiteProfileApi().then((res) => {
      if (res.ok && res.profile) {
        applyLoadedProfile(res.profile, res.weather ?? null);
        if (res.profile.location && (!res.weather || res.weather.isStale)) {
          refreshWeather(res.profile.location);
        }
      }
    });
  }, [applyLoadedProfile, refreshWeather]);

  useEffect(() => {
    if (!selectedLocation) return;
    const refreshId = setInterval(() => {
      refreshWeather(selectedLocation);
    }, WEATHER_REFRESH_MS);
    const staleId = setInterval(() => {
      setWeatherData((prev) => {
        if (!prev) return prev;
        const stale = Date.now() - Date.parse(prev.fetchedAt) > WEATHER_STALE_MS;
        if (stale) setWeatherStatus('stale');
        return stale === prev.isStale ? prev : { ...prev, isStale: stale };
      });
    }, 60000);

    return () => {
      clearInterval(refreshId);
      clearInterval(staleId);
    };
  }, [selectedLocation, refreshWeather]);

  const setDataSourceMode = useCallback(
    (mode: DataSourceMode) => {
      setDataSourceModeState(mode);
      if (mode !== 'demo') {
        setDemoModeState(false);
      }
      if (mode === 'esp32') {
        setHistoryData(esp32History);
      } else if (mode === 'manual') {
        setHistoryData(MOCK_HISTORY_PRESETS[timeRange]);
      }
    },
    [esp32History, timeRange]
  );

  const setDemoMode = useCallback((enabled: boolean) => {
    setDemoModeState(enabled);
    setDataSourceModeState(enabled ? 'demo' : 'manual');
  }, []);

  useEffect(() => {
    if (dataSourceMode === 'esp32') {
      setHistoryData(esp32History);
    }
  }, [dataSourceMode, esp32History]);

  // WebSocket client connecting to Express backend (/ws)
  useEffect(() => {
    let ws: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let unmounted = false;

    const connectWs = () => {
      if (unmounted) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;

      try {
        ws = new WebSocket(wsUrl);
      } catch {
        setBackendOnline(false);
        reconnectTimer = setTimeout(connectWs, 4000);
        return;
      }

      ws.onopen = () => {
        if (!unmounted) setBackendOnline(true);
      };

      ws.onmessage = (event) => {
        if (unmounted) return;
        try {
          const msg = JSON.parse(event.data);

          if (msg.type === 'init') {
            if (Array.isArray(msg.history)) {
              setEsp32History(msg.history.map(toHistoryPoint));
            }
            if (msg.profile) {
              applyLoadedProfile(msg.profile, msg.weather ?? null);
            }
            if (Array.isArray(msg.alertHistory)) {
              setAlertHistory(msg.alertHistory);
            }
            if (msg.status) {
              setEsp32ConnectionState(msg.status.connectionState || 'disconnected');
              if (msg.status.endpoint) setEsp32Endpoint(msg.status.endpoint);
              if (msg.status.lastReceivedAt) setEsp32LastReceivedAt(msg.status.lastReceivedAt);
              setEsp32ErrorMessage(msg.status.lastError || null);

              if (
                msg.status.connectionState === 'connected' ||
                msg.status.connectionState === 'reconnecting'
              ) {
                setDataSourceModeState('esp32');
                if (msg.status.latestReading) {
                  applyBackendTelemetry(msg.status.latestReading);
                }
              }
            }
          } else if (msg.type === 'telemetry') {
            setDataSourceModeState('esp32');
            if (msg.status) {
              setEsp32ConnectionState(msg.status.connectionState || 'connected');
              if (msg.status.endpoint) setEsp32Endpoint(msg.status.endpoint);
              setEsp32ErrorMessage(msg.status.lastError || null);
            } else {
              setEsp32ConnectionState('connected');
              setEsp32ErrorMessage(null);
            }
            if (msg.reading) {
              applyBackendTelemetry(msg.reading);
            }
            if (Array.isArray(msg.alertEvents) && msg.alertEvents.length > 0) {
              setAlertHistory((prev) => {
                const incoming = msg.alertEvents.map((e: any) => e.alert);
                return [...incoming, ...prev].slice(0, 50);
              });
            }
          } else if (msg.type === 'status' && msg.status) {
            setEsp32ConnectionState(msg.status.connectionState || 'disconnected');
            if (msg.status.endpoint) setEsp32Endpoint(msg.status.endpoint);
            if (msg.status.lastReceivedAt) setEsp32LastReceivedAt(msg.status.lastReceivedAt);
            setEsp32ErrorMessage(msg.status.lastError || null);
          } else if (msg.type === 'weather' && msg.weather) {
            setWeatherData(msg.weather);
            setWeatherStatus(msg.weather.isStale ? 'stale' : 'ready');
            setWeatherError(null);
          } else if (msg.type === 'profile' && msg.profile) {
            applyLoadedProfile(msg.profile, null);
          }
        } catch (err) {
          console.warn('Invalid WS message:', err);
        }
      };

      ws.onclose = () => {
        if (unmounted) return;
        setBackendOnline(false);
        reconnectTimer = setTimeout(connectWs, 3000);
      };

      ws.onerror = () => {
        if (!unmounted) setBackendOnline(false);
      };
    };

    connectWs();

    return () => {
      unmounted = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (ws) ws.close();
    };
  }, [applyBackendTelemetry, applyLoadedProfile]);

  useEffect(() => {
    if (dataSourceMode !== 'esp32' || !backendOnline) return;
    fetch(`/api/sensors/history?range=${timeRange}&limit=120`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.ok && Array.isArray(data.readings)) {
          setEsp32History(data.readings.map(toHistoryPoint));
        }
      })
      .catch(() => {});
  }, [dataSourceMode, timeRange, backendOnline]);

  // Evaluate stability engine + hardware/system alerts whenever readings change
  useEffect(() => {
    const evalResult = stabilityEngineRef.current.evaluate(agronomicReading, {
      moistureConfig,
      temperatureConfig,
      crop: selectedCrop,
      growthStage,
      soilType: selectedSoilType,
      weather: weatherData,
      timestamp: agronomicReading.timestamp,
    });

    if (evalResult.events.length > 0 && dataSourceMode !== 'esp32') {
      setAlertHistory((prev) => [...evalResult.events.map((e) => e.alert), ...prev].slice(0, 50));
    }

    const phForAlerts =
      phSource === 'esp32' ? sensorPh : phSource === 'manual' ? manualPh ?? currentReading.ph : null;
    const baseAlerts = evaluateAlerts(agronomicReading, phForAlerts ?? undefined);
    const stabilityAlerts: SystemAlert[] = evalResult.activeAlerts.map((a) => ({
      id: a.id,
      title: a.title,
      message: a.message,
      severity: a.severity,
      category: a.category,
      timestamp: new Date(a.triggeredAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      read: false,
      metric: a.metric,
      actionRequired: a.actionRequired,
    }));

    const hardwareAlerts: SystemAlert[] = [];

    if (dataSourceMode === 'esp32' && esp32ConnectionState === 'reconnecting') {
      hardwareAlerts.push({
        id: 'alert-esp32-reconnecting',
        title: 'ESP32 Reconnecting',
        message: esp32ErrorMessage || 'Connection interrupted — attempting to restore ESP32 telemetry...',
        severity: 'Warning',
        category: 'Hardware',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        read: false,
        actionRequired: 'Verify ESP32 power and Wi-Fi connection.',
      });
    } else if (dataSourceMode === 'esp32' && esp32ConnectionState !== 'connected') {
      hardwareAlerts.push({
        id: 'alert-esp32-offline',
        title: 'ESP32 Hardware Offline',
        message: esp32ErrorMessage || 'No active ESP32 telemetry stream detected.',
        severity: 'Warning',
        category: 'Hardware',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        read: false,
        actionRequired: 'Check ESP32 Wi-Fi or reconnect in the Hardware Manager.',
      });
    } else if (dataSourceMode === 'esp32' && currentReading.temperature === null) {
      hardwareAlerts.push({
        id: 'alert-temp-missing',
        title: 'Temperature Sensor Not Detected',
        message: 'ESP32 is online, but GPIO 4 temperature probe returned no reading.',
        severity: 'Info',
        category: 'Hardware',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        read: false,
        actionRequired: 'Check DS18B20 wiring on GPIO 4.',
      });
    }

    if (dataSourceMode === 'esp32' && currentReading.moistureConnected === false) {
      hardwareAlerts.push({
        id: 'alert-moist-disconnected',
        title: 'Moisture Probe Signal Abnormal',
        message: `Raw ADC (${currentReading.moistureRaw ?? 'N/A'}) is outside normal probe bounds. Verify AOUT is wired to GPIO 34.`,
        severity: 'Warning',
        category: 'Hardware',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        read: false,
        actionRequired: 'Check 3V3, GND, and GPIO 34 jumper wires.',
      });
    }

    // Deduplicate by id while giving priority to stability & hardware alerts
    const combined = [...hardwareAlerts, ...stabilityAlerts, ...baseAlerts];
    const seenIds = new Set<string>();
    const deduped = combined.filter((a) => {
      if (seenIds.has(a.id)) return false;
      seenIds.add(a.id);
      return true;
    });

    setAlerts((prev) => {
      const readTitles = new Set(prev.filter((a) => a.read).map((a) => a.title));
      return deduped.map((a) => ({
        ...a,
        read: readTitles.has(a.title),
      }));
    });
  }, [
    agronomicReading,
    currentReading.temperature,
    currentReading.ph,
    currentReading.moistureConnected,
    currentReading.moistureRaw,
    dataSourceMode,
    esp32ConnectionState,
    esp32ErrorMessage,
    phSource,
    sensorPh,
    manualPh,
    moistureConfig,
    temperatureConfig,
    selectedCrop,
    growthStage,
    selectedSoilType,
    weatherData,
  ]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (dataSourceMode === 'esp32' && esp32LastReceivedAt) {
        const diffSec = Math.max(0, Math.floor((Date.now() - Date.parse(esp32LastReceivedAt)) / 1000));
        setLastUpdatedSecondsAgo(diffSec);
      } else {
        setLastUpdatedSecondsAgo((prev) => prev + 1);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [dataSourceMode, esp32LastReceivedAt]);

  useEffect(() => {
    if (dataSourceMode !== 'demo') return;
    const interval = setInterval(() => {
      setCurrentReading((prev) => {
        setPreviousReading(prev);
        const nextReading = getSimulatedSensorData();
        setLastUpdatedSecondsAgo(0);
        setHistoryData((hist) => [...hist.slice(hist.length >= 30 ? 1 : 0), toHistoryPoint(nextReading)]);
        return nextReading;
      });
    }, 3500);
    return () => clearInterval(interval);
  }, [dataSourceMode]);

  const connectESP32 = useCallback(
    async (endpointUrl: string): Promise<{ success: boolean; message: string }> => {
      setEsp32ConnectionState('connecting');
      setEsp32ErrorMessage(null);
      setEsp32Endpoint(endpointUrl);

      try {
        const res = await fetch('/api/esp32/connect', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ endpoint: endpointUrl }),
          signal: AbortSignal.timeout(12000),
        });
        const payload = await res.json();
        if (!res.ok || !payload.ok) {
          throw new Error(payload?.error || `Backend returned HTTP ${res.status}`);
        }
        setDataSourceModeState('esp32');
        setEsp32ConnectionState('connected');
        if (payload.status?.latestReading) {
          applyBackendTelemetry(payload.status.latestReading);
        }
        return { success: true, message: `Connected to ESP32 via backend (${endpointUrl})` };
      } catch (backendErr: any) {
        if (!backendOnline) {
          try {
            const direct = await fetchRealSensorData(endpointUrl);
            setDataSourceModeState('esp32');
            setEsp32ConnectionState('connected');
            applyBackendTelemetry(direct);
            return { success: true, message: `Connected directly to ESP32 at ${endpointUrl}` };
          } catch (directErr: any) {
            const msg = `Unable to reach ESP32 at ${endpointUrl}. Ensure backend is running and ESP32 is on the same Wi-Fi.`;
            setEsp32ConnectionState('error');
            setEsp32ErrorMessage(msg);
            return { success: false, message: directErr?.message || msg };
          }
        }
        const msg = backendErr?.message || `Unable to reach ESP32 at ${endpointUrl}.`;
        setEsp32ConnectionState('error');
        setEsp32ErrorMessage(msg);
        return { success: false, message: msg };
      }
    },
    [applyBackendTelemetry, backendOnline]
  );

  const disconnectESP32 = useCallback(() => {
    fetch('/api/esp32/disconnect', { method: 'POST' }).catch(() => {});
    setEsp32ConnectionState('disconnected');
    setEsp32ErrorMessage(null);
    setDataSourceModeState('manual');
    setHistoryData(MOCK_HISTORY_PRESETS[timeRange]);
  }, [timeRange]);

  const setManualValues = useCallback(
    (values: Partial<SensorReading>) => {
      setDataSourceModeState('manual');
      setPreviousReading(currentReading);
      const updatedPh = values.ph !== undefined ? values.ph : currentReading.ph;
      if (values.ph !== undefined && values.ph !== null) {
        setManualPhState(values.ph);
        saveSiteProfileApi({ manualPh: values.ph }).catch(() => {});
      }

      const updated: SensorReading = {
        ...currentReading,
        ...values,
        ph: updatedPh,
        moistureConnected: true,
        temperatureConnected: true,
        humidityConnected: values.humidity !== undefined && values.humidity !== null,
        phSensorConnected: false,
        phSource: updatedPh !== null ? 'manual' : 'reference',
        timestamp: new Date().toISOString(),
        batteryLevel: undefined,
        wifiSignal: undefined,
      };
      setCurrentReading(updated);
      setLastUpdatedSecondsAgo(0);

      const hours = timeRange === '1h' ? 1 : timeRange === '6h' ? 6 : timeRange === '24h' ? 24 : 168;
      setHistoryData(
        generateHistory(
          24,
          hours,
          updated.soilMoisture,
          updated.temperature ?? 25,
          weatherData?.airHumidity ?? updated.humidity ?? 65,
          updated.ph ?? GENERAL_PH_REFERENCE
        )
      );
    },
    [currentReading, timeRange, weatherData?.airHumidity]
  );

  const applyScenario = useCallback(
    (scenario: DemoScenario) => {
      setActiveScenario(scenario);
      setDataSourceModeState('demo');
      setDemoModeState(true);
      setPreviousReading(currentReading);
      const preset = SCENARIO_PRESETS[scenario];
      const newReading = getSimulatedSensorData(preset);
      setCurrentReading(newReading);
      setLastUpdatedSecondsAgo(0);

      const hours = timeRange === '1h' ? 1 : timeRange === '6h' ? 6 : timeRange === '24h' ? 24 : 168;
      setHistoryData(
        generateHistory(
          24,
          hours,
          newReading.soilMoisture,
          newReading.temperature ?? 25,
          newReading.humidity ?? 65,
          newReading.ph ?? GENERAL_PH_REFERENCE
        )
      );
    },
    [currentReading, timeRange]
  );

  const handleSetTimeRange = useCallback(
    (range: TimeRange) => {
      setTimeRange(range);
      if (dataSourceMode === 'manual' || dataSourceMode === 'demo') {
        const hours = range === '1h' ? 1 : range === '6h' ? 6 : range === '24h' ? 24 : 168;
        setHistoryData(
          generateHistory(
            24,
            hours,
            currentReading.soilMoisture,
            currentReading.temperature ?? 25,
            weatherData?.airHumidity ?? currentReading.humidity ?? 65,
            effectivePh
          )
        );
      }
    },
    [dataSourceMode, currentReading, effectivePh, weatherData?.airHumidity]
  );

  const markAlertAsRead = useCallback((id: string) => {
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, read: true } : a)));
  }, []);

  const clearAllAlerts = useCallback(() => {
    setAlerts((prev) => prev.map((a) => ({ ...a, read: true })));
  }, []);

  const refreshNow = useCallback(() => {
    if (dataSourceMode === 'demo') {
      setPreviousReading(currentReading);
      setCurrentReading(getSimulatedSensorData());
      setLastUpdatedSecondsAgo(0);
    } else if (dataSourceMode === 'esp32' && esp32Endpoint) {
      connectESP32(esp32Endpoint);
    }
    if (selectedLocation) {
      refreshWeather(selectedLocation);
    }
  }, [dataSourceMode, currentReading, esp32Endpoint, connectESP32, selectedLocation, refreshWeather]);

  const unreadAlertsCount = useMemo(() => alerts.filter((a) => !a.read).length, [alerts]);
  const isStreaming =
    dataSourceMode === 'demo' ||
    (dataSourceMode === 'esp32' && esp32ConnectionState === 'connected');

  return (
    <SensorContext.Provider
      value={{
        currentReading: agronomicReading,
        previousReading,
        healthScore,
        cropEvaluations,
        irrigationAnalysis,
        alerts,
        unreadAlertsCount,
        timeRange,
        historyData,
        lastUpdatedSecondsAgo,

        moistureConfig,
        temperatureConfig,
        calibration,
        growthStage,
        setGrowthStage,
        updateThresholdConfig,
        resetThresholdDefaults,
        updateCalibration,
        moistureClassification,
        temperatureClassification,
        dynamicTargets,
        alertHistory,

        soilTypeId,
        selectedSoilType,
        setSoilTypeId,
        selectedLocation,
        selectLocation,
        clearLocation,
        weatherData,
        weatherStatus,
        weatherError,
        refreshWeather,
        profileError,

        phSource,
        effectivePh,
        manualPh,
        sensorPh,
        setManualPh,
        selectedCropId,
        setSelectedCropId,
        selectedCrop,
        phAnalysis,

        dataSourceMode,
        isStreaming,
        setDataSourceMode,

        selectedRegion,
        setSelectedRegion,

        esp32ConnectionState,
        esp32Endpoint,
        esp32ErrorMessage,
        esp32LastReceivedAt,
        backendOnline,
        connectESP32,
        disconnectESP32,

        demoMode,
        setDemoMode,
        activeScenario,
        applyScenario,
        setManualValues,
        updateManualReading: setManualValues,
        setTimeRange: handleSetTimeRange,
        markAlertAsRead,
        clearAllAlerts,
        refreshNow,
      }}
    >
      {children}
    </SensorContext.Provider>
  );
};

export function useSensor() {
  const context = useContext(SensorContext);
  if (!context) {
    throw new Error('useSensor must be used within a SensorProvider');
  }
  return context;
}
