import React, { useState } from 'react';
import { useSensor } from '../context/SensorContext';
import { SensorCard } from '../components/dashboard/SensorCard';
import { HealthScoreCard } from '../components/dashboard/HealthScoreCard';
import { LiveSensorChart } from '../components/dashboard/LiveSensorChart';
import { AIInsightsWidget } from '../components/dashboard/AIInsightsWidget';
import { SoilPhPanel } from '../components/dashboard/SoilPhPanel';
import { SiteEnvironmentPanel } from '../components/dashboard/SiteEnvironmentPanel';
import { ThresholdAlertPanel } from '../components/dashboard/ThresholdAlertPanel';
import { CropCard } from '../components/crops/CropCard';
import { CropDetailModal } from '../components/crops/CropDetailModal';
import { CropEvaluation } from '../types/crop';
import { ManualEntryCard } from '../components/dashboard/ManualEntryCard';
import { RegionSelector } from '../components/common/RegionSelector';
import { ESP32ConnectModal } from '../components/iot/ESP32ConnectModal';
import {
  Droplets,
  Sparkles,
  ArrowRight,
  ShieldAlert,
  Clock,
  Cpu,
  MapPin,
  PowerOff,
  Radio,
  RefreshCw,
} from 'lucide-react';
import { BadgeVariant } from '../components/common/Badge';

