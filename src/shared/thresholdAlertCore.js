export const DEFAULT_CALIBRATION = {
  dryValue: 3000,
  wetValue: 1300,
  disconnectedMinRaw: 150,
  disconnectedMaxRaw: 4090,
};

export const DEFAULT_MOISTURE_CONFIG = {
  veryDryMax: 19,
  lowMax: 29,
  moderateMax: 60,
  highMax: 80,
  hysteresis: 2.0,
  consecutiveRequired: 2,
};

export const DEFAULT_TEMPERATURE_CONFIG = {
  veryColdMax: 5,
  coldMax: 10,
  coolMax: 15,
  moderateMax: 30,
  warmMax: 35,
  hotMax: 40,
  hysteresis: 0.5,
  consecutiveRequired: 2,
};

export const GROWTH_STAGE_LABELS = {
  germination: 'Germination / Emergence',
  vegetative: 'Vegetative Growth',
  flowering: 'Flowering / Fruit Set',
  maturity: 'Maturity / Ripening',
};

/**
 * Converts a raw 12-bit ESP32 ADC reading into a calibrated 0-100% moisture value.
 */
export function rawAdcToMoisturePercent(
  rawAdc,
  dryValue = DEFAULT_CALIBRATION.dryValue,
  wetValue = DEFAULT_CALIBRATION.wetValue
) {
  const raw = Number(rawAdc);
  const dry = Number(dryValue);
  const wet = Number(wetValue);

  if (!Number.isFinite(raw) || !Number.isFinite(dry) || !Number.isFinite(wet) || dry === wet) {
    return { valid: false, sensorConnected: false, percentage: null, error: 'Invalid ADC or calibration parameters.' };
  }

  const sensorConnected =
    raw >= DEFAULT_CALIBRATION.disconnectedMinRaw &&
    raw <= DEFAULT_CALIBRATION.disconnectedMaxRaw;

  const pct = ((dry - raw) / (dry - wet)) * 100;
  const clamped = Number(Math.max(0, Math.min(100, pct)).toFixed(1));

  return {
    valid: true,
    sensorConnected,
    percentage: clamped,
    rawAdc: Math.round(raw),
  };
}

/**
 * Classifies soil moisture % using configurable threshold bands.
 * Default bands: 0-19 Very Dry | 20-29 Low | 30-60 Moderate | 61-80 High | 81-100 Very High
 */
export function classifyMoistureBand(value, config = DEFAULT_MOISTURE_CONFIG) {
  if (value === null || value === undefined || value === '') {
    return { valid: false, status: 'Unavailable', severity: 'Info', tone: 'neutral', isAlertable: false };
  }
  const m = Number(value);
  if (!Number.isFinite(m) || m < 0 || m > 100) {
    return { valid: false, status: 'Invalid', severity: 'Critical', tone: 'rose', isAlertable: true };
  }

  if (m < config.veryDryMax + 1) {
    return { valid: true, status: 'Very Dry', severity: 'Critical', tone: 'rose', isAlertable: true };
  }
  if (m < config.lowMax + 1) {
    return { valid: true, status: 'Low', severity: 'Warning', tone: 'amber', isAlertable: true };
  }
  if (m <= config.moderateMax) {
    return { valid: true, status: 'Moderate', severity: 'Healthy', tone: 'emerald', isAlertable: false };
  }
  if (m <= config.highMax) {
    return { valid: true, status: 'High', severity: 'Info', tone: 'sky', isAlertable: true };
  }
  return { valid: true, status: 'Very High', severity: 'Critical', tone: 'purple', isAlertable: true };
}

/**
 * Classifies soil temperature (°C) using configurable monitoring bands.
 * Default bands: <5 Very Cold | 5-10 Cold | 10-15 Cool | 15-30 Moderate | 30-35 Warm | 35-40 Hot | >40 Very Hot
 */
