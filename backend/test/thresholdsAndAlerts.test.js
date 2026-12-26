import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {
  DEFAULT_CALIBRATION,
  DEFAULT_MOISTURE_CONFIG,
  DEFAULT_TEMPERATURE_CONFIG,
  rawAdcToMoisturePercent,
  classifyMoistureBand,
  classifyTemperatureBand,
  resolveDynamicTargets,
  AlertStabilityEngine,
} from '../../src/shared/thresholdAlertCore.js';
import { validateTelemetryPayload, Esp32Manager } from '../src/esp32Manager.js';

test('Soil Moisture thresholds classify all exact boundary and invalid values accurately', () => {
  const cases = [
    [0, 'Very Dry', false],
    [19, 'Very Dry', false],
    [20, 'Low', false],
    [29, 'Low', false],
    [30, 'Moderate', true],
    [60, 'Moderate', true],
    [61, 'High', false],
    [80, 'High', false],
    [81, 'Very High', false],
    [100, 'Very High', false],
  ];

  for (const [val, expectedStatus, expectNonAlertable] of cases) {
    const res = classifyMoistureBand(val, DEFAULT_MOISTURE_CONFIG);
    assert.equal(res.valid, true, `Expected valid=true for moisture ${val}%`);
    assert.equal(res.status, expectedStatus, `Expected ${expectedStatus} at moisture ${val}%`);
    assert.equal(res.isAlertable, !expectNonAlertable, `Alertability mismatch at moisture ${val}%`);
  }

  // Invalid moisture below 0% and above 100%, plus missing/null
  assert.equal(classifyMoistureBand(-0.1).status, 'Invalid');
  assert.equal(classifyMoistureBand(-10).valid, false);
  assert.equal(classifyMoistureBand(100.1).status, 'Invalid');
  assert.equal(classifyMoistureBand(145).valid, false);
  assert.equal(classifyMoistureBand(null).status, 'Unavailable');
});

test('Soil Temperature thresholds classify both sides of every boundary and invalid readings', () => {
  const cases = [
    [4.9, 'Very Cold', true],
    [5.0, 'Cold', true],
    [9.9, 'Cold', true],
    [10.0, 'Cool', false],
    [14.9, 'Cool', false],
    [15.0, 'Moderate', false],
    [30.0, 'Moderate', false],
    [30.1, 'Warm', false],
    [35.0, 'Warm', false],
    [35.1, 'Hot', true],
    [40.0, 'Hot', true],
    [40.1, 'Very Hot', true],
  ];

  for (const [temp, expectedStatus, expectedAlertable] of cases) {
    const res = classifyTemperatureBand(temp, DEFAULT_TEMPERATURE_CONFIG);
    assert.equal(res.valid, true, `Expected valid=true for ${temp}°C`);
    assert.equal(res.status, expectedStatus, `Expected ${expectedStatus} at ${temp}°C`);
    assert.equal(res.isAlertable, expectedAlertable, `Alertability mismatch at ${temp}°C`);
  }

  assert.equal(classifyTemperatureBand(null).status, 'Unavailable');
  assert.equal(classifyTemperatureBand(-25).status, 'Invalid');
  assert.equal(classifyTemperatureBand(90).status, 'Invalid');
});

test('ADC moisture calibration converts dry/wet raw values accurately, clamps 0-100, and detects disconnected probes', () => {
  const dry = rawAdcToMoisturePercent(DEFAULT_CALIBRATION.dryValue, 3000, 1300);
  assert.equal(dry.valid, true);
  assert.equal(dry.sensorConnected, true);
  assert.equal(dry.percentage, 0);

  const wet = rawAdcToMoisturePercent(DEFAULT_CALIBRATION.wetValue, 3000, 1300);
  assert.equal(wet.valid, true);
  assert.equal(wet.sensorConnected, true);
  assert.equal(wet.percentage, 100);

  const mid = rawAdcToMoisturePercent(2150, 3000, 1300);
  assert.equal(mid.percentage, 50);

  // Over-range clamping still enforces [0, 100]
  assert.equal(rawAdcToMoisturePercent(3600, 3000, 1300).percentage, 0);
  assert.equal(rawAdcToMoisturePercent(800, 3000, 1300).percentage, 100);

  // Floating/shorted disconnected probe near 0 or 4095
  assert.equal(rawAdcToMoisturePercent(25, 3000, 1300).sensorConnected, false);
  assert.equal(rawAdcToMoisturePercent(4094, 3000, 1300).sensorConnected, false);
});

