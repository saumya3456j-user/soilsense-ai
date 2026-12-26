import { CROPS_DATABASE } from '../data/cropsDatabase';
import { SoilTypeProfile } from '../data/soilTypesDatabase';
import { CropProfile } from '../types/crop';
import { PhSourceMode } from '../types/sensor';

export const GENERAL_PH_RANGE = { min: 6.0, max: 7.5 };
export const GENERAL_PH_REFERENCE = 6.5;
export const NEUTRAL_PH = 7.0;

export type PhClassification =
  | 'Extremely acidic'
  | 'Strongly acidic'
  | 'Moderately to slightly acidic'
  | 'Neutral range'
  | 'Alkaline'
  | 'Strongly alkaline';

export type PhReaction = 'Acidic' | 'Neutral' | 'Alkaline';

export interface NutrientAvailabilityItem {
  nutrient: string;
  status: 'Optimal' | 'Moderate' | 'Reduced' | 'Locked Up' | 'Toxicity Risk';
  summary: string;
  tone: 'emerald' | 'amber' | 'rose' | 'sky';
}

export interface CropPhMatch {
  crop: CropProfile;
  fit: 'Optimal' | 'Tolerable' | 'Unsuitable';
  idealRange: string;
}

export interface SoilPhAnalysis {
  ph: number;
  phSource: PhSourceMode;
  isMeasured: boolean;
  hasActualValue: boolean;
  referenceRange: { min: number; max: number; label: string } | null;
  soilTypeName: string | null;
  classification: PhClassification;
  classificationTone: 'rose' | 'amber' | 'emerald' | 'sky' | 'purple';
  reaction: PhReaction;
  inGeneralRecommendedRange: boolean;
  healthExplanation: string;
  nutrients: NutrientAvailabilityItem[];
  suitableCrops: CropPhMatch[];
  cropCompatibility: {
    cropName: string;
    cropIdealRange: string;
    cropOptimalRange: string;
    status: 'Optimal' | 'Acceptable' | 'Too Acidic' | 'Too Alkaline';
    explanation: string;
  } | null;
  improvements: { title: string; detail: string; priority: 'high' | 'medium' | 'low' }[];
}

export function classifySoilPh(ph: number): {
  classification: PhClassification;
  tone: SoilPhAnalysis['classificationTone'];
} {
  if (ph < 4.5) return { classification: 'Extremely acidic', tone: 'rose' };
  if (ph < 5.5) return { classification: 'Strongly acidic', tone: 'rose' };
  if (ph < 6.5) return { classification: 'Moderately to slightly acidic', tone: 'amber' };
  if (ph <= 7.5) return { classification: 'Neutral range', tone: 'emerald' };
  if (ph <= 8.5) return { classification: 'Alkaline', tone: 'purple' };
  return { classification: 'Strongly alkaline', tone: 'rose' };
}

export function getPhReaction(ph: number): PhReaction {
  if (Math.abs(ph - NEUTRAL_PH) < 0.05) return 'Neutral';
  return ph < NEUTRAL_PH ? 'Acidic' : 'Alkaline';
}