export function classifyTemperatureBand(value, config = DEFAULT_TEMPERATURE_CONFIG) {
  if (value === null || value === undefined || value === '') {
    return { valid: false, status: 'Unavailable', severity: 'Info', tone: 'neutral', isAlertable: false };
  }
  const t = Number(value);
  if (!Number.isFinite(t) || t < -20 || t > 85) {
    return { valid: false, status: 'Invalid', severity: 'Critical', tone: 'rose', isAlertable: true };
  }

  if (t < config.veryColdMax) {
    return { valid: true, status: 'Very Cold', severity: 'Critical', tone: 'sky', isAlertable: true };
  }
  if (t < config.coldMax) {
    return { valid: true, status: 'Cold', severity: 'Warning', tone: 'sky', isAlertable: true };
  }
  if (t < config.coolMax) {
    return { valid: true, status: 'Cool', severity: 'Info', tone: 'indigo', isAlertable: false };
  }
  if (t <= config.moderateMax) {
    return { valid: true, status: 'Moderate', severity: 'Healthy', tone: 'emerald', isAlertable: false };
  }
  if (t <= config.warmMax) {
    return { valid: true, status: 'Warm', severity: 'Info', tone: 'amber', isAlertable: false };
  }
  if (t <= config.hotMax) {
    return { valid: true, status: 'Hot', severity: 'Warning', tone: 'amber', isAlertable: true };
  }
  return { valid: true, status: 'Very Hot', severity: 'Critical', tone: 'rose', isAlertable: true };
}

/**
 * Resolves effective moisture & temperature targets from crop + growth stage + soil type,
 * falling back cleanly to general defaults without mutating them.
 */
export function resolveDynamicTargets({
  crop = null,
  growthStage = 'vegetative',
  soilType = null,
  moistureConfig = DEFAULT_MOISTURE_CONFIG,
  temperatureConfig = DEFAULT_TEMPERATURE_CONFIG,
} = {}) {
  if (!crop || !crop.idealConditions) {
    return {
      sourceLabel: 'General Default Monitoring Thresholds',
      isCropSpecific: false,
      moistureMin: moistureConfig.lowMax + 1,
      moistureMax: moistureConfig.moderateMax,
      temperatureMin: temperatureConfig.coolMax,
      temperatureMax: temperatureConfig.moderateMax,
      soilNote: soilType
        ? `${soilType.name} (${soilType.drainageProfile})`
        : 'No soil type selected',
      growthStageLabel: GROWTH_STAGE_LABELS[growthStage] || 'Vegetative Growth',
    };
  }

  let mMin = crop.idealConditions.moisture.min;
  let mMax = crop.idealConditions.moisture.max;
  const tMin = crop.idealConditions.temperature.min;
  const tMax = crop.idealConditions.temperature.max;

  if (growthStage === 'germination') {
    mMin = Math.min(mMax - 5, mMin + 3);
  } else if (growthStage === 'flowering') {
    mMin = Math.min(mMax - 5, mMin + 5);
  } else if (growthStage === 'maturity') {
    mMax = Math.max(mMin + 5, mMax - 5);
  }

  // Slight practical adjustment note for fast-draining sandy vs slow-draining clay
  if (soilType?.id === 'sandy' || soilType?.id === 'chalky') {
    mMin = Math.min(mMax - 4, mMin + 2);
  } else if (soilType?.id === 'clay' || soilType?.id === 'black') {
    mMax = Math.max(mMin + 4, mMax - 3);
  }

  return {
    sourceLabel: `${crop.name} (${GROWTH_STAGE_LABELS[growthStage] || growthStage})`,
    isCropSpecific: true,
    cropName: crop.name,
    moistureMin: mMin,
    moistureMax: mMax,
    temperatureMin: tMin,
    temperatureMax: tMax,
    soilNote: soilType
      ? `${soilType.name} (${soilType.drainageProfile})`
      : 'General texture baseline',
    growthStageLabel: GROWTH_STAGE_LABELS[growthStage] || 'Vegetative Growth',
  };
}

function isRainForecast(weather) {
  if (!weather || !weather.weatherCondition) return false;
  return /rain|drizzle|thunderstorm|shower/i.test(String(weather.weatherCondition));
}

