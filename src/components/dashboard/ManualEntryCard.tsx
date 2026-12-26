import React, { useState } from 'react';
import { 
  Sliders, 
  Droplets, 
  Thermometer, 
  Wind, 
  FlaskConical, 
  RotateCcw, 
  Zap, 
  Sparkles,
  ChevronDown,
  ChevronUp,
  Check
} from 'lucide-react';
import { useSensor } from '../../context/SensorContext';

export const ManualEntryCard: React.FC = () => {
  const { currentReading, setManualValues, effectivePh } = useSensor();
  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const displayTemp = currentReading.temperature ?? 25;
  const displayHum = currentReading.humidity ?? 65;
  const displayPh = currentReading.ph ?? effectivePh;

  const presets = [
    { name: '🌱 Optimal Soil', moisture: 64, temp: 24.5, hum: 62, ph: 6.7 },
    { name: '☀️ Low Moisture (Drought)', moisture: 26, temp: 34.0, hum: 36, ph: 7.3 },
    { name: '🌧️ Waterlogged Soil', moisture: 89, temp: 20.0, hum: 92, ph: 6.1 },
    { name: '🧪 Acidic Soil (Lime Needed)', moisture: 58, temp: 22.0, hum: 65, ph: 4.9 },
    { name: '🔥 Heat Stress', moisture: 42, temp: 37.5, hum: 32, ph: 6.9 },
  ];

  return (
    <div className="bg-white rounded-2xl border border-emerald-200 shadow-xs overflow-hidden transition-all">
      {/* Header */}
      <div 
        onClick={() => setIsExpanded(!isExpanded)}
        className="px-5 py-3.5 bg-gradient-to-r from-emerald-50/90 via-teal-50/50 to-white border-b border-emerald-100 flex items-center justify-between cursor-pointer select-none"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-2xs">
            <Sliders className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-extrabold text-slate-900">
                Manual Sensor Entry Panel
              </h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 uppercase tracking-wider">
                Interactive Simulator
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Adjust sliders or test agricultural stress presets without physical hardware
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setManualValues({ soilMoisture: 62, temperature: 25, humidity: 65, ph: 6.7 });
            }}
            className="p-1.5 text-slate-400 hover:text-emerald-700 hover:bg-white rounded-lg transition-colors"
            title="Reset to standard defaults"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        </div>
      </div>

      {/* Collapsible Sliders & Preset Body */}
      {isExpanded && (
        <div className="p-5 space-y-5">
          
          {/* Quick Scenario Preset Pills */}
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
              Quick Test Presets for College Demo / Examination:
            </span>
            <div className="flex flex-wrap gap-2">
              {presets.map((p, idx) => (
                <button
                  key={idx}
                  onClick={() => setManualValues({
                    soilMoisture: p.moisture,
                    temperature: p.temp,
                    humidity: p.hum,
                    ph: p.ph,
                  })}
                  className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 text-xs font-semibold border border-slate-200 hover:border-emerald-300 transition-all active:scale-95 shadow-2xs"
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>

          {/* 4 Interactive Parameter Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
            
            {/* 1. Soil Moisture */}
            <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700 flex items-center gap-1.5">
                  <Droplets className="w-3.5 h-3.5 text-emerald-600" />
                  Soil Moisture
                </span>
                <span className="font-mono font-extrabold text-emerald-700 bg-white px-2 py-0.5 rounded border border-emerald-100">
                  {currentReading.soilMoisture}%
                </span>
              </div>
              <input
                type="range"
                min="10"
                max="98"
                step="0.5"
                value={currentReading.soilMoisture}
                onChange={(e) => setManualValues({ soilMoisture: Number(e.target.value) })}
                className="w-full accent-emerald-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-medium">
                <span>10% (Dry)</span>
                <span>55-75% (Opt)</span>
                <span>98% (Flooded)</span>
              </div>
            </div>

            {/* 2. Temperature */}
            <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700 flex items-center gap-1.5">
                  <Thermometer className="w-3.5 h-3.5 text-amber-600" />
                  Temperature
                </span>
                <span className="font-mono font-extrabold text-amber-700 bg-white px-2 py-0.5 rounded border border-amber-100">
                  {displayTemp}°C
                </span>
              </div>
              <input
                type="range"
                min="8"
                max="45"
                step="0.2"
                value={displayTemp}
                onChange={(e) => setManualValues({ temperature: Number(e.target.value) })}
                className="w-full accent-amber-500 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-medium">
                <span>8°C (Cold)</span>
                <span>18-28°C (Opt)</span>
                <span>45°C (Heat)</span>
              </div>
            </div>

            {/* 3. Soil pH */}
            <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700 flex items-center gap-1.5">
                  <FlaskConical className="w-3.5 h-3.5 text-purple-600" />
                  Soil pH
                </span>
                <span className="font-mono font-extrabold text-purple-700 bg-white px-2 py-0.5 rounded border border-purple-100">
                  pH {displayPh}
                </span>
              </div>
              <input
                type="range"
                min="4.0"
                max="9.2"
                step="0.05"
                value={displayPh}
                onChange={(e) => setManualValues({ ph: Number(e.target.value) })}
                className="w-full accent-purple-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-medium">
                <span>4.0 (Acidic)</span>
                <span>6.0-7.5 (Opt)</span>
                <span>9.2 (Alkaline)</span>
              </div>
            </div>

            {/* 4. Air Humidity */}
            <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700 flex items-center gap-1.5">
                  <Wind className="w-3.5 h-3.5 text-sky-600" />
                  Air Humidity
                </span>
                <span className="font-mono font-extrabold text-sky-700 bg-white px-2 py-0.5 rounded border border-sky-100">
                  {displayHum}%
                </span>
              </div>
              <input
                type="range"
                min="15"
                max="98"
                step="1"
                value={displayHum}
                onChange={(e) => setManualValues({ humidity: Number(e.target.value) })}
                className="w-full accent-sky-500 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-medium">
                <span>15% (Dry)</span>
                <span>50-75% (Opt)</span>
                <span>98% (Humid)</span>
              </div>
            </div>

          </div>

        </div>
      )}
    </div>
  );
};
