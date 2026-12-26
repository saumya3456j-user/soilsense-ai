import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, '..', 'data');
fs.mkdirSync(dataDir, { recursive: true });

const dbPath = path.join(dataDir, 'soilsense.db');
const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS sensor_readings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    device_id TEXT NOT NULL,
    soil_moisture REAL NOT NULL,
    moisture_raw INTEGER,
    moisture_connected INTEGER NOT NULL DEFAULT 1,
    temperature REAL,
    humidity REAL,
    ph REAL,
    ph_sensor_connected INTEGER NOT NULL DEFAULT 0,
    wifi_rssi INTEGER,
    uptime_seconds INTEGER,
    source TEXT NOT NULL DEFAULT 'esp32',
    recorded_at TEXT NOT NULL,
    UNIQUE(device_id, recorded_at)
  );
  CREATE INDEX IF NOT EXISTS idx_sensor_readings_recorded_at
    ON sensor_readings(recorded_at DESC);

  CREATE TABLE IF NOT EXISTS site_profile (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    soil_type TEXT,
    soil_ph_ref_min REAL,
    soil_ph_ref_max REAL,
    manual_ph REAL,
    location_name TEXT,
    village_or_city TEXT,
    district TEXT,
    state TEXT,
    country TEXT,
    latitude REAL,
    longitude REAL,
    calibration_dry INTEGER DEFAULT 3000,
    calibration_wet INTEGER DEFAULT 1300,
    threshold_config_json TEXT,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS alert_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    alert_key TEXT NOT NULL,
    category TEXT NOT NULL,
    status TEXT NOT NULL,
    severity TEXT NOT NULL,
    state TEXT NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    action_required TEXT,
    metric TEXT,
    triggered_at TEXT NOT NULL,
    resolved_at TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_alert_history_triggered_at
    ON alert_history(id DESC);

  CREATE TABLE IF NOT EXISTS weather_observations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    location_name TEXT NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    air_humidity REAL NOT NULL,
    air_temperature REAL,
    weather_condition TEXT NOT NULL,
    weather_code INTEGER,
    weather_icon TEXT,
    wind_speed REAL,
    weather_timestamp TEXT NOT NULL,
    weather_source TEXT NOT NULL,
    fetched_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_weather_observations_fetched_at
    ON weather_observations(fetched_at DESC);
`);

// Ensure newly added columns exist if upgrading an older DB file
try {
  const weatherCols = db.prepare('PRAGMA table_info(weather_observations)').all();
  if (!weatherCols.some((c) => c.name === 'weather_icon')) {
    db.exec('ALTER TABLE weather_observations ADD COLUMN weather_icon TEXT;');
  }
  const sensorCols = db.prepare('PRAGMA table_info(sensor_readings)').all();
  if (!sensorCols.some((c) => c.name === 'moisture_raw')) {
    db.exec('ALTER TABLE sensor_readings ADD COLUMN moisture_raw INTEGER;');
  }
  if (!sensorCols.some((c) => c.name === 'moisture_connected')) {
    db.exec('ALTER TABLE sensor_readings ADD COLUMN moisture_connected INTEGER NOT NULL DEFAULT 1;');
  }
  const profCols = db.prepare('PRAGMA table_info(site_profile)').all();
  if (!profCols.some((c) => c.name === 'calibration_dry')) {
    db.exec('ALTER TABLE site_profile ADD COLUMN calibration_dry INTEGER DEFAULT 3000;');
  }
  if (!profCols.some((c) => c.name === 'calibration_wet')) {
    db.exec('ALTER TABLE site_profile ADD COLUMN calibration_wet INTEGER DEFAULT 1300;');
  }
  if (!profCols.some((c) => c.name === 'threshold_config_json')) {
    db.exec('ALTER TABLE site_profile ADD COLUMN threshold_config_json TEXT;');
  }
} catch {
  // Ignore migration check error on fresh DB
}

const insertStmt = db.prepare(`
  INSERT OR IGNORE INTO sensor_readings (
    device_id,
    soil_moisture,
    moisture_raw,
    moisture_connected,
    temperature,
    humidity,
    ph,
    ph_sensor_connected,
    wifi_rssi,
    uptime_seconds,
    source,
    recorded_at
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const latestStmt = db.prepare(`
  SELECT
    id,
    device_id AS deviceId,
    soil_moisture AS soilMoisture,
    moisture_raw AS moistureRaw,
    moisture_connected AS moistureConnected,
    temperature,
    humidity,
    ph,
    ph_sensor_connected AS phSensorConnected,
    wifi_rssi AS wifiRssi,
    uptime_seconds AS uptimeSeconds,
    source,
    recorded_at AS timestamp
  FROM sensor_readings
  ORDER BY id DESC
  LIMIT 1
`);

const historyStmt = db.prepare(`
  SELECT
    id,
    device_id AS deviceId,
    soil_moisture AS soilMoisture,
    moisture_raw AS moistureRaw,
    moisture_connected AS moistureConnected,
    temperature,
    humidity,
    ph,
    ph_sensor_connected AS phSensorConnected,
    wifi_rssi AS wifiRssi,
    uptime_seconds AS uptimeSeconds,
    source,
    recorded_at AS timestamp
  FROM sensor_readings
  WHERE recorded_at >= ?
  ORDER BY id DESC
  LIMIT ?
`);

const getProfileStmt = db.prepare(`
  SELECT
    soil_type AS soilType,
    soil_ph_ref_min AS soilPhRefMin,
    soil_ph_ref_max AS soilPhRefMax,
    manual_ph AS manualPh,
    location_name AS locationName,
    village_or_city AS villageOrCity,
    district,
    state,
    country,
    latitude,
    longitude,
    calibration_dry AS calibrationDry,
    calibration_wet AS calibrationWet,
    threshold_config_json AS thresholdConfigJson,
    updated_at AS updatedAt
  FROM site_profile
  WHERE id = 1
`);

const upsertProfileStmt = db.prepare(`
  INSERT INTO site_profile (
    id,
    soil_type,
    soil_ph_ref_min,
    soil_ph_ref_max,
    manual_ph,
    location_name,
    village_or_city,
    district,
    state,
    country,
    latitude,
    longitude,
    calibration_dry,
    calibration_wet,
    threshold_config_json,
    updated_at
  ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET
    soil_type = excluded.soil_type,
    soil_ph_ref_min = excluded.soil_ph_ref_min,
    soil_ph_ref_max = excluded.soil_ph_ref_max,
    manual_ph = excluded.manual_ph,
    location_name = excluded.location_name,
    village_or_city = excluded.village_or_city,
    district = excluded.district,
    state = excluded.state,
    country = excluded.country,
    latitude = excluded.latitude,
    longitude = excluded.longitude,
    calibration_dry = excluded.calibration_dry,
    calibration_wet = excluded.calibration_wet,
    threshold_config_json = excluded.threshold_config_json,
    updated_at = excluded.updated_at
`);

const insertAlertStmt = db.prepare(`
  INSERT INTO alert_history (
    alert_key,
    category,
    status,
    severity,
    state,
    title,
    message,
    action_required,
    metric,
    triggered_at,
    resolved_at
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const listAlertsStmt = db.prepare(`
  SELECT
    id,
    alert_key AS alertKey,
    category,
    status,
    severity,
    state,
    title,
    message,
    action_required AS actionRequired,
    metric,
    triggered_at AS triggeredAt,
    resolved_at AS resolvedAt
  FROM alert_history
  ORDER BY id DESC
  LIMIT ?
`);

const insertWeatherStmt = db.prepare(`
  INSERT INTO weather_observations (
    location_name,
    latitude,
    longitude,
    air_humidity,
    air_temperature,
    weather_condition,
    weather_code,
    weather_icon,
    wind_speed,
    weather_timestamp,
    weather_source,
    fetched_at
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const latestWeatherStmt = db.prepare(`
  SELECT
    id,
    location_name AS locationName,
    latitude,
    longitude,
    air_humidity AS airHumidity,
    air_temperature AS airTemperature,
    weather_condition AS weatherCondition,
    weather_code AS weatherCode,
    weather_icon AS weatherIcon,
    wind_speed AS windSpeed,
    weather_timestamp AS weatherTimestamp,
    weather_source AS weatherSource,
    fetched_at AS fetchedAt
  FROM weather_observations
  ORDER BY id DESC
  LIMIT 1
`);

function formatRow(row) {
  if (!row) return null;
  return {
    ...row,
    moistureConnected: row.moistureConnected === undefined ? true : Boolean(row.moistureConnected),
    phSensorConnected: Boolean(row.phSensorConnected),
  };
}

export function insertReading(reading) {
  const info = insertStmt.run(
    reading.deviceId,
    reading.soilMoisture,
    reading.moistureRaw ?? null,
    reading.moistureConnected === false ? 0 : 1,
    reading.temperature,
    reading.humidity,
    reading.ph,
    reading.phSensorConnected ? 1 : 0,
    reading.wifiRssi,
    reading.uptimeSeconds,
    reading.source,
    reading.timestamp
  );
  return info.changes > 0;
}

export function getLatestReading() {
  return formatRow(latestStmt.get());
}

export function getHistoryReadings({ limit = 120, range = '24h' } = {}) {
  const rangeHoursMap = { '1h': 1, '6h': 6, '24h': 24, '7d': 168 };
  const hours = rangeHoursMap[range] ?? 24;
  const sinceIso = new Date(Date.now() - hours * 3600 * 1000).toISOString();
  const safeLimit = Math.max(1, Math.min(500, Number(limit) || 120));
  const rows = historyStmt.all(sinceIso, safeLimit);
  return rows.reverse().map(formatRow);
}

export function getSiteProfile() {
  const row = getProfileStmt.get();
  if (!row) {
    return {
      soilType: null,
      soilPhRefMin: null,
      soilPhRefMax: null,
      manualPh: null,
      location: null,
      calibration: { dryValue: 3000, wetValue: 1300 },
      thresholdConfig: null,
      updatedAt: null,
    };
  }
  const hasLocation =
    row.locationName &&
    row.latitude !== null &&
    row.latitude !== undefined &&
    row.longitude !== null &&
    row.longitude !== undefined;

  let thresholdConfig = null;
  if (row.thresholdConfigJson) {
    try {
      thresholdConfig = JSON.parse(row.thresholdConfigJson);
    } catch {
      thresholdConfig = null;
    }
  }

  return {
    soilType: row.soilType ?? null,
    soilPhRefMin: row.soilPhRefMin ?? null,
    soilPhRefMax: row.soilPhRefMax ?? null,
    manualPh: row.manualPh ?? null,
    location: hasLocation
      ? {
          displayName: row.locationName,
          villageOrCity: row.villageOrCity || row.locationName,
          district: row.district || '',
          state: row.state || '',
          country: row.country || '',
          latitude: Number(row.latitude),
          longitude: Number(row.longitude),
        }
      : null,
    calibration: {
      dryValue: row.calibrationDry ?? 3000,
      wetValue: row.calibrationWet ?? 1300,
    },
    thresholdConfig,
    updatedAt: row.updatedAt,
  };
}

export function upsertSiteProfile(patch) {
  const current = getSiteProfile();
  const nextSoilType = patch.soilType !== undefined ? patch.soilType : current.soilType;
  const nextRefMin = patch.soilPhRefMin !== undefined ? patch.soilPhRefMin : current.soilPhRefMin;
  const nextRefMax = patch.soilPhRefMax !== undefined ? patch.soilPhRefMax : current.soilPhRefMax;
  const nextManualPh = patch.manualPh !== undefined ? patch.manualPh : current.manualPh;
  const nextLoc = patch.location !== undefined ? patch.location : current.location;
  const nextCal = patch.calibration !== undefined ? patch.calibration : current.calibration;
  const nextThresholdConfig =
    patch.thresholdConfig !== undefined ? patch.thresholdConfig : current.thresholdConfig;
  const updatedAt = new Date().toISOString();

  upsertProfileStmt.run(
    nextSoilType,
    nextRefMin,
    nextRefMax,
    nextManualPh,
    nextLoc?.displayName ?? null,
    nextLoc?.villageOrCity ?? null,
    nextLoc?.district ?? null,
    nextLoc?.state ?? null,
    nextLoc?.country ?? null,
    nextLoc?.latitude ?? null,
    nextLoc?.longitude ?? null,
    nextCal?.dryValue ?? 3000,
    nextCal?.wetValue ?? 1300,
    nextThresholdConfig ? JSON.stringify(nextThresholdConfig) : null,
    updatedAt
  );

  return getSiteProfile();
}

export function insertAlertEvent(alert) {
  insertAlertStmt.run(
    alert.alertKey,
    alert.category,
    alert.status,
    alert.severity,
    alert.state,
    alert.title,
    alert.message,
    alert.actionRequired ?? null,
    alert.metric ?? null,
    alert.triggeredAt,
    alert.resolvedAt ?? null
  );
}

export function getAlertHistory(limit = 50) {
  const safeLimit = Math.max(1, Math.min(200, Number(limit) || 50));
  return listAlertsStmt.all(safeLimit);
}

export function insertWeatherObservation(obs) {
  insertWeatherStmt.run(
    obs.locationName,
    obs.latitude,
    obs.longitude,
    obs.airHumidity,
    obs.airTemperature ?? null,
    obs.weatherCondition,
    obs.weatherCode ?? null,
    obs.weatherIcon ?? 'cloud',
    obs.windSpeed ?? null,
    obs.weatherTimestamp,
    obs.weatherSource,
    obs.fetchedAt
  );
  return getLatestWeatherObservation();
}

export function getLatestWeatherObservation() {
  return latestWeatherStmt.get() ?? null;
}

export function getDatabasePath() {
  return dbPath;
}
