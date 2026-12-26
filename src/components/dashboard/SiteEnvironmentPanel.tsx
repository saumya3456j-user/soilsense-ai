import React, { useState } from 'react';
import {
  Layers,
  MapPin,
  Search,
  RefreshCw,
  Sun,
  CloudSun,
  Cloud,
  CloudRain,
  CloudLightning,
  CloudFog,
  Snowflake,
  Wind,
  Thermometer,
  Droplets,
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Clock,
  Info,
  Cpu,
  FlaskConical,
} from 'lucide-react';
import { useSensor } from '../../context/SensorContext';
import {
  PH_REFERENCE_DISCLAIMER,
  SOIL_TYPES_DATABASE,
  SoilTypeId,
} from '../../data/soilTypesDatabase';
import { LocationSearchResult } from '../../types/environment';
import { searchLocationsApi } from '../../services/locationWeatherService';
import { Badge } from '../common/Badge';

function renderWeatherIcon(iconKey?: string) {
  switch (iconKey) {
    case 'sun':
      return <Sun className="w-6 h-6 text-amber-500" />;
    case 'cloud-sun':
      return <CloudSun className="w-6 h-6 text-amber-500" />;
    case 'cloud-rain':
    case 'cloud-drizzle':
      return <CloudRain className="w-6 h-6 text-sky-600" />;
    case 'cloud-lightning':
      return <CloudLightning className="w-6 h-6 text-indigo-600" />;
    case 'cloud-fog':
      return <CloudFog className="w-6 h-6 text-slate-500" />;
    case 'cloud-snow':
      return <Snowflake className="w-6 h-6 text-cyan-500" />;
    default:
      return <Cloud className="w-6 h-6 text-sky-500" />;
  }
}

