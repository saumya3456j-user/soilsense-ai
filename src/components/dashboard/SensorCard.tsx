import React from 'react';
import { TrendingUp, TrendingDown, Minus, Info } from 'lucide-react';
import { Badge, BadgeVariant } from '../common/Badge';

interface SensorCardProps {
  title: string;
  value: string | number;
  unit: string;
  optimalRange: string;
  status: string;
  statusVariant: BadgeVariant;
  trendText: string;
  trendDirection: 'up' | 'down' | 'neutral';
  icon: string | React.ReactNode;
  percentageInScale: number; // 0-100 for gauge bar
  optimalMinPct?: number; // range marker
  optimalMaxPct?: number;
  colorScheme: 'emerald' | 'amber' | 'sky' | 'purple';
}

export const SensorCard: React.FC<SensorCardProps> = ({
  title,
  value,
  unit,
  optimalRange,
  status,
  statusVariant,
  trendText,
  trendDirection,
  icon,
  percentageInScale,
  optimalMinPct = 30,
  optimalMaxPct = 70,
  colorScheme,
}) => {
  const colorMap = {
    emerald: {
      border: 'hover:border-emerald-300',
      bgLight: 'bg-emerald-50/70',
      textAccent: 'text-emerald-700',
      barFill: 'bg-emerald-500',
    },
    amber: {
      border: 'hover:border-amber-300',
      bgLight: 'bg-amber-50/70',
      textAccent: 'text-amber-700',
      barFill: 'bg-amber-500',
    },
    sky: {
      border: 'hover:border-sky-300',
      bgLight: 'bg-sky-50/70',
      textAccent: 'text-sky-700',
      barFill: 'bg-sky-500',
    },
    purple: {
      border: 'hover:border-purple-300',
      bgLight: 'bg-purple-50/70',
      textAccent: 'text-purple-700',
      barFill: 'bg-purple-500',
    },
  };

  const currentTheme = colorMap[colorScheme];

  return (
    <div className={`bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs transition-all duration-200 ${currentTheme.border} hover:-translate-y-0.5 hover:shadow-md`}>
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className={`w-10 h-10 rounded-xl ${currentTheme.bgLight} flex items-center justify-center text-xl`}>
            {icon}
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">{title}</h4>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight font-mono">
                {value}
              </span>
              <span className="text-sm font-semibold text-slate-500">{unit}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-end gap-1">
          <Badge variant={statusVariant} dot>
            {status}
          </Badge>
          <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
            {trendDirection === 'up' && <TrendingUp className="w-3 h-3 text-emerald-600" />}
            {trendDirection === 'down' && <TrendingDown className="w-3 h-3 text-amber-600" />}
            {trendDirection === 'neutral' && <Minus className="w-3 h-3 text-slate-400" />}
            <span>{trendText}</span>
          </div>
        </div>
      </div>

      {/* Visual scale / gauge bar with optimal range marked */}
      <div className="mt-4 pt-3 border-t border-slate-100">
        <div className="flex justify-between items-center text-[11px] text-slate-400 mb-1.5 font-medium">
          <span>Optimal: <strong className="text-slate-600 font-semibold">{optimalRange}</strong></span>
          <span className="font-mono text-slate-500">{Math.round(percentageInScale)}% capacity</span>
        </div>

        <div className="relative w-full h-2 rounded-full bg-slate-100 overflow-hidden">
          {/* Target band highlight */}
          <div 
            className="absolute top-0 bottom-0 bg-emerald-100/80 rounded-full"
            style={{ 
              left: `${optimalMinPct}%`, 
              width: `${Math.max(5, optimalMaxPct - optimalMinPct)}%` 
            }}
            title="Target optimal zone"
          />
          {/* Current reading fill */}
          <div
            className={`h-full rounded-full transition-all duration-700 ease-out ${currentTheme.barFill}`}
            style={{ width: `${Math.min(100, Math.max(0, percentageInScale))}%` }}
          />
        </div>
      </div>
    </div>
  );
};
