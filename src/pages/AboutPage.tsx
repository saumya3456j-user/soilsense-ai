import React from 'react';
import { 
  Sprout, 
  Cpu, 
  Layers, 
  Globe2, 
  HeartHandshake, 
  Award, 
  Code, 
  BookOpen, 
  CheckCircle2, 
  Droplets,
  BrainCircuit,
  BarChart3,
  CloudSun
} from 'lucide-react';
import { Badge } from '../components/common/Badge';

export const AboutPage: React.FC = () => {
  const technologies = [
    { title: 'ESP32 Microcontroller', desc: 'Dual-core 240MHz SoC with built-in Wi-Fi & 12-bit SAR ADC multiplexers', icon: <Cpu className="w-5 h-5 text-emerald-600" /> },
    { title: 'IoT Soil & Air Sensors', desc: 'Capacitive dielectric moisture probe, DHT22 temp/humidity, analog pH glass electrode', icon: <Droplets className="w-5 h-5 text-sky-600" /> },
    { title: 'Web Dashboard & UX', desc: 'React 19, TypeScript, Vite, Tailwind CSS v4, and dynamic Recharts visualizations', icon: <Layers className="w-5 h-5 text-indigo-600" /> },
    { title: 'AI & Data Analytics', desc: 'Multi-factor suitability matrices, evapotranspiration modeling, and health scoring', icon: <BrainCircuit className="w-5 h-5 text-purple-600" /> },
    { title: 'Climate Intelligence', desc: 'Vapor pressure deficit, thermal stress grading, and agro-meteorological forecasting', icon: <CloudSun className="w-5 h-5 text-amber-600" /> },
    { title: 'Decoupled API Layer', desc: 'Clean REST & MQTT service bridge ready for physical hardware pairing', icon: <Code className="w-5 h-5 text-teal-600" /> },
  ];

  const sdgs = [
    { num: 'SDG 2', title: 'Zero Hunger', desc: 'Boosting crop yields and soil fertility through data-guided precision agriculture' },
    { num: 'SDG 6', title: 'Clean Water & Sanitation', desc: 'Eliminating agricultural water waste by triggering irrigation strictly upon root-zone deficit' },
    { num: 'SDG 12', title: 'Responsible Consumption', desc: 'Optimizing fertilizer & amendment usage by monitoring real-time soil pH and nutrient availability' },
    { num: 'SDG 13', title: 'Climate Action', desc: 'Empowering resilient farming communities against erratic precipitation and heatwaves' },
  ];

  return (
    <div className="space-y-8 pb-16 max-w-5xl mx-auto">
      
      {/* Hero */}
      <div className="p-8 sm:p-10 rounded-3xl bg-white border border-slate-200/90 shadow-xs text-center space-y-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
          <Award className="w-4 h-4 text-emerald-600" />
          <span>College Innovation Project 2026</span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900">
          About SoilSense AI
        </h1>
        <p className="text-base text-slate-600 max-w-2xl mx-auto">
          "Sense. Analyze. Grow." — An intelligent agro-informatics platform bridging physical soil dynamics with explainable artificial intelligence.
        </p>
      </div>

      {/* Problem & Solution (Required by Prompt) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Problem Card */}
        <div className="p-6 rounded-2xl bg-rose-50/50 border border-rose-100 shadow-2xs space-y-3">
          <div className="flex items-center gap-2 text-rose-700 font-bold text-xs uppercase tracking-wider">
            <span className="w-2 h-2 rounded-full bg-rose-500"></span>
            <span>The Agricultural Problem</span>
          </div>
          <h3 className="text-lg font-bold text-rose-950">
            Blind Farming & Resource Misallocation
          </h3>
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-medium">
            "Farmers often make irrigation and crop decisions without continuous information about soil conditions."
          </p>
          <p className="text-xs text-slate-600 leading-relaxed">
            Relying purely on visual inspection or calendar-based watering frequently leads to either severe crop water stress or wasteful waterlogging, leaching vital N-P-K nutrients away from root zones and depleting freshwater reserves.
          </p>
        </div>

        {/* Solution Card */}
        <div className="p-6 rounded-2xl bg-emerald-50/50 border border-emerald-100 shadow-2xs space-y-3">
          <div className="flex items-center gap-2 text-emerald-700 font-bold text-xs uppercase tracking-wider">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>The SoilSense AI Solution</span>
          </div>
          <h3 className="text-lg font-bold text-emerald-950">
            Real-Time Telemetry & Actionable Intelligence
          </h3>
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-medium">
            "SoilSense AI combines IoT-based soil monitoring with data-driven crop recommendations to support smarter agricultural decisions."
          </p>
          <p className="text-xs text-slate-600 leading-relaxed">
            By deploying edge ESP32 sensor nodes in farm beds and feeding real-time capacitance and pH readings into an explainable agronomic engine, farmers receive instant alerts, precise watering windows, and crop suitability rankings.
          </p>
        </div>

      </div>

      {/* Technology Stack Grid */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 shadow-xs">
        <h3 className="text-lg font-bold text-slate-900 mb-6 tracking-tight">
          System Architecture & Technologies
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {technologies.map((t, idx) => (
            <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 hover:border-emerald-300 transition-colors">
              <div className="w-9 h-9 rounded-lg bg-white border border-slate-200/80 flex items-center justify-center mb-2.5 shadow-2xs">
                {t.icon}
              </div>
              <h4 className="text-xs font-bold text-slate-900">{t.title}</h4>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">{t.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* UN Sustainable Development Goals (SDGs) */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 shadow-xs">
        <div className="flex items-center gap-2 mb-2">
          <Globe2 className="w-5 h-5 text-emerald-600" />
          <h3 className="text-lg font-bold text-slate-900 tracking-tight">
            Alignment with UN Sustainable Development Goals
          </h3>
        </div>
        <p className="text-xs text-slate-500 mb-6">
          Designing sustainable smart agriculture technologies for global food security and climate resilience
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {sdgs.map((sdg, idx) => (
            <div key={idx} className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/70">
              <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-100/70 px-2 py-0.5 rounded">
                {sdg.num}
              </span>
              <h4 className="text-xs font-bold text-slate-900 mt-2">{sdg.title}</h4>
              <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">{sdg.desc}</p>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};
