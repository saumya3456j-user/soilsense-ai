import http from 'node:http';
import express from 'express';
import cors from 'cors';
import { WebSocketServer } from 'ws';
import {
  getAlertHistory,
  getDatabasePath,
  getHistoryReadings,
  getLatestReading,
  getLatestWeatherObservation,
  getSiteProfile,
  insertWeatherObservation,
  upsertSiteProfile,
} from './db.js';
import { Esp32Manager } from './esp32Manager.js';
import {
  SOIL_PH_REFERENCES,
  fetchCurrentWeather,
  isWeatherStale,
  searchLocations,
  validateCoordinates,
} from './weatherService.js';

const PORT = Number(process.env.PORT) || 5001;

const app = express();
app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '256kb' }));

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

function broadcast(message) {
  const serialized = JSON.stringify(message);
  for (const client of wss.clients) {
    if (client.readyState === 1) {
      client.send(serialized);
    }
  }
}

const esp32Manager = new Esp32Manager(broadcast);

function formatWeatherResponse(weather) {
  if (!weather) return null;
  return {
    ...weather,
    isStale: isWeatherStale(weather.fetchedAt),
  };
}

wss.on('connection', (socket) => {
  try {
    socket.send(
      JSON.stringify({
        type: 'init',
        status: esp32Manager.getStatusSnapshot(),
        history: getHistoryReadings({ limit: 60, range: '24h' }),
        profile: getSiteProfile(),
        weather: formatWeatherResponse(getLatestWeatherObservation()),
        alertHistory: getAlertHistory(40),
      })
    );
  } catch (err) {
    socket.send(JSON.stringify({ type: 'error', error: err?.message || 'Database read error.' }));
  }
});

app.get('/api/health', (_req, res) => {
  try {
    const profile = getSiteProfile();
    res.json({
      ok: true,
      service: 'SoilSense AI Real-Time Telemetry & Weather Server',
      dbPath: getDatabasePath(),
      clientsConnected: wss.clients.size,
      esp32Status: esp32Manager.getStatusSnapshot().connectionState,
      soilType: profile.soilType,
      hasLocation: Boolean(profile.location),
    });
  } catch (err) {
    res.status(503).json({ ok: false, error: `Database unavailable: ${err?.message || 'unknown error'}` });
  }
});

app.post('/api/sensors/ingest', (req, res) => {
  try {
    const result = esp32Manager.ingestTelemetry(req.body);
    if (!result.ok) {
      return res.status(result.statusCode || 400).json({ ok: false, error: result.error });
    }
    return res.status(200).json({
      ok: true,
      duplicate: Boolean(result.duplicate),
      reading: result.reading,
    });
  } catch (err) {
    return res.status(503).json({ ok: false, error: `Database write failed: ${err?.message || 'unknown error'}` });
  }
});

app.get('/api/sensors/latest', (_req, res) => {
  try {
    const status = esp32Manager.getStatusSnapshot();
    res.json({
      ok: true,
      reading: status.latestReading || getLatestReading(),
      status,
    });
  } catch (err) {
    res.status(503).json({ ok: false, error: `Database unavailable: ${err?.message || 'unknown error'}` });
  }
});

app.get('/api/sensors/history', (req, res) => {
  try {
    const { limit = '120', range = '24h' } = req.query;
    const readings = getHistoryReadings({ limit: Number(limit), range: String(range) });
    res.json({
      ok: true,
      count: readings.length,
      readings,
    });
  } catch (err) {
    res.status(503).json({ ok: false, error: `Database unavailable: ${err?.message || 'unknown error'}` });
  }
});

app.post('/api/esp32/connect', async (req, res) => {
  const { endpoint } = req.body || {};
  const result = await esp32Manager.connectEndpoint(endpoint);
  if (!result.ok) {
    return res.status(502).json({
      ok: false,
      error: result.error,
      status: result.status,
    });
  }
  return res.json({
    ok: true,
    status: result.status,
  });
});

app.post('/api/esp32/disconnect', (_req, res) => {
  const status = esp32Manager.disconnect();
  res.json({ ok: true, status });
});

// -----------------------------------------------------------------------------
// Location Geocoding, Site Profile (Soil Type + Manual pH + Location) & Weather
// -----------------------------------------------------------------------------

app.get('/api/location/search', async (req, res) => {
  const { q, village, town, city, district, state } = req.query;
  const combined =
    typeof q === 'string' && q.trim()
      ? q.trim()
      : [village, town, city, district, state].filter((v) => typeof v === 'string' && v.trim()).join(', ');

  const result = await searchLocations(combined);
  if (!result.ok) {
    return res.status(result.statusCode || 400).json({ ok: false, error: result.error });
  }
  return res.json({ ok: true, results: result.results });
});

app.get('/api/profile', (_req, res) => {
  try {
    const profile = getSiteProfile();
    const weather = formatWeatherResponse(getLatestWeatherObservation());
    res.json({ ok: true, profile, weather });
  } catch (err) {
    res.status(503).json({ ok: false, error: `Database unavailable: ${err?.message || 'unknown error'}` });
  }
});

