import React, { useState } from 'react';
import { useSensor } from '../context/SensorContext';
import { MoistureGauge } from '../components/irrigation/MoistureGauge';
import { IrrigationPlanner } from '../components/irrigation/IrrigationPlanner';
import { 
  Droplets, 
  Clock, 
  Power, 
  PowerOff, 
  CheckCircle2, 
  ShieldAlert, 
  AlertTriangle,
  Waves,
  Sparkles
} from 'lucide-react';
import { Badge } from '../components/common/Badge';

export const IrrigationPage: React.FC = () => {
  const { currentReading, irrigationAnalysis, updateManualReading } = useSensor();
  const [isValveActive, setIsValveActive] = useState<boolean>(false);
  const [simulatingFlow, setSimulatingFlow] = useState<boolean>(false);

  const handleToggleValve = () => {
    const nextState = !isValveActive;
    setIsValveActive(nextState);
    if (nextState) {
      setSimulatingFlow(true);
      // If valve opened, simulate slight moisture increase after a few seconds
      setTimeout(() => {
        updateManualReading({
          soilMoisture: Math.min(92, currentReading.soilMoisture + 8),
        });
        setSimulatingFlow(false);
      }, 2500);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Smart Irrigation Control & Telemetry
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Automated water regulation driven by dielectric soil moisture thresholds
          </p>
        </div>

        {/* Valve Solenoid Control Button */}
        <button
          onClick={handleToggleValve}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all shadow-xs ${
            isValveActive
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white animate-pulse'
              : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200'
          }`}
        >
          {isValveActive ? (
            <>
              <Power className="w-4 h-4 text-white" />
              <span>Solenoid Valve: ACTIVE (Irrigating...)</span>
            </>
          ) : (
            <>
              <PowerOff className="w-4 h-4 text-slate-400" />
              <span>Solenoid Valve: CLOSED</span>
            </>
          )}
        </button>
      </div>

      {/* Main Gauge & Core Stats Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Visual Moisture Gauge Container */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs flex flex-col items-center justify-between">
          <div className="w-full text-center pb-2 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">Current Soil Moisture Gauge</h3>
            <span className="text-xs text-slate-400">Target Range: 60% – 75%</span>
          </div>

          <MoistureGauge moisture={currentReading.soilMoisture} size={250} />

          <div className="w-full grid grid-cols-2 gap-2 text-center text-xs pt-3 border-t border-slate-100 font-medium">
            <div className="p-2 rounded-xl bg-slate-50">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Depletion Rate</span>
              <span className="text-slate-800 font-bold font-mono">~{irrigationAnalysis.depletionRatePerHour}% / hr</span>
            </div>
            <div className="p-2 rounded-xl bg-slate-50">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Evapotranspiration</span>
              <span className="text-slate-800 font-bold font-mono">{irrigationAnalysis.evapotranspirationRate}</span>
            </div>
          </div>
        </div>

        {/* Quick Decision Engine Overview */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Droplets className="w-5 h-5 text-emerald-600" />
                  <h3 className="text-base font-bold text-slate-900">
                    Threshold Decision Logic
                  </h3>
                </div>
                <Badge variant={currentReading.soilMoisture < 35 || currentReading.soilMoisture > 80 ? 'danger' : currentReading.soilMoisture < 55 ? 'warning' : 'success'} dot>
                  {irrigationAnalysis.status}
                </Badge>
              </div>

              {/* Threshold States Explainer */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 text-xs">
                <div className={`p-3 rounded-xl border ${currentReading.soilMoisture < 35 ? 'bg-rose-50 border-rose-300 font-bold' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                  <span className="font-bold block mb-0.5">&lt; 35% : Soil is Dry</span>
                  ⚠ Soil is dry. Urgent irrigation is recommended to protect crops.
                </div>

                <div className={`p-3 rounded-xl border ${currentReading.soilMoisture >= 35 && currentReading.soilMoisture < 55 ? 'bg-amber-50 border-amber-300 font-bold' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                  <span className="font-bold block mb-0.5">35% – 55% : Moderate Moisture</span>
                  Moderate moisture. Consider irrigation soon to prevent stress.
                </div>

                <div className={`p-3 rounded-xl border ${currentReading.soilMoisture >= 55 && currentReading.soilMoisture <= 75 ? 'bg-emerald-50 border-emerald-300 font-bold' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                  <span className="font-bold block mb-0.5">55% – 75% : Optimal Range</span>
                  Optimal moisture. No irrigation required at this time.
                </div>

                <div className={`p-3 rounded-xl border ${currentReading.soilMoisture > 80 ? 'bg-indigo-50 border-indigo-300 font-bold' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                  <span className="font-bold block mb-0.5">&gt; 80% : High / Saturated</span>
                  High moisture detected. Avoid irrigation to prevent waterlogging.
                </div>
              </div>
            </div>

            {/* Next Irrigation Recommendation Card */}
            <div className="mt-6 p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Next Irrigation Recommendation
                  </span>
                  <div className="text-base font-extrabold text-slate-900 font-mono">
                    {irrigationAnalysis.nextIrrigationEstimate}
                  </div>
                </div>
              </div>
              <span className="text-[11px] text-slate-400 italic hidden sm:inline">
                * Based on simulated trend models
              </span>
            </div>
          </div>
        </div>

      </div>

      {/* Volume Calculator and Depletion Planner */}
      <IrrigationPlanner />

    </div>
  );
};
