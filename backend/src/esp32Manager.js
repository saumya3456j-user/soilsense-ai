import {
  insertReading,
  getLatestReading,
  getSiteProfile,
  getLatestWeatherObservation,
  insertAlertEvent,
} from './db.js';
import {
  AlertStabilityEngine,
  DEFAULT_MOISTURE_CONFIG,
  DEFAULT_TEMPERATURE_CONFIG,
  rawAdcToMoisturePercent,
} from '../../src/shared/thresholdAlertCore.js';
import { SOIL_PH_REFERENCES } from './weatherService.js';

const POLL_INTERVAL_MS = 2000;
const FETCH_TIMEOUT_MS = 10000;
const RECONNECT_GRACE_MS = 6000;
const OFFLINE_THRESHOLD_MS = 16000;

/**
 * Validates and normalizes an incoming ESP32 telemetry payload.
 * Supports raw ADC conversion using configurable dry/wet calibration values
 * and never fabricates missing temperature/humidity or unconfirmed pH values.
 */
export function validateTelemetryPayload(payload, calibrationOverride = null) {
  if (!payload || typeof payload !== 'object') {
    return { valid: false, error: 'Payload must be a JSON object.' };
  }

  let moistureRaw = null;
  let moistureConnected = payload.moistureConnected === undefined ? true : Boolean(payload.moistureConnected);
  let soilMoisture;

  if (payload.moistureRaw !== null && payload.moistureRaw !== undefined && payload.moistureRaw !== '') {
    const parsedRaw = Number(payload.moistureRaw);
    if (!Number.isFinite(parsedRaw) || parsedRaw < 0 || parsedRaw > 4095) {
      return { valid: false, error: 'moistureRaw must be between 0 and 4095.' };
    }
    moistureRaw = Math.round(parsedRaw);
    if (calibrationOverride) {
      const converted = rawAdcToMoisturePercent(
        moistureRaw,
        calibrationOverride.dryValue,
        calibrationOverride.wetValue
      );
      if (!converted.valid) {
        return { valid: false, error: converted.error };
      }
      soilMoisture = converted.percentage;
      moistureConnected = converted.sensorConnected;
    }
  }

  if (soilMoisture === undefined) {
    soilMoisture = Number(payload.soilMoisture);
    if (!Number.isFinite(soilMoisture) || soilMoisture < 0 || soilMoisture > 100) {
      return { valid: false, error: 'soilMoisture must be a number between 0 and 100.' };
    }
  }

  let temperature = null;
  if (payload.temperature !== null && payload.temperature !== undefined && payload.temperature !== '') {
    const parsedTemp = Number(payload.temperature);
    if (!Number.isFinite(parsedTemp) || parsedTemp < -20 || parsedTemp > 85) {
      return { valid: false, error: 'temperature must be between -20 and 85 °C when provided.' };
    }
    temperature = Number(parsedTemp.toFixed(1));
  }

  let humidity = null;
  if (payload.humidity !== null && payload.humidity !== undefined && payload.humidity !== '') {
    const parsedHum = Number(payload.humidity);
    if (!Number.isFinite(parsedHum) || parsedHum < 0 || parsedHum > 100) {
      return { valid: false, error: 'humidity must be between 0 and 100% when provided.' };
    }
    humidity = Number(parsedHum.toFixed(1));
  }

  const phSensorConnected = Boolean(payload.phSensorConnected);
  let ph = null;
  if (phSensorConnected && payload.ph !== null && payload.ph !== undefined && payload.ph !== '') {
    const parsedPh = Number(payload.ph);
    if (!Number.isFinite(parsedPh) || parsedPh < 0 || parsedPh > 14) {
      return { valid: false, error: 'ph must be between 0 and 14 when phSensorConnected is true.' };
    }
    ph = Number(parsedPh.toFixed(2));
  }

  const wifiRssi =
    payload.wifiRssi !== null && payload.wifiRssi !== undefined && Number.isFinite(Number(payload.wifiRssi))
      ? Math.round(Number(payload.wifiRssi))
      : null;

  const uptimeSeconds =
    payload.uptimeSeconds !== null && payload.uptimeSeconds !== undefined && Number.isFinite(Number(payload.uptimeSeconds))
      ? Math.max(0, Math.round(Number(payload.uptimeSeconds)))
      : null;

  const requestCount =
    payload.requestCount !== null && payload.requestCount !== undefined && Number.isFinite(Number(payload.requestCount))
      ? Math.max(0, Math.round(Number(payload.requestCount)))
      : null;

  let timestamp = new Date().toISOString();
  if (typeof payload.timestamp === 'string' && !Number.isNaN(Date.parse(payload.timestamp))) {
    timestamp = new Date(payload.timestamp).toISOString();
  }

  return {
    valid: true,
    reading: {
      deviceId: typeof payload.deviceId === 'string' && payload.deviceId.trim()
        ? payload.deviceId.trim().slice(0, 64)
        : 'ESP32-SOILSENSE-01',
      soilMoisture: Number(soilMoisture.toFixed(1)),
      moistureRaw,
      moistureConnected,
      temperature,
      humidity,
      ph,
      phSensorConnected,
      wifiRssi,
      uptimeSeconds,
      requestCount,
      source: 'esp32',
      timestamp,
    },
  };
}

