import React, { useState } from 'react';
import { 
  Droplets, 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  Zap, 
  ShieldAlert, 
  Calculator, 
  RotateCw,
  Waves,
  CalendarCheck
} from 'lucide-react';
import { useSensor } from '../../context/SensorContext';
import { Badge } from '../common/Badge';

export const IrrigationPlanner: React.FC = () => {
  const { currentReading, irrigationAnalysis, updateManualReading } = useSensor();
  const [plotAreaSqm, setPlotAreaSqm] = useState<number>(100);

  const {
    currentMoisture,
    targetRange,
    status,
    recommendation,
    nextIrrigationEstimate,
    depletionRatePerHour,
    evapotranspirationRate,
    soilType,
  } = irrigationAnalysis;

  // Scaled water volume based on user plot area
  const scaledWaterLiters = Math.round(
    Math.max(0, (targetRange.min - currentMoisture)) * (plotAreaSqm * 0.15)
  );

  const isCritical = currentMoisture < 35;
  const isModerate = currentMoisture >= 35 && currentMoisture < 55;
  const isOptimal = currentMoisture >= 55 && currentMoisture <= 75;
  const isWaterlogged = currentMoisture > 80;

  return (
    <div className="space-y-6">
      
      {/* Top Status & Core Recommendation Banner */}
      <div className={`p-6 rounded-2xl border transition-all ${
        isCritical
          ? 'bg-rose-50/80 border-rose-200 text-rose-950'
          : isModerate
          ? 'bg-amber-50/80 border-amber-200 text-amber-950'
          : isWaterlogged
          ? 'bg-indigo-50/80 border-indigo-200 text-indigo-950'
          : 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
      }`}>
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className={`p-3 rounded-2xl text-white shadow-xs shrink-0 ${
              isCritical ? 'bg-rose-600' : isModerate ? 'bg-amber-600' : isWaterlogged ? 'bg-indigo-600' : 'bg-emerald-600'
            }`}>
              {isCritical || isWaterlogged ? (
                <ShieldAlert className="w-6 h-6" />
              ) : isModerate ? (
                <AlertTriangle className="w-6 h-6" />
              ) : (
                <CheckCircle2 className="w-6 h-6" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Current Soil Moisture: <strong className="font-mono text-slate-800">{currentMoisture}%</strong>
                </span>
                <span className="text-slate-300">•</span>
                <span className="text-xs text-slate-500">
                  Target Range: <strong className="font-mono text-slate-800">{targetRange.min}–{targetRange.max}%</strong>
                </span>
              </div>
              <h3 className="text-xl font-black tracking-tight mt-1">
                {status}
              </h3>
              <p className="text-sm font-medium mt-1 leading-relaxed opacity-90 max-w-2xl">
                {recommendation}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-start md:items-end gap-1 bg-white/70 backdrop-blur-xs p-3.5 rounded-xl border border-white/60 shrink-0">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Next Irrigation Recommendation
            </span>
            <div className="flex items-center gap-1.5 text-sm font-extrabold text-slate-800 font-mono">
              <Clock className="w-4 h-4 text-emerald-600" />
              <span>{nextIrrigationEstimate}</span>
            </div>
            <span className="text-[10px] text-slate-400 italic">
              * Modeled estimate based on sensor depletion rate
            </span>
          </div>
        </div>
      </div>

      {/* Grid of Key Hydrothermal Factors */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs">
          <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold mb-1">
            <Waves className="w-4 h-4 text-emerald-500" />
            <span>Depletion Speed</span>
          </div>
          <div className="text-xl font-extrabold text-slate-800 font-mono">
            ~{depletionRatePerHour}% / hr
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">
            Evapotranspiration: {evapotranspirationRate}
          </span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs">
          <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold mb-1">
            <Droplets className="w-4 h-4 text-sky-500" />
            <span>Required Water</span>
          </div>
          <div className="text-xl font-extrabold text-slate-800 font-mono">
            {scaledWaterLiters > 0 ? `${scaledWaterLiters} Liters` : '0 Liters'}
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">
            For {plotAreaSqm} m² target plot
          </span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs">
          <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold mb-1">
            <CalendarCheck className="w-4 h-4 text-indigo-500" />
            <span>Optimal Window</span>
          </div>
          <div className="text-xl font-extrabold text-slate-800">
            {currentMoisture < 50 ? 'Early Morning (06:00)' : 'Dusk (18:30)'}
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">
            Minimizes thermal vaporization losses
          </span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs">
          <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold mb-1">
            <Zap className="w-4 h-4 text-amber-500" />
            <span>Irrigation Mode</span>
          </div>
          <div className="text-xl font-extrabold text-slate-800">
            Drip Irrigation
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">
            92% water efficiency index
          </span>
        </div>
      </div>

      {/* Interactive Water Volume Calculator */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-base font-bold text-slate-900">Interactive Irrigation Volume Estimator</h4>
              <p className="text-xs text-slate-500">Adjust your field dimensions to calculate volumetric water application</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-600">Simulate Soil Moisture:</span>
            <input
              type="range"
              min="15"
              max="95"
              value={currentMoisture}
              onChange={(e) => updateManualReading({ soilMoisture: Number(e.target.value) })}
              className="w-32 sm:w-44 accent-emerald-600 cursor-pointer"
            />
            <span className="text-xs font-mono font-bold text-emerald-700 w-10">{currentMoisture}%</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-5">
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              Field / Plot Area (m²)
            </label>
            <input
              type="number"
              min="10"
              max="10000"
              step="25"
              value={plotAreaSqm}
              onChange={(e) => setPlotAreaSqm(Math.max(10, Number(e.target.value)))}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-800 focus:outline-emerald-500"
            />
            <p className="text-[11px] text-slate-400 mt-1">100 m² ≈ 0.025 acres / standard college garden plot</p>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              Soil Type Classification
            </label>
            <div className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700">
              {soilType}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Calibrated for dielectric capacitance probe</p>
          </div>

          <div className="bg-emerald-50/60 p-4 rounded-xl border border-emerald-200/80 flex flex-col justify-center">
            <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider">
              Recommended Application Volume
            </span>
            <div className="text-2xl font-black text-emerald-950 font-mono mt-0.5">
              {scaledWaterLiters > 0 ? `${scaledWaterLiters.toLocaleString()} Liters` : '0 Liters (Optimal)'}
            </div>
            <span className="text-[11px] text-emerald-700 mt-0.5">
              {scaledWaterLiters > 0 ? `Targeting ${targetRange.min}% root zone saturation` : 'Field capacity currently balanced'}
            </span>
          </div>
        </div>
      </div>

    </div>
  );
};
