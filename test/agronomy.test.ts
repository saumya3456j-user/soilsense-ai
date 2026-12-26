import test from 'node:test';
import assert from 'node:assert/strict';
import { SOIL_TYPES_DATABASE, getSoilTypeById } from '../src/data/soilTypesDatabase.ts';
import { buildSoilPhAnalysis, classifySoilPh } from '../src/services/phAnalysisService.ts';
import { evaluateCrops } from '../src/services/cropAdvisor.ts';
import { analyzeIrrigation } from '../src/services/irrigationService.ts';
import { CROPS_DATABASE } from '../src/data/cropsDatabase.ts';
import { SensorReading } from '../src/types/sensor.ts';

test('all 8 soil types exist with exact pH ranges', () => {
  assert.equal(SOIL_TYPES_DATABASE.length, 8);
  const expected: Record<string, [number, number]> = {
    sandy: [5.5, 7.0],
    clay: [5.5, 7.5],
    silt: [6.0, 7.0],
    loamy: [5.5, 7.0],
    peaty: [3.0, 5.5],
    chalky: [7.1, 8.5],
    red: [5.5, 7.0],
    black: [7.2, 8.5],
  };
  for (const [id, [min, max]] of Object.entries(expected)) {
    const soil = getSoilTypeById(id);
    assert.ok(soil, `Missing soil type ${id}`);
    assert.equal(soil.phMin, min);
    assert.equal(soil.phMax, max);
  }
});

test('pH classification covers all 6 interpretation bands', () => {
  assert.equal(classifySoilPh(4.1).classification, 'Extremely acidic');
  assert.equal(classifySoilPh(5.0).classification, 'Strongly acidic');
  assert.equal(classifySoilPh(6.0).classification, 'Moderately to slightly acidic');
  assert.equal(classifySoilPh(7.0).classification, 'Neutral range');
  assert.equal(classifySoilPh(8.0).classification, 'Alkaline');
  assert.equal(classifySoilPh(8.9).classification, 'Strongly alkaline');
});

test('soil pH analysis distinguishes reference, manual, and physical sensor sources', () => {
  const peaty = getSoilTypeById('peaty');
  const potato = CROPS_DATABASE.find((c) => c.id === 'potato');

  const refAnalysis = buildSoilPhAnalysis(null, 'reference', potato, peaty);
  assert.equal(refAnalysis.hasActualValue, false);
  assert.equal(refAnalysis.isMeasured, false);
  assert.deepEqual(refAnalysis.referenceRange, { min: 3.0, max: 5.5, label: '3.0–5.5' });

  const manualAnalysis = buildSoilPhAnalysis(6.4, 'manual', potato, peaty);
  assert.equal(manualAnalysis.hasActualValue, true);
  assert.equal(manualAnalysis.isMeasured, false);
  assert.equal(manualAnalysis.ph, 6.4);

  const sensorAnalysis = buildSoilPhAnalysis(6.8, 'esp32', potato, peaty);
  assert.equal(sensorAnalysis.hasActualValue, true);
  assert.equal(sensorAnalysis.isMeasured, true);
});

test('AI crop & irrigation analysis handles soil type, weather humidity, and unselected soil safely', () => {
  const reading: SensorReading = {
    soilMoisture: 48,
    temperature: 26,
    humidity: 58,
    ph: null,
    phSensorConnected: false,
    phSource: 'reference',
    timestamp: new Date().toISOString(),
  };

  const sandy = getSoilTypeById('sandy');
  const clay = getSoilTypeById('clay');

  const sandyIrrigation = analyzeIrrigation(reading, sandy);
  const clayIrrigation = analyzeIrrigation(reading, clay);
  const unselectedIrrigation = analyzeIrrigation(reading, null);

  assert.ok(sandyIrrigation.depletionRatePerHour > clayIrrigation.depletionRatePerHour);
  assert.match(unselectedIrrigation.soilType, /Select Soil Type/i);

  const crops = evaluateCrops(reading, undefined, undefined, sandy);
  assert.ok(crops.length > 0);
  assert.equal(crops[0].comparison.ph.current, null);
  assert.equal(crops[0].comparison.ph.status, 'Not Measured');
});
