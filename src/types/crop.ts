export interface CropConditionRange {
  min: number;
  max: number;
  optimalMin: number;
  optimalMax: number;
  unit: string;
}

export interface CropProfile {
  id: string;
  name: string;
  scientificName: string;
  category: 'Vegetable' | 'Grain' | 'Legume' | 'Cash Crop' | 'Fruit';
  emoji: string;
  description: string;
  idealConditions: {
    temperature: CropConditionRange;
    moisture: CropConditionRange;
    ph: CropConditionRange;
    humidity: CropConditionRange;
  };
  waterRequirement: 'Low' | 'Moderate' | 'High';
  growthPeriodDays: number;
  agronomicTips: string[];
}

export interface CropEvaluation {
  crop: CropProfile;
  suitability: number; // 0 - 100%
  status: 'Highly Recommended' | 'Suitable' | 'Moderate Match' | 'Not Recommended';
  reason: string;
  comparison: {
    temperature: {
      current: number | null;
      ideal: string;
      status: 'Optimal' | 'Slightly Low' | 'Slightly High' | 'Critical' | 'Not Measured';
      deviation: number;
    };
    moisture: {
      current: number;
      ideal: string;
      status: 'Optimal' | 'Slightly Dry' | 'Slightly Wet' | 'Critical';
      deviation: number;
    };
    ph: {
      current: number | null;
      ideal: string;
      status: 'Optimal' | 'Suboptimal' | 'Unsuitable' | 'Not Measured';
      deviation: number;
    };
    humidity: {
      current: number | null;
      ideal: string;
      status: 'Optimal' | 'Suboptimal';
      deviation: number;
    };
  };
  recommendation: string;
}