async function handleSaveProfile(req, res) {
  try {
    const body = req.body || {};
    const patch = {};

    if (body.soilType !== undefined) {
      if (body.soilType === null || body.soilType === '') {
        patch.soilType = null;
        patch.soilPhRefMin = null;
        patch.soilPhRefMax = null;
      } else {
        const ref = SOIL_PH_REFERENCES[String(body.soilType).toLowerCase()];
        if (!ref) {
          return res.status(400).json({ ok: false, error: `Unsupported soil type: ${body.soilType}` });
        }
        patch.soilType = ref.id;
        patch.soilPhRefMin = ref.phMin;
        patch.soilPhRefMax = ref.phMax;
      }
    }

    if (body.manualPh !== undefined) {
      if (body.manualPh === null || body.manualPh === '') {
        patch.manualPh = null;
      } else {
        const parsedPh = Number(body.manualPh);
        if (!Number.isFinite(parsedPh) || parsedPh < 0 || parsedPh > 14) {
          return res.status(400).json({ ok: false, error: 'Manual soil pH must be between 0 and 14.' });
        }
        patch.manualPh = Number(parsedPh.toFixed(2));
      }
    }

    if (body.location !== undefined) {
      if (body.location === null) {
        patch.location = null;
      } else {
        const loc = body.location;
        if (!validateCoordinates(loc.latitude, loc.longitude) || !String(loc.displayName || '').trim()) {
          return res.status(400).json({ ok: false, error: 'Location requires a valid name and coordinates.' });
        }
        patch.location = {
          displayName: String(loc.displayName).trim(),
          villageOrCity: String(loc.villageOrCity || loc.displayName).trim(),
          district: String(loc.district || '').trim(),
          state: String(loc.state || '').trim(),
          country: String(loc.country || '').trim(),
          latitude: Number(loc.latitude),
          longitude: Number(loc.longitude),
        };
      }
    }

    if (body.calibration !== undefined) {
      const dry = Number(body.calibration?.dryValue);
      const wet = Number(body.calibration?.wetValue);
      if (!Number.isFinite(dry) || !Number.isFinite(wet) || dry === wet || dry < 0 || dry > 4095 || wet < 0 || wet > 4095) {
        return res.status(400).json({ ok: false, error: 'Calibration values must be distinct 0-4095 ADC integers.' });
      }
      patch.calibration = { dryValue: Math.round(dry), wetValue: Math.round(wet) };
    }

    if (body.thresholdConfig !== undefined) {
      patch.thresholdConfig = body.thresholdConfig;
    }

    const profile = upsertSiteProfile(patch);
    broadcast({ type: 'profile', profile });
    return res.json({ ok: true, profile });
  } catch (err) {
    return res.status(503).json({ ok: false, error: `Failed to save site profile: ${err?.message || 'database error'}` });
  }
}

app.get('/api/alerts', (_req, res) => {
  try {
    res.json({
      ok: true,
      activeAlerts: esp32Manager.getStatusSnapshot().activeAlerts,
      history: getAlertHistory(50),
    });
  } catch (err) {
    res.status(503).json({ ok: false, error: `Database unavailable: ${err?.message || 'unknown error'}` });
  }
});

app.put('/api/profile', handleSaveProfile);
app.post('/api/profile', handleSaveProfile);

app.get('/api/weather/current', (_req, res) => {
  try {
    const profile = getSiteProfile();
    const cached = getLatestWeatherObservation();
    if (!profile.location) {
      return res.json({ ok: true, weather: null, message: 'No location selected.' });
    }
    const matchingCached =
      cached &&
      Math.abs(cached.latitude - profile.location.latitude) < 0.01 &&
      Math.abs(cached.longitude - profile.location.longitude) < 0.01
        ? formatWeatherResponse(cached)
        : null;

    return res.json({ ok: true, weather: matchingCached });
  } catch (err) {
    return res.status(503).json({ ok: false, error: `Database unavailable: ${err?.message || 'unknown error'}` });
  }
});

app.post('/api/weather/refresh', async (req, res) => {
  let profile;
  let cached;
  try {
    profile = getSiteProfile();
    cached = getLatestWeatherObservation();
  } catch (err) {
    return res.status(503).json({ ok: false, error: `Database unavailable: ${err?.message || 'unknown error'}` });
  }

  const target = req.body?.latitude !== undefined ? req.body : profile.location;
  if (!target || !validateCoordinates(target.latitude, target.longitude)) {
    return res.status(400).json({ ok: false, error: 'Select and validate a location before fetching weather.' });
  }

  const result = await fetchCurrentWeather({
    latitude: target.latitude,
    longitude: target.longitude,
    locationName: target.displayName || target.locationName || profile.location?.displayName,
  });

  if (!result.ok) {
    const matchingCached =
      cached &&
      Math.abs(cached.latitude - Number(target.latitude)) < 0.01 &&
      Math.abs(cached.longitude - Number(target.longitude)) < 0.01
        ? { ...cached, isStale: true }
        : null;

    return res.status(result.statusCode || 503).json({
      ok: false,
      error: result.error,
      cachedWeather: matchingCached,
    });
  }

  try {
    const saved = formatWeatherResponse(insertWeatherObservation(result.weather));
    broadcast({ type: 'weather', weather: saved });
    return res.json({ ok: true, weather: saved });
  } catch (err) {
    // Even if DB insert fails, still return live weather with warning
    return res.status(503).json({
      ok: false,
      error: `Weather retrieved, but failed to store in database: ${err?.message || 'database error'}`,
      weather: { ...result.weather, isStale: false },
    });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[SoilSense Backend] HTTP + WebSocket listening on http://localhost:${PORT}`);
  console.log(`[SoilSense Backend] SQLite database: ${getDatabasePath()}`);
});

function shutdown() {
  esp32Manager.dispose();
  wss.close();
  server.close(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
