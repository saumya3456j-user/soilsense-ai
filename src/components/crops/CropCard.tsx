import React from 'react';
import { CropEvaluation } from '../../types/crop';
import { Badge, BadgeVariant } from '../common/Badge';
import { Droplets, Thermometer, FlaskConical, ArrowRight, CheckCircle2 } from 'lucide-react';

interface CropCardProps {
  evaluation: CropEvaluation;
  onSelect: (evaluation: CropEvaluation) => void;
  rank?: number;
}

export const CropCard: React.FC<CropCardProps> = ({ evaluation, onSelect, rank }) => {
  const { crop, suitability, status, reason } = evaluation;

  let badgeVariant: BadgeVariant = 'neutral';
  let progressColor = 'bg-emerald-500';
  let textColor = 'text-emerald-700';

  if (suitability >= 88) {
    badgeVariant = 'success';
    progressColor = 'bg-emerald-500';
    textColor = 'text-emerald-700';
  } else if (suitability >= 75) {
    badgeVariant = 'emerald';
    progressColor = 'bg-emerald-600';
    textColor = 'text-emerald-600';
  } else if (suitability >= 55) {
    badgeVariant = 'warning';
    progressColor = 'bg-amber-500';
    textColor = 'text-amber-700';
  } else {
    badgeVariant = 'danger';
    progressColor = 'bg-rose-500';
    textColor = 'text-rose-700';
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs hover:shadow-md hover:border-emerald-300 transition-all duration-200 flex flex-col justify-between group">
      <div>
        {/* Header with Emoji, Name, Rank and Suitability % */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50/70 border border-emerald-100 flex items-center justify-center text-2xl shadow-2xs group-hover:scale-110 transition-transform">
              {crop.emoji}
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h4 className="text-base font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                  {crop.name}
                </h4>
                {rank && (
                  <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                    #{rank}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 italic">{crop.scientificName}</p>
            </div>
          </div>

          <div className="text-right">
            <div className={`text-xl font-extrabold ${textColor} font-mono`}>
              {suitability}%
            </div>
            <Badge variant={badgeVariant} size="sm">
              {status}
            </Badge>
          </div>
        </div>

        {/* Suitability Progress Bar */}
        <div className="mt-3.5 w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-700 ${progressColor}`}
            style={{ width: `${suitability}%` }}
          />
        </div>

        {/* Why it is recommended */}
        <p className="mt-3 text-xs text-slate-600 line-clamp-2 leading-relaxed">
          {reason}
        </p>

        {/* Parameters Grid */}
        <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 text-center text-[11px]">
          <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
            <div className="flex items-center justify-center gap-1 text-slate-400 mb-0.5">
              <Droplets className="w-3 h-3 text-emerald-500" />
              <span>Moisture</span>
            </div>
            <span className="font-bold text-slate-700 font-mono">
              {crop.idealConditions.moisture.min}-{crop.idealConditions.moisture.max}%
            </span>
          </div>

          <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
            <div className="flex items-center justify-center gap-1 text-slate-400 mb-0.5">
              <Thermometer className="w-3 h-3 text-amber-500" />
              <span>Temp</span>
            </div>
            <span className="font-bold text-slate-700 font-mono">
              {crop.idealConditions.temperature.min}-{crop.idealConditions.temperature.max}°C
            </span>
          </div>

          <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
            <div className="flex items-center justify-center gap-1 text-slate-400 mb-0.5">
              <FlaskConical className="w-3 h-3 text-purple-500" />
              <span>Soil pH</span>
            </div>
            <span className="font-bold text-slate-700 font-mono">
              {crop.idealConditions.ph.min}-{crop.idealConditions.ph.max}
            </span>
          </div>
        </div>
      </div>

      {/* Button */}
      <button
        onClick={() => onSelect(evaluation)}
        className="mt-4 w-full flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-50 hover:bg-emerald-600 text-slate-700 hover:text-white text-xs font-bold border border-slate-200 hover:border-emerald-600 transition-all group/btn"
      >
        <span>View Details & Comparison</span>
        <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform" />
      </button>
    </div>
  );
};
