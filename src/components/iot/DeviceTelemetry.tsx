import React, { useState } from 'react';
import { 
  Cpu, 
  Wifi, 
  BatteryCharging, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  Activity, 
  Signal, 
  Globe, 
  Layers,
  ArrowRight,
  PowerOff,
  Radio,
  Sliders
} from 'lucide-react';
import { useSensor } from '../../context/SensorContext';
import { Badge } from '../common/Badge';
import { ESP32ConnectModal } from './ESP32ConnectModal';

export const DeviceTelemetry: React.FC = () => {
  const { 
    currentReading, 
    lastUpdatedSecondsAgo, 
    dataSourceMode, 
    esp32ConnectionState,
    esp32Endpoint,
    esp32LastReceivedAt,
    phAnalysis,
    phSource
  } = useSensor();

  const [isModalOpen, setIsModalOpen] = useState(false);

  const isHardwareOnline = dataSourceMode === 'esp32' && esp32ConnectionState === 'connected';
  const isReconnecting = dataSourceMode === 'esp32' && esp32ConnectionState === 'reconnecting';

  const sensors = [
    { 
      name: 'Capacitive Soil Moisture Probe v1.2', 
      status: isHardwareOnline ? 'Online & Streaming' : isReconnecting ? 'Reconnecting...' : dataSourceMode === 'manual' ? 'Manual Input Mode' : 'Simulated Feed', 
      value: `${currentReading.soilMoisture}%`, 
      pin: 'GPIO 34 (ADC1_CH6)' 
    },
    { 
      name: 'Temperature Sensor (GPIO 4)', 
      status: isHardwareOnline
        ? currentReading.temperature !== null ? 'Online & Streaming' : 'Sensor Not Detected'
        : isReconnecting
        ? 'Reconnecting...'
        : dataSourceMode === 'manual'
        ? 'Manual Input Mode'
        : 'Simulated Feed', 
      value: currentReading.temperature !== null ? `${currentReading.temperature}°C` : '--', 
      pin: 'GPIO 4 (One-Wire)' 
    },
    { 
      name: 'Relative Humidity Sensor (GPIO 4)', 
      status: isHardwareOnline
        ? currentReading.humidity !== null ? 'Online & Streaming' : 'Sensor Not Detected'
        : isReconnecting
        ? 'Reconnecting...'
        : dataSourceMode === 'manual'
        ? 'Manual Input Mode'
        : 'Simulated Feed', 
      value: currentReading.humidity !== null ? `${currentReading.humidity}%` : '--', 
      pin: 'GPIO 4 (One-Wire)' 
    },
    { 
      name: 'Analog pH Glass Electrode Kit', 
      status: phSource === 'esp32'
        ? 'Online & Streaming'
        : phSource === 'manual'
        ? 'Manual Soil Test Input'
        : 'General Reference (Not Connected)', 
      value: `pH ${phAnalysis.ph.toFixed(2)}`, 
      pin: 'GPIO 35 (ADC1_CH7)' 
    },
  ];

  return (
    <>
      <div className="space-y-6">
        
        {/* Connection Mode Bar */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
              isHardwareOnline 
                ? 'bg-emerald-50 text-emerald-700' 
                : dataSourceMode === 'manual'
                ? 'bg-sky-50 text-sky-700'
                : 'bg-amber-50 text-amber-700'
            }`}>
              {isHardwareOnline ? <Radio className="w-5 h-5 animate-pulse" /> : <Cpu className="w-5 h-5" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-900">Active Telemetry Source:</span>
                <Badge variant={isHardwareOnline ? 'success' : dataSourceMode === 'manual' ? 'info' : 'warning'} dot>
                  {isHardwareOnline 
                    ? 'ESP32 Live Stream' 
                    : dataSourceMode === 'manual'
                    ? 'Manual Input Mode'
                    : 'Simulation / Demo'}
                </Badge>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {isHardwareOnline 
                  ? `Receiving continuous telemetry from ${esp32Endpoint}`
                  : 'No physical ESP32 connected by default. Data is controlled via Manual Entry or Demo Mode.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors flex items-center gap-1.5"
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>{isHardwareOnline ? 'Manage ESP32 IP' : 'Connect Physical ESP32'}</span>
            </button>
          </div>
        </div>

        {/* Node Vital Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* ESP32 Status */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                isHardwareOnline ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500'
              }`}>
                <Cpu className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">ESP32 Status</span>
                <div className="text-base font-extrabold text-slate-900 flex items-center gap-1.5">
                  {isHardwareOnline ? (
                    <>
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                      <span className="text-emerald-700">ONLINE</span>
                    </>
                  ) : isReconnecting ? (
                    <>
                      <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
                      <span className="text-amber-700">RECONNECTING</span>
                    </>
                  ) : (
                    <>
                      <span className="w-2 h-2 rounded-full bg-rose-400"></span>
                      <span className="text-slate-600">OFFLINE</span>
                    </>
                  )}
                </div>
              </div>
            </div>
            <Badge variant={isHardwareOnline ? 'success' : isReconnecting ? 'warning' : 'neutral'} size="sm">
              {isHardwareOnline ? 'Paired' : isReconnecting ? 'Retrying' : 'Not Connected'}
            </Badge>
          </div>

          {/* Telemetry Clock */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Last Telemetry</span>
                <div className="text-base font-extrabold text-slate-900 font-mono">
                  {esp32LastReceivedAt ? `${lastUpdatedSecondsAgo}s ago` : 'None yet'}
                </div>
              </div>
            </div>
            <Badge variant="info" size="sm">
              {esp32LastReceivedAt
                ? new Date(esp32LastReceivedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
                : 'Standby'}
            </Badge>
          </div>

          {/* Wi-Fi Status */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Wifi className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Wi-Fi Gateway</span>
                <div className="text-base font-extrabold text-slate-900">
                  {isHardwareOnline ? 'Connected' : 'Wi-Fi Standby'}
                </div>
              </div>
            </div>
            <span className="text-xs font-mono font-semibold text-slate-500">
              {isHardwareOnline ? `${currentReading.wifiSignal || -60} dBm` : 'Ready'}
            </span>
          </div>

          {/* Battery Level */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <BatteryCharging className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Power Supply</span>
                <div className="text-base font-extrabold text-slate-900 font-mono">
                  {isHardwareOnline ? `${currentReading.batteryLevel || 87}%` : '5V / USB'}
                </div>
              </div>
            </div>
            <Badge variant="success" size="sm">3.7V - 5V</Badge>
          </div>

        </div>

        {/* Sensor Health Check Table */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-base font-bold text-slate-900 tracking-tight">
              Sensor Probes Configuration & Signal Mapping
            </h4>
            <span className="text-xs text-slate-400 font-mono">ESP32 12-Bit SAR ADC</span>
          </div>

          <div className="divide-y divide-slate-100">
            {sensors.map((s, idx) => (
              <div key={idx} className="py-3.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                  <div>
                    <h5 className="text-xs font-bold text-slate-800">{s.name}</h5>
                    <span className="text-[11px] text-slate-400 font-mono">Pin Mapping: {s.pin}</span>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-right">
                  <span className="text-sm font-bold text-slate-900 font-mono">{s.value}</span>
                  <span className="hidden sm:inline-block text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    {s.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Physical Hardware Setup & Future Integration Section */}
        <div className="p-6 rounded-2xl bg-slate-900 text-white shadow-md">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/30">
              <Globe className="w-5 h-5" />
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <h4 className="text-base font-bold tracking-tight text-white">
                  Physical Hardware Deployment Architecture
                </h4>
                <Badge variant="emerald" size="sm">
                  REST / MQTT Protocol Ready
                </Badge>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed max-w-3xl">
                "The system supports direct physical ESP32 streaming over local Wi-Fi or MQTT broker. When no hardware is connected, you can utilize the interactive Manual Entry sliders or Demo Simulation."
              </p>
              <div className="pt-2 text-xs text-slate-400 flex flex-wrap gap-4">
                <span>• Service Layer: <code className="text-emerald-400 font-mono">src/services/sensorService.ts</code></span>
                <span>• Expected JSON: <code className="text-emerald-400 font-mono">&#123; temperature, humidity, soilMoisture, ph &#125;</code></span>
                <span>• Connect via: <button onClick={() => setIsModalOpen(true)} className="text-emerald-400 underline font-bold">Hardware Connect Manager</button></span>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Connect Modal */}
      <ESP32ConnectModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </>
  );
};
