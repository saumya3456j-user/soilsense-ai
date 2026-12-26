import React, { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import { ActiveMetric, TimeRange } from '../../types/sensor';
import { useSensor } from '../../context/SensorContext';
import { Droplets, Thermometer, Wind, FlaskConical, Radio } from 'lucide-react';

export const LiveSensorChart: React.FC = () => {
  const {
    historyData,
    timeRange,
    setTimeRange,
    isStreaming,
    dataSourceMode,
  } = useSensor();
  const [metric, setMetric] = useState<ActiveMetric>('moisture');

  const metricConfigs: Record<
    ActiveMetric,
    {
      label: string;
      unit: string;
      color: string;
      fillGradient: string;
      optimalMin: number;
      optimalMax: number;
      minY: number;
      maxY: number;
      icon: React.ReactNode;
    }
  > = {
    moisture: {
      label: 'Soil Moisture',
      unit: '%',
      color: '#10b981',
      fillGradient: '#10b981',
      optimalMin: 55,
      optimalMax: 75,
      minY: 0,
      maxY: 100,
      icon: <Droplets className="w-3.5 h-3.5" />,
    },
    temperature: {
      label: 'Temperature',
      unit: '°C',
      color: '#f59e0b',
      fillGradient: '#f59e0b',
      optimalMin: 18,
      optimalMax: 28,
      minY: 10,
      maxY: 45,
      icon: <Thermometer className="w-3.5 h-3.5" />,
    },
    humidity: {
      label: 'Relative Humidity',
      unit: '%',
      color: '#0ea5e9',
      fillGradient: '#0ea5e9',
      optimalMin: 50,
      optimalMax: 75,
      minY: 20,
      maxY: 100,
      icon: <Wind className="w-3.5 h-3.5" />,
    },
    ph: {
      label: 'Soil pH',
      unit: 'pH',
      color: '#8b5cf6',
      fillGradient: '#8b5cf6',
      optimalMin: 6.0,
      optimalMax: 7.5,
      minY: 3.5,
      maxY: 9.5,
      icon: <FlaskConical className="w-3.5 h-3.5" />,
    },
  };

  const currentCfg = metricConfigs[metric];

  const timeRangeOptions: { id: TimeRange; label: string }[] = [
    { id: '1h', label: '1 Hour' },
    { id: '6h', label: '6 Hours' },
    { id: '24h', label: '24 Hours' },
    { id: '7d', label: '7 Days' },
  ];

  const hasData = historyData.length > 0;
  const hasTemperaturePoints = historyData.some((pt) => pt.temperature !== null);

  return (
    <div className="space-y-5">
      {/* Dedicated Live Dual Graphs: Soil Moisture & Temperature History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Live Soil Moisture History */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Droplets className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Soil Moisture History (%)</h3>
                <p className="text-[11px] text-slate-500">
                  {dataSourceMode === 'esp32' ? 'Real-time ESP32 readings' : 'Active telemetry history'}
                </p>
              </div>
            </div>
            {isStreaming && (
              <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                <Radio className="w-3 h-3 animate-pulse" />
                LIVE
              </span>
            )}
          </div>

          <div className="h-52 w-full">
            {hasData ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={historyData} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                  <defs>
                    <linearGradient id="dual-moist-grad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="time" stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} minTickGap={28} />
                  <YAxis stroke="#94a3b8" fontSize={10} domain={[0, 100]} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} />
                  <Tooltip
                    contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                    formatter={(val: any) => [`${val}%`, 'Soil Moisture']}
                  />
                  <ReferenceLine y={55} stroke="#10b981" strokeDasharray="3 3" strokeOpacity={0.5} />
                  <ReferenceLine y={75} stroke="#10b981" strokeDasharray="3 3" strokeOpacity={0.5} />
                  <Area
                    type="monotone"
                    dataKey="moisture"
                    stroke="#10b981"
                    strokeWidth={2.2}
                    fill="url(#dual-moist-grad)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                Waiting for real ESP32 moisture readings...
              </div>
            )}
          </div>
        </div>

        {/* Live Temperature History */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <Thermometer className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Temperature History (°C)</h3>
                <p className="text-[11px] text-slate-500">
                  {dataSourceMode === 'esp32' ? 'Real-time ESP32 readings' : 'Active telemetry history'}
                </p>
              </div>
            </div>
            {isStreaming && (
              <span className="flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                <Radio className="w-3 h-3 animate-pulse" />
                LIVE
              </span>
            )}
          </div>

          <div className="h-52 w-full">
            {hasData && hasTemperaturePoints ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={historyData} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                  <defs>
                    <linearGradient id="dual-temp-grad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="time" stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} minTickGap={28} />
                  <YAxis stroke="#94a3b8" fontSize={10} domain={[10, 45]} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}°C`} />
                  <Tooltip
                    contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                    formatter={(val: any) => [`${val} °C`, 'Temperature']}
                  />
                  <ReferenceLine y={18} stroke="#f59e0b" strokeDasharray="3 3" strokeOpacity={0.5} />
                  <ReferenceLine y={28} stroke="#f59e0b" strokeDasharray="3 3" strokeOpacity={0.5} />
                  <Area
                    type="monotone"
                    dataKey="temperature"
                    stroke="#f59e0b"
                    strokeWidth={2.2}
                    fill="url(#dual-temp-grad)"
                    connectNulls={false}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200 px-4 text-center">
                {dataSourceMode === 'esp32'
                  ? 'No valid temperature readings received yet (verify temperature sensor on GPIO 4).'
                  : 'No temperature data available.'}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Multi-Parameter Interactive Explorer */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-slate-900 tracking-tight">Live Soil Conditions</h3>
              {isStreaming && (
                <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/80">
                  <Radio className="w-3 h-3 text-emerald-500 animate-pulse" />
                  Live Telemetry
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {dataSourceMode === 'esp32'
                ? 'Persisted SQLite telemetry history streamed from ESP32 via WebSocket'
                : 'Temporal telemetry stream tracking soil and environmental parameters'}
            </p>
          </div>

          <div className="flex items-center bg-slate-100/90 p-1 rounded-xl border border-slate-200/80 self-start sm:self-auto">
            {timeRangeOptions.map((opt) => (
              <button
                key={opt.id}
                onClick={() => setTimeRange(opt.id)}
                className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                  timeRange === opt.id
                    ? 'bg-white text-slate-900 shadow-2xs font-bold'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-4 pb-4">
          {(Object.keys(metricConfigs) as ActiveMetric[]).map((key) => {
            const cfg = metricConfigs[key];
            const isSelected = metric === key;
            return (
              <button
                key={key}
                onClick={() => setMetric(key)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  isSelected
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/70'
                }`}
              >
                <span style={{ color: isSelected ? '#ffffff' : cfg.color }}>{cfg.icon}</span>
                <span>{cfg.label}</span>
              </button>
            );
          })}
        </div>

        <div className="h-64 w-full pt-2">
          {hasData ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={historyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id={`gradient-${metric}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={currentCfg.fillGradient} stopOpacity={0.25} />
                    <stop offset="95%" stopColor={currentCfg.fillGradient} stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="time" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} minTickGap={24} />
                <YAxis
                  stroke="#94a3b8"
                  fontSize={11}
                  domain={[currentCfg.minY, currentCfg.maxY]}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `${v}${currentCfg.unit}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(255, 255, 255, 0.96)',
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)',
                    fontSize: '12px',
                    padding: '8px 12px',
                  }}
                  formatter={(val: any) => [`${val} ${currentCfg.unit}`, currentCfg.label]}
                  labelFormatter={(label) => `Time: ${label}`}
                />
                <ReferenceLine
                  y={currentCfg.optimalMin}
                  stroke="#10b981"
                  strokeDasharray="4 4"
                  strokeOpacity={0.7}
                  label={{ value: `Min: ${currentCfg.optimalMin}${currentCfg.unit}`, fill: '#059669', fontSize: 10, position: 'insideBottomRight' }}
                />
                <ReferenceLine
                  y={currentCfg.optimalMax}
                  stroke="#10b981"
                  strokeDasharray="4 4"
                  strokeOpacity={0.7}
                  label={{ value: `Max: ${currentCfg.optimalMax}${currentCfg.unit}`, fill: '#059669', fontSize: 10, position: 'insideTopRight' }}
                />
                <Area
                  type="monotone"
                  dataKey={metric}
                  stroke={currentCfg.color}
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill={`url(#gradient-${metric})`}
                  dot={false}
                  connectNulls={false}
                  activeDot={{ r: 5, strokeWidth: 2, stroke: '#ffffff', fill: currentCfg.color }}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              Connect ESP32 to record real-time sensor history.
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-500 pt-3 border-t border-slate-100 mt-2">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 bg-emerald-500 rounded"></span>
              <span>Optimal Range Band: <strong className="text-slate-700">{currentCfg.optimalMin} - {currentCfg.optimalMax} {currentCfg.unit}</strong></span>
            </div>
          </div>
          <span className="text-[11px] text-slate-400">
            {dataSourceMode === 'esp32' ? 'Update interval: 2 sec • WebSocket + SQLite' : 'Auto-stream'}
          </span>
        </div>
      </div>
    </div>
  );
};