export const SiteEnvironmentPanel: React.FC = () => {
  const {
    soilTypeId,
    selectedSoilType,
    setSoilTypeId,
    selectedLocation,
    selectLocation,
    clearLocation,
    weatherData,
    weatherStatus,
    weatherError,
    refreshWeather,
    profileError,
    manualPh,
    sensorPh,
    currentReading,
    dataSourceMode,
    esp32ConnectionState,
  } = useSensor();

  const [isEditingLocation, setIsEditingLocation] = useState<boolean>(false);
  const [villageOrCity, setVillageOrCity] = useState<string>('');
  const [district, setDistrict] = useState<string>('');
  const [stateInput, setStateInput] = useState<string>('');
  const [searchResults, setSearchResults] = useState<LocationSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const showLocationEditor = !selectedLocation || isEditingLocation;

  const handleLocationSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const parts = [villageOrCity, district, stateInput].map((s) => s.trim()).filter(Boolean);
    const query = parts.join(', ');
    if (query.length < 2) {
      setSearchError('Enter a village, town, city, district, or state to search.');
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    setSearchError(null);
    const res = await searchLocationsApi(query);
    setIsSearching(false);

    if (!res.ok) {
      setSearchResults([]);
      setSearchError(res.error || 'Could not validate that location.');
      return;
    }
    setSearchResults(res.results);
  };

  const handlePickLocation = async (item: LocationSearchResult) => {
    setSearchResults([]);
    setSearchError(null);
    setIsEditingLocation(false);
    await selectLocation({
      displayName: item.displayName,
      villageOrCity: item.villageOrCity,
      district: item.district,
      state: item.state,
      country: item.country,
      latitude: item.latitude,
      longitude: item.longitude,
    });
  };

  const soilMoistureValue = `${currentReading.soilMoisture}%`;
  const soilTempValue =
    currentReading.temperature !== null ? `${currentReading.temperature}°C` : 'Not Detected';

  return (
    <div className="space-y-4">
      {profileError && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{profileError}</span>
        </div>
      )}

      {/* Soil Type + Location & Live Air Humidity Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 1. SOIL TYPE COLUMN */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200/70 flex items-center justify-center shrink-0">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Soil Type & pH Reference</h3>
                  <p className="text-[11px] text-slate-500">
                    Select field texture to view its typical pH reference range
                  </p>
                </div>
              </div>
              <Badge variant={selectedSoilType ? 'success' : 'warning'} size="sm" dot>
                {selectedSoilType ? selectedSoilType.drainageProfile : 'Not Selected'}
              </Badge>
            </div>

            <div>
              <label
                htmlFor="dashboard-soil-type-select"
                className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1.5"
              >
                Soil Type
              </label>
              <select
                id="dashboard-soil-type-select"
                value={soilTypeId ?? ''}
                onChange={(e) => {
                  const val = e.target.value as SoilTypeId | '';
                  setSoilTypeId(val === '' ? null : val);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-900 focus:outline-emerald-500"
              >
                <option value="">-- Select Soil Type --</option>
                {SOIL_TYPES_DATABASE.map((soil) => (
                  <option key={soil.id} value={soil.id}>
                    {soil.name} (Typical pH Reference: {soil.phMin.toFixed(1)}–{soil.phMax.toFixed(1)})
                  </option>
                ))}
              </select>
            </div>

            {selectedSoilType ? (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-purple-700">
                    Estimated Soil pH Reference
                  </span>
                  <span className="font-mono text-sm font-black text-purple-800 bg-purple-50 px-2.5 py-0.5 rounded-lg border border-purple-200">
                    pH {selectedSoilType.phMin.toFixed(1)}–{selectedSoilType.phMax.toFixed(1)} ({selectedSoilType.typicalReaction})
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {selectedSoilType.characteristics}
                </p>
                <p className="text-[11px] text-amber-800 bg-amber-50/80 border border-amber-200/70 rounded-lg px-2.5 py-1.5 leading-relaxed">
                  <Info className="w-3.5 h-3.5 inline mr-1 -mt-0.5 text-amber-600" />
                  {PH_REFERENCE_DISCLAIMER} ({selectedSoilType.referenceNote})
                </p>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <strong>Soil type not selected.</strong> Choose one of the 6 soil types above to display its typical pH reference range and tailored drainage advice.
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 2. LOCATION & LIVE WEATHER AIR HUMIDITY COLUMN */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-700 border border-sky-200/70 flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Location & Live Weather Air Humidity
                </h3>
                <p className="text-[11px] text-slate-500">
                  Real-time relative air humidity (%) fetched from Weather API — independent of ESP32 soil moisture
                </p>
              </div>
            </div>

            {selectedLocation && !showLocationEditor && (
              <button
                type="button"
                onClick={() => setIsEditingLocation(true)}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-bold text-slate-700 shrink-0"
              >
                <Edit3 className="w-3 h-3" />
                <span>Edit</span>
              </button>
            )}
          </div>

          {showLocationEditor ? (
            <form onSubmit={handleLocationSearch} className="space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={villageOrCity}
                  onChange={(e) => setVillageOrCity(e.target.value)}
                  placeholder="Village / Town / City"
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-900 focus:outline-sky-500"
                />
                <input
                  type="text"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="District (optional)"
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-900 focus:outline-sky-500"
                />
                <input
                  type="text"
                  value={stateInput}
                  onChange={(e) => setStateInput(e.target.value)}
                  placeholder="State (optional)"
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-900 focus:outline-sky-500"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={isSearching}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 text-white text-xs font-bold transition-colors"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>{isSearching ? 'Searching...' : 'Search & Verify Location'}</span>
                </button>
                {selectedLocation && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditingLocation(false);
                      setSearchResults([]);
                      setSearchError(null);
                    }}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                )}
              </div>

              {searchError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{searchError}</span>
                </div>
              )}

              {searchResults.length > 0 && (
                <div className="max-h-44 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 bg-white shadow-sm">
                  {searchResults.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handlePickLocation(item)}
                      className="w-full text-left px-3 py-2 hover:bg-sky-50 transition-colors flex items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="font-bold text-slate-900">{item.displayName}</div>
                        <div className="text-[10px] text-slate-500">
                          {item.latitude.toFixed(4)}, {item.longitude.toFixed(4)} • {item.provider}
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-sky-700 shrink-0">Select →</span>
                    </button>
                  ))}
                </div>
              )}
            </form>
          ) : (
            <div className="space-y-3">
              {/* Saved Location Strip */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-bold text-slate-900 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{selectedLocation.displayName}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                    Coords: {selectedLocation.latitude.toFixed(4)}, {selectedLocation.longitude.toFixed(4)}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => refreshWeather(selectedLocation)}
                    disabled={weatherStatus === 'loading'}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-sky-300 text-xs font-bold text-sky-700"
                  >
                    <RefreshCw className={`w-3 h-3 ${weatherStatus === 'loading' ? 'animate-spin' : ''}`} />
                    <span>Refresh</span>
                  </button>
                  <button
                    type="button"
                    onClick={clearLocation}
                    className="px-2 py-1.5 rounded-lg text-[11px] font-semibold text-slate-500 hover:text-rose-700"
                  >
                    Clear
                  </button>
                </div>
              </div>

              {/* Weather Data / Loading / Error */}
              {weatherStatus === 'loading' && !weatherData ? (
                <div className="p-4 rounded-xl bg-sky-50/70 border border-sky-200 text-xs text-sky-900 flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin text-sky-600" />
                  <span>Fetching live weather & relative air humidity...</span>
                </div>
              ) : weatherData ? (
                <div className="p-3.5 rounded-xl bg-gradient-to-r from-sky-50/80 to-white border border-sky-200/80 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-xl bg-white border border-sky-100 shadow-2xs">
                        {renderWeatherIcon(weatherData.weatherIcon)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xl font-black font-mono text-slate-900">
                            {weatherData.airHumidity}%
                          </span>
                          <span className="text-xs font-bold text-sky-800">Relative Air Humidity</span>
                        </div>
                        <div className="text-[11px] text-slate-600 flex flex-wrap items-center gap-2">
                          <span>{weatherData.weatherCondition}</span>
                          {weatherData.airTemperature !== null && (
                            <>
                              <span>•</span>
                              <span>Air Temp: <strong>{weatherData.airTemperature}°C</strong></span>
                            </>
                          )}
                          {weatherData.windSpeed !== null && (
                            <>
                              <span>•</span>
                              <span>Wind: {weatherData.windSpeed} km/h</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <Badge
                      variant={weatherStatus === 'stale' ? 'warning' : 'info'}
                      size="sm"
                      dot
                    >
                      {weatherStatus === 'stale' ? 'Stale Weather' : 'Live Weather API'}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-sky-100 text-[10px] text-slate-500">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Updated: {new Date(weatherData.fetchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                    <span>Source: {weatherData.weatherSource}</span>
                  </div>

                  {weatherError && (
                    <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1">
                      {weatherError} (Showing cached reading — marked stale.)
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <strong>Weather data unavailable.</strong> {weatherError || 'Could not retrieve live air humidity for this location.'}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 6-Column Data Provenance Summary Strip (Requirement 5) */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Dashboard Telemetry & Reference Data Sources
          </span>
          <span className="text-[11px] text-slate-400">
            Strict separation of Hardware Sensors, Weather API & Estimated References
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
            <div className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
              <Layers className="w-3 h-3 text-emerald-600" /> Soil Type
            </div>
            <div className="font-bold text-slate-900 mt-0.5 truncate">
              {selectedSoilType ? selectedSoilType.name : 'Not Selected'}
            </div>
            <div className="text-[10px] text-slate-500">User selection</div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
            <div className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
              <FlaskConical className="w-3 h-3 text-purple-600" /> Soil pH Ref
            </div>
            <div className="font-bold text-slate-900 font-mono mt-0.5">
              {selectedSoilType
                ? `${selectedSoilType.phMin.toFixed(1)}–${selectedSoilType.phMax.toFixed(1)}`
                : 'Select Soil'}
            </div>
            <div className="text-[10px] text-slate-500">
              {sensorPh !== null
                ? `Sensor: ${sensorPh.toFixed(2)}`
                : manualPh !== null
                ? `Manual: ${manualPh.toFixed(2)}`
                : 'Estimated Ref'}
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
            <div className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
              <MapPin className="w-3 h-3 text-sky-600" /> Location
            </div>
            <div className="font-bold text-slate-900 mt-0.5 truncate">
              {selectedLocation ? selectedLocation.villageOrCity : 'Not Set'}
            </div>
            <div className="text-[10px] text-slate-500 truncate">
              {selectedLocation ? (selectedLocation.state || selectedLocation.country) : 'User input'}
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
            <div className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
              <Wind className="w-3 h-3 text-sky-600" /> Air Humidity
            </div>
            <div className="font-bold text-slate-900 font-mono mt-0.5">
              {weatherData ? `${weatherData.airHumidity}%` : 'Unavailable'}
            </div>
            <div className="text-[10px] text-slate-500">Live Weather API</div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
            <div className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
              <Droplets className="w-3 h-3 text-emerald-600" /> Soil Moisture
            </div>
            <div className="font-bold text-slate-900 font-mono mt-0.5">{soilMoistureValue}</div>
            <div className="text-[10px] text-slate-500 flex items-center gap-1">
              <Cpu className="w-2.5 h-2.5" />
              {dataSourceMode === 'esp32' && esp32ConnectionState === 'connected' ? 'ESP32 Live' : dataSourceMode}
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
            <div className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
              <Thermometer className="w-3 h-3 text-amber-600" /> Soil Temp
            </div>
            <div className="font-bold text-slate-900 font-mono mt-0.5">{soilTempValue}</div>
            <div className="text-[10px] text-slate-500 flex items-center gap-1">
              <Cpu className="w-2.5 h-2.5" />
              {dataSourceMode === 'esp32' && esp32ConnectionState === 'connected' ? 'ESP32 Live' : dataSourceMode}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
