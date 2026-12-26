import React, { useState, useEffect } from 'react';
import {
  Bell,
  Sliders,
  Wrench,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Clock,
  ChevronDown,
  ChevronUp,
  Info,
} from 'lucide-react';
import { useSensor } from '../../context/SensorContext';
import { CROPS_DATABASE } from '../../data/cropsDatabase';
import { GROWTH_STAGE_LABELS, GrowthStageId, rawAdcToMoisturePercent } from '../../data/sensorThresholds';
import { Badge } from '../common/Badge';

export const ThresholdAlertPanel: React.FC = () => {
  const {
    currentReading,
    selectedCropId,
    setSelectedCropId,
    growthStage,
    setGrowthStage,
    moistureConfig,
    temperatureConfig,
    updateThresholdConfig,
    resetThresholdDefaults,
    calibration,
    updateCalibration,
    moistureClassification,
    temperatureClassification,
    dynamicTargets,
    alertHistory,
  } = useSensor();

  const [showSettings, setShowSettings] = useState(false);
  const [showCalibration, setShowCalibration] = useState(false);
  const [dryDraft, setDryDraft] = useState(String(calibration.dryValue));
  const [wetDraft, setWetDraft] = useState(String(calibration.wetValue));
  const [calError, setCalError] = useState<string | null>(null);

  useEffect(() => {
    setDryDraft(String(calibration.dryValue));
    setWetDraft(String(calibration.wetValue));
  }, [calibration.dryValue, calibration.wetValue]);

  const handleSaveCalibration = async (e: React.FormEvent) => {
    e.preventDefault();
    const dry = Number(dryDraft);
    const wet = Number(wetDraft);
    if (!Number.isFinite(dry) || !Number.isFinite(wet) || dry === wet || dry < 0 || dry > 4095 || wet < 0 || wet > 4095) {
      setCalError('Dry and wet ADC values must be distinct integers between 0 and 4095.');
      return;
    }
    setCalError(null);
    await updateCalibration({ dryValue: Math.round(dry), wetValue: Math.round(wet) });
  };

  const previewConversion =
    currentReading.moistureRaw !== null && currentReading.moistureRaw !== undefined
      ? rawAdcToMoisturePercent(currentReading.moistureRaw, Number(dryDraft), Number(wetDraft))
      : null;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-5">
      {/* Header & Crop / Growth Stage Selectors */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 border border-amber-200/70 flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                Dynamic Thresholds, Calibration & Intelligent Alerts
              </h3>
              <Badge variant={dynamicTargets.isCropSpecific ? 'success' : 'info'} size="sm" dot>
                {dynamicTargets.isCropSpecific ? `Crop Target: ${dynamicTargets.cropName}` : 'General Defaults'}
              </Badge>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Hysteresis ({moistureConfig.hysteresis}% moisture / {temperatureConfig.hysteresis}°C temp) and {moistureConfig.consecutiveRequired}-reading confirmation prevent false alert flapping.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Target crop for thresholds"
            value={selectedCropId ?? ''}
            onChange={(e) => setSelectedCropId(e.target.value === '' ? null : e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 focus:outline-emerald-500"
          >
            <option value="">-- General Monitoring Defaults --</option>
            {CROPS_DATABASE.map((c) => (
              <option key={c.id} value={c.id}>
                {c.emoji} {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Crop growth stage"
            value={growthStage}
            onChange={(e) => setGrowthStage(e.target.value as GrowthStageId)}
            disabled={!selectedCropId}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 disabled:opacity-50 text-xs font-semibold text-slate-700 focus:outline-emerald-500"
          >
            {(Object.keys(GROWTH_STAGE_LABELS) as GrowthStageId[]).map((stageId) => (
              <option key={stageId} value={stageId}>
                {GROWTH_STAGE_LABELS[stageId]}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowSettings((s) => !s)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
          >
            <Sliders className="w-3.5 h-3.5 text-emerald-600" />
            <span>Thresholds</span>
            {showSettings ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => setShowCalibration((s) => !s)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
          >
            <Wrench className="w-3.5 h-3.5 text-amber-600" />
            <span>Calibration</span>
            {showCalibration ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Current Moisture & Temperature Band Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700">Soil Moisture Monitoring Band</span>
            <Badge
              variant={
                moistureClassification.tone === 'emerald'
                  ? 'success'
                  : moistureClassification.tone === 'amber'
                  ? 'warning'
                  : moistureClassification.tone === 'sky'
                  ? 'info'
                  : 'danger'
              }
              size="sm"
              dot
            >
              {moistureClassification.status}
            </Badge>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black font-mono text-slate-900">
              {currentReading.soilMoisture}%
            </span>
            <span className="text-[11px] text-slate-500">
              Target ({dynamicTargets.sourceLabel}):{' '}
              <strong className="text-slate-700">
                {dynamicTargets.moistureMin}–{dynamicTargets.moistureMax}%
              </strong>
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1 pt-1 text-[10px] font-semibold text-center">
            <div className="py-1 rounded bg-rose-100 text-rose-800">0–{moistureConfig.veryDryMax}<br />Very Dry</div>
            <div className="py-1 rounded bg-amber-100 text-amber-800">{moistureConfig.veryDryMax + 1}–{moistureConfig.lowMax}<br />Low</div>
            <div className="py-1 rounded bg-emerald-100 text-emerald-800">{moistureConfig.lowMax + 1}–{moistureConfig.moderateMax}<br />Moderate</div>
            <div className="py-1 rounded bg-sky-100 text-sky-800">{moistureConfig.moderateMax + 1}–{moistureConfig.highMax}<br />High</div>
            <div className="py-1 rounded bg-purple-100 text-purple-800">{moistureConfig.highMax + 1}–100<br />Very High</div>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700">Soil Temperature Monitoring Band</span>
            <Badge
              variant={
                temperatureClassification.tone === 'emerald'
                  ? 'success'
                  : temperatureClassification.tone === 'amber'
                  ? 'warning'
                  : temperatureClassification.tone === 'sky' || temperatureClassification.tone === 'indigo'
                  ? 'info'
                  : temperatureClassification.tone === 'neutral'
                  ? 'neutral'
                  : 'danger'
              }
              size="sm"
              dot
            >
              {temperatureClassification.status}
            </Badge>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black font-mono text-slate-900">
              {currentReading.temperature !== null ? `${currentReading.temperature}°C` : 'Unavailable'}
            </span>
            <span className="text-[11px] text-slate-500">
              Target ({dynamicTargets.sourceLabel}):{' '}
              <strong className="text-slate-700">
                {dynamicTargets.temperatureMin}–{dynamicTargets.temperatureMax}°C
              </strong>
            </span>
          </div>
          <div className="grid grid-cols-7 gap-1 pt-1 text-[9px] font-semibold text-center">
            <div className="py-1 rounded bg-sky-100 text-sky-900">&lt;{temperatureConfig.veryColdMax}<br />V.Cold</div>
            <div className="py-1 rounded bg-sky-50 text-sky-800">{temperatureConfig.veryColdMax}–{temperatureConfig.coldMax}<br />Cold</div>
            <div className="py-1 rounded bg-indigo-50 text-indigo-800">{temperatureConfig.coldMax}–{temperatureConfig.coolMax}<br />Cool</div>
            <div className="py-1 rounded bg-emerald-100 text-emerald-800">{temperatureConfig.coolMax}–{temperatureConfig.moderateMax}<br />Mod</div>
            <div className="py-1 rounded bg-amber-50 text-amber-800">{temperatureConfig.moderateMax}–{temperatureConfig.warmMax}<br />Warm</div>
            <div className="py-1 rounded bg-amber-100 text-amber-900">{temperatureConfig.warmMax}–{temperatureConfig.hotMax}<br />Hot</div>
            <div className="py-1 rounded bg-rose-100 text-rose-900">&gt;{temperatureConfig.hotMax}<br />V.Hot</div>
          </div>
        </div>
      </div>

      {/* Collapsible Configurable Threshold Editor */}
      {showSettings && (
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900">
              Configure Threshold Boundaries & Hysteresis
            </span>
            <button
              type="button"
              onClick={resetThresholdDefaults}
              className="flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Initial Defaults</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase">Very Dry Max (%)</span>
              <input
                type="number"
                value={moistureConfig.veryDryMax}
                onChange={(e) => updateThresholdConfig({ moisture: { veryDryMax: Number(e.target.value) } })}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-mono font-bold"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase">Low Max (%)</span>
              <input
                type="number"
                value={moistureConfig.lowMax}
                onChange={(e) => updateThresholdConfig({ moisture: { lowMax: Number(e.target.value) } })}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-mono font-bold"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase">Moderate Max (%)</span>
              <input
                type="number"
                value={moistureConfig.moderateMax}
                onChange={(e) => updateThresholdConfig({ moisture: { moderateMax: Number(e.target.value) } })}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-mono font-bold"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase">High Max (%)</span>
              <input
                type="number"
                value={moistureConfig.highMax}
                onChange={(e) => updateThresholdConfig({ moisture: { highMax: Number(e.target.value) } })}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-mono font-bold"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase">Hysteresis (%)</span>
              <input
                type="number"
                step="0.5"
                min="0"
                max="10"
                value={moistureConfig.hysteresis}
                onChange={(e) => updateThresholdConfig({ moisture: { hysteresis: Number(e.target.value) } })}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-mono font-bold"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase">Consecutive Reads</span>
              <input
                type="number"
                min="1"
                max="5"
                value={moistureConfig.consecutiveRequired}
                onChange={(e) => {
                  const n = Math.max(1, Number(e.target.value));
                  updateThresholdConfig({
                    moisture: { consecutiveRequired: n },
                    temperature: { consecutiveRequired: n },
                  });
                }}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-mono font-bold"
              />
            </label>
          </div>
        </div>
      )}

      {/* Collapsible Moisture Sensor Calibration */}
      {showCalibration && (
        <form onSubmit={handleSaveCalibration} className="p-4 rounded-xl bg-amber-50/50 border border-amber-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-900">
              ESP32 Soil Moisture ADC Calibration (12-bit: 0–4095)
            </span>
            <span className="text-[11px] font-mono text-slate-600">
              Live Raw ADC: <strong>{currentReading.moistureRaw ?? 'N/A'}</strong>
            </span>
          </div>

          <p className="text-[11px] text-slate-700 leading-relaxed">
            <Info className="w-3.5 h-3.5 inline mr-1 -mt-0.5 text-amber-600" />
            <strong>Calibration Procedure:</strong> (1) Hold the probe dry in air and record <code>moistureRaw</code> as <strong>Dry ADC</strong> (default <code>3000</code>). (2) Submerge the probe up to the white line in clean water and record <code>moistureRaw</code> as <strong>Wet ADC</strong> (default <code>1300</code>). Formula: <code>clamp(((dry - raw) / (dry - wet)) × 100, 0, 100)</code>.
          </p>

          <div className="flex flex-wrap items-end gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-[10px] font-bold text-slate-600 uppercase block">Dry ADC (0%)</span>
              <input
                type="number"
                value={dryDraft}
                onChange={(e) => setDryDraft(e.target.value)}
                className="w-28 px-2.5 py-1.5 rounded-lg border border-amber-300 bg-white font-mono font-bold"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-bold text-slate-600 uppercase block">Wet ADC (100%)</span>
              <input
                type="number"
                value={wetDraft}
                onChange={(e) => setWetDraft(e.target.value)}
                className="w-28 px-2.5 py-1.5 rounded-lg border border-amber-300 bg-white font-mono font-bold"
              />
            </label>
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold"
            >
              Save Calibration
            </button>
            {previewConversion?.valid && (
              <span className="text-[11px] text-slate-700 font-mono">
                Preview: <strong>{previewConversion.percentage}%</strong>
              </span>
            )}
          </div>

          {calError && <p className="text-xs text-rose-700 font-semibold">{calError}</p>}
        </form>
      )}

      {/* Alert History Feed */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Alert History & Recovery Log ({alertHistory.length})
          </h4>
          <span className="text-[11px] text-slate-400">
            Deduplicated • Automatic recovery logged
          </span>
        </div>

        {alertHistory.length === 0 ? (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 text-xs text-slate-500 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>No threshold alerts triggered yet. Conditions are stable.</span>
          </div>
        ) : (
          <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 rounded-xl border border-slate-200/80 bg-slate-50/40">
            {alertHistory.slice(0, 15).map((item, idx) => (
              <div key={`${item.alertKey}-${item.triggeredAt}-${idx}`} className="p-3 flex items-start justify-between gap-3 text-xs">
                <div className="flex items-start gap-2.5 min-w-0">
                  {item.state === 'recovered' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : item.severity === 'Critical' ? (
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900">{item.title}</span>
                      <Badge
                        variant={
                          item.state === 'recovered'
                            ? 'success'
                            : item.severity === 'Critical'
                            ? 'danger'
                            : 'warning'
                        }
                        size="sm"
                      >
                        {item.state === 'recovered' ? 'Recovered' : item.status}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5">{item.message}</p>
                  </div>
                </div>
                <div className="text-[10px] font-mono text-slate-400 shrink-0 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  <span>
                    {new Date(item.resolvedAt || item.triggeredAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