test('Dynamic crop + growth stage + soil type targets fall back cleanly to general defaults without mutating them', () => {
  const fallback = resolveDynamicTargets({ crop: null, soilType: null });
  assert.equal(fallback.isCropSpecific, false);
  assert.equal(fallback.moistureMin, 30);
  assert.equal(fallback.moistureMax, 60);
  assert.equal(fallback.temperatureMin, 15);
  assert.equal(fallback.temperatureMax, 30);

  const wheat = {
    name: 'Wheat',
    idealConditions: {
      moisture: { min: 45, max: 65 },
      temperature: { min: 15, max: 25 },
    },
  };
  const sandyFlowering = resolveDynamicTargets({
    crop: wheat,
    growthStage: 'flowering',
    soilType: { id: 'sandy', name: 'Sandy Soil', drainageProfile: 'Rapid drainage' },
  });
  assert.equal(sandyFlowering.isCropSpecific, true);
  assert.equal(sandyFlowering.cropName, 'Wheat');
  assert.equal(sandyFlowering.moistureMin, 52);
  assert.equal(sandyFlowering.moistureMax, 65);
  assert.equal(DEFAULT_MOISTURE_CONFIG.moderateMax, 60);
});

test('AlertStabilityEngine requires consecutive readings, resists hysteresis chatter, avoids duplicates, and auto-recovers', () => {
  const engine = new AlertStabilityEngine();
  const weatherHighHumNoRain = { airHumidity: 88, weatherCondition: 'Partly Cloudy' };

  // 1st sudden spike to 15% (Very Dry) -> pending only, no alert yet
  const spike1 = engine.evaluate(
    { soilMoisture: 15, temperature: 24 },
    { weather: weatherHighHumNoRain, timestamp: '2026-12-12T10:00:00Z' }
  );
  assert.equal(spike1.events.length, 0);
  assert.equal(spike1.activeAlerts.length, 0);

  // Quick fluctuation back to 42% clears pending counter
  const backNormal = engine.evaluate(
    { soilMoisture: 42, temperature: 24 },
    { weather: weatherHighHumNoRain, timestamp: '2026-12-12T10:00:02Z' }
  );
  assert.equal(backNormal.activeAlerts.length, 0);

  // Sustained Low/Very Dry over 2 consecutive readings triggers exactly once
  engine.evaluate(
    { soilMoisture: 18, temperature: 24 },
    { weather: weatherHighHumNoRain, timestamp: '2026-12-12T10:00:04Z' }
  );
  const triggered = engine.evaluate(
    { soilMoisture: 17, temperature: 24 },
    { weather: weatherHighHumNoRain, timestamp: '2026-12-12T10:00:06Z' }
  );
  assert.equal(triggered.events.length, 1);
  assert.equal(triggered.events[0].kind, 'triggered');
  assert.equal(triggered.events[0].alert.status, 'Very Dry');
  assert.match(triggered.events[0].alert.message, /does not mean rain/i);

  // Ongoing identical condition does not fire duplicate alerts
  const ongoing = engine.evaluate(
    { soilMoisture: 16, temperature: 24 },
    { weather: weatherHighHumNoRain, timestamp: '2026-12-12T10:00:08Z' }
  );
  assert.equal(ongoing.events.length, 0);
  assert.equal(ongoing.activeAlerts.length, 1);

  // Bounce right at 30.5% (inside hysteresis deadband < 32%) does NOT clear alert yet
  engine.evaluate(
    { soilMoisture: 30.5, temperature: 24 },
    { weather: weatherHighHumNoRain, timestamp: '2026-12-12T10:00:10Z' }
  );
  const deadband2 = engine.evaluate(
    { soilMoisture: 31.0, temperature: 24 },
    { weather: weatherHighHumNoRain, timestamp: '2026-12-12T10:00:12Z' }
  );
  assert.equal(deadband2.activeAlerts.length, 1);

  // Sustained recovery above 32% (30 + 2.0 hysteresis) across 2 readings auto-recovers
  engine.evaluate(
    { soilMoisture: 34, temperature: 24 },
    { weather: weatherHighHumNoRain, timestamp: '2026-12-12T10:00:14Z' }
  );
  const recovered = engine.evaluate(
    { soilMoisture: 35, temperature: 24 },
    { weather: weatherHighHumNoRain, timestamp: '2026-12-12T10:00:16Z' }
  );
  assert.equal(recovered.events.length, 1);
  assert.equal(recovered.events[0].kind, 'recovered');
  assert.equal(recovered.activeAlerts.length, 0);
  assert.ok(recovered.events[0].alert.resolvedAt);
});

