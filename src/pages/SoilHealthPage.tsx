import React from 'react';
import { useSensor } from '../context/SensorContext';
import { CircularScore } from '../components/common/CircularScore';
import { Badge } from '../components/common/Badge';
import { 
  FlaskConical, 
  Droplets, 
  Thermometer, 
  Wind, 
  ShieldCheck, 
  Sparkles, 
  AlertCircle, 
  CheckCircle2, 
  Sprout,
  Info
} from 'lucide-react';

import { SoilPhPanel } from '../components/dashboard/SoilPhPanel';

export const SoilHealthPage: React.FC = () => {
  const { currentReading, healthScore, effectivePh, phSource } = useSensor();
  const { score, status, moistureGrade, temperatureGrade, phGrade, humidityGrade, summary } = healthScore;
  const activePh = currentReading.ph ?? effectivePh;
  const phLabel = phSource === 'esp32' ? `pH ${activePh.toFixed(2)}` : `pH ${activePh.toFixed(2)} (${phSource === 'manual' ? 'Manual' : 'Ref'})`;

  // Nutrient availability estimations based on current soil pH
  const getNutrientAvailability = (ph: number) => {
    return [
      { name: 'Nitrogen (N)', availability: ph >= 6.0 && ph <= 8.0 ? 'Optimal (95%)' : ph < 5.5 ? 'Suppressed (50%)' : 'Moderate (75%)', color: ph >= 6.0 && ph <= 8.0 ? 'text-emerald-700 bg-emerald-50' : 'text-amber-700 bg-amber-50' },
      { name: 'Phosphorus (P)', availability: ph >= 6.5 && ph <= 7.5 ? 'Optimal (90%)' : ph < 6.0 ? 'Locked Up / Insoluble (40%)' : 'Moderate (65%)', color: ph >= 6.5 && ph <= 7.5 ? 'text-emerald-700 bg-emerald-50' : 'text-rose-700 bg-rose-50' },
      { name: 'Potassium (K)', availability: ph >= 6.0 && ph <= 8.5 ? 'Optimal (95%)' : 'Reduced (60%)', color: ph >= 6.0 && ph <= 8.5 ? 'text-emerald-700 bg-emerald-50' : 'text-amber-700 bg-amber-50' },
      { name: 'Calcium & Magnesium', availability: ph >= 6.5 ? 'Optimal (90%)' : 'Low / Leached (45%)', color: ph >= 6.5 ? 'text-emerald-700 bg-emerald-50' : 'text-rose-700 bg-rose-50' },
      { name: 'Micronutrients (Fe, Mn, Zn)', availability: ph < 6.5 ? 'Highly Soluble' : ph > 7.5 ? 'Deficient / Precipitated' : 'Balanced', color: ph > 7.5 ? 'text-amber-700 bg-amber-50' : 'text-emerald-700 bg-emerald-50' },
    ];
  };

  const nutrientList = getNutrientAvailability(activePh);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Soil Health & Chemistry Diagnostic
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Comprehensive biochemical, moisture retention, and nutrient solubilization index
        </p>
      </div>

      {/* Main Score Hero Card */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/90 shadow-xs relative overflow-hidden">
        <div className="flex flex-col lg:flex-row items-center gap-8 relative z-10">
          
          <div className="flex flex-col items-center shrink-0">
            <CircularScore score={score} size={210} strokeWidth={18} label="Soil Health Index" sublabel="Agronomic Quality" />
            <div className="mt-4">
              <Badge variant={score >= 75 ? 'success' : score >= 55 ? 'warning' : 'danger'} size="md" dot>
                {status} Condition
              </Badge>
            </div>
          </div>

          <div className="flex-1 space-y-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                Synthesis Breakdown
              </span>
              <h3 className="text-2xl font-black text-slate-900 mt-2">
                Agronomic Evaluation: {status} ({score} / 100)
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed mt-2">
                {summary}
              </p>
            </div>

            {/* Factor Bars */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="flex justify-between items-center text-xs font-bold text-slate-700 mb-1">
                  <span className="flex items-center gap-1.5"><Droplets className="w-3.5 h-3.5 text-emerald-600" /> Soil Moisture</span>
                  <span className="font-mono">{currentReading.soilMoisture}% ({moistureGrade})</span>
                </div>
                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${currentReading.soilMoisture}%` }} />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="flex justify-between items-center text-xs font-bold text-slate-700 mb-1">
                  <span className="flex items-center gap-1.5"><FlaskConical className="w-3.5 h-3.5 text-purple-600" /> Soil pH</span>
                  <span className="font-mono">{phLabel} ({phGrade})</span>
                </div>
                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                  <div className="h-full bg-purple-500 rounded-full" style={{ width: `${(activePh / 14) * 100}%` }} />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="flex justify-between items-center text-xs font-bold text-slate-700 mb-1">
                  <span className="flex items-center gap-1.5"><Thermometer className="w-3.5 h-3.5 text-amber-600" /> Temperature</span>
                  <span className="font-mono">{currentReading.temperature !== null ? `${currentReading.temperature}°C` : 'N/A'} ({temperatureGrade})</span>
                </div>
                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                  <div className="h-full bg-amber-500 rounded-full" style={{ width: `${currentReading.temperature !== null ? (currentReading.temperature / 45) * 100 : 0}%` }} />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="flex justify-between items-center text-xs font-bold text-slate-700 mb-1">
                  <span className="flex items-center gap-1.5"><Wind className="w-3.5 h-3.5 text-sky-600" /> Air Humidity</span>
                  <span className="font-mono">{currentReading.humidity !== null ? `${currentReading.humidity}%` : 'N/A'} ({humidityGrade})</span>
                </div>
                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                  <div className="h-full bg-sky-500 rounded-full" style={{ width: `${currentReading.humidity ?? 0}%` }} />
                </div>
              </div>
            </div>

          </div>

        </div>
      </div>

      {/* pH Nutrient Solubilization & Chemistry Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
            <FlaskConical className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 tracking-tight">
              Soil pH & Nutrient Bioavailability Analysis
            </h3>
            <p className="text-xs text-slate-500">
              Correlating active pH ({activePh.toFixed(2)}) with macronutrient and micronutrient availability curves
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          {/* Nutrient Availability Cards */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Nutrient Solubilization</h4>
            {nutrientList.map((n, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 rounded-xl border border-slate-200/70 bg-slate-50/60">
                <span className="text-xs font-bold text-slate-800">{n.name}</span>
                <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-md border ${n.color}`}>
                  {n.availability}
                </span>
              </div>
            ))}
          </div>

          {/* Soil Management & Remediation Tips */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Recommended Soil Amendments</h4>
            
            <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200/70 text-xs text-emerald-900 leading-relaxed">
              <strong className="block font-bold mb-1">🌿 Organic Matter & Compost</strong>
              Regular addition of aged vermicompost or composted mulch enhances cation-exchange capacity (CEC) and buffers pH swings while improving water retention.
            </div>

            {activePh < 6.0 && (
              <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200/70 text-xs text-amber-900 leading-relaxed">
                <strong className="block font-bold mb-1">⚠️ Agricultural Lime Application</strong>
                Soil pH is on the acidic side ({activePh.toFixed(2)}). Consider broadcast application of agricultural limestone (calcium carbonate) to restore neutral pH (6.5).
              </div>
            )}

            {activePh > 7.5 && (
              <div className="p-4 rounded-xl bg-purple-50/60 border border-purple-200/70 text-xs text-purple-900 leading-relaxed">
                <strong className="block font-bold mb-1">⚠️ Elemental Sulfur / Gypsum</strong>
                Alkaline conditions ({activePh.toFixed(2)}) can lock up micronutrients like iron. Applying agricultural gypsum helps lower pH gradually.
              </div>
            )}

            <div className="p-4 rounded-xl bg-sky-50/60 border border-sky-200/70 text-xs text-sky-900 leading-relaxed">
              <strong className="block font-bold mb-1">💧 Aeration & Drainage</strong>
              Loamy soils with adequate pore space optimize capillary water action and encourage aerobic mycorrhizal root symbiosis.
            </div>
          </div>
        </div>
      </div>

      {/* Soil pH Reference & Crop-Specific Scale */}
      <SoilPhPanel />

    </div>
  );
};