export function analyzeNutrientAvailability(ph: number): NutrientAvailabilityItem[] {
  return [
    {
      nutrient: 'Nitrogen (N)',
      status: ph >= 6.0 && ph <= 8.0 ? 'Optimal' : ph < 5.5 ? 'Reduced' : 'Moderate',
      summary:
        ph >= 6.0 && ph <= 8.0
          ? 'Nitrifying bacteria are active; nitrogen mineralization is well supported.'
          : ph < 5.5
          ? 'Microbial nitrification slows sharply in strongly acidic soil, limiting plant-available nitrate.'
          : 'High alkalinity increases ammonia volatilization risk on surface-applied urea.',
      tone: ph >= 6.0 && ph <= 8.0 ? 'emerald' : ph < 5.5 ? 'rose' : 'amber',
    },
    {
      nutrient: 'Phosphorus (P)',
      status: ph >= 6.0 && ph <= 7.5 ? 'Optimal' : 'Locked Up',
      summary:
        ph >= 6.0 && ph <= 7.5
          ? 'Peak orthophosphate solubility for root uptake.'
          : ph < 6.0
          ? 'Phosphorus precipitates with iron and aluminum oxides into insoluble compounds.'
          : 'Phosphorus precipitates with calcium carbonate, reducing root-zone availability.',
      tone: ph >= 6.0 && ph <= 7.5 ? 'emerald' : 'rose',
    },
    {
      nutrient: 'Potassium (K), Calcium (Ca) & Magnesium (Mg)',
      status: ph >= 6.0 && ph <= 8.2 ? 'Optimal' : ph < 5.5 ? 'Reduced' : 'Moderate',
      summary:
        ph >= 6.0 && ph <= 8.2
          ? 'Base cations remain well-balanced on soil exchange sites.'
          : ph < 5.5
          ? 'Hydrogen and aluminum ions displace Ca and Mg, causing leaching and deficiency.'
          : 'Excess calcium in alkaline soil can compete with potassium and magnesium uptake.',
      tone: ph >= 6.0 && ph <= 8.2 ? 'emerald' : ph < 5.5 ? 'rose' : 'amber',
    },
    {
      nutrient: 'Micronutrients (Fe, Mn, Zn, B)',
      status: ph < 5.0 ? 'Toxicity Risk' : ph <= 7.2 ? 'Optimal' : 'Locked Up',
      summary:
        ph < 5.0
          ? 'Excessive solubility of aluminum (Al) and manganese (Mn) can cause root toxicity.'
          : ph <= 7.2
          ? 'Iron, manganese, zinc, and boron stay adequately soluble for healthy leaf chlorophyll.'
          : 'High pH precipitates iron, zinc, and manganese, often causing interveinal chlorosis.',
      tone: ph < 5.0 ? 'rose' : ph <= 7.2 ? 'emerald' : 'amber',
    },
  ];
}

export function getSuitableCropsForPh(ph: number): CropPhMatch[] {
  return CROPS_DATABASE.map((crop) => {
    const { min, max, optimalMin, optimalMax } = crop.idealConditions.ph;
    let fit: CropPhMatch['fit'] = 'Unsuitable';
    if (ph >= optimalMin && ph <= optimalMax) {
      fit = 'Optimal';
    } else if (ph >= min && ph <= max) {
      fit = 'Tolerable';
    }
    return {
      crop,
      fit,
      idealRange: `${min.toFixed(1)}–${max.toFixed(1)}`,
    };
  }).sort((a, b) => {
    const rank = { Optimal: 0, Tolerable: 1, Unsuitable: 2 };
    return rank[a.fit] - rank[b.fit];
  });
}