test('validateTelemetryPayload applies calibration override and flags disconnected moisture probes', () => {
  const calibrated = validateTelemetryPayload(
    {
      deviceId: 'ESP32-CAL',
      moistureRaw: 2150,
      temperature: 25.4,
      phSensorConnected: false,
      ph: 9.5,
    },
    { dryValue: 3000, wetValue: 1300 }
  );
  assert.equal(calibrated.valid, true);
  assert.equal(calibrated.reading.soilMoisture, 50);
  assert.equal(calibrated.reading.moistureConnected, true);
  assert.equal(calibrated.reading.ph, null);

  const disconnectedProbe = validateTelemetryPayload(
    {
      deviceId: 'ESP32-CAL',
      moistureRaw: 20,
      temperature: null,
      phSensorConnected: false,
    },
    { dryValue: 3000, wetValue: 1300 }
  );
  assert.equal(disconnectedProbe.valid, true);
  assert.equal(disconnectedProbe.reading.moistureConnected, false);
  assert.equal(disconnectedProbe.reading.temperature, null);
});

test('Esp32Manager handles endpoint disconnection, failure escalation, and recovery upon reconnect', async () => {
  let serveHealthy = true;
  const server = http.createServer((req, res) => {
    if (req.url === '/sensors' && serveHealthy) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          deviceId: 'ESP32-MOCK',
          soilMoisture: 45,
          moistureRaw: 2235,
          moistureConnected: true,
          temperature: 25.0,
          humidity: null,
          phSensorConnected: false,
          uptimeSeconds: Math.floor(Date.now() / 1000),
          requestCount: Math.floor(Math.random() * 100000),
        })
      );
    } else {
      res.writeHead(503);
      res.end('Offline');
    }
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const broadcasts = [];
  const manager = new Esp32Manager((msg) => broadcasts.push(msg));

  try {
    const conn = await manager.connectEndpoint(`http://127.0.0.1:${port}/sensors`);
    assert.equal(conn.ok, true);
    assert.equal(conn.status.connectionState, 'connected');

    // Simulate ESP32 Wi-Fi / HTTP loss
    serveHealthy = false;
    manager.disconnect();
    const failConn = await manager.connectEndpoint(`http://127.0.0.1:${port}/sensors`);
    assert.equal(failConn.ok, false);
    assert.equal(failConn.status.connectionState, 'error');

    // Restore ESP32 availability and reconnect cleanly
    serveHealthy = true;
    const restored = await manager.connectEndpoint(`http://127.0.0.1:${port}/sensors`);
    assert.equal(restored.ok, true);
    assert.equal(restored.status.connectionState, 'connected');
  } finally {
    manager.dispose();
    await new Promise((resolve) => server.close(resolve));
  }
});