function buildMoistureAlertMessage(status, moisture, targets, soilType, weather) {
  const cropLabel = targets.isCropSpecific
    ? `${targets.cropName} target (${targets.moistureMin}–${targets.moistureMax}%)`
    : `general monitoring band (${targets.moistureMin}–${targets.moistureMax}%)`;
  const soilHint = soilType ? ` in ${soilType.name}` : '';
  const rainingNow = isRainForecast(weather);
  const weatherHint = rainingNow
    ? ` Local weather indicates ${weather.weatherCondition}; re-check before irrigating.`
    : weather && weather.airHumidity !== undefined
    ? ` Live air humidity is ${weather.airHumidity}% (${weather.weatherCondition}); high air humidity alone does not mean rain is falling.`
    : '';

  switch (status) {
    case 'Very Dry':
      return {
        title: 'Very Dry Soil Moisture',
        message: `Soil moisture is critically low at ${moisture}%${soilHint} (below ${cropLabel}).${weatherHint}`,
        actionRequired: rainingNow
          ? 'Monitor rainfall accumulation and irrigate if moisture stays low.'
          : 'Check irrigation requirements promptly.',
      };
    case 'Low':
      return {
        title: 'Low Soil Moisture',
        message: `Soil moisture (${moisture}%) is below ${cropLabel}${soilHint}.${weatherHint}`,
        actionRequired: rainingNow
          ? 'Verify rain intensity before starting irrigation.'
          : 'Plan irrigation based on crop stage and soil drainage.',
      };
    case 'High':
      return {
        title: 'High Soil Moisture',
        message: `Soil moisture is elevated at ${moisture}%${soilHint} (above ${targets.moistureMax}%).`,
        actionRequired: 'Pause irrigation and monitor field drainage.',
      };
    case 'Very High':
      return {
        title: 'Very High Moisture / Waterlogging Risk',
        message: `Soil moisture reached ${moisture}%${soilHint}, indicating excess moisture or waterlogging risk.`,
        actionRequired: 'Stop irrigation immediately and inspect drainage.',
      };
    default:
      return {
        title: 'Soil Moisture Moderate',
        message: `Soil moisture is ${moisture}%, within the monitoring range.`,
        actionRequired: undefined,
      };
  }
}

function buildTemperatureAlertMessage(status, temp, targets) {
  const cropContext = targets.isCropSpecific
    ? ` ${targets.cropName} prefers ${targets.temperatureMin}–${targets.temperatureMax}°C.`
    : '';

  switch (status) {
    case 'Very Cold':
      return {
        title: 'Very Cold Soil Temperature',
        message: `Measured temperature is ${temp}°C (below 5°C). Check whether the selected crop can tolerate cold stress.${cropContext}`,
        actionRequired: 'Protect sensitive seedlings or delay sowing.',
      };
    case 'Cold':
      return {
        title: 'Cold Soil Temperature',
        message: `Temperature (${temp}°C) is below the general 15–30°C monitoring range.${cropContext}`,
        actionRequired: 'Monitor germination speed and root activity.',
      };
    case 'Hot':
      return {
        title: 'Hot Soil Temperature',
        message: `Temperature reached ${temp}°C (35–40°C band). Monitor possible heat stress and moisture loss.${cropContext}`,
        actionRequired: 'Inspect crop canopy and check soil moisture.',
      };
    case 'Very Hot':
      return {
        title: 'Very Hot Soil Temperature',
        message: `Temperature reached ${temp}°C (above 40°C). Check crop-specific heat tolerance and environmental conditions.${cropContext}`,
        actionRequired: 'Consider shading/mulching and check moisture deficit.',
      };
    default:
      return {
        title: 'Soil Temperature Normal',
        message: `Temperature is ${temp}°C.`,
        actionRequired: undefined,
      };
  }
}

/**
 * Deterministic stateful alert engine with hysteresis, consecutive-reading
 * validation, deduplication, and automatic recovery events.
 */
export class AlertStabilityEngine {
  constructor() {
    this.active = {
      moisture: null,
      temperature: null,
    };
    this.pending = {
      moisture: { key: null, count: 0 },
      temperature: { key: null, count: 0 },
    };
    this.recoveryPending = {
      moisture: 0,
      temperature: 0,
    };
    this.history = [];
  }

