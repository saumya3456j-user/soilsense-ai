import React from 'react';
import { Sparkles, BrainCircuit, CheckCircle, Lightbulb, ArrowUpRight, AlertCircle, Wind } from 'lucide-react';
import { useSensor } from '../../context/SensorContext';

export const AIInsightsWidget: React.FC<{ onNavigateToAdvisor?: () => void }> = ({
  onNavigateToAdvisor,
}) => {
  const {
    currentReading,
    irrigationAnalysis,
    selectedCrop,
    selectedSoilType,
    selectedLocation,
    weatherData,
    weatherStatus,
    phAnalysis,
    dataSourceMode,
    dynamicTargets,
    moistureClassification,
    temperatureClassification,
  } = useSensor();

  const targetLabel = selectedCrop ? selectedCrop.name : 'General Monitoring Range';
  const tempRange = { min: dynamicTargets.temperatureMin, max: dynamicTargets.temperatureMax };
  const moistRange = { min: dynamicTargets.moistureMin, max: dynamicTargets.moistureMax };

  // 1. Moisture + Soil Type insight (never uses weather air humidity as soil moisture)
  let moistureInsightText = '';
  const soilText = selectedSoilType
    ? `in ${selectedSoilType.name} (${selectedSoilType.drainageProfile.toLowerCase()})`
    : '(soil type not selected — select one above for texture-specific drainage advice)';

  if (currentReading.moistureConnected === false) {
    moistureInsightText = 'ESP32 soil moisture probe appears disconnected or out of calibrated range. Inspect sensor wiring before making irrigation decisions.';
  } else if (currentReading.soilMoisture < moistRange.min) {
    moistureInsightText = `Measured soil moisture is ${currentReading.soilMoisture}% (${moistureClassification.status}) ${soilText}, below ${targetLabel} target (${moistRange.min}–${moistRange.max}%). Check irrigation requirements.`;
  } else if (currentReading.soilMoisture > moistRange.max) {
    moistureInsightText = `Measured soil moisture is ${currentReading.soilMoisture}% (${moistureClassification.status}) ${soilText}, above ${targetLabel} target (${moistRange.min}–${moistRange.max}%). Monitor drainage; avoid excess watering.`;
  } else {
    moistureInsightText = `Measured soil moisture is ${currentReading.soilMoisture}% (${moistureClassification.status}) ${soilText}, within ${targetLabel} target (${moistRange.min}–${moistRange.max}%).`;
  }

  // 2. Temperature suitability (ESP32 measurement)
  let tempInsightText = '';
  if (currentReading.temperature === null) {
    tempInsightText = `Live ESP32 temperature is unavailable (verify GPIO 4 wiring). Unable to confirm whether current soil temperature fits ${targetLabel} (${tempRange.min}–${tempRange.max}°C).`;
  } else if (currentReading.temperature > tempRange.max) {
    tempInsightText = `Measured temperature (${currentReading.temperature}°C, ${temperatureClassification.status}) exceeds ${targetLabel} target (${tempRange.min}–${tempRange.max}°C). Monitor possible heat stress and faster moisture loss.`;
  } else if (currentReading.temperature < tempRange.min) {
    tempInsightText = `Measured temperature (${currentReading.temperature}°C, ${temperatureClassification.status}) is below ${targetLabel} target (${tempRange.min}–${tempRange.max}°C). Check cold tolerance.`;
  } else {
    tempInsightText = `Measured temperature (${currentReading.temperature}°C, ${temperatureClassification.status}) is within ${targetLabel} target (${tempRange.min}–${tempRange.max}°C).`;
  }

  // 3. Soil pH insight (strictly separates reference vs manual vs physical probe)
  let phInsightText = '';
  if (phAnalysis.phSource === 'esp32') {
    phInsightText = `Measured ESP32 pH (${phAnalysis.ph.toFixed(2)}, ${phAnalysis.classification}): ${phAnalysis.cropCompatibility?.explanation || phAnalysis.healthExplanation}`;
  } else if (phAnalysis.phSource === 'manual') {
    phInsightText = `Using manual lab/test-kit pH (${phAnalysis.ph.toFixed(2)}, ${phAnalysis.classification}): ${phAnalysis.cropCompatibility?.explanation || phAnalysis.healthExplanation}`;
  } else if (selectedSoilType) {
    phInsightText = `No physical pH sensor connected. Using estimated ${selectedSoilType.name} pH reference (${selectedSoilType.phMin.toFixed(1)}–${selectedSoilType.phMax.toFixed(1)}, not an exact sample reading): ${phAnalysis.cropCompatibility?.explanation || selectedSoilType.phExplanation}`;
  } else {
    phInsightText =
      'Soil type is not selected and no physical/manual pH reading is available. Select a soil type or enter a lab test pH above for soil chemistry guidance.';
  }

  // 4. Location-Based Weather & Air Humidity (distinct from ESP32 soil moisture)
  let weatherInsightText = '';
  if (!selectedLocation) {
    weatherInsightText =
      'No field location selected. Choose a Village, Town, City, District, or State above to fetch live relative air humidity (%) from the Weather API.';
  } else if (!weatherData || weatherStatus === 'unavailable') {
    weatherInsightText = `Weather API data is currently unavailable for ${selectedLocation.displayName}. Air humidity cannot be confirmed; irrigation decisions should rely on actual ESP32 soil moisture (${currentReading.soilMoisture}%) rather than assuming air humidity.`;
  } else {
    const staleNote = weatherStatus === 'stale' ? ' (cached reading is stale — refresh when online)' : '';
    weatherInsightText = `Live Weather API for ${selectedLocation.villageOrCity}: ${weatherData.airHumidity}% relative air humidity, ${weatherData.weatherCondition}${weatherData.airTemperature !== null ? ` (${weatherData.airTemperature}°C air)` : ''}${staleNote}. Air humidity influences leaf transpiration, while actual irrigation timing relies on ESP32 soil moisture (${currentReading.soilMoisture}%).`;
  }

  const insights = [
    {
      id: 'insight-1',
      title: `Soil Moisture & Texture (${targetLabel})`,
      text: moistureInsightText,
      icon:
        currentReading.moistureConnected === false ||
        currentReading.soilMoisture < moistRange.min ||
        currentReading.soilMoisture > moistRange.max ? (
          <AlertCircle className="w-4 h-4 text-amber-600" />
        ) : (
          <CheckCircle className="w-4 h-4 text-emerald-600" />
        ),
      tag: dataSourceMode === 'esp32' ? 'ESP32 Sensor' : 'Moisture Input',
    },
    {
      id: 'insight-2',
      title: `Soil Temperature Fit (${targetLabel})`,
      text: tempInsightText,
      icon: <Lightbulb className="w-4 h-4 text-amber-600" />,
      tag: currentReading.temperature === null ? 'Unavailable' : 'ESP32 Sensor',
    },
    {
      id: 'insight-3',
      title: 'Soil Type & pH Assessment',
      text: phInsightText,
      icon: <BrainCircuit className="w-4 h-4 text-purple-600" />,
      tag:
        phAnalysis.phSource === 'esp32'
          ? 'Measured pH'
          : phAnalysis.phSource === 'manual'
          ? 'Manual Lab pH'
          : 'Estimated Reference',
    },
    {
      id: 'insight-4',
      title: 'Local Weather & Air Humidity',
      text: weatherInsightText,
      icon: <Wind className="w-4 h-4 text-sky-600" />,
      tag: weatherData ? (weatherStatus === 'stale' ? 'Stale Weather' : 'Live Weather API') : 'Location Needed',
    },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs relative overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shadow-xs">
            <BrainCircuit className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-slate-900 tracking-tight">AI Farming Insights</h3>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                Source-Aware Agronomy
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Combines ESP32 measurements, live Weather API air humidity, and {selectedSoilType ? selectedSoilType.name : 'soil'} reference data for {targetLabel}
            </p>
          </div>
        </div>

        {onNavigateToAdvisor && (
          <button
            onClick={onNavigateToAdvisor}
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 transition-colors"
          >
            <span>Open Crop Advisor</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-4">
        {insights.map((item) => (
          <div
            key={item.id}
            className="p-4 rounded-xl bg-slate-50/70 hover:bg-emerald-50/40 border border-slate-200/70 hover:border-emerald-200 transition-all group"
          >
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2">
                <span className="p-1 rounded-lg bg-white border border-slate-200/60 shadow-2xs group-hover:scale-105 transition-transform">
                  {item.icon}
                </span>
                <span className="text-xs font-bold text-slate-800">{item.title}</span>
              </div>
              <span className="text-[10px] font-semibold text-slate-500 bg-white px-2 py-0.5 rounded-md border border-slate-200/60">
                {item.tag}
              </span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed pl-7">{item.text}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2">
        <span>
          Irrigation outlook: <strong className="text-slate-700">{irrigationAnalysis.status}</strong> — {irrigationAnalysis.recommendation}
        </span>
      </div>
    </div>
  );
};
