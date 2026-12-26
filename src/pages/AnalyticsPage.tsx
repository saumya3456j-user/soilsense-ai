import React, { useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { 
  BarChart3, 
  Calendar, 
  Download, 
  TrendingUp, 
  TrendingDown, 
  Droplets, 
  Thermometer, 
  FlaskConical, 
  Wind,
  CheckCircle2,
  FileSpreadsheet
} from 'lucide-react';
import { MOCK_ANALYTICS, generateHistory } from '../data/mockSensorHistory';
import { useSensor } from '../context/SensorContext';

export const AnalyticsPage: React.FC = () => {
  const { currentReading, effectivePh, historyData, dataSourceMode } = useSensor();
  const [viewPeriod, setViewPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const currentStats = MOCK_ANALYTICS[viewPeriod];

  // Use real persisted ESP32 history when in ESP32 mode, otherwise simulated historical baseline
  const trendData = React.useMemo(() => {
    if (dataSourceMode === 'esp32' && historyData.length > 0) {
      return historyData;
    }
    const points = viewPeriod === 'daily' ? 24 : viewPeriod === 'weekly' ? 14 : 30;
    const hours = viewPeriod === 'daily' ? 24 : viewPeriod === 'weekly' ? 168 : 720;
    return generateHistory(
      points,
      hours,
      currentReading.soilMoisture,
      currentReading.temperature ?? 25,
      currentReading.humidity ?? 65,
      effectivePh
    );
  }, [viewPeriod, currentReading, effectivePh, dataSourceMode, historyData]);

  // Export CSV summary for presentation
  const handleExportCSV = () => {
    const headers = 'Time,Soil Moisture (%),Temperature (°C),Humidity (%),pH\n';
    const rows = trendData.map(d => `${d.time},${d.moisture},${d.temperature},${d.humidity},${d.ph}`).join('\n');
    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SoilSense_Analytics_${viewPeriod}_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header & Export Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Agricultural Telemetry Analytics
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Multi-temporal historical analysis and parametric performance aggregations
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Daily / Weekly / Monthly Switch */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
            {(['daily', 'weekly', 'monthly'] as const).map((period) => (
              <button
                key={period}
                onClick={() => setViewPeriod(period)}
                className={`px-3 py-1 text-xs font-bold capitalize rounded-lg transition-all ${
                  viewPeriod === period
                    ? 'bg-white text-emerald-800 shadow-2xs font-extrabold'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {period}
              </button>
            ))}
          </div>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold border border-slate-200 shadow-2xs transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* 5 Key Statistics Cards (Required by User Prompt) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        
        {/* Average Moisture */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs">
          <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold mb-1">
            <Droplets className="w-4 h-4 text-emerald-500" />
            <span>Average Moisture</span>
          </div>
          <div className="text-2xl font-extrabold text-slate-900 font-mono">
            {currentStats.avgMoisture}%
          </div>
          <span className="text-[11px] text-emerald-700 font-semibold mt-1 block">
            Target: 60-75%
          </span>
        </div>

        {/* Average Temperature */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs">
          <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold mb-1">
            <Thermometer className="w-4 h-4 text-amber-500" />
            <span>Average Temp</span>
          </div>
          <div className="text-2xl font-extrabold text-slate-900 font-mono">
            {currentStats.avgTemperature}°C
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">
            Thermal Baseline
          </span>
        </div>

        {/* Highest Temperature */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs">
          <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold mb-1">
            <TrendingUp className="w-4 h-4 text-rose-500" />
            <span>Highest Temp</span>
          </div>
          <div className="text-2xl font-extrabold text-rose-700 font-mono">
            {currentStats.highestTemperature}°C
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">
            Diurnal Peak
          </span>
        </div>

        {/* Lowest Moisture */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs">
          <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold mb-1">
            <TrendingDown className="w-4 h-4 text-amber-500" />
            <span>Lowest Moisture</span>
          </div>
          <div className="text-2xl font-extrabold text-amber-700 font-mono">
            {currentStats.lowestMoisture}%
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">
            Pre-irrigation Dip
          </span>
        </div>

        {/* Average pH */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs col-span-2 sm:col-span-1">
          <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold mb-1">
            <FlaskConical className="w-4 h-4 text-purple-500" />
            <span>Average pH</span>
          </div>
          <div className="text-2xl font-extrabold text-purple-800 font-mono">
            {currentStats.avgPh}
          </div>
          <span className="text-[11px] text-emerald-700 font-semibold mt-1 block">
            Neutral Zone
          </span>
        </div>

      </div>

      {/* Chart 1: Soil Moisture Trend */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-base font-bold text-slate-900 tracking-tight">
              Soil Moisture Trend
            </h3>
            <p className="text-xs text-slate-500">
              Root-zone capacitance fluctuations across selected {viewPeriod} cycle
            </p>
          </div>
          <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
            {viewPeriod.toUpperCase()} RESOLUTION
          </span>
        </div>

        <div className="h-72 w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorMoisture" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="time" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke="#94a3b8" fontSize={11} domain={[10, 100]} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(255, 255, 255, 0.96)',
                  borderRadius: '12px',
                  border: '1px solid #e2e8f0',
                  fontSize: '12px',
                }}
                formatter={(val: any) => [`${val}%`, 'Soil Moisture']}
              />
              <Area type="monotone" dataKey="moisture" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#colorMoisture)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 2: Environmental Conditions (Dual Axes Temperature & Humidity) */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-base font-bold text-slate-900 tracking-tight">
              Environmental Conditions (Temperature vs. Relative Humidity)
            </h3>
            <p className="text-xs text-slate-500">
              Correlating ambient thermal index with air moisture vapor pressure
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold">
            <span className="flex items-center gap-1 text-amber-700">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
              <span>Temperature (°C)</span>
            </span>
            <span className="flex items-center gap-1 text-sky-700">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-500"></span>
              <span>Humidity (%)</span>
            </span>
          </div>
        </div>

        <div className="h-72 w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="time" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis yAxisId="left" stroke="#f59e0b" fontSize={11} domain={[10, 45]} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}°C`} />
              <YAxis yAxisId="right" orientation="right" stroke="#0ea5e9" fontSize={11} domain={[20, 100]} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(255, 255, 255, 0.96)',
                  borderRadius: '12px',
                  border: '1px solid #e2e8f0',
                  fontSize: '12px',
                }}
              />
              <Line yAxisId="left" type="monotone" dataKey="temperature" stroke="#f59e0b" strokeWidth={2} dot={false} />
              <Line yAxisId="right" type="monotone" dataKey="humidity" stroke="#0ea5e9" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

    </div>
  );
};
