export interface IrrigationAnalysis {
  currentMoisture: number;
  targetRange: { min: number; max: number };
  status: 'Urgent Irrigation' | 'Irrigation Recommended' | 'No Irrigation Required' | 'Waterlogged Alert';
  recommendation: string;
  nextIrrigationEstimate: string; // e.g. "Estimated in 18 hours"
  estimatedWaterNeededLiters: number; // calculated per standard 100 sqm plot
  soilType: string;
  evapotranspirationRate: string; // mm/day
  depletionRatePerHour: number; // % / hr
}
