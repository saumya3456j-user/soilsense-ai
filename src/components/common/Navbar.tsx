import React, { useState } from 'react';
import { 
  Sprout, 
  Bell, 
  Search, 
  Activity, 
  Sparkles, 
  Menu, 
  X, 
  CheckCircle2, 
  AlertTriangle, 
  AlertCircle, 
  Radio,
  Sliders,
  ChevronDown,
  RefreshCw,
  Cpu,
  SlidersHorizontal,
  Wifi,
  PowerOff,
  MapPin
} from 'lucide-react';
import { useSensor, DemoScenario } from '../../context/SensorContext';
import { Badge } from './Badge';
import { RegionSelector } from './RegionSelector';
import { ESP32ConnectModal } from '../iot/ESP32ConnectModal';

interface NavbarProps {
  onToggleSidebar: () => void;
  currentPage: string;
  onNavigate: (pageId: string) => void;
  onOpenSearch?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onToggleSidebar,
  currentPage,
  onNavigate,
}) => {
  const {
    demoMode,
    setDemoMode,
    dataSourceMode,
    setDataSourceMode,
    esp32ConnectionState,
    esp32Endpoint,
    activeScenario,
    applyScenario,
    alerts,
    unreadAlertsCount,
    markAlertAsRead,
    clearAllAlerts,
    refreshNow,
    lastUpdatedSecondsAgo,
  } = useSensor();

  const [showAlertsDropdown, setShowAlertsDropdown] = useState(false);
  const [showScenarioDropdown, setShowScenarioDropdown] = useState(false);
  const [isConnectModalOpen, setIsConnectModalOpen] = useState(false);

  const scenarioLabels: Record<DemoScenario, { label: string; icon: string; color: string }> = {
    optimal: { label: 'Optimal Field', icon: '🌱', color: 'text-emerald-700' },
    drought: { label: 'Drought Stress', icon: '☀️', color: 'text-amber-700' },
    waterlogged: { label: 'Waterlogged', icon: '🌧️', color: 'text-blue-700' },
    heatwave: { label: 'Heatwave', icon: '🔥', color: 'text-rose-700' },
    acidic: { label: 'Acidic Soil', icon: '🧪', color: 'text-purple-700' },
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            
            {/* Left: Mobile Toggle & Brand & Region */}
            <div className="flex items-center gap-3">
              <button
                onClick={onToggleSidebar}
                className="lg:hidden p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
                aria-label="Toggle navigation"
              >
                <Menu className="w-5 h-5" />
              </button>

              <div 
                onClick={() => onNavigate('landing')}
                className="flex items-center gap-2.5 cursor-pointer group"
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-700 to-emerald-500 text-white flex items-center justify-center shadow-md shadow-emerald-500/20 group-hover:scale-105 transition-transform">
                  <Sprout className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-lg font-extrabold tracking-tight bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-800 bg-clip-text text-transparent">
                      SoilSense
                    </span>
                    <span className="text-xs font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 tracking-wider">
                      AI
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 font-semibold tracking-wider uppercase -mt-0.5 hidden sm:block">
                    Sense. Analyze. Grow.
                  </p>
                </div>
              </div>

              {/* Geographic Region Selector Button */}
              <div className="hidden lg:block ml-2">
                <RegionSelector compact />
              </div>

              {/* Truthful Status Badge */}
              <div className="hidden md:flex items-center ml-2">
                {dataSourceMode === 'esp32' && (
                  esp32ConnectionState === 'connected' ? (
                    <button
                      onClick={() => setIsConnectModalOpen(true)}
                      className="flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold hover:bg-emerald-100 transition-colors"
                    >
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                      </span>
                      <span>ESP32: ONLINE</span>
                    </button>
                  ) : esp32ConnectionState === 'reconnecting' ? (
                    <button
                      onClick={() => setIsConnectModalOpen(true)}
                      className="flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-xs font-bold transition-colors cursor-pointer"
                      title="Connection interrupted — attempting to restore ESP32 telemetry"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-amber-600 animate-spin" />
                      <span>ESP32: RECONNECTING</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => setIsConnectModalOpen(true)}
                      className="flex items-center gap-2 px-3 py-1 rounded-full bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-800 text-xs font-bold transition-colors cursor-pointer"
                      title="Click to enter ESP32 IP address"
                    >
                      <PowerOff className="w-3.5 h-3.5 text-rose-600" />
                      <span>ESP32: OFFLINE (Connect)</span>
                    </button>
                  )
                )}

                {dataSourceMode === 'manual' && (
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-800 text-xs font-bold">
                    <Sliders className="w-3.5 h-3.5 text-sky-600" />
                    <span>MANUAL ENTRY MODE</span>
                  </div>
                )}

                {dataSourceMode === 'demo' && (
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 border border-purple-200 text-purple-800 text-xs font-bold">
                    <Activity className="w-3.5 h-3.5 text-purple-600 animate-pulse" />
                    <span>DEMO SIMULATION</span>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Data Source Selector & Actions */}
            <div className="flex items-center gap-2 sm:gap-3">
              
              {/* Data Source Mode Switcher */}
              <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-semibold">
                
                {/* 1. Manual Entry Mode */}
                <button
                  onClick={() => setDataSourceMode('manual')}
                  className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 ${
                    dataSourceMode === 'manual'
                      ? 'bg-white text-sky-800 shadow-2xs font-bold border border-sky-200'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                  title="Manually adjust soil moisture, temperature, pH and humidity"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Manual</span>
                </button>

                {/* 2. Physical ESP32 Mode */}
                <button
                  onClick={() => {
                    setDataSourceMode('esp32');
                    if (esp32ConnectionState !== 'connected') {
                      setIsConnectModalOpen(true);
                    }
                  }}
                  className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 ${
                    dataSourceMode === 'esp32'
                      ? esp32ConnectionState === 'connected'
                        ? 'bg-white text-emerald-700 shadow-2xs font-bold border border-emerald-200'
                        : 'bg-white text-amber-700 shadow-2xs font-bold border border-amber-200'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                  title="Connect physical ESP32 device via Wi-Fi"
                >
                  <Cpu className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Connect ESP32</span>
                </button>

                {/* 3. Demo / Simulation Mode */}
                <button
                  onClick={() => setDemoMode(!demoMode)}
                  className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 ${
                    dataSourceMode === 'demo'
                      ? 'bg-white text-purple-700 shadow-2xs font-bold border border-purple-200'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                  title="Run automatic live simulation with stress scenarios"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Demo</span>
                </button>

              </div>

              {/* Demo Scenario Dropdown (visible when in Demo mode) */}
              {dataSourceMode === 'demo' && (
                <div className="relative">
                  <button
                    onClick={() => setShowScenarioDropdown(!showScenarioDropdown)}
                    className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-purple-800 bg-purple-50 rounded-xl border border-purple-200 hover:bg-purple-100 transition-colors"
                  >
                    <span>{scenarioLabels[activeScenario].icon}</span>
                    <span className="hidden md:inline">{scenarioLabels[activeScenario].label}</span>
                    <ChevronDown className="w-3 h-3 text-purple-400" />
                  </button>

                  {showScenarioDropdown && (
                    <div 
                      className="absolute right-0 mt-2 w-52 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 animate-in fade-in"
                      onClick={() => setShowScenarioDropdown(false)}
                    >
                      <div className="px-3 py-1.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                        Presentation Presets
                      </div>
                      {(Object.keys(scenarioLabels) as DemoScenario[]).map((sc) => (
                        <button
                          key={sc}
                          onClick={() => applyScenario(sc)}
                          className={`w-full flex items-center gap-2.5 px-3 py-2 text-left text-xs transition-colors ${
                            activeScenario === sc 
                              ? 'bg-purple-50 text-purple-800 font-semibold' 
                              : 'text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          <span className="text-base">{scenarioLabels[sc].icon}</span>
                          <span className="font-medium text-slate-800">{scenarioLabels[sc].label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Quick Refresh Button */}
              <button
                onClick={refreshNow}
                className="p-2 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50/80 rounded-xl transition-colors"
                title="Refresh timestamp"
              >
                <RefreshCw className="w-4 h-4" />
              </button>

              {/* Notifications Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setShowAlertsDropdown(!showAlertsDropdown)}
                  className="relative p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors"
                  aria-label="System notifications"
                >
                  <Bell className="w-5 h-5" />
                  {unreadAlertsCount > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-bounce">
                      {unreadAlertsCount}
                    </span>
                  )}
                </button>

                {showAlertsDropdown && (
                  <div 
                    className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 overflow-hidden animate-in fade-in"
                  >
                    <div className="flex items-center justify-between px-4 py-3 bg-slate-50/80 border-b border-slate-100">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-800">Alerts & System Events</span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 font-semibold">
                          {alerts.length}
                        </span>
                      </div>
                      {alerts.length > 0 && (
                        <button
                          onClick={clearAllAlerts}
                          className="text-[11px] text-slate-400 hover:text-slate-700 font-medium transition-colors"
                        >
                          Clear all
                        </button>
                      )}
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 p-1">
                      {alerts.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-400">
                          No active alerts. All systems healthy.
                        </div>
                      ) : (
                        alerts.map((alert) => (
                          <div
                            key={alert.id}
                            onClick={() => markAlertAsRead(alert.id)}
                            className={`p-3 rounded-xl transition-colors cursor-pointer ${
                              alert.read ? 'opacity-60 hover:opacity-100 bg-white' : 'bg-slate-50/70 hover:bg-slate-100/60'
                            }`}
                          >
                            <div className="flex items-start gap-2.5">
                              <div className="mt-0.5 shrink-0">
                                {alert.severity === 'Critical' && <AlertCircle className="w-4 h-4 text-rose-500" />}
                                {alert.severity === 'Warning' && <AlertTriangle className="w-4 h-4 text-amber-500" />}
                                {alert.severity === 'Healthy' && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                                {alert.severity === 'Info' && <Activity className="w-4 h-4 text-sky-500" />}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between">
                                  <p className="text-xs font-bold text-slate-800 truncate">{alert.title}</p>
                                  <span className="text-[10px] text-slate-400">{alert.timestamp}</span>
                                </div>
                                <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{alert.message}</p>
                                {alert.actionRequired && (
                                  <p className="text-[11px] font-semibold text-emerald-700 mt-1 bg-emerald-50/60 px-2 py-0.5 rounded inline-block">
                                    Action: {alert.actionRequired}
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* View Switching Button (Landing vs App) */}
              {currentPage === 'landing' ? (
                <button
                  onClick={() => onNavigate('dashboard')}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm shadow-emerald-600/20 transition-all hover:scale-105"
                >
                  <span>Launch App</span>
                  <span className="text-emerald-200">→</span>
                </button>
              ) : (
                <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-emerald-600 to-teal-500 text-white text-xs font-bold flex items-center justify-center shadow-xs">
                    SA
                  </div>
                </div>
              )}

            </div>

          </div>
        </div>
      </header>

      {/* ESP32 Connection Dialog Modal */}
      <ESP32ConnectModal
        isOpen={isConnectModalOpen}
        onClose={() => setIsConnectModalOpen(false)}
      />
    </>
  );
};
