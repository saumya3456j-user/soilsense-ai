export interface AgroRegion {
  id: string;
  name: string;
  subname: string;
  climateZone: string;
  predominantSoil: string;
  soilCharacteristics: string;
  statesOrCountries: string;
  recommendedCrops: string[];
  rainfallPattern: string;
  averageTempRange: string;
  moistureHoldingFactor: number; // multiplier for irrigation drainage
}

export const AGRO_REGIONS: AgroRegion[] = [
  {
    id: 'indo-gangetic',
    name: 'Indo-Gangetic Plains',
    subname: 'Northern Alluvial Belt',
    climateZone: 'Subtropical Semi-Arid to Humid',
    predominantSoil: 'Alluvial Loam (Khadar & Bhangar)',
    soilCharacteristics: 'Deep, rich in potash and humus, balanced drainage, neutral to slightly alkaline pH (6.5 - 7.5)',
    statesOrCountries: 'Punjab, Haryana, Uttar Pradesh, Bihar, West Bengal',
    recommendedCrops: ['wheat', 'rice', 'maize', 'potato', 'sugarcane'],
    rainfallPattern: 'Moderate (600 - 1000 mm/year)',
    averageTempRange: '10°C - 35°C',
    moistureHoldingFactor: 1.0,
  },
  {
    id: 'deccan-plateau',
    name: 'Deccan Plateau & Central Basin',
    subname: 'Black Cotton Soil Belt',
    climateZone: 'Tropical Semi-Arid',
    predominantSoil: 'Black Soil (Regur / Vertisol)',
    soilCharacteristics: 'High clay content, extraordinary moisture retention, shrinks/cracks when dry, swell when wet, neutral to alkaline (pH 7.2 - 8.2)',
    statesOrCountries: 'Maharashtra, Madhya Pradesh, Gujarat, Northern Karnataka',
    recommendedCrops: ['cotton', 'soybean', 'maize', 'wheat'],
    rainfallPattern: 'Low to Medium (500 - 800 mm/year)',
    averageTempRange: '18°C - 38°C',
    moistureHoldingFactor: 1.35, // holds water longer
  },
  {
    id: 'western-arid',
    name: 'Western Arid Zone',
    subname: 'Thar & Semi-Desert Region',
    climateZone: 'Arid / High Thermal Stress',
    predominantSoil: 'Sandy Desert Soil (Aridisol)',
    soilCharacteristics: 'Coarse sand, very low organic matter, highly porous, fast water percolation, alkaline (pH 7.5 - 8.5)',
    statesOrCountries: 'Western Rajasthan, Kutch (Gujarat), Southern Haryana',
    recommendedCrops: ['cotton', 'maize'],
    rainfallPattern: 'Very Low (< 400 mm/year)',
    averageTempRange: '15°C - 44°C',
    moistureHoldingFactor: 0.65, // dries out very fast
  },
  {
    id: 'coastal-deltaic',
    name: 'Coastal & Deltaic Zone',
    subname: 'High Humidity Coastal Plain',
    climateZone: 'Humid Tropical Maritime',
    predominantSoil: 'Coastal Alluvium & Coastal Sand / Silty Loam',
    soilCharacteristics: 'Moderate to high salinity, coastal alluvium, high groundwater table, pH 6.0 - 7.2',
    statesOrCountries: 'Kerala, Coastal Tamil Nadu, Andhra Pradesh, Odisha, Konkan',
    recommendedCrops: ['rice', 'tomato', 'potato'],
    rainfallPattern: 'High to Very High (1200 - 3000 mm/year)',
    averageTempRange: '22°C - 34°C',
    moistureHoldingFactor: 1.15,
  },
  {
    id: 'southern-peninsular',
    name: 'Southern Peninsular Zone',
    subname: 'Red & Lateritic Soil Belt',
    climateZone: 'Tropical Wet & Dry',
    predominantSoil: 'Red Sandy Loam (Alfisols) & Laterite',
    soilCharacteristics: 'Rich in iron oxides, porous, low nitrogen and phosphorus, slightly acidic to neutral (pH 5.8 - 6.8)',
    statesOrCountries: 'Karnataka, Tamil Nadu, Telangana, Andhra Pradesh, Kerala',
    recommendedCrops: ['tomato', 'carrot', 'maize', 'soybean', 'potato'],
    rainfallPattern: 'Moderate (700 - 1100 mm/year)',
    averageTempRange: '20°C - 36°C',
    moistureHoldingFactor: 0.9,
  },
  {
    id: 'hilly-temperate',
    name: 'Hilly & Himalayan Temperate Zone',
    subname: 'Cool Highlands Belt',
    climateZone: 'Temperate / Montane',
    predominantSoil: 'Mountain Forest Loam / Podzolic',
    soilCharacteristics: 'Rich in raw humus and organic matter, moderately acidic (pH 5.2 - 6.2), well-drained slope soils',
    statesOrCountries: 'Himachal Pradesh, Uttarakhand, Kashmir, Nilgiri Hills, Sikkim',
    recommendedCrops: ['potato', 'carrot', 'tomato', 'wheat'],
    rainfallPattern: 'High / Snowmelt (1000 - 2200 mm/year)',
    averageTempRange: '5°C - 24°C',
    moistureHoldingFactor: 1.1,
  },
];
