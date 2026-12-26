import React from 'react';
import { 
  Thermometer, 
  Droplets, 
  CloudRain, 
  Sun, 
  Wind, 
  Sparkles, 
  Flame, 
  ShieldCheck, 
  CalendarDays,
  Gauge
} from 'lucide-react';
import { useSensor } from '../../context/SensorContext';
import { Badge, BadgeVariant } from '../common/Badge';

export const ClimateWidget: React.FC = () => {
  const { currentReading } = useSensor();
  const { temperature, humidity } = currentReading;
  const safeTemp = temperature ?? 25;

  // Derive heat stress condition
  let heatCondition = temperature === null ? 'Sensor Offline' : 'Normal';
  let heatStress = temperature === null ? 'No Reading' : 'Low';
  let heatBadge: BadgeVariant = temperature === null ? 'neutral' : 'success';
  if (temperature !== null) {
    if (temperature > 35) {
      heatCondition = 'Severe Heat Stress';
      heatStress = 'Critical';
      heatBadge = 'danger';
    } else if (temperature > 30) {
      heatCondition = 'Moderate Heat';
      heatStress = 'Moderate';
      heatBadge = 'warning';
    } else if (temperature < 15) {
      heatCondition = 'Chilly';
      heatStress = 'Cold Delay';
      heatBadge = 'info';
    }
  }

  // Derive growing condition
  let growingCondition = 'Highly Favorable';
  let growingBadge: BadgeVariant = 'success';
  if ((temperature !== null && temperature > 34) || (humidity !== null && humidity < 35) || currentReading.soilMoisture < 35) {
    growingCondition = 'Stressed Conditions';
    growingBadge = 'warning';
  } else if (currentReading.soilMoisture > 85) {
    growingCondition = 'Excess Wetness';
    growingBadge = 'info';
  }

  // Simulated agro-weather forecast
  const forecast = [
    { day: 'Today', tempMax: Math.round(safeTemp + 2), tempMin: Math.round(safeTemp - 5), condition: 'Sunny & Clear', rainProb: '10%', icon: '☀️' },
    { day: 'Tomorrow', tempMax: Math.round(safeTemp + 1), tempMin: Math.round(safeTemp - 6), condition: 'Partly Cloudy', rainProb: '25%', icon: '⛅' },
    { day: 'Wed', tempMax: Math.round(safeTemp - 1), tempMin: Math.round(safeTemp - 7), condition: 'Isolated Showers', rainProb: '60%', icon: '🌦️' },
    { day: 'Thu', tempMax: Math.round(safeTemp - 3), tempMin: Math.round(safeTemp - 8), condition: 'Moderate Rain', rainProb: '85%', icon: '🌧️' },
    { day: 'Fri', tempMax: Math.round(safeTemp), tempMin: Math.round(safeTemp - 5), condition: 'Clear Sky', rainProb: '15%', icon: '🌤️' },
  ];

  return (
    <div className="space-y-6">
      
      {/* Top Banner: Today's Agricultural Insight */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-emerald-800 to-teal-900 text-white shadow-md relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl -mr-24 -mt-24 pointer-events-none" />
        
        <div className="flex items-start gap-4 relative z-10">
          <div className="p-3 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 text-emerald-300 shrink-0">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-300">
                Climate Intelligence Synthesis
              </span>
              <span className="text-white/40">•</span>
              <span className="text-xs text-emerald-200">Real-time Agro-Meteorology</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black tracking-tight mt-1">
              Today's Agricultural Insight
            </h3>
            <p className="text-sm text-emerald-100/90 font-medium leading-relaxed mt-2 max-w-3xl">
              "Warm and moderately humid conditions are currently favorable for crop growth. Monitor soil moisture if rainfall remains low to preserve root zone capillary action."
            </p>
          </div>
        </div>
      </div>

      {/* Climate Indicators Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs">
          <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold mb-1">
            <Thermometer className="w-4 h-4 text-amber-500" />
            <span>Temperature</span>
          </div>
          <div className="text-2xl font-black text-slate-900 font-mono">
            {temperature !== null ? `${temperature}°C` : '--'}
          </div>
          <Badge variant="neutral" size="sm" className="mt-2">
            {temperature !== null ? 'Ambient Air' : 'Not Connected'}
          </Badge>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs">
          <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold mb-1">
            <Droplets className="w-4 h-4 text-sky-500" />
            <span>Air Humidity</span>
          </div>
          <div className="text-2xl font-black text-slate-900 font-mono">
            {humidity !== null ? `${humidity}%` : '--'}
          </div>
          <Badge variant="info" size="sm" className="mt-2">
            {humidity !== null ? 'Relative RH' : 'Not Connected'}
          </Badge>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs">
          <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold mb-1">
            <CloudRain className="w-4 h-4 text-indigo-500" />
            <span>Rainfall Index</span>
          </div>
          <div className="text-2xl font-black text-slate-900 font-mono">
            0.0 mm
          </div>
          <Badge variant="neutral" size="sm" className="mt-2">
            Low / Dry
          </Badge>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs">
          <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold mb-1">
            <Flame className="w-4 h-4 text-rose-500" />
            <span>Heat Condition</span>
          </div>
          <div className="text-lg font-bold text-slate-900 truncate">
            {heatCondition}
          </div>
          <Badge variant={heatBadge} size="sm" className="mt-2" dot>
            {heatStress} Stress
          </Badge>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs col-span-2 sm:col-span-1">
          <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold mb-1">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>Growing Condition</span>
          </div>
          <div className="text-lg font-bold text-slate-900 truncate">
            {growingCondition}
          </div>
          <Badge variant={growingBadge} size="sm" className="mt-2" dot>
            Overall Status
          </Badge>
        </div>

      </div>

      {/* Climate Impact on Crops Breakdown */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs">
        <h4 className="text-base font-bold text-slate-900 mb-4 tracking-tight">
          Climate Impact on Crops
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-500 uppercase">🌡 Temperature</span>
              <Badge variant="success" size="sm">Moderate</Badge>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Thermal regime is conducive for cellular division and foliage canopy expansion without photo-inhibition.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-500 uppercase">💧 Humidity</span>
              <Badge variant="success" size="sm">Favorable</Badge>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Vapor pressure deficit maintains steady stomatal conductance while suppressing spore germination.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-500 uppercase">🌧 Rainfall</span>
              <Badge variant="warning" size="sm">Low</Badge>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              No recent precipitation; soil moisture depends entirely on scheduled irrigation intervals.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-500 uppercase">☀ Heat Stress</span>
              <Badge variant={heatBadge} size="sm">{heatStress}</Badge>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {heatStress === 'Low'
                ? 'Minimal leaf scorch probability. Canopy transpiration operates under safe thresholds.'
                : 'High thermal index. Ensure adequate moisture is maintained in the root zone.'}
            </p>
          </div>
        </div>
      </div>

      {/* 5-Day Agro-Weather Forecast */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-emerald-600" />
            <h4 className="text-base font-bold text-slate-900 tracking-tight">
              5-Day Agro-Weather Outlook
            </h4>
          </div>
          <span className="text-xs text-slate-400">Simulated Micro-Climate Sensor Model</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          {forecast.map((f, i) => (
            <div
              key={i}
              className={`p-3.5 rounded-xl border text-center transition-all ${
                i === 0 ? 'bg-emerald-50/70 border-emerald-200 shadow-2xs' : 'bg-slate-50/70 border-slate-200/80'
              }`}
            >
              <span className="text-xs font-bold text-slate-800 block">{f.day}</span>
              <span className="text-2xl my-2 block">{f.icon}</span>
              <div className="text-xs font-semibold text-slate-700 font-mono">
                {f.tempMax}° / {f.tempMin}°
              </div>
              <span className="text-[10px] text-slate-500 mt-1 block">{f.condition}</span>
              <div className="mt-2 text-[10px] font-bold text-sky-700 bg-sky-50 py-0.5 rounded border border-sky-100">
                Rain: {f.rainProb}
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};
