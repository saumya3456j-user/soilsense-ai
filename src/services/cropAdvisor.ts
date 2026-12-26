import { SensorReading } from '../types/sensor';
import { CropEvaluation } from '../types/crop';
import { CROPS_DATABASE } from '../data/cropsDatabase';
import { AgroRegion } from '../data/regionsDatabase';
import { SoilTypeProfile } from '../data/soilTypesDatabase';

/**
 * AI Crop Advisor: Multi-parameter scoring algorithm.
 * Evaluates tolerance curves across available measurements (Moisture 35%, Temperature 30%,
 * pH 25%, Weather Air Humidity 10%), weighted by selected Agro-Climatic Region and Soil Type.
 */
export function evaluateCrops(
  reading: SensorReading,
  region?: AgroRegion,
  manualOrMeasuredPh?: number,
  soilType?: SoilTypeProfile | null
): CropEvaluation[] {
  const { temperature, soilMoisture, humidity } = reading;
  const ph =
    reading.ph !== null
      ? reading.ph
      : reading.phSource === 'manual' && manualOrMeasuredPh !== undefined
      ? manualOrMeasuredPh
      : null;

  return CROPS_DATABASE.map((crop) => {
    // 1. Moisture Subscore (35% weight) — uses actual ESP32 / manual moisture
    const mIdeal = crop.idealConditions.moisture;
    let mScore = 100;
    let mStatus: CropEvaluation['comparison']['moisture']['status'] = 'Optimal';
    if (soilMoisture < mIdeal.min) {
      const diff = mIdeal.min - soilMoisture;
      mScore = Math.max(0, 100 - diff * 4.5);
      mStatus = diff > 15 ? 'Critical' : 'Slightly Dry';
    } else if (soilMoisture > mIdeal.max) {
      const diff = soilMoisture - mIdeal.max;
      mScore = Math.max(0, 100 - diff * 5.0);
      mStatus = diff > 15 ? 'Critical' : 'Slightly Wet';
    } else if (soilMoisture < mIdeal.optimalMin || soilMoisture > mIdeal.optimalMax) {
      mScore = 90;
      mStatus = soilMoisture < mIdeal.optimalMin ? 'Slightly Dry' : 'Slightly Wet';
    }

    // 2. Temperature Subscore (30% weight) — uses actual ESP32 / manual temperature
    const tIdeal = crop.idealConditions.temperature;
    let tScore = 100;
    let tStatus: CropEvaluation['comparison']['temperature']['status'] = 'Optimal';
    if (temperature === null) {
      tScore = 100;
      tStatus = 'Not Measured';
    } else if (temperature < tIdeal.min) {
      const diff = tIdeal.min - temperature;
      tScore = Math.max(0, 100 - diff * 6.0);
      tStatus = diff > 6 ? 'Critical' : 'Slightly Low';
    } else if (temperature > tIdeal.max) {
      const diff = temperature - tIdeal.max;
      tScore = Math.max(0, 100 - diff * 7.0);
      tStatus = diff > 6 ? 'Critical' : 'Slightly High';
    } else if (temperature < tIdeal.optimalMin || temperature > tIdeal.optimalMax) {
      tScore = 88;
      tStatus = temperature < tIdeal.optimalMin ? 'Slightly Low' : 'Slightly High';
    }

    // 3. pH Subscore (25% weight) — only scores actual/manual pH; uses soil-type overlap softly if unmeasured
    const pIdeal = crop.idealConditions.ph;
    let pScore = 100;
    let pStatus: CropEvaluation['comparison']['ph']['status'] = 'Optimal';
    let soilPhBonus = 0;
    if (ph === null) {
      pScore = 100;
      pStatus = 'Not Measured';
      if (soilType) {
        const overlapsOptimal = soilType.phMax >= pIdeal.optimalMin && soilType.phMin <= pIdeal.optimalMax;
        const overlapsMinMax = soilType.phMax >= pIdeal.min && soilType.phMin <= pIdeal.max;
        soilPhBonus = overlapsOptimal ? 3 : overlapsMinMax ? 0 : -8;
      }
    } else if (ph < pIdeal.min) {
      const diff = pIdeal.min - ph;
      pScore = Math.max(0, 100 - diff * 35);
      pStatus = diff > 0.8 ? 'Unsuitable' : 'Suboptimal';
    } else if (ph > pIdeal.max) {
      const diff = ph - pIdeal.max;
      pScore = Math.max(0, 100 - diff * 35);
      pStatus = diff > 0.8 ? 'Unsuitable' : 'Suboptimal';
    } else if (ph < pIdeal.optimalMin || ph > pIdeal.optimalMax) {
      pScore = 88;
      pStatus = 'Suboptimal';
    }

    // 4. Air Humidity Subscore (10% weight) — uses Weather API air humidity when available
    const hIdeal = crop.idealConditions.humidity;
    let hScore = 100;
    let hStatus: CropEvaluation['comparison']['humidity']['status'] = 'Optimal';
    if (humidity === null) {
      hStatus = 'Optimal';
    } else if (humidity < hIdeal.min || humidity > hIdeal.max) {
      hScore = 75;
      hStatus = 'Suboptimal';
    }

    let regionalBonus = 0;
    let regionalAffinityNote = '';
    if (region && region.recommendedCrops.includes(crop.id)) {
      regionalBonus = 6;
      regionalAffinityNote = ` Well-suited to ${region.name}.`;
    }

    const availableWeights = [
      { available: true, weight: 0.35, score: mScore },
      { available: temperature !== null, weight: 0.30, score: tScore },
      { available: ph !== null, weight: 0.25, score: pScore },
      { available: humidity !== null, weight: 0.10, score: hScore },
    ];
    const totalWeight = availableWeights.reduce((sum, item) => sum + (item.available ? item.weight : 0), 0);
    const weightedScore = availableWeights.reduce((sum, item) => sum + (item.available ? item.score * item.weight : 0), 0);
    const compositeScore = Math.round(
      (totalWeight > 0 ? weightedScore / totalWeight : 0) + regionalBonus + soilPhBonus
    );

    const suitability = Math.max(10, Math.min(98, compositeScore));

    let status: CropEvaluation['status'] = 'Moderate Match';
    if (suitability >= 88) status = 'Highly Recommended';
    else if (suitability >= 75) status = 'Suitable';
    else if (suitability >= 55) status = 'Moderate Match';
    else status = 'Not Recommended';

    const soilNote = soilType
      ? ` Selected ${soilType.name} (est. pH ref ${soilType.phMin.toFixed(1)}–${soilType.phMax.toFixed(1)}, ${soilType.drainageProfile.toLowerCase()}).`
      : '';
    const tempText = temperature === null ? 'not measured' : `${temperature}°C`;
    const phText = ph === null ? 'not measured (reference only)' : String(ph);
    const humText = humidity === null ? 'weather unavailable' : `${humidity}%`;

    let reason = '';
    if (suitability >= 88) {
      reason = `Measured soil moisture (${soilMoisture}%), temperature (${tempText}), air humidity (${humText}), and pH (${phText}) align strongly with ${crop.name}.${soilNote}${regionalAffinityNote}`;
    } else if (suitability >= 75) {
      reason = `Suitable for ${crop.name}. Monitor ${tStatus !== 'Optimal' && tStatus !== 'Not Measured' ? 'temperature' : mStatus !== 'Optimal' ? 'soil moisture' : 'soil conditions'}.${soilNote}${regionalAffinityNote}`;
    } else if (suitability >= 55) {
      reason = `Marginally suitable due to ${mStatus !== 'Optimal' ? 'moisture variance' : 'temperature/pH offset'}.${soilNote}${regionalAffinityNote}`;
    } else {
      reason = `Not recommended under current measurements due to ${mStatus !== 'Optimal' ? 'moisture stress' : 'thermal or pH mismatch'}.${soilNote}${regionalAffinityNote}`;
    }

    const recommendation =
      mStatus === 'Optimal' && (pStatus === 'Optimal' || pStatus === 'Not Measured')
        ? `${crop.name} matches current measured moisture (${soilMoisture}%)${temperature !== null ? ` and temperature (${temperature}°C)` : ''}${soilType ? ` in ${soilType.name}` : ''}.`
        : `${crop.name} prefers ${mIdeal.min}–${mIdeal.max}% soil moisture and pH ${pIdeal.min}–${pIdeal.max}. Current measured moisture is ${soilMoisture}%.`;

    return {
      crop,
      suitability,
      status,
      reason,
      comparison: {
        temperature: {
          current: temperature,
          ideal: `${tIdeal.min}–${tIdeal.max}°C`,
          status: tStatus,
          deviation: temperature === null ? 0 : +(temperature - (tIdeal.min + tIdeal.max) / 2).toFixed(1),
        },
        moisture: {
          current: soilMoisture,
          ideal: `${mIdeal.min}–${mIdeal.max}%`,
          status: mStatus,
          deviation: +(soilMoisture - (mIdeal.min + mIdeal.max) / 2).toFixed(1),
        },
        ph: {
          current: ph,
          ideal: `${pIdeal.min}–${pIdeal.max}`,
          status: pStatus,
          deviation: ph === null ? 0 : +(ph - (pIdeal.min + pIdeal.max) / 2).toFixed(2),
        },
        humidity: {
          current: humidity,
          ideal: `${hIdeal.min}–${hIdeal.max}%`,
          status: hStatus,
          deviation: humidity === null ? 0 : +(humidity - (hIdeal.min + hIdeal.max) / 2).toFixed(1),
        },
      },
      recommendation,
    };
  }).sort((a, b) => b.suitability - a.suitability);
}