  getState() {
    return {
      activeAlerts: Object.values(this.active).filter(Boolean),
      history: this.history,
    };
  }

  evaluate(reading, options = {}) {
    const {
      moistureConfig = DEFAULT_MOISTURE_CONFIG,
      temperatureConfig = DEFAULT_TEMPERATURE_CONFIG,
      crop = null,
      growthStage = 'vegetative',
      soilType = null,
      weather = null,
      timestamp = new Date().toISOString(),
    } = options;

    const targets = resolveDynamicTargets({
      crop,
      growthStage,
      soilType,
      moistureConfig,
      temperatureConfig,
    });
    const events = [];

    // 1. Evaluate Moisture Channel
    const mClass = classifyMoistureBand(reading?.soilMoisture, moistureConfig);
    const mOut = this.#processChannel({
      channel: 'moisture',
      category: 'Moisture',
      value: reading?.soilMoisture,
      unit: '%',
      classification: mClass,
      consecutiveRequired: Math.max(1, Number(moistureConfig.consecutiveRequired) || 2),
      canRecover: (val, activeAlert) => {
        const h = Number(moistureConfig.hysteresis) || 0;
        if (!Number.isFinite(val)) return false;
        if (activeAlert.status === 'Very Dry' || activeAlert.status === 'Low') {
          return val >= moistureConfig.lowMax + 1 + h;
        }
        if (activeAlert.status === 'High' || activeAlert.status === 'Very High') {
          return val <= moistureConfig.moderateMax - h;
        }
        return !mClass.isAlertable;
      },
      buildMessage: (status, val) => buildMoistureAlertMessage(status, val, targets, soilType, weather),
      timestamp,
    });
    if (mOut) events.push(mOut);

    // 2. Evaluate Temperature Channel
    const tClass = classifyTemperatureBand(reading?.temperature, temperatureConfig);
    const tOut = this.#processChannel({
      channel: 'temperature',
      category: 'Temperature',
      value: reading?.temperature,
      unit: '°C',
      classification: tClass,
      consecutiveRequired: Math.max(1, Number(temperatureConfig.consecutiveRequired) || 2),
      canRecover: (val, activeAlert) => {
        const h = Number(temperatureConfig.hysteresis) || 0;
        if (!Number.isFinite(val)) return false;
        if (activeAlert.status === 'Very Cold' || activeAlert.status === 'Cold') {
          return val >= temperatureConfig.coldMax + h;
        }
        if (activeAlert.status === 'Hot' || activeAlert.status === 'Very Hot') {
          return val <= temperatureConfig.warmMax - h;
        }
        return !tClass.isAlertable;
      },
      buildMessage: (status, val) => buildTemperatureAlertMessage(status, val, targets),
      timestamp,
    });
    if (tOut) events.push(tOut);

    return {
      moistureStatus: mClass,
      temperatureStatus: tClass,
      targets,
      activeAlerts: Object.values(this.active).filter(Boolean),
      events,
      history: this.history,
    };
  }

  #processChannel({
    channel,
    category,
    value,
    unit,
    classification,
    consecutiveRequired,
    canRecover,
    buildMessage,
    timestamp,
  }) {
    const activeAlert = this.active[channel];

    // If hardware sensor is disconnected/unavailable, clear pending spike counts cleanly
    if (classification.status === 'Unavailable') {
      this.pending[channel] = { key: null, count: 0 };
      this.recoveryPending[channel] = 0;
      return null;
    }

    // Invalid out-of-range readings trigger immediately as hardware/validation warning
    if (!classification.valid && classification.status === 'Invalid') {
      this.pending[channel] = { key: null, count: 0 };
      const alertObj = {
        id: `alert-${channel}-invalid`,
        alertKey: `${channel}:invalid`,
        category,
        status: 'Invalid',
        severity: 'Critical',
        state: 'active',
        title: `Invalid ${category} Reading`,
        message: `Received invalid ${category.toLowerCase()} reading (${value}). Check sensor calibration or wiring.`,
        metric: `${value}${unit}`,
        triggeredAt: timestamp,
        resolvedAt: null,
        read: false,
      };
      if (!activeAlert || activeAlert.alertKey !== alertObj.alertKey) {
        this.active[channel] = alertObj;
        this.#pushHistory(alertObj);
        return { kind: 'triggered', alert: alertObj };
      }
      return null;
    }

    // If currently in an active alert state, check hysteresis-protected recovery first
    if (activeAlert) {
      if (!classification.isAlertable && canRecover(Number(value), activeAlert)) {
        this.recoveryPending[channel] += 1;
        if (this.recoveryPending[channel] >= consecutiveRequired) {
          const recovered = {
            ...activeAlert,
            state: 'recovered',
            severity: 'Healthy',
            title: `${activeAlert.title} — Recovered`,
            message: `${category} returned to ${value}${unit} (${classification.status}).`,
            metric: `${value}${unit}`,
            resolvedAt: timestamp,
            read: false,
          };
          this.active[channel] = null;
          this.pending[channel] = { key: null, count: 0 };
          this.recoveryPending[channel] = 0;
          this.#pushHistory(recovered);
          return { kind: 'recovered', alert: recovered };
        }
        return null;
      }

      // Still inside alert or hysteresis deadband: reset recovery counter
      this.recoveryPending[channel] = 0;

      // Escalate or update if condition shifted to a different alertable band (e.g. Low -> Very Dry)
      const nextKey = `${channel}:${classification.status}`;
      if (classification.isAlertable && nextKey !== activeAlert.alertKey) {
        const pending = this.pending[channel];
        if (pending.key === nextKey) {
          pending.count += 1;
        } else {
          this.pending[channel] = { key: nextKey, count: 1 };
        }
        if (this.pending[channel].count >= consecutiveRequired) {
          const msg = buildMessage(classification.status, Number(value));
          const updated = {
            id: `alert-${channel}-${classification.status.toLowerCase().replace(/\s+/g, '-')}`,
            alertKey: nextKey,
            category,
            status: classification.status,
            severity: classification.severity,
            state: 'active',
            title: msg.title,
            message: msg.message,
            actionRequired: msg.actionRequired,
            metric: `${value}${unit}`,
            triggeredAt: timestamp,
            resolvedAt: null,
            read: false,
          };
          this.active[channel] = updated;
          this.pending[channel] = { key: null, count: 0 };
          this.#pushHistory(updated);
          return { kind: 'triggered', alert: updated };
        }
      } else {
        // Ongoing identical condition: update live metric silently, do NOT duplicate notification
        activeAlert.metric = `${value}${unit}`;
        this.pending[channel] = { key: null, count: 0 };
      }
      return null;
    }

    // No active alert yet: check if reading breaches an alertable band
    if (!classification.isAlertable) {
      this.pending[channel] = { key: null, count: 0 };
      return null;
    }

    const condKey = `${channel}:${classification.status}`;
    if (this.pending[channel].key === condKey) {
      this.pending[channel].count += 1;
    } else {
      this.pending[channel] = { key: condKey, count: 1 };
    }

    if (this.pending[channel].count >= consecutiveRequired) {
      const msg = buildMessage(classification.status, Number(value));
      const newAlert = {
        id: `alert-${channel}-${classification.status.toLowerCase().replace(/\s+/g, '-')}`,
        alertKey: condKey,
        category,
        status: classification.status,
        severity: classification.severity,
        state: 'active',
        title: msg.title,
        message: msg.message,
        actionRequired: msg.actionRequired,
        metric: `${value}${unit}`,
        triggeredAt: timestamp,
        resolvedAt: null,
        read: false,
      };
      this.active[channel] = newAlert;
      this.pending[channel] = { key: null, count: 0 };
      this.#pushHistory(newAlert);
      return { kind: 'triggered', alert: newAlert };
    }

    return null;
  }

  #pushHistory(entry) {
    this.history = [{ ...entry }, ...this.history].slice(0, 50);
  }
}
