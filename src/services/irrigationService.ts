import { SensorReading } from '../types/sensor';
import { IrrigationAnalysis } from '../types/irrigation';
import { SoilTypeProfile } from '../data/soilTypesDatabase';

export function analyzeIrrigation(
  reading: SensorReading,
  soilType?: SoilTypeProfile | null
): IrrigationAnalysis {
  const { soilMoisture } = reading;
  const temperature = reading.temperature ?? 25;
  const humidity = reading.humidity ?? 65;
  const targetRange = { min: 60, max: 75 };

  let status: IrrigationAnalysis['status'] = 'No Irrigation Required';
  let recommendation = '';
  let hoursUntilDepletion = 0;

  const retentionFactor = soilType?.waterRetentionFactor ?? 1.0;
  const vaporDeficitMultiplier = (temperature / 25) * (1 + (70 - humidity) / 100);
  // Higher retention factor (clay/peaty) slows moisture drop; sandy dries faster
  const depletionRatePerHour = +(
    Math.max(0.15, (0.45 * vaporDeficitMultiplier) / retentionFactor)
  ).toFixed(2);

  const soilTypeSuffix = soilType
    ? ` (${soilType.name}: ${soilType.drainageProfile.toLowerCase()})`
    : '';

  if (soilMoisture < 35) {
    status = 'Urgent Irrigation';
    recommendation = `Measured ESP32 soil moisture is low (${soilMoisture}%)${soilTypeSuffix}. Initiate irrigation promptly to prevent crop wilting.`;
    hoursUntilDepletion = 0;
  } else if (soilMoisture < 55) {
    status = 'Irrigation Recommended';
    recommendation = `Moderate measured soil moisture (${soilMoisture}%)${soilTypeSuffix}. Schedule irrigation before root-zone moisture drops further.`;
    hoursUntilDepletion = Math.max(1, Math.round((soilMoisture - 35) / depletionRatePerHour));
  } else if (soilMoisture <= 75) {
    status = 'No Irrigation Required';
    recommendation = `Optimal measured soil moisture (${soilMoisture}%)${soilTypeSuffix}. No irrigation needed right now.`;
    hoursUntilDepletion = Math.max(4, Math.round((soilMoisture - 55) / depletionRatePerHour));
  } else if (soilMoisture <= 80) {
    status = 'No Irrigation Required';
    recommendation = `Soil moisture is elevated (${soilMoisture}%)${soilTypeSuffix}. Hold irrigation until levels settle into 55–75%.`;
    hoursUntilDepletion = Math.max(12, Math.round((soilMoisture - 55) / depletionRatePerHour));
  } else {
    status = 'Waterlogged Alert';
    recommendation = `High soil moisture (${soilMoisture}%)${soilTypeSuffix} indicates possible excess watering. Avoid irrigation and verify drainage.`;
    hoursUntilDepletion = Math.max(24, Math.round((soilMoisture - 55) / depletionRatePerHour));
  }

  let nextIrrigationEstimate = '';
  if (status === 'Urgent Irrigation') {
    nextIrrigationEstimate = 'Immediate (Within 1 hour)';
  } else if (status === 'Irrigation Recommended') {
    nextIrrigationEstimate = `Estimated in ~${hoursUntilDepletion} hours`;
  } else {
    nextIrrigationEstimate = `Estimated in ~${hoursUntilDepletion} hours (approx. ${(hoursUntilDepletion / 24).toFixed(1)} days)`;
  }

  const moistureDeficit = Math.max(0, 65 - soilMoisture);
  const estimatedWaterNeededLiters = Math.round(moistureDeficit * 12);

  return {
    currentMoisture: soilMoisture,
    targetRange,
    status,
    recommendation,
    nextIrrigationEstimate,
    estimatedWaterNeededLiters,
    soilType: soilType
      ? `${soilType.name} (${soilType.drainageProfile})`
      : 'General Loamy Baseline (Select Soil Type for tailored retention)',
    evapotranspirationRate: `${(depletionRatePerHour * 24 * 0.18).toFixed(1)} mm/day`,
    depletionRatePerHour,
  };
}
