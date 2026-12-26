import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { validateTelemetryPayload, Esp32Manager } from '../src/esp32Manager.js';

test('validateTelemetryPayload accepts valid moisture and temperature without fabricating pH', () => {
  const res = validateTelemetryPayload({
    deviceId: 'ESP32-TEST',
    soilMoisture: 58.4,
    temperature: 26.2,
    humidity: 64.0,
    phSensorConnected: false,
    ph: 9.5,
    wifiRssi: -48,
    uptimeSeconds: 120,
    requestCount: 1,
  });

  assert.equal(res.valid, true);
  assert.equal(res.reading.soilMoisture, 58.4);
  assert.equal(res.reading.temperature, 26.2);
  assert.equal(res.reading.phSensorConnected, false);
  assert.equal(res.reading.ph, null);
});

test('validateTelemetryPayload rejects out-of-range moisture and accepts null temperature', () => {
  const invalid = validateTelemetryPayload({ soilMoisture: 140, temperature: 25 });
  assert.equal(invalid.valid, false);

  const noTemp = validateTelemetryPayload({ soilMoisture: 45, temperature: null, humidity: null });
  assert.equal(noTemp.valid, true);
  assert.equal(noTemp.reading.temperature, null);
  assert.equal(noTemp.reading.humidity, null);
});

test('HTTP ingest broadcasts live telemetry over WebSocket and deduplicates repeats', async () => {
  const app = express();
  app.use(express.json());
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });
  const broadcasts = [];

  const manager = new Esp32Manager((msg) => {
    broadcasts.push(msg);
    const data = JSON.stringify(msg);
    for (const c of wss.clients) {
      if (c.readyState === 1) c.send(data);
    }
  });

  app.post('/api/sensors/ingest', (req, res) => {
    const out = manager.ingestTelemetry(req.body);
    if (!out.ok) return res.status(400).json(out);
    return res.json(out);
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
  const receivedPromise = new Promise((resolve) => {
    ws.on('message', (raw) => resolve(JSON.parse(raw.toString())));
  });
  await new Promise((resolve) => ws.on('open', resolve));

  const payload = {
    deviceId: 'ESP32-WS-TEST',
    soilMoisture: 61.5,
    temperature: 24.8,
    humidity: 60.0,
    phSensorConnected: false,
    uptimeSeconds: 999,
    requestCount: 42,
  };

  const firstRes = await fetch(`http://127.0.0.1:${port}/api/sensors/ingest`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const firstJson = await firstRes.json();
  assert.equal(firstJson.ok, true);
  assert.equal(firstJson.duplicate, false);

  const dupRes = await fetch(`http://127.0.0.1:${port}/api/sensors/ingest`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const dupJson = await dupRes.json();
  assert.equal(dupJson.ok, true);
  assert.equal(dupJson.duplicate, true);

  const wsMsg = await receivedPromise;
  assert.equal(wsMsg.type, 'telemetry');
  assert.equal(wsMsg.reading.soilMoisture, 61.5);
  assert.equal(wsMsg.reading.temperature, 24.8);
  assert.equal(wsMsg.reading.ph, null);
  assert.equal(wsMsg.status.connectionState, 'connected');

  manager.dispose();
  ws.close();
  wss.close();
  await new Promise((resolve) => server.close(resolve));
});
