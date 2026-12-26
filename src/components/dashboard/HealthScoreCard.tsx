import React from 'react';
import { Sparkles, ShieldCheck, AlertCircle, Droplets, Thermometer, FlaskConical, Wind } from 'lucide-react';
import { CircularScore } from '../common/CircularScore';
import { SoilHealthBreakdown } from '../../types/sensor';
import { Badge, BadgeVariant } from '../common/Badge';

interface HealthScoreCardProps {
  healthScore: SoilHealthBreakdown;
  onExploreMore?: () => void;
}

export const HealthScoreCard: React.FC<HealthScoreCardProps> = ({
  healthScore,
  onExploreMore,
}) => {
  const { score, status, moistureGrade, temperatureGrade, phGrade, humidityGrade, summary } = healthScore;

  const statusVariantMap: Record<string, BadgeVariant> = {
    Exceptional: 'success',
    Healthy: 'success',
    Good: 'emerald',
    Suboptimal: 'warning',
    Critical: 'danger',
  };

  const gradeColors: Record<string, string> = {
    Optimal: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    Good: 'text-emerald-600 bg-emerald-50/70 border-emerald-100',
    Low: 'text-amber-700 bg-amber-50 border-amber-200',
    High: 'text-amber-700 bg-amber-50 border-amber-200',
    Critical: 'text-rose-700 bg-rose-50 border-rose-200',
    Acidic: 'text-purple-700 bg-purple-50 border-purple-200',
    Alkaline: 'text-indigo-700 bg-indigo-50 border-indigo-200',
    Dry: 'text-amber-700 bg-amber-50 border-amber-200',
    Excessive: 'text-sky-700 bg-sky-50 border-sky-200',
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs relative overflow-hidden">
      {/* Subtle background ambient blob */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-50/60 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />

      <div className="flex flex-col lg:flex-row items-center gap-8 relative z-10">
        
        {/* Left: Animated Circular Meter */}
        <div className="flex flex-col items-center shrink-0">
          <CircularScore score={score} size={190} strokeWidth={16} label="Health Index" sublabel="Agronomic Quality" />
          <div className="mt-3 flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">Status:</span>
            <Badge variant={statusVariantMap[status] || 'neutral'} size="md" dot>
              {status}
            </Badge>
          </div>
        </div>

        {/* Right: Breakdown & AI Explanation */}
        <div className="flex-1 w-full space-y-4">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 tracking-tight">Soil Health Score</h3>
                  <p className="text-xs text-slate-500">Real-time aggregate index synthesized from IoT sensors</p>
                </div>
              </div>
              {onExploreMore && (
                <button
                  onClick={onExploreMore}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 transition-colors hidden sm:block"
                >
                  View Details →
                </button>
              )}
            </div>
          </div>

          {/* 4 Factor Pills */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className={`p-2.5 rounded-xl border flex items-center gap-2.5 ${gradeColors[moistureGrade] || 'bg-slate-50'}`}>
              <Droplets className="w-4 h-4 shrink-0 text-emerald-600" />
              <div>
                <div className="text-[10px] uppercase font-bold text-slate-400">Moisture</div>
                <div className="text-xs font-bold">{moistureGrade}</div>
              </div>
            </div>

            <div className={`p-2.5 rounded-xl border flex items-center gap-2.5 ${gradeColors[temperatureGrade] || 'bg-slate-50'}`}>
              <Thermometer className="w-4 h-4 shrink-0 text-amber-600" />
              <div>
                <div className="text-[10px] uppercase font-bold text-slate-400">Temperature</div>
                <div className="text-xs font-bold">{temperatureGrade}</div>
              </div>
            </div>

            <div className={`p-2.5 rounded-xl border flex items-center gap-2.5 ${gradeColors[phGrade] || 'bg-slate-50'}`}>
              <FlaskConical className="w-4 h-4 shrink-0 text-purple-600" />
              <div>
                <div className="text-[10px] uppercase font-bold text-slate-400">pH Level</div>
                <div className="text-xs font-bold">{phGrade}</div>
              </div>
            </div>

            <div className={`p-2.5 rounded-xl border flex items-center gap-2.5 ${gradeColors[humidityGrade] || 'bg-slate-50'}`}>
              <Wind className="w-4 h-4 shrink-0 text-sky-600" />
              <div>
                <div className="text-[10px] uppercase font-bold text-slate-400">Humidity</div>
                <div className="text-xs font-bold">{humidityGrade}</div>
              </div>
            </div>
          </div>

          {/* Explanation Box */}
          <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="text-xs text-slate-700 leading-relaxed">
              <span className="font-bold text-slate-900 mr-1">Agronomic Assessment:</span>
              {summary}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