export class Esp32Manager {
  constructor(broadcastFn) {
    this.broadcast = broadcastFn;
    this.connectionState = 'disconnected';
    this.endpoint = null;
    this.lastReceivedAt = null;
    this.lastError = null;
    this.consecutiveFailures = 0;
    this.pollTimer = null;
    this.isPollingInFlight = false;
    this.lastPacketSignature = null;
    this.lastIngestMs = 0;
    this.latestReading = getLatestReading();
    this.alertEngine = new AlertStabilityEngine();

    this.watchdogTimer = setInterval(() => this.#evaluateWatchdog(), 2000);
  }

  getStatusSnapshot() {
    return {
      connectionState: this.connectionState,
      endpoint: this.endpoint,
      lastReceivedAt: this.lastReceivedAt,
      lastError: this.lastError,
      consecutiveFailures: this.consecutiveFailures,
      latestReading: this.latestReading,
      activeAlerts: this.alertEngine.getState().activeAlerts,
    };
  }

  /**
   * Ingests validated telemetry from either HTTP POST push or active ESP32 polling.
   */
  ingestTelemetry(payload) {
    const profile = getSiteProfile();
    const validated = validateTelemetryPayload(payload, profile?.calibration || null);
    if (!validated.valid) {
      return { ok: false, statusCode: 400, error: validated.error };
    }

    const { reading } = validated;
    const nowMs = Date.now();

    const packetSignature =
      reading.requestCount !== null && reading.uptimeSeconds !== null
        ? `${reading.deviceId}:${reading.uptimeSeconds}:${reading.requestCount}`
        : null;

    if (packetSignature && packetSignature === this.lastPacketSignature) {
      if (this.connectionState !== 'connected') {
        this.connectionState = 'connected';
        this.consecutiveFailures = 0;
        this.lastError = null;
        this.lastReceivedAt = reading.timestamp;
        this.#broadcastStatus();
      }
      return { ok: true, duplicate: true, reading: this.latestReading, status: this.getStatusSnapshot() };
    }

    if (
      this.latestReading &&
      nowMs - this.lastIngestMs < 800 &&
      this.latestReading.soilMoisture === reading.soilMoisture &&
      this.latestReading.temperature === reading.temperature
    ) {
      if (this.connectionState !== 'connected') {
        this.connectionState = 'connected';
        this.consecutiveFailures = 0;
        this.lastError = null;
        this.lastReceivedAt = reading.timestamp;
        this.#broadcastStatus();
      }
      return { ok: true, duplicate: true, reading: this.latestReading, status: this.getStatusSnapshot() };
    }

    if (this.latestReading && reading.timestamp <= this.latestReading.timestamp) {
      reading.timestamp = new Date(Date.parse(this.latestReading.timestamp) + 1).toISOString();
    }

    insertReading(reading);

    const weather = getLatestWeatherObservation();
    const soilType = profile?.soilType ? SOIL_PH_REFERENCES[profile.soilType] || null : null;
    const alertEval = this.alertEngine.evaluate(reading, {
      moistureConfig: profile?.thresholdConfig?.moisture || DEFAULT_MOISTURE_CONFIG,
      temperatureConfig: profile?.thresholdConfig?.temperature || DEFAULT_TEMPERATURE_CONFIG,
      soilType,
      weather,
      timestamp: reading.timestamp,
    });

    for (const evt of alertEval.events) {
      insertAlertEvent(evt.alert);
    }

    this.lastPacketSignature = packetSignature;
    this.lastIngestMs = nowMs;
    this.lastReceivedAt = reading.timestamp;
    this.consecutiveFailures = 0;
    this.lastError = null;
    this.latestReading = reading;
    this.connectionState = 'connected';

    this.broadcast({
      type: 'telemetry',
      reading,
      status: this.getStatusSnapshot(),
      alertEvents: alertEval.events,
    });

    return {
      ok: true,
      duplicate: false,
      reading,
      status: this.getStatusSnapshot(),
      alertEvents: alertEval.events,
    };
  }

  async connectEndpoint(endpointUrl) {
    const cleanUrl = String(endpointUrl || '').trim();
    if (!/^https?:\/\/.+/i.test(cleanUrl)) {
      return { ok: false, error: 'Please provide a valid http://<esp32_ip>/sensors URL.' };
    }

    this.#stopPolling();
    this.endpoint = cleanUrl;
    this.connectionState = 'connecting';
    this.lastError = null;
    this.consecutiveFailures = 0;
    this.#broadcastStatus();

    const result = await this.#pollEndpointOnce();
    if (result.ok) {
      this.#scheduleNextPoll();
      return { ok: true, status: this.getStatusSnapshot() };
    }

    this.connectionState = 'error';
    this.lastError = result.error;
    this.#broadcastStatus();
    return { ok: false, error: result.error, status: this.getStatusSnapshot() };
  }

  disconnect() {
    this.#stopPolling();
    this.endpoint = null;
    this.connectionState = 'disconnected';
    this.lastError = null;
    this.consecutiveFailures = 0;
    this.#broadcastStatus();
    return this.getStatusSnapshot();
  }

  dispose() {
    this.#stopPolling();
    clearInterval(this.watchdogTimer);
  }

  #stopPolling() {
    if (this.pollTimer) {
      clearTimeout(this.pollTimer);
      this.pollTimer = null;
    }
  }

