import React from 'react';
import { 
  LayoutDashboard, 
  FlaskConical, 
  Sparkles, 
  Droplets, 
  CloudSun, 
  BarChart3, 
  Cpu, 
  Info, 
  Home, 
  X,
  Layers,
  ChevronRight
  , MapPinned
} from 'lucide-react';
import clsx from 'clsx';
import { useSensor } from '../../context/SensorContext';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  currentPage: string;
  onNavigate: (pageId: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onClose,
  currentPage,
  onNavigate,
}) => {
  const { healthScore, dataSourceMode, esp32ConnectionState } = useSensor();

  const esp32Badge =
    dataSourceMode === 'esp32' && esp32ConnectionState === 'connected'
      ? 'Online'
      : dataSourceMode === 'esp32' && esp32ConnectionState === 'reconnecting'
      ? 'Retry'
      : 'Standby';

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, badge: null },
    { id: 'soil-health', label: 'Soil Health', icon: FlaskConical, badge: `${healthScore.score}/100` },
    { id: 'field-sampling', label: 'Field Sampling', icon: MapPinned, badge: null },
    { id: 'crop-advisor', label: 'Crop Advisor', icon: Sparkles, badge: 'AI' },
    { id: 'irrigation', label: 'Smart Irrigation', icon: Droplets, badge: null },
    { id: 'climate', label: 'Climate Intelligence', icon: CloudSun, badge: null },
    { id: 'analytics', label: 'Analytics', icon: BarChart3, badge: null },
    { id: 'iot', label: 'IoT Device & ESP32', icon: Cpu, badge: esp32Badge },
    { id: 'about', label: 'About Project', icon: Info, badge: null },
  ];

  const handleItemClick = (id: string) => {
    onNavigate(id);
    onClose();
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-xs lg:hidden transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Sidebar Drawer / Permanent Rail */}
      <aside
        className={clsx(
          'fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200/90 transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-auto lg:h-[calc(100vh-4rem)] flex flex-col justify-between shrink-0',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Top: Header for mobile & Navigation Links */}
        <div className="p-4 space-y-4">
          <div className="flex items-center justify-between lg:hidden pb-2 border-b border-slate-100">
            <span className="text-sm font-bold text-slate-800">Navigation</span>
            <button
              onClick={onClose}
              className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-1">
            <button
              onClick={() => handleItemClick('landing')}
              className={clsx(
                'w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all group',
                currentPage === 'landing'
                  ? 'bg-emerald-50 text-emerald-800 font-bold border border-emerald-200/60'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              )}
            >
              <div className="flex items-center gap-3">
                <Home className="w-4 h-4 text-emerald-600 group-hover:scale-110 transition-transform" />
                <span>Landing Page</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-500" />
            </button>
          </div>

          <div className="pt-2">
            <p className="px-3 text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
              Soil Intelligence
            </p>
            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentPage === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleItemClick(item.id)}
                    className={clsx(
                      'w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all group text-left',
                      isActive
                        ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20'
                        : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <Icon
                        className={clsx(
                          'w-4 h-4 transition-transform group-hover:scale-110',
                          isActive ? 'text-white' : 'text-slate-400 group-hover:text-emerald-600'
                        )}
                      />
                      <span>{item.label}</span>
                    </div>
                    {item.badge && (
                      <span
                        className={clsx(
                          'px-2 py-0.5 rounded-md text-[10px] font-bold tracking-tight',
                          isActive
                            ? 'bg-white/20 text-white'
                            : item.badge === 'Online'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-600'
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Bottom: College Project Tag & System Summary */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/50">
          <div className="p-3 rounded-xl bg-white border border-slate-200/80 shadow-2xs">
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-[11px] font-bold text-slate-800">Innovation Project</span>
            </div>
            <p className="text-[11px] text-slate-500 line-clamp-2">
              SoilSense AI • ESP32 IoT & Agricultural Intelligence Platform
            </p>
            <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 font-medium">
              <span>Firmware v2.4</span>
              <span>REST / MQTT</span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
