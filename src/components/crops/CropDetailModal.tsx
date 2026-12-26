import React from 'react';
import { CropEvaluation } from '../../types/crop';
import { Modal } from '../common/Modal';
import { Badge, BadgeVariant } from '../common/Badge';
import { 
  Droplets, 
  Thermometer, 
  FlaskConical, 
  Wind, 
  CheckCircle, 
  AlertTriangle, 
  Clock, 
  Sprout, 
  Calendar, 
  Lightbulb, 
  ShieldCheck 
} from 'lucide-react';

interface CropDetailModalProps {
  evaluation: CropEvaluation | null;
  onClose: () => void;
}

export const CropDetailModal: React.FC<CropDetailModalProps> = ({
  evaluation,
  onClose,
}) => {
  if (!evaluation) return null;

  const { crop, suitability, status, comparison, recommendation } = evaluation;

  const statusVariantMap: Record<string, BadgeVariant> = {
    Optimal: 'success',
    'Slightly Dry': 'warning',
    'Slightly Wet': 'info',
    'Slightly High': 'warning',
    'Slightly Low': 'info',
    Suboptimal: 'warning',
    Critical: 'danger',
    Unsuitable: 'danger',
  };

  const getStatusIcon = (st: string) => {
    if (st === 'Optimal') return <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />;
    return <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />;
  };

  return (
    <Modal
      isOpen={!!evaluation}
      onClose={onClose}
      title={`${crop.emoji} ${crop.name} — Agronomic Profile`}
      subtitle={`${crop.scientificName} • ${crop.category} • Match Score: ${suitability}%`}
      maxWidth="2xl"
    >
      <div className="space-y-6">
        
        {/* Top summary card */}
        <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="text-4xl p-3 bg-white rounded-2xl shadow-xs border border-emerald-200/60">
              {crop.emoji}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-black text-emerald-950 font-mono">{suitability}%</span>
                <Badge variant={suitability >= 80 ? 'success' : suitability >= 60 ? 'warning' : 'danger'}>
                  {status}
                </Badge>
              </div>
              <p className="text-xs text-emerald-800 mt-1 max-w-sm">
                {crop.description}
              </p>
            </div>
          </div>

          <div className="flex sm:flex-col items-center sm:items-end gap-2 text-xs font-semibold text-emerald-800 shrink-0">
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-emerald-600" />
              <span>{crop.growthPeriodDays} Days Cycle</span>
            </span>
            <span className="flex items-center gap-1">
              <Droplets className="w-3.5 h-3.5 text-emerald-600" />
              <span>{crop.waterRequirement} Water Need</span>
            </span>
          </div>
        </div>

        {/* Current vs Ideal Comparison Table */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <h4 className="text-sm font-bold text-slate-900 tracking-tight">
              Current vs. Ideal Conditions
            </h4>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            
            {/* Temperature Comparison */}
            <div className="p-3.5 rounded-xl border border-slate-200/80 bg-white hover:border-slate-300 transition-colors">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <Thermometer className="w-4 h-4 text-amber-500" />
                  <span>Temperature</span>
                </div>
                <Badge variant={statusVariantMap[comparison.temperature.status] || 'neutral'} size="sm">
                  {comparison.temperature.status}
                </Badge>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500">Current: <strong className="text-slate-900 font-mono text-sm">{comparison.temperature.current !== null ? `${comparison.temperature.current}°C` : 'Not measured'}</strong></span>
                <span className="text-slate-500">Ideal: <strong className="text-slate-700 font-mono">{comparison.temperature.ideal}</strong></span>
              </div>
            </div>

            {/* Moisture Comparison */}
            <div className="p-3.5 rounded-xl border border-slate-200/80 bg-white hover:border-slate-300 transition-colors">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <Droplets className="w-4 h-4 text-emerald-500" />
                  <span>Soil Moisture</span>
                </div>
                <Badge variant={statusVariantMap[comparison.moisture.status] || 'neutral'} size="sm">
                  {comparison.moisture.status}
                </Badge>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500">Current: <strong className="text-slate-900 font-mono text-sm">{comparison.moisture.current}%</strong></span>
                <span className="text-slate-500">Ideal: <strong className="text-slate-700 font-mono">{comparison.moisture.ideal}</strong></span>
              </div>
            </div>

            {/* pH Comparison */}
            <div className="p-3.5 rounded-xl border border-slate-200/80 bg-white hover:border-slate-300 transition-colors">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <FlaskConical className="w-4 h-4 text-purple-500" />
                  <span>Soil pH</span>
                </div>
                <Badge variant={statusVariantMap[comparison.ph.status] || 'neutral'} size="sm">
                  {comparison.ph.status}
                </Badge>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500">Current: <strong className="text-slate-900 font-mono text-sm">{comparison.ph.current !== null ? comparison.ph.current : 'Not measured'}</strong></span>
                <span className="text-slate-500">Ideal: <strong className="text-slate-700 font-mono">{comparison.ph.ideal}</strong></span>
              </div>
            </div>

            {/* Humidity Comparison */}
            <div className="p-3.5 rounded-xl border border-slate-200/80 bg-white hover:border-slate-300 transition-colors">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <Wind className="w-4 h-4 text-sky-500" />
                  <span>Air Humidity</span>
                </div>
                <Badge variant={statusVariantMap[comparison.humidity.status] || 'neutral'} size="sm">
                  {comparison.humidity.status}
                </Badge>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500">Current: <strong className="text-slate-900 font-mono text-sm">{comparison.humidity.current !== null ? `${comparison.humidity.current}%` : 'Not measured'}</strong></span>
                <span className="text-slate-500">Ideal: <strong className="text-slate-700 font-mono">{comparison.humidity.ideal}</strong></span>
              </div>
            </div>

          </div>
        </div>

        {/* AI Recommendation Box */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
          <div className="flex items-center gap-2 mb-1.5">
            <Lightbulb className="w-4 h-4 text-amber-500" />
            <h5 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Agronomic Recommendation
            </h5>
          </div>
          <p className="text-xs text-slate-700 leading-relaxed font-medium">
            "{recommendation}"
          </p>
        </div>

        {/* Agronomic Tips */}
        <div>
          <h5 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">
            Field Cultivation Best Practices
          </h5>
          <ul className="space-y-1.5">
            {crop.agronomicTips.map((tip, idx) => (
              <li key={idx} className="flex items-start gap-2 text-xs text-slate-600">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Bottom Actions */}
        <div className="pt-3 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors"
          >
            Close Profile
          </button>
        </div>

      </div>
    </Modal>
  );
};