export function buildSoilPhAnalysis(
  phInput: number | null | undefined,
  phSource: PhSourceMode,
  selectedCrop?: CropProfile,
  selectedSoilType?: SoilTypeProfile | null
): SoilPhAnalysis {
  const hasActualValue = phInput !== null && phInput !== undefined && Number.isFinite(phInput);
  const referenceRange = selectedSoilType
    ? {
        min: selectedSoilType.phMin,
        max: selectedSoilType.phMax,
        label: `${selectedSoilType.phMin.toFixed(1)}–${selectedSoilType.phMax.toFixed(1)}`,
      }
    : null;

  // Use midpoint ONLY for scale indicator when no manual/measured pH exists; never claim it is measured
  const safePh = hasActualValue
    ? Math.max(0, Math.min(14, Number(Number(phInput).toFixed(2))))
    : referenceRange
    ? Number(((referenceRange.min + referenceRange.max) / 2).toFixed(2))
    : GENERAL_PH_REFERENCE;

  const isMeasured = phSource === 'esp32';
  const { classification, tone } = classifySoilPh(safePh);
  const reaction = getPhReaction(safePh);
  const inGeneralRecommendedRange =
    safePh >= GENERAL_PH_RANGE.min && safePh <= GENERAL_PH_RANGE.max;

  const nutrients = analyzeNutrientAvailability(safePh);
  const suitableCrops = getSuitableCropsForPh(safePh);

  let healthExplanation = '';
  if (!hasActualValue && selectedSoilType && referenceRange) {
    healthExplanation = `${selectedSoilType.name} typically falls within an estimated reference range of ${referenceRange.label} (${selectedSoilType.typicalReaction}). ${selectedSoilType.phExplanation} Perform a lab test or use a calibrated pH meter to confirm your field's exact pH.`;
  } else if (!hasActualValue) {
    healthExplanation = `No soil type is selected and no physical/manual soil pH is entered. Showing the general agricultural reference (${GENERAL_PH_RANGE.min.toFixed(1)}–${GENERAL_PH_RANGE.max.toFixed(1)}). Select a soil type or enter a manual test pH for tailored chemistry guidance.`;
  } else if (safePh < 5.5) {
    healthExplanation = `At pH ${safePh.toFixed(2)} (${classification.toLowerCase()}), phosphorus binds with iron/aluminum while beneficial bacteria and base cations (Ca, Mg) decline. Sensitive crops risk root stunting.`;
  } else if (safePh < 6.0) {
    healthExplanation = `At pH ${safePh.toFixed(2)} (${classification.toLowerCase()}), acid-tolerant crops like Potato and Rice perform well, though phosphorus solubility begins tapering for alkaline-preferring crops.`;
  } else if (safePh <= 7.5) {
    healthExplanation = `At pH ${safePh.toFixed(2)} (${classification.toLowerCase()}), soil sits inside the general agricultural suitability band (${GENERAL_PH_RANGE.min.toFixed(1)}–${GENERAL_PH_RANGE.max.toFixed(1)}), maximizing N-P-K availability and microbial activity.`;
  } else if (safePh <= 8.5) {
    healthExplanation = `At pH ${safePh.toFixed(2)} (${classification.toLowerCase()}), phosphorus and micronutrients (Fe, Mn, Zn) become less soluble, risking iron chlorosis in sensitive crops.`;
  } else {
    healthExplanation = `At pH ${safePh.toFixed(2)} (${classification.toLowerCase()}), severe nutrient lock-up and possible sodium/salt stress limit growth for most field crops without soil acidification.`;
  }

  let cropCompatibility: SoilPhAnalysis['cropCompatibility'] = null;
  if (selectedCrop) {
    const { min, max, optimalMin, optimalMax } = selectedCrop.idealConditions.ph;
    let status: NonNullable<SoilPhAnalysis['cropCompatibility']>['status'] = 'Acceptable';
    let explanation = '';

    if (!hasActualValue && referenceRange) {
      const overlapsOptimal = referenceRange.max >= optimalMin && referenceRange.min <= optimalMax;
      const overlapsTolerable = referenceRange.max >= min && referenceRange.min <= max;
      if (overlapsOptimal) {
        status = 'Optimal';
        explanation = `${selectedSoilType?.name}'s estimated reference (${referenceRange.label}) overlaps ${selectedCrop.name}'s optimal pH (${optimalMin.toFixed(1)}–${optimalMax.toFixed(1)}). Verify with a soil test.`;
      } else if (overlapsTolerable) {
        status = 'Acceptable';
        explanation = `${selectedSoilType?.name}'s estimated reference (${referenceRange.label}) partially overlaps ${selectedCrop.name}'s tolerable range (${min.toFixed(1)}–${max.toFixed(1)}).`;
      } else if (referenceRange.max < min) {
        status = 'Too Acidic';
        explanation = `${selectedSoilType?.name} (${referenceRange.label}) tends to be more acidic than ${selectedCrop.name}'s minimum (${min.toFixed(1)}).`;
      } else {
        status = 'Too Alkaline';
        explanation = `${selectedSoilType?.name} (${referenceRange.label}) tends to be more alkaline than ${selectedCrop.name}'s maximum (${max.toFixed(1)}).`;
      }
    } else if (safePh >= optimalMin && safePh <= optimalMax) {
      status = 'Optimal';
      explanation = `pH ${safePh.toFixed(2)} sits directly inside ${selectedCrop.name}'s optimal target (${optimalMin.toFixed(1)}–${optimalMax.toFixed(1)}).`;
    } else if (safePh >= min && safePh <= max) {
      status = 'Acceptable';
      explanation = `pH ${safePh.toFixed(2)} is within ${selectedCrop.name}'s tolerable window (${min.toFixed(1)}–${max.toFixed(1)}), though nudging toward ${optimalMin.toFixed(1)}–${optimalMax.toFixed(1)} improves yield.`;
    } else if (safePh < min) {
      status = 'Too Acidic';
      explanation = `pH ${safePh.toFixed(2)} is below ${selectedCrop.name}'s minimum (${min.toFixed(1)}), reducing phosphorus/calcium uptake for this crop.`;
    } else {
      status = 'Too Alkaline';
      explanation = `pH ${safePh.toFixed(2)} exceeds ${selectedCrop.name}'s upper tolerance (${max.toFixed(1)}), increasing micronutrient deficiency risk.`;
    }

    cropCompatibility = {
      cropName: selectedCrop.name,
      cropIdealRange: `${min.toFixed(1)}–${max.toFixed(1)}`,
      cropOptimalRange: `${optimalMin.toFixed(1)}–${optimalMax.toFixed(1)}`,
      status,
      explanation,
    };
  }

  const improvements: SoilPhAnalysis['improvements'] = [];
  const targetLow = selectedCrop ? selectedCrop.idealConditions.ph.optimalMin : GENERAL_PH_RANGE.min;
  const targetHigh = selectedCrop ? selectedCrop.idealConditions.ph.optimalMax : GENERAL_PH_RANGE.max;

  if (safePh < targetLow) {
    improvements.push({
      title: 'Consider Agricultural Lime (After Soil Test)',
      detail: `${hasActualValue ? `Measured/manual pH (${safePh.toFixed(2)})` : `${selectedSoilType?.name || 'Reference'} range`} is more acidic than the ${targetLow.toFixed(1)}–${targetHigh.toFixed(1)} target. Confirm with a lab soil test before applying limestone.`,
      priority: safePh < 5.5 ? 'high' : 'medium',
    });
  } else if (safePh > targetHigh) {
    improvements.push({
      title: 'Consider Elemental Sulfur / Acidifying Compost (After Soil Test)',
      detail: `${hasActualValue ? `Measured/manual pH (${safePh.toFixed(2)})` : `${selectedSoilType?.name || 'Reference'} range`} is above ${targetLow.toFixed(1)}–${targetHigh.toFixed(1)}. Confirm with a lab test before applying sulfur or chelated iron.`,
      priority: safePh > 8.2 ? 'high' : 'medium',
    });
  } else {
    improvements.push({
      title: 'Maintain Organic Matter Buffering',
      detail: `Target pH (${targetLow.toFixed(1)}–${targetHigh.toFixed(1)}) aligns well. Incorporate aged compost and re-test soil every 6–12 months.`,
      priority: 'low',
    });
  }

  if (phSource === 'reference') {
    improvements.push({
      title: 'Laboratory Test or Calibrated pH Meter Recommended',
      detail: 'ESP32 physical pH sensor is currently unavailable. Reference ranges are illustrative only — enter your lab soil test value to override the reference.',
      priority: 'low',
    });
  }

  return {
    ph: safePh,
    phSource,
    isMeasured,
    hasActualValue,
    referenceRange,
    soilTypeName: selectedSoilType?.name ?? null,
    classification,
    classificationTone: tone,
    reaction,
    inGeneralRecommendedRange,
    healthExplanation,
    nutrients,
    suitableCrops,
    cropCompatibility,
    improvements,
  };
}
