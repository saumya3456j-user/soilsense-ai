export type SoilTypeId =
  | 'sandy'
  | 'clay'
  | 'silt'
  | 'loamy'
  | 'peaty'
  | 'chalky'
  | 'red'
  | 'black';

export interface SoilTypeProfile {
  id: SoilTypeId;
  name: string;
  phMin: number;
  phMax: number;
  typicalReaction: 'Acidic' | 'Acidic to Neutral' | 'Neutral' | 'Alkaline';
  drainageProfile: 'Fast-Draining' | 'Slow-Draining' | 'Moderate' | 'Balanced' | 'High Retention' | 'Free-Draining';
  waterRetentionFactor: number;
  characteristics: string;
  phExplanation: string;
  agronomicGuidance: string;
  referenceNote: string;
}

export const SOIL_TYPES_DATABASE: SoilTypeProfile[] = [
  {
    id: 'sandy',
    name: 'Sandy Soil',
    phMin: 5.5,
    phMax: 7.0,
    typicalReaction: 'Acidic to Neutral',
    drainageProfile: 'Fast-Draining',
    waterRetentionFactor: 0.7,
    characteristics:
      'Coarse mineral particles with large pore spaces, rapid drainage, fast warming, and lower cation exchange capacity (CEC).',
    phExplanation:
      'Low clay and organic buffering allows rainfall leaching of calcium/magnesium to shift sandy soil toward mildly acidic values (5.5–7.0), though calcareous coastal sands can be higher.',
    agronomicGuidance:
      'Use smaller, more frequent irrigation cycles and split fertilizer applications with compost to reduce nutrient leaching.',
    referenceNote: 'Illustrative range aligned with USDA NRCS & RHS soil texture guidance.',
  },
  {
    id: 'clay',
    name: 'Clay Soil',
    phMin: 5.5,
    phMax: 7.5,
    typicalReaction: 'Acidic to Neutral',
    drainageProfile: 'Slow-Draining',
    waterRetentionFactor: 1.35,
    characteristics:
      'Very fine mineral particles, high water-holding capacity, high nutrient buffering (CEC), and risk of compaction or waterlogging when over-irrigated.',
    phExplanation:
      'Strong buffering capacity stabilizes pH across 5.5–7.5; changing clay soil pH requires higher amendment rates than sandy soil.',
    agronomicGuidance:
      'Avoid over-watering to protect root oxygen; incorporate organic compost/gypsum where needed to improve soil structure and drainage.',
    referenceNote: 'Illustrative range aligned with USDA NRCS & FAO soil management references.',
  },
  {
    id: 'silt',
    name: 'Silt Soil',
    phMin: 6.0,
    phMax: 7.0,
    typicalReaction: 'Neutral',
    drainageProfile: 'Moderate',
    waterRetentionFactor: 1.1,
    characteristics:
      'Smooth, fertile medium-textured particles that retain moisture well while remaining easier to work than heavy clay.',
    phExplanation:
      'Alluvial and wind-deposited silts commonly sit in the 6.0–7.0 range, supporting broad macronutrient solubility.',
    agronomicGuidance:
      'Maintain surface mulch or cover crops to prevent crusting and erosion after heavy rain or irrigation.',
    referenceNote: 'Illustrative range aligned with USDA NRCS & FAO soil texture standards.',
  },
  {
    id: 'loamy',
    name: 'Loamy Soil',
    phMin: 5.5,
    phMax: 7.0,
    typicalReaction: 'Acidic to Neutral',
    drainageProfile: 'Balanced',
    waterRetentionFactor: 1.0,
    characteristics:
      'Balanced mixture of sand, silt, and clay providing optimal aeration, root penetration, moisture retention, and nutrient holding.',
    phExplanation:
      'Agricultural loams typically range between 5.5 and 7.0 depending on parent rock and organic matter, supporting most staple and vegetable crops.',
    agronomicGuidance:
      'Maintain organic matter with seasonal compost and monitor moisture within 55–75% for sustained crop performance.',
    referenceNote: 'Illustrative range aligned with USDA NRCS & University Extension guides.',
  },
  {
    id: 'peaty',
    name: 'Peaty Soil',
    phMin: 3.0,
    phMax: 5.5,
    typicalReaction: 'Acidic',
    drainageProfile: 'High Retention',
    waterRetentionFactor: 1.4,
    characteristics:
      'Rich in partially decomposed organic matter, dark, spongy, and capable of holding large amounts of water.',
    phExplanation:
      'High humic and organic acid accumulation naturally places peaty soils in the acidic 3.0–5.5 band, which can limit phosphorus and calcium availability for non-acid-loving crops.',
    agronomicGuidance:
      'Ensure drainage channels prevent waterlogging and verify pH via soil testing before applying agricultural lime for pH-sensitive crops.',
    referenceNote: 'Illustrative range aligned with FAO Histosols & RHS soil references.',
  },
  {
    id: 'chalky',
    name: 'Chalky Soil',
    phMin: 7.1,
    phMax: 8.5,
    typicalReaction: 'Alkaline',
    drainageProfile: 'Free-Draining',
    waterRetentionFactor: 0.8,
    characteristics:
      'Stony, free-draining soil rich in calcium carbonate (lime/chalk) that warms quickly in spring and dries rapidly in hot weather.',
    phExplanation:
      'Abundant calcium carbonate buffers soil into the alkaline 7.1–8.5 band, which can reduce iron, manganese, and phosphorus availability.',
    agronomicGuidance:
      'Incorporate acidic organic compost/mulch and select alkaline-tolerant crops or chelated micronutrients if leaf chlorosis appears.',
    referenceNote: 'Illustrative range aligned with RHS & Oregon State University alkaline soil management.',
  },
  {
    id: 'red',
    name: 'Red Soil',
    phMin: 5.5,
    phMax: 7.0,
    typicalReaction: 'Acidic to Neutral',
    drainageProfile: 'Moderate',
    waterRetentionFactor: 0.9,
    characteristics:
      'Porous, friable iron-rich sandy-to-loamy soil (Alfisol) low in nitrogen, phosphorus, and humus with moderate-to-fast drainage.',
    phExplanation:
      'Weathering of crystalline rocks and leaching of base cations commonly keep red soils mildly acidic to neutral (5.5–7.0), with low natural buffering.',
    agronomicGuidance:
      'Enrich with farmyard manure/compost and apply balanced NPK fertilization alongside steady drip irrigation.',
    referenceNote: 'Illustrative range aligned with ICAR / NBSS&LUP red soil references.',
  },
  {
    id: 'black',
    name: 'Black Soil (Regur)',
    phMin: 7.2,
    phMax: 8.5,
    typicalReaction: 'Alkaline',
    drainageProfile: 'Slow-Draining',
    waterRetentionFactor: 1.35,
    characteristics:
      'Clay-rich Vertisol (black cotton soil) with high calcium/magnesium carbonate, deep moisture retention, swelling when wet, and cracking when dry.',
    phExplanation:
      'High base saturation and free calcium carbonate typically place black soils in the slightly-to-moderately alkaline 7.2–8.5 band.',
    agronomicGuidance:
      'Prevent surface waterlogging during heavy rains and supplement organic compost or micronutrients (Zn, Fe) if alkaline lock-up appears.',
    referenceNote: 'Illustrative range aligned with ICAR / NBSS&LUP Vertisol soil references.',
  },
];

export function getSoilTypeById(id: string | null | undefined): SoilTypeProfile | null {
  if (!id) return null;
  return SOIL_TYPES_DATABASE.find((soil) => soil.id === id) ?? null;
}

export const PH_REFERENCE_DISCLAIMER =
  'Estimated Soil pH Reference: Broad illustrative range for this soil type, not a guaranteed value for every sample. Actual soil pH requires laboratory soil testing or a calibrated pH meter.';