  #scheduleNextPoll() {
    this.#stopPolling();
    if (!this.endpoint) return;
    const delayMs = this.consecutiveFailures >= 3 ? 5000 : POLL_INTERVAL_MS;
    this.pollTimer = setTimeout(async () => {
      await this.#pollEndpointOnce();
      if (this.endpoint && this.connectionState !== 'disconnected') {
        this.#scheduleNextPoll();
      }
    }, delayMs);
  }

  async #pollEndpointOnce() {
    if (!this.endpoint || this.isPollingInFlight) {
      return { ok: false, error: 'Poll already in progress.' };
    }
    this.isPollingInFlight = true;

    try {
      const res = await fetch(this.endpoint, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      if (!res.ok) {
        throw new Error(`ESP32 returned HTTP ${res.status}`);
      }
      const payload = await res.json();
      const ingested = this.ingestTelemetry(payload);
      if (!ingested.ok) {
        throw new Error(ingested.error);
      }
      return { ok: true };
    } catch (err) {
      this.consecutiveFailures += 1;
      const reason = err?.message || 'Unable to reach ESP32.';
      this.lastError = reason;
      this.connectionState = this.consecutiveFailures >= 3 ? 'error' : 'reconnecting';

      this.#broadcastStatus();
      return { ok: false, error: reason };
    } finally {
      this.isPollingInFlight = false;
    }
  }

  #evaluateWatchdog() {
    if (!this.lastReceivedAt) return;
    if (this.connectionState === 'disconnected') return;

    const ageMs = Date.now() - Date.parse(this.lastReceivedAt);
    if (ageMs > OFFLINE_THRESHOLD_MS && this.connectionState !== 'error') {
      this.connectionState = this.endpoint ? 'reconnecting' : 'disconnected';
      this.lastError = 'No telemetry received from ESP32 within timeout window.';
      this.#broadcastStatus();
    } else if (ageMs > RECONNECT_GRACE_MS && this.connectionState === 'connected') {
      this.connectionState = 'reconnecting';
      this.lastError = 'Telemetry stream delayed — attempting to reconnect...';
      this.#broadcastStatus();
    }
  }

  #broadcastStatus() {
    this.broadcast({
      type: 'status',
      status: this.getStatusSnapshot(),
    });
  }
}
