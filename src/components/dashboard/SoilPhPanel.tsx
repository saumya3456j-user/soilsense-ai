import React, { useState, useEffect } from 'react';
import {
  FlaskConical,
  CheckCircle2,
  AlertTriangle,
  Info,
  RotateCcw,
  Sprout,
  Cpu,
  Sliders,
  BookOpen,
} from 'lucide-react';
import { useSensor } from '../../context/SensorContext';
import { CROPS_DATABASE } from '../../data/cropsDatabase';
import { PH_REFERENCE_DISCLAIMER } from '../../data/soilTypesDatabase';
import {
  GENERAL_PH_RANGE,
  GENERAL_PH_REFERENCE,
  NEUTRAL_PH,
} from '../../services/phAnalysisService';
import { Badge } from '../common/Badge';

export const SoilPhPanel: React.FC = () => {
  const {
    phAnalysis,
    phSource,
    manualPh,
    sensorPh,
    setManualPh,
    selectedCropId,
    setSelectedCropId,
    selectedCrop,
    selectedSoilType,
  } = useSensor();

  const [draftPh, setDraftPh] = useState<string>(phAnalysis.ph.toFixed(1));

  useEffect(() => {
    setDraftPh(phAnalysis.ph.toFixed(2));
  }, [phAnalysis.ph]);

  const indicatorPct = Math.max(0, Math.min(100, (phAnalysis.ph / 14) * 100));
  const refRange = phAnalysis.referenceRange || GENERAL_PH_RANGE;
  const refMinPct = (refRange.min / 14) * 100;
  const refMaxPct = (refRange.max / 14) * 100;
  const cropMinPct = selectedCrop ? (selectedCrop.idealConditions.ph.min / 14) * 100 : null;
  const cropMaxPct = selectedCrop ? (selectedCrop.idealConditions.ph.max / 14) * 100 : null;

  const sourceBadge =
    phSource === 'esp32'
      ? { label: 'Live ESP32 pH Sensor', variant: 'success' as const, icon: <Cpu className="w-3 h-3" /> }
      : phSource === 'manual'
      ? { label: 'Manual Lab / Test Input', variant: 'info' as const, icon: <Sliders className="w-3 h-3" /> }
      : {
          label: selectedSoilType
            ? `Estimated Soil pH Reference (${selectedSoilType.name})`
            : 'General Reference (Not Measured)',
          variant: 'warning' as const,
          icon: <BookOpen className="w-3 h-3" />,
        };

  const classificationVariant =
    phAnalysis.classificationTone === 'emerald'
      ? 'success'
      : phAnalysis.classificationTone === 'amber'
      ? 'warning'
      : phAnalysis.classificationTone === 'purple'
      ? 'info'
      : 'danger';

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(draftPh);
    if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 14) {
      setManualPh(Number(parsed.toFixed(2)));
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 border border-purple-200/70 flex items-center justify-center shrink-0">
            <FlaskConical className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                Soil pH Reference & Quality Analysis
              </h3>
              <Badge variant={sourceBadge.variant} dot>
                <span className="inline-flex items-center gap-1">
                  {sourceBadge.icon}
                  {sourceBadge.label}
                </span>
              </Badge>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Strictly separates (1) Soil-type pH reference, (2) Manual lab soil test pH, and (3) Physical ESP32 pH sensor reading.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start lg:self-auto">
          <label htmlFor="soil-ph-crop-select" className="text-xs font-semibold text-slate-500 whitespace-nowrap">
            Target Crop:
          </label>
          <select
            id="soil-ph-crop-select"
            value={selectedCropId ?? ''}
            onChange={(e) => setSelectedCropId(e.target.value || null)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 focus:outline-emerald-500"
          >
            <option value="">General Reference (No Crop Selected)</option>
            {CROPS_DATABASE.map((crop) => (
              <option key={crop.id} value={crop.id}>
                {crop.emoji} {crop.name} (pH {crop.idealConditions.ph.min.toFixed(1)}–{crop.idealConditions.ph.max.toFixed(1)})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 3 Strictly Separated pH Values */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="p-3.5 rounded-xl bg-purple-50/60 border border-purple-200/80 space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700">
            1. Estimated Soil pH Reference
          </span>
          <div className="text-lg font-black font-mono text-slate-900">
            {selectedSoilType
              ? `pH ${selectedSoilType.phMin.toFixed(1)}–${selectedSoilType.phMax.toFixed(1)}`
              : `pH ${GENERAL_PH_RANGE.min.toFixed(1)}–${GENERAL_PH_RANGE.max.toFixed(1)}`}
          </div>
          <p className="text-[11px] text-slate-600">
            {selectedSoilType
              ? `Typical range for ${selectedSoilType.name}`
              : 'General agricultural range (select soil type above)'}
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-sky-50/60 border border-sky-200/80 space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-sky-700">
            2. Manual Soil Test pH (Optional)
          </span>
          <div className="text-lg font-black font-mono text-slate-900">
            {manualPh !== null ? `pH ${manualPh.toFixed(2)}` : 'Not Entered'}
          </div>
          <p className="text-[11px] text-slate-600">
            {manualPh !== null ? 'User-entered lab or test-kit result' : 'Enter below if you have lab soil test results'}
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            3. Physical Sensor pH (ESP32)
          </span>
          <div className="text-lg font-black font-mono text-slate-900">
            {sensorPh !== null ? `pH ${sensorPh.toFixed(2)}` : 'Unavailable'}
          </div>
          <p className="text-[11px] text-slate-600">
            {sensorPh !== null
              ? 'Live reading from calibrated ESP32 probe'
              : 'No physical pH probe attached — never simulated'}
          </p>
        </div>
      </div>

      {/* Accuracy Disclaimer */}
      {phSource !== 'esp32' && (
        <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 flex items-start gap-2.5 text-xs text-amber-950">
          <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            {phSource === 'reference' ? (
              <>
                <strong>{PH_REFERENCE_DISCLAIMER}</strong>{' '}
                {selectedSoilType && (
                  <span>
                    Showing the <strong>{selectedSoilType.phMin.toFixed(1)}–{selectedSoilType.phMax.toFixed(1)}</strong> reference band for {selectedSoilType.name}.
                  </span>
                )}
              </>
            ) : (
              <>
                <strong>Using manually entered actual soil pH ({phAnalysis.ph.toFixed(2)}).</strong> Physical ESP32 pH hardware remains disconnected (`Unavailable`).
              </>
            )}
          </p>
        </div>
      )}

      {/* Summary + 0-14 Visual Scale */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-4 p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {phSource === 'esp32'
                ? 'Measured pH'
                : phSource === 'manual'
                ? 'Manual Soil Test pH'
                : 'Estimated Reference Range'}
            </span>
            <Badge variant={classificationVariant} size="sm" dot>
              {phAnalysis.classification}
            </Badge>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-black font-mono text-slate-900">
              {phAnalysis.hasActualValue
                ? phAnalysis.ph.toFixed(2)
                : phAnalysis.referenceRange
                ? phAnalysis.referenceRange.label
                : `${GENERAL_PH_RANGE.min.toFixed(1)}–${GENERAL_PH_RANGE.max.toFixed(1)}`}
            </span>
            <span className="text-xs font-semibold text-slate-500">
              ({phAnalysis.reaction})
            </span>
          </div>
          <div className="text-[11px] text-slate-600 space-y-0.5 pt-1 border-t border-slate-200/70">
            <div>Neutral soil: <strong>pH {NEUTRAL_PH.toFixed(1)}</strong> • General band: <strong>{GENERAL_PH_RANGE.min.toFixed(1)}–{GENERAL_PH_RANGE.max.toFixed(1)}</strong></div>
            <div>
              {selectedCrop ? (
                <>
                  {selectedCrop.name} ideal: <strong>{selectedCrop.idealConditions.ph.min.toFixed(1)}–{selectedCrop.idealConditions.ph.max.toFixed(1)}</strong>
                </>
              ) : (
                <>Crop target: <strong>General reference (no crop selected)</strong></>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-slate-800">Soil pH Scale (0 – 14)</span>
            <div className="flex items-center gap-3 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs border-2 border-purple-700 bg-purple-100/70" />
                {selectedSoilType ? `${selectedSoilType.name} (${refRange.min.toFixed(1)}–${refRange.max.toFixed(1)})` : 'General (6.0–7.5)'}
              </span>
              {selectedCrop && (
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs border-2 border-slate-900 bg-white" />
                  {selectedCrop.name} ({selectedCrop.idealConditions.ph.min.toFixed(1)}–{selectedCrop.idealConditions.ph.max.toFixed(1)})
                </span>
              )}
            </div>
          </div>

          <div className="relative pt-7 pb-6">
            <div
              className="absolute top-0 -translate-x-1/2 flex flex-col items-center transition-all duration-300 z-20"
              style={{ left: `${indicatorPct}%` }}
            >
              <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white text-[11px] font-mono font-bold shadow-xs whitespace-nowrap">
                {phAnalysis.hasActualValue
                  ? phAnalysis.ph.toFixed(2)
                  : `Ref ${refRange.min.toFixed(1)}–${refRange.max.toFixed(1)}`}
              </span>
              <span className="w-0 h-0 border-l-4 border-r-4 border-t-4 border-l-transparent border-r-transparent border-t-slate-900" />
            </div>

            <div
              className="relative h-5 w-full rounded-full overflow-hidden border border-slate-200 shadow-inner"
              style={{
                background:
                  'linear-gradient(90deg, #dc2626 0%, #f97316 25%, #facc15 40%, #22c55e 48%, #10b981 53%, #06b6d4 62%, #6366f1 78%, #7e22ce 100%)',
              }}
            >
              <div
                className="absolute top-0 bottom-0 border-x-2 border-purple-900/80 bg-white/25"
                style={{
                  left: `${refMinPct}%`,
                  width: `${Math.max(2, refMaxPct - refMinPct)}%`,
                }}
                title="Estimated soil-type pH reference range"
              />
              {selectedCrop && cropMinPct !== null && cropMaxPct !== null && (
                <div
                  className="absolute top-0.5 bottom-0.5 border-2 border-slate-950 rounded-xs"
                  style={{
                    left: `${cropMinPct}%`,
                    width: `${Math.max(2, cropMaxPct - cropMinPct)}%`,
                  }}
                  title={`${selectedCrop.name} pH range`}
                />
              )}
              {phAnalysis.hasActualValue && (
                <div
                  className="absolute top-0 bottom-0 w-1 bg-slate-950 ring-2 ring-white transition-all duration-300"
                  style={{ left: `calc(${indicatorPct}% - 2px)` }}
                />
              )}
            </div>

            <div className="flex justify-between text-[10px] font-mono font-semibold text-slate-500 mt-1.5">
              {[0, 2, 4, 6, 7, 8, 10, 12, 14].map((tick) => (
                <span key={tick}>{tick}</span>
              ))}
            </div>
            <div className="flex justify-between text-[10px] text-slate-400 mt-0.5">
              <span>Acidic (&lt; 7.0)</span>
              <span>Neutral (7.0)</span>
              <span>Alkaline (&gt; 7.0)</span>
            </div>
          </div>

          {phSource !== 'esp32' && (
            <form
              onSubmit={handleManualSubmit}
              className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center gap-3"
            >
              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-700">Optional: Enter Lab / Test-Kit Soil pH</span>
                  <span className="font-mono text-[11px] text-slate-500">
                    {manualPh !== null
                      ? `Manual test: ${manualPh.toFixed(2)}`
                      : selectedSoilType
                      ? `Using ${selectedSoilType.name} ref`
                      : `Using ${GENERAL_PH_REFERENCE.toFixed(1)} ref`}
                  </span>
                </div>
                <input
                  type="range"
                  min="3.0"
                  max="10.0"
                  step="0.1"
                  value={Number(draftPh) || GENERAL_PH_REFERENCE}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setDraftPh(val.toFixed(1));
                    setManualPh(val);
                  }}
                  className="w-full accent-purple-600 cursor-pointer"
                />
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <input
                  type="number"
                  min="0"
                  max="14"
                  step="0.1"
                  value={draftPh}
                  onChange={(e) => setDraftPh(e.target.value)}
                  className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono font-bold text-slate-900"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition-colors"
                >
                  Save pH
                </button>
                {manualPh !== null && (
                  <button
                    type="button"
                    onClick={() => setManualPh(null)}
                    className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600"
                    title="Clear manual test pH and return to soil-type reference"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Soil Health + Crop Compatibility */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Soil Health Explanation</span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">{phAnalysis.healthExplanation}</p>
        </div>

        {phAnalysis.cropCompatibility && (
          <div
            className={`p-4 rounded-xl border space-y-2 ${
              phAnalysis.cropCompatibility.status === 'Optimal'
                ? 'bg-emerald-50/60 border-emerald-200'
                : phAnalysis.cropCompatibility.status === 'Acceptable'
                ? 'bg-sky-50/60 border-sky-200'
                : 'bg-amber-50/70 border-amber-200'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <Sprout className="w-4 h-4 text-emerald-700" />
                {phAnalysis.cropCompatibility.cropName} Compatibility
              </span>
              <Badge
                variant={
                  phAnalysis.cropCompatibility.status === 'Optimal'
                    ? 'success'
                    : phAnalysis.cropCompatibility.status === 'Acceptable'
                    ? 'info'
                    : 'warning'
                }
                size="sm"
              >
                {phAnalysis.cropCompatibility.status}
              </Badge>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">
              {phAnalysis.cropCompatibility.explanation}
            </p>
          </div>
        )}
      </div>

      {/* Nutrient Availability + Suitable Crops + Soil Improvement */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="space-y-2.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Nutrient Availability Problems
          </h4>
          <div className="space-y-2">
            {phAnalysis.nutrients.map((item) => (
              <div key={item.nutrient} className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-800">{item.nutrient}</span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                      item.tone === 'emerald'
                        ? 'bg-emerald-100 text-emerald-800'
                        : item.tone === 'amber'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">{item.summary}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Crops Matching {phAnalysis.hasActualValue ? `pH ${phAnalysis.ph.toFixed(1)}` : 'Reference Band'}
          </h4>
          <div className="space-y-2">
            {phAnalysis.suitableCrops.slice(0, 5).map(({ crop, fit, idealRange }) => (
              <div
                key={crop.id}
                className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/70"
              >
                <div className="flex items-center gap-2">
                  <span className="text-base">{crop.emoji}</span>
                  <div>
                    <div className="text-xs font-bold text-slate-800">{crop.name}</div>
                    <div className="text-[10px] text-slate-500">Tolerance: pH {idealRange}</div>
                  </div>
                </div>
                <Badge
                  variant={fit === 'Optimal' ? 'success' : fit === 'Tolerable' ? 'info' : 'danger'}
                  size="sm"
                >
                  {fit}
                </Badge>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Soil Improvement Suggestions
          </h4>
          <div className="space-y-2">
            {phAnalysis.improvements.map((tip, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-xl border text-xs leading-relaxed ${
                  tip.priority === 'high'
                    ? 'bg-rose-50/70 border-rose-200 text-rose-950'
                    : tip.priority === 'medium'
                    ? 'bg-amber-50/70 border-amber-200 text-amber-950'
                    : 'bg-emerald-50/60 border-emerald-200 text-emerald-950'
                }`}
              >
                <strong className="flex items-center gap-1.5 font-bold mb-1">
                  {tip.priority === 'high' && <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />}
                  {tip.title}
                </strong>
                <span className="text-[11px] opacity-90">{tip.detail}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
