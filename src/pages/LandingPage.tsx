import React from 'react';
import { 
  Sprout, 
  Activity, 
  BrainCircuit, 
  Droplets, 
  CloudSun, 
  Cpu, 
  ArrowRight, 
  CheckCircle2, 
  Sparkles, 
  Layers, 
  ShieldCheck, 
  LineChart,
  Wifi,
  ChevronDown,
  ExternalLink
} from 'lucide-react';
import { Badge } from '../components/common/Badge';

interface LandingPageProps {
  onExploreDashboard: () => void;
  onNavigateTo: (pageId: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onExploreDashboard,
  onNavigateTo,
}) => {
  const scrollToHowItWorks = () => {
    const el = document.getElementById('how-it-works');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 overflow-x-hidden">
      
      {/* Hero Section */}
      <section className="relative pt-12 pb-20 sm:pt-20 sm:pb-28 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto overflow-hidden">
        {/* Background Glowing Ambient Blobs */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[350px] bg-gradient-to-tr from-emerald-200/40 via-teal-200/30 to-amber-100/30 rounded-full blur-3xl pointer-events-none -z-10" />

        <div className="text-center max-w-4xl mx-auto space-y-6">
          
          {/* Tagline Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-xs font-bold shadow-2xs">
            <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
            <span>SoilSense AI • Sense. Analyze. Grow.</span>
            <span className="text-emerald-400">|</span>
            <span className="text-emerald-600 font-semibold">College Innovation Project</span>
          </div>

          {/* Hero Title */}
          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight text-slate-900 leading-[1.1]">
            Smarter Soil.{' '}
            <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 bg-clip-text text-transparent">
              Better Crops.
            </span>{' '}
            Sustainable Farming.
          </h1>

          {/* Hero Subtitle */}
          <p className="text-base sm:text-xl text-slate-600 max-w-2xl mx-auto font-normal leading-relaxed">
            An IoT and AI-powered soil intelligence platform that transforms real-time soil data into actionable farming decisions.
          </p>

          {/* Action Buttons */}
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <button
              onClick={onExploreDashboard}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md shadow-emerald-600/25 hover:scale-105 transition-all"
            >
              <span>Explore Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={scrollToHowItWorks}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-white hover:bg-slate-50 text-slate-700 font-bold text-sm border border-slate-200 shadow-2xs hover:border-slate-300 transition-all"
            >
              <span>How It Works</span>
              <ChevronDown className="w-4 h-4 text-slate-400" />
            </button>
          </div>

          {/* Interactive Hardware & Software Ecosystem Visual */}
          <div className="pt-12">
            <div className="p-6 sm:p-8 rounded-3xl bg-white/85 backdrop-blur-md border border-slate-200/90 shadow-xl max-w-5xl mx-auto text-left relative">
              
              <div className="flex flex-wrap items-center justify-between gap-2 pb-5 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-rose-400"></div>
                  <div className="w-3 h-3 rounded-full bg-amber-400"></div>
                  <div className="w-3 h-3 rounded-full bg-emerald-400"></div>
                  <span className="text-xs font-bold text-slate-400 font-mono ml-2">soilsense-system-overview</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="success" dot>Live IoT Telemetry</Badge>
                  <span className="text-xs text-slate-400 font-mono">ESP32 2.4GHz Wi-Fi</span>
                </div>
              </div>

              {/* 6 Stage Ecosystem Nodes */}
              <div className="grid grid-cols-2 md:grid-cols-6 gap-3 pt-6">
                
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 text-center flex flex-col items-center">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center text-lg mb-2">
                    🌱
                  </div>
                  <span className="text-xs font-bold text-slate-800">1. Soil</span>
                  <span className="text-[10px] text-slate-500">Root Substrate</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 text-center flex flex-col items-center">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center text-lg mb-2">
                    🌾
                  </div>
                  <span className="text-xs font-bold text-slate-800">2. Crop</span>
                  <span className="text-[10px] text-slate-500">Agronomic Phenotype</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 text-center flex flex-col items-center">
                  <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-800 flex items-center justify-center text-lg mb-2">
                    🧪
                  </div>
                  <span className="text-xs font-bold text-slate-800">3. Sensors</span>
                  <span className="text-[10px] text-slate-500">Moisture, Temp, pH</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 text-center flex flex-col items-center">
                  <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-800 flex items-center justify-center text-lg mb-2">
                    📟
                  </div>
                  <span className="text-xs font-bold text-slate-800">4. ESP32</span>
                  <span className="text-[10px] text-slate-500">Edge Microcontroller</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 text-center flex flex-col items-center">
                  <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-800 flex items-center justify-center text-lg mb-2">
                    ⚡
                  </div>
                  <span className="text-xs font-bold text-slate-800">5. Cloud/AI</span>
                  <span className="text-[10px] text-slate-500">Analytics Engine</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 text-center flex flex-col items-center">
                  <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-800 flex items-center justify-center text-lg mb-2">
                    📊
                  </div>
                  <span className="text-xs font-bold text-slate-800">6. Dashboard</span>
                  <span className="text-[10px] text-slate-500">Decision Support</span>
                </div>

              </div>

            </div>
          </div>

        </div>
      </section>

      {/* "Why SoilSense AI?" Section */}
      <section className="py-16 sm:py-24 bg-white border-y border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="text-xs font-extrabold uppercase tracking-widest text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              Core Capabilities
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-3 tracking-tight">
              Why SoilSense AI?
            </h2>
            <p className="text-slate-600 text-sm sm:text-base mt-2">
              Equipping farmers and agronomists with high-precision telemetry and explainable intelligence to maximize yields while minimizing water waste.
            </p>
          </div>

          {/* 4 Feature Cards (Required by User Prompt) */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            
            {/* Card 1: Real-Time Soil Monitoring */}
            <div 
              onClick={() => onNavigateTo('dashboard')}
              className="p-6 rounded-2xl bg-[#fbfbfa] border border-slate-200/80 hover:border-emerald-300 hover:shadow-lg transition-all duration-200 cursor-pointer group flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center text-xl mb-4 group-hover:scale-110 transition-transform">
                  <Activity className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                  Real-Time Soil Monitoring
                </h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                  Continuous dielectric and chemical tracking of moisture, root-zone temperature, and pH with sub-minute sampling rates.
                </p>
              </div>
              <span className="text-xs font-bold text-emerald-700 mt-5 inline-flex items-center gap-1">
                Explore Live Data →
              </span>
            </div>

            {/* Card 2: AI Crop Recommendations */}
            <div 
              onClick={() => onNavigateTo('crop-advisor')}
              className="p-6 rounded-2xl bg-[#fbfbfa] border border-slate-200/80 hover:border-emerald-300 hover:shadow-lg transition-all duration-200 cursor-pointer group flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center text-xl mb-4 group-hover:scale-110 transition-transform">
                  <BrainCircuit className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 group-hover:text-amber-700 transition-colors">
                  AI Crop Recommendations
                </h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                  Automated compatibility scoring across 10+ crops based on physical sensor values, complete with current vs. ideal parameter tolerances.
                </p>
              </div>
              <span className="text-xs font-bold text-amber-700 mt-5 inline-flex items-center gap-1">
                View Crop Advisor →
              </span>
            </div>

            {/* Card 3: Smart Irrigation Insights */}
            <div 
              onClick={() => onNavigateTo('irrigation')}
              className="p-6 rounded-2xl bg-[#fbfbfa] border border-slate-200/80 hover:border-emerald-300 hover:shadow-lg transition-all duration-200 cursor-pointer group flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center text-xl mb-4 group-hover:scale-110 transition-transform">
                  <Droplets className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 group-hover:text-sky-700 transition-colors">
                  Smart Irrigation Insights
                </h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                  Avoid under-watering and waterlogging with dynamic soil moisture thresholds, next-irrigation estimates, and precise volume calculations.
                </p>
              </div>
              <span className="text-xs font-bold text-sky-700 mt-5 inline-flex items-center gap-1">
                Check Water Schedule →
              </span>
            </div>

            {/* Card 4: Climate-Aware Farming */}
            <div 
              onClick={() => onNavigateTo('climate')}
              className="p-6 rounded-2xl bg-[#fbfbfa] border border-slate-200/80 hover:border-emerald-300 hover:shadow-lg transition-all duration-200 cursor-pointer group flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 rounded-2xl bg-teal-100 text-teal-700 flex items-center justify-center text-xl mb-4 group-hover:scale-110 transition-transform">
                  <CloudSun className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                  Climate-Aware Farming
                </h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                  Synthesizes ambient temperature, humidity, rainfall deficit, and thermal stress indices to prevent heat exhaustion in crops.
                </p>
              </div>
              <span className="text-xs font-bold text-teal-700 mt-5 inline-flex items-center gap-1">
                Inspect Microclimate →
              </span>
            </div>

          </div>

        </div>
      </section>

      {/* "How It Works" Section */}
      <section id="how-it-works" className="py-16 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-14">
          <span className="text-xs font-extrabold uppercase tracking-widest text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
            System Workflow
          </span>
          <h2 className="text-3xl font-extrabold text-slate-900 mt-3 tracking-tight">
            How SoilSense AI Operates
          </h2>
          <p className="text-slate-600 text-sm mt-2">
            A frictionless feedback loop connecting physical agricultural soil beds to actionable intelligence.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs relative">
            <span className="text-3xl font-black text-emerald-100 font-mono absolute top-4 right-4">01</span>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
              <Cpu className="w-5 h-5" />
            </div>
            <h4 className="text-base font-bold text-slate-900">1. Sense & Calibrate</h4>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              Dielectric capacitance and analog electrochemical sensors continuously record moisture and pH in the root zone, while DHT22 tracks canopy microclimate.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs relative">
            <span className="text-3xl font-black text-emerald-100 font-mono absolute top-4 right-4">02</span>
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center mb-4">
              <Wifi className="w-5 h-5" />
            </div>
            <h4 className="text-base font-bold text-slate-900">2. Transmit & Model</h4>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              The low-power ESP32 MCU serializes readings into JSON telemetry packets, dispatching them via Wi-Fi/4G to the SoilSense AI ingestion service.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs relative">
            <span className="text-3xl font-black text-emerald-100 font-mono absolute top-4 right-4">03</span>
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-4">
              <Sparkles className="w-5 h-5" />
            </div>
            <h4 className="text-base font-bold text-slate-900">3. Deduce & Recommend</h4>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              The AI engine matches real-time soil chemistry against crop physiological curves, warning of moisture stress and advising precise irrigation times.
            </p>
          </div>
        </div>

        {/* CTA Banner */}
        <div className="mt-16 p-8 rounded-3xl bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-800 text-white flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xl">
          <div>
            <h3 className="text-2xl font-bold tracking-tight">Ready to test the live farm telemetry?</h3>
            <p className="text-emerald-100 text-xs sm:text-sm mt-1">
              Switch demo scenarios, inspect crop suitability, and explore hardware firmware.
            </p>
          </div>
          <button
            onClick={onExploreDashboard}
            className="px-6 py-3 rounded-2xl bg-white hover:bg-emerald-50 text-emerald-900 font-bold text-xs sm:text-sm shadow-md transition-all hover:scale-105 shrink-0"
          >
            Launch Interactive Dashboard →
          </button>
        </div>

      </section>

      {/* Footer */}
      <footer className="py-8 bg-slate-900 text-slate-400 text-xs border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Sprout className="w-4 h-4 text-emerald-400" />
            <span className="font-bold text-white">SoilSense AI</span>
            <span>— Sense. Analyze. Grow.</span>
          </div>
          <p className="text-slate-500">
            College Innovation Project • ESP32 IoT & Agricultural Intelligence Prototype
          </p>
        </div>
      </footer>

    </div>
  );
};
