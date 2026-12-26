import React, { useState } from 'react';
import { 
  Cpu, 
  Wifi, 
  Server, 
  BrainCircuit, 
  LayoutDashboard, 
  Layers, 
  Radio, 
  Sparkles, 
  Droplets, 
  CloudSun,
  ArrowDown
} from 'lucide-react';

export const ArchitectureDiagram: React.FC = () => {
  const [activeStep, setActiveStep] = useState<number | null>(null);

  const steps = [
    {
      id: 1,
      title: 'Soil & Environmental Sensors',
      desc: 'Capacitive Moisture, DHT22 (Temp/Hum), and Analog pH probe insert into field bed',
      icon: <Droplets className="w-5 h-5 text-emerald-600" />,
      tag: 'Hardware Layer',
    },
    {
      id: 2,
      title: 'ESP32 Microcontroller Node',
      desc: 'Tensilica 32-bit Dual-Core MCU samples 12-bit ADCs and serial bus with local calibration',
      icon: <Cpu className="w-5 h-5 text-teal-600" />,
      tag: 'Edge Processing',
    },
    {
      id: 3,
      title: 'Wi-Fi / 4G Telemetry Gateway',
      desc: 'Transmits encrypted JSON payloads over IEEE 802.11 b/g/n or GSM fallback to cloud ingress',
      icon: <Wifi className="w-5 h-5 text-sky-600" />,
      tag: 'Connectivity',
    },
    {
      id: 4,
      title: 'Cloud Backend / REST & MQTT API',
      desc: 'REST API endpoints validate device tokens, ingest time-series telemetry into database',
      icon: <Server className="w-5 h-5 text-indigo-600" />,
      tag: 'API Ingestion',
    },
    {
      id: 5,
      title: 'SoilSense AI Intelligence Core',
      desc: 'Deterministic agronomic scoring, crop suitability matrix, and evapotranspiration models',
      icon: <BrainCircuit className="w-5 h-5 text-purple-600" />,
      tag: 'AI Analytics Engine',
    },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-6 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2">
            <h4 className="text-base font-bold text-slate-900 tracking-tight">
              End-to-End System Architecture
            </h4>
            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              Interactive IoT Pipeline
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Data pipeline flow from physical soil probe sensors to AI dashboard presentation
          </p>
        </div>
        <span className="text-xs text-slate-400">Click any stage for architectural details</span>
      </div>

      {/* Visual Pipeline Stack */}
      <div className="pt-6 max-w-3xl mx-auto space-y-3">
        {steps.map((step, idx) => {
          const isSelected = activeStep === step.id;
          return (
            <React.Fragment key={step.id}>
              <div
                onClick={() => setActiveStep(isSelected ? null : step.id)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-4 ${
                  isSelected
                    ? 'bg-emerald-50/80 border-emerald-400 shadow-md ring-2 ring-emerald-400/20'
                    : 'bg-slate-50/60 hover:bg-slate-100/70 border-slate-200/80'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center bg-white shadow-2xs border border-slate-200/80 ${
                    isSelected ? 'scale-110' : ''
                  } transition-transform`}>
                    {step.icon}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-400 font-mono">0{step.id}</span>
                      <h5 className="text-sm font-bold text-slate-900">{step.title}</h5>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">{step.desc}</p>
                  </div>
                </div>

                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg bg-white border border-slate-200/80 text-slate-600 shrink-0 hidden sm:inline">
                  {step.tag}
                </span>
              </div>

              {/* Animated Connector Arrow between stages */}
              {idx < steps.length - 1 && (
                <div className="flex items-center justify-center py-0.5">
                  <div className="flex flex-col items-center">
                    <span className="w-0.5 h-3 bg-emerald-400/60"></span>
                    <ArrowDown className="w-3.5 h-3.5 text-emerald-600 -my-0.5" />
                  </div>
                </div>
              )}
            </React.Fragment>
          );
        })}

        {/* Triple Branch: Soil Analysis, Crop Advisor, Climate Analysis */}
        <div className="pt-2">
          <div className="flex items-center justify-center py-1">
            <ArrowDown className="w-4 h-4 text-emerald-600" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-slate-50/80 rounded-2xl border border-slate-200/80">
            <div className="p-3 bg-white rounded-xl border border-slate-200/80 text-center">
              <Droplets className="w-4 h-4 text-emerald-600 mx-auto mb-1" />
              <div className="text-xs font-bold text-slate-800">Soil Analysis</div>
              <p className="text-[10px] text-slate-400 mt-0.5">Health Score & pH</p>
            </div>
            <div className="p-3 bg-white rounded-xl border border-slate-200/80 text-center">
              <Sparkles className="w-4 h-4 text-teal-600 mx-auto mb-1" />
              <div className="text-xs font-bold text-slate-800">Crop Advisor</div>
              <p className="text-[10px] text-slate-400 mt-0.5">Suitability Scoring</p>
            </div>
            <div className="p-3 bg-white rounded-xl border border-slate-200/80 text-center">
              <CloudSun className="w-4 h-4 text-amber-600 mx-auto mb-1" />
              <div className="text-xs font-bold text-slate-800">Climate Analysis</div>
              <p className="text-[10px] text-slate-400 mt-0.5">Evapotranspiration</p>
            </div>
          </div>

          <div className="flex items-center justify-center py-1">
            <ArrowDown className="w-4 h-4 text-emerald-600" />
          </div>

          {/* Final Sink: Farmer Dashboard */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-700 to-teal-800 text-white text-center shadow-sm">
            <div className="flex items-center justify-center gap-2">
              <LayoutDashboard className="w-5 h-5 text-emerald-200" />
              <h5 className="text-sm font-bold tracking-tight">Responsive Farmer Dashboard</h5>
            </div>
            <p className="text-xs text-emerald-100 mt-1">
              Provides real-time decision support, smart irrigation triggers, and crop insights
            </p>
          </div>
        </div>

      </div>
    </div>
  );
};