interface DashboardPageProps {
  onNavigateTo: (pageId: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigateTo }) => {
  const {
    currentReading,
    previousReading,
    healthScore,
    cropEvaluations,
    irrigationAnalysis,
    alerts,
    dataSourceMode,
    setDataSourceMode,
    esp32ConnectionState,
    esp32Endpoint,
    esp32LastReceivedAt,
    lastUpdatedSecondsAgo,
    backendOnline,
    selectedRegion,
    selectedSoilType,
    weatherData,
    weatherStatus,
    phAnalysis,
    phSource,
    moistureClassification,
    temperatureClassification,
    dynamicTargets,
  } = useSensor();

  const [selectedCrop, setSelectedCrop] = useState<CropEvaluation | null>(null);
  const [isConnectModalOpen, setIsConnectModalOpen] = useState<boolean>(false);

  const getTrend = (current: number | null, prev: number | null | undefined, unit: string) => {
    if (current === null || prev === undefined || prev === null) {
      return { text: '—', dir: 'neutral' as const };
    }
    const diff = +(current - prev).toFixed(1);
    if (diff > 0) return { text: `↑ +${diff}${unit}`, dir: 'up' as const };
    if (diff < 0) return { text: `↓ ${diff}${unit}`, dir: 'down' as const };
    return { text: '→ 0.0', dir: 'neutral' as const };
  };

  const moistTrend = getTrend(currentReading.soilMoisture, previousReading?.soilMoisture, '%');
  const tempTrend = getTrend(currentReading.temperature, previousReading?.temperature, '°C');
  const phTrend = getTrend(
    phSource === 'esp32' ? currentReading.ph : null,
    phSource === 'esp32' ? previousReading?.ph : null,
    ''
  );

  const toneToBadgeVariant = (tone: string): BadgeVariant => {
    if (tone === 'emerald') return 'success';
    if (tone === 'amber') return 'warning';
    if (tone === 'rose') return 'danger';
    if (tone === 'sky' || tone === 'indigo' || tone === 'purple') return 'info';
    return 'neutral';
  };

  const moistStatus =
    currentReading.moistureConnected === false ? 'Probe Offline' : moistureClassification.status;
  const moistVariant: BadgeVariant =
    currentReading.moistureConnected === false
      ? 'danger'
      : toneToBadgeVariant(moistureClassification.tone);

  const tempStatus =
    currentReading.temperature === null ? 'Not Connected' : temperatureClassification.status;
  const tempVariant: BadgeVariant =
    currentReading.temperature === null
      ? 'neutral'
      : toneToBadgeVariant(temperatureClassification.tone);

  // Air Humidity comes strictly from Weather API (or Demo mode when Demo is active)
  const displayAirHumidity = weatherData?.airHumidity ?? (dataSourceMode === 'demo' ? currentReading.humidity : null);
  const airHumidityStatus =
    displayAirHumidity === null
      ? 'Unavailable'
      : weatherStatus === 'stale'
      ? 'Stale Weather'
      : displayAirHumidity > 85
      ? 'Excessive'
      : displayAirHumidity < 40
      ? 'Dry'
      : 'Weather Live';
  const airHumidityVariant: BadgeVariant =
    displayAirHumidity === null
      ? 'neutral'
      : weatherStatus === 'stale'
      ? 'warning'
      : displayAirHumidity > 85
      ? 'warning'
      : 'info';

  // Soil pH card strictly distinguishes sensor vs manual vs soil-type reference
  const phDisplayValue =
    phSource === 'esp32' || phSource === 'manual'
      ? phAnalysis.ph.toFixed(2)
      : selectedSoilType
      ? `${selectedSoilType.phMin.toFixed(1)}–${selectedSoilType.phMax.toFixed(1)}`
      : '6.0–7.5';
  const phStatusLabel =
    phSource === 'esp32'
      ? phAnalysis.classification
      : phSource === 'manual'
      ? `Manual • ${phAnalysis.classification}`
      : selectedSoilType
      ? 'Est. Soil Ref'
      : 'General Ref';
  const phVariant: BadgeVariant =
    phSource === 'reference'
      ? 'warning'
      : phAnalysis.classificationTone === 'emerald'
      ? 'success'
      : phAnalysis.classificationTone === 'amber'
      ? 'warning'
      : phAnalysis.classificationTone === 'purple'
      ? 'info'
      : 'danger';

  const topCrops = cropEvaluations.slice(0, 3);
  const criticalAlert = alerts.find((a) => a.severity === 'Critical');

  const formattedLastTimestamp = esp32LastReceivedAt
    ? new Date(esp32LastReceivedAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : 'Never';

  const connectionLabel =
    esp32ConnectionState === 'connected'
      ? 'ONLINE'
      : esp32ConnectionState === 'reconnecting'
      ? 'RECONNECTING'
      : esp32ConnectionState === 'connecting'
      ? 'CONNECTING'
      : 'OFFLINE';

  return (
    <div className="space-y-6 pb-12">
      {criticalAlert && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 flex items-start justify-between gap-3 animate-in fade-in">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-rose-600 mt-0.5 shrink-0" />
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-rose-700">
                Critical Threshold Triggered: {criticalAlert.title}
              </span>
              <p className="text-xs text-rose-800 mt-0.5">{criticalAlert.message}</p>
              {criticalAlert.actionRequired && (
                <span className="inline-block text-[11px] font-bold text-white bg-rose-600 px-2 py-0.5 rounded mt-1.5">
                  Recommended Action: {criticalAlert.actionRequired}
                </span>
              )}
            </div>
          </div>
          <button
            onClick={() => onNavigateTo('irrigation')}
            className="text-xs font-bold text-rose-700 hover:text-rose-900 underline shrink-0 hidden sm:inline"
          >
            Review Irrigation →
          </button>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Agricultural Intelligence Dashboard
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time ESP32 telemetry, soil-type pH reference & location-based live weather humidity
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <RegionSelector />

          <button
            onClick={() => onNavigateTo('iot')}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200/80 hover:border-emerald-300 text-slate-700 hover:text-emerald-700 text-xs font-semibold shadow-2xs transition-colors"
          >
            <Cpu className="w-3.5 h-3.5 text-emerald-600" />
            <span>ESP32 Hardware</span>
          </button>

          <button
            onClick={() => onNavigateTo('crop-advisor')}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs shadow-emerald-600/20 transition-all"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Advisor</span>
          </button>
        </div>
      </div>

      {/* Agro-Climatic Region & Live ESP32 Connection Status Strip */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <MapPin className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 font-bold text-slate-800">
              <span>Region: {selectedRegion.name}</span>
              <span className="text-slate-300">•</span>
              <span className="text-emerald-700 font-semibold">
                {selectedSoilType ? selectedSoilType.name : selectedRegion.predominantSoil}
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Climate: {selectedRegion.climateZone} • Rainfall: {selectedRegion.rainfallPattern}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border font-bold ${
              esp32ConnectionState === 'connected'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : esp32ConnectionState === 'reconnecting'
                ? 'bg-amber-50 border-amber-200 text-amber-800'
                : 'bg-slate-50 border-slate-200 text-slate-600'
            }`}
          >
            {esp32ConnectionState === 'connected' ? (
              <Radio className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
            ) : esp32ConnectionState === 'reconnecting' ? (
              <RefreshCw className="w-3.5 h-3.5 text-amber-600 animate-spin" />
            ) : (
              <PowerOff className="w-3.5 h-3.5 text-slate-400" />
            )}
            <span>ESP32: {connectionLabel}</span>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 font-mono text-[11px]">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>
              Last data: <strong>{formattedLastTimestamp}</strong>
              {dataSourceMode === 'esp32' && esp32LastReceivedAt ? ` (${lastUpdatedSecondsAgo}s ago)` : ''}
            </span>
          </div>

          <span
            className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border ${
              backendOnline
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-slate-50 text-slate-500 border-slate-200'
            }`}
          >
            {backendOnline ? 'WebSocket Live' : 'Local Mode'}
          </span>

          <button
            onClick={() => setIsConnectModalOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition-colors"
          >
            {esp32ConnectionState === 'connected' ? 'Hardware Paired' : 'Pair ESP32'}
          </button>
        </div>
      </div>

      {/* Soil Type Selection, Location Search & Live Weather Air Humidity */}
      <SiteEnvironmentPanel />

      {/* ESP32 Disconnected / Reconnecting Banner */}
      {dataSourceMode === 'esp32' && esp32ConnectionState !== 'connected' && (
        <div
          className={`p-4 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
            esp32ConnectionState === 'reconnecting'
              ? 'bg-amber-50/90 border-amber-300 text-amber-950'
              : 'bg-rose-50/80 border-rose-200 text-rose-950'
          }`}
        >
          <div className="flex items-center gap-3">
            {esp32ConnectionState === 'reconnecting' ? (
              <RefreshCw className="w-5 h-5 text-amber-600 animate-spin shrink-0" />
            ) : (
              <PowerOff className="w-5 h-5 text-rose-600 shrink-0" />
            )}
            <div>
              <span className="text-xs font-bold uppercase tracking-wider">
                {esp32ConnectionState === 'reconnecting'
                  ? 'ESP32 Connection Lost — Reconnecting...'
                  : 'ESP32 Hardware Offline'}
              </span>
              <p className="text-xs opacity-85 mt-0.5">
                {esp32ConnectionState === 'reconnecting'
                  ? `Attempting to restore telemetry from ${esp32Endpoint}. Live updates resume automatically once ESP32 responds.`
                  : 'No active ESP32 telemetry stream detected. Pair your ESP32 Wi-Fi IP or switch to Manual Mode.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setIsConnectModalOpen(true)}
              className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-2xs transition-colors"
            >
              Manage ESP32
            </button>
            <button
              onClick={() => setDataSourceMode('manual')}
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold border border-slate-200 transition-colors"
            >
              Use Manual Input
            </button>
          </div>
        </div>
      )}

      {/* Interactive Manual Sensor Input Card */}
      {dataSourceMode === 'manual' && <ManualEntryCard />}

      {/* 4 Telemetry Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <SensorCard
          title="Soil Moisture (ESP32)"
          value={currentReading.moistureConnected === false ? '--' : currentReading.soilMoisture}
          unit={currentReading.moistureConnected === false ? '' : '%'}
          optimalRange={`${dynamicTargets.moistureMin}–${dynamicTargets.moistureMax}%`}
          status={moistStatus}
          statusVariant={moistVariant}
          trendText={moistTrend.text}
          trendDirection={moistTrend.dir}
          icon="🌱"
          percentageInScale={currentReading.moistureConnected === false ? 0 : currentReading.soilMoisture}
          optimalMinPct={dynamicTargets.moistureMin}
          optimalMaxPct={dynamicTargets.moistureMax}
          colorScheme="emerald"
        />

        <SensorCard
          title="Soil Temperature (ESP32)"
          value={currentReading.temperature !== null ? currentReading.temperature : '--'}
          unit={currentReading.temperature !== null ? '°C' : ''}
          optimalRange={`${dynamicTargets.temperatureMin}–${dynamicTargets.temperatureMax}°C`}
          status={tempStatus}
          statusVariant={tempVariant}
          trendText={tempTrend.text}
          trendDirection={tempTrend.dir}
          icon="🌡️"
          percentageInScale={
            currentReading.temperature !== null
              ? Math.max(0, Math.min(100, (currentReading.temperature / 50) * 100))
              : 0
          }
          optimalMinPct={Math.max(0, Math.min(100, (dynamicTargets.temperatureMin / 50) * 100))}
          optimalMaxPct={Math.max(0, Math.min(100, (dynamicTargets.temperatureMax / 50) * 100))}
          colorScheme="amber"
        />

        <SensorCard
          title="Air Humidity (Weather API)"
          value={displayAirHumidity !== null ? displayAirHumidity : '--'}
          unit={displayAirHumidity !== null ? '%' : ''}
          optimalRange="50–75%"
          status={airHumidityStatus}
          statusVariant={airHumidityVariant}
          trendText={weatherData ? weatherData.weatherCondition : 'Select location'}
          trendDirection="neutral"
          icon="💧"
          percentageInScale={displayAirHumidity ?? 0}
          optimalMinPct={50}
          optimalMaxPct={75}
          colorScheme="sky"
        />

        <SensorCard
          title="Soil pH"
          value={phDisplayValue}
          unit={phSource === 'reference' ? 'ref' : 'pH'}
          optimalRange={
            selectedSoilType
              ? `${selectedSoilType.phMin.toFixed(1)}–${selectedSoilType.phMax.toFixed(1)}`
              : '6.0–7.5'
          }
          status={phStatusLabel}
          statusVariant={phVariant}
          trendText={phTrend.text}
          trendDirection={phTrend.dir}
          icon="⚗️"
          percentageInScale={(phAnalysis.ph / 14) * 100}
          optimalMinPct={((selectedSoilType?.phMin ?? 6.0) / 14) * 100}
          optimalMaxPct={((selectedSoilType?.phMax ?? 7.5) / 14) * 100}
          colorScheme="purple"
        />
      </div>

      {/* Large Soil Health Score Section */}
      <HealthScoreCard
        healthScore={healthScore}
        onExploreMore={() => onNavigateTo('soil-health')}
      />

      {/* Real-Time Sensor Graphs */}
      <LiveSensorChart />

      {/* Threshold Monitoring, Calibration & Intelligent Alert System */}
      <ThresholdAlertPanel />

      {/* Soil pH Reference & Intelligent Quality Analysis */}
      <SoilPhPanel />

      {/* AI Farming Insights */}
      <AIInsightsWidget onNavigateToAdvisor={() => onNavigateTo('crop-advisor')} />

      {/* AI Crop Advisor Preview Section */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-emerald-600" />
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                AI Crop Advisor Recommendations
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Considers ESP32 soil moisture & temperature, {selectedSoilType ? selectedSoilType.name : 'soil'}, and local weather conditions
            </p>
          </div>

          <button
            onClick={() => onNavigateTo('crop-advisor')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 transition-colors"
          >
            <span>View All Crops ({cropEvaluations.length})</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-5">
          {topCrops.map((evalItem, idx) => (
            <CropCard
              key={evalItem.crop.id}
              evaluation={evalItem}
              rank={idx + 1}
              onSelect={(item) => setSelectedCrop(item)}
            />
          ))}
        </div>
      </div>

      {/* Smart Irrigation Quick Status Strip */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white shadow-md flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="p-3 bg-emerald-500/20 text-emerald-400 rounded-2xl border border-emerald-500/30">
            <Droplets className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                Irrigation Intelligence
              </span>
              <span className="text-white/40">•</span>
              <span className="text-xs text-emerald-200">{irrigationAnalysis.status}</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-200 mt-1 max-w-xl">
              {irrigationAnalysis.recommendation}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="text-right hidden sm:block">
            <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">
              Estimated Window
            </span>
            <div className="text-sm font-bold text-emerald-300 font-mono">
              {irrigationAnalysis.nextIrrigationEstimate}
            </div>
          </div>

          <button
            onClick={() => onNavigateTo('irrigation')}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs"
          >
            Manage Irrigation →
          </button>
        </div>
      </div>

      <CropDetailModal evaluation={selectedCrop} onClose={() => setSelectedCrop(null)} />
      <ESP32ConnectModal
        isOpen={isConnectModalOpen}
        onClose={() => setIsConnectModalOpen(false)}
      />
    </div>
  );
};
