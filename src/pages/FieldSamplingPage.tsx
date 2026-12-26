import React, { useEffect, useMemo, useState } from 'react';
import { MapPin, Plus, Save, Trash2, Calculator, Camera, Database, ClipboardList } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { useSensor } from '../context/SensorContext';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { CircularScore } from '../components/common/CircularScore';
import { classifyPh } from '../data/sensorThresholds';
import { FieldReading, SamplingLocation, SamplingSession, SamplingSource } from '../types/sampling';
import { isVerifiedIndianLocation, VerifiedLocation } from '../types/verifiedLocation';
import { fetchIndianPlacePredictions, reverseGeocodeIndianCoordinates, verifyIndianPlace } from '../services/openStreetMapLocationService';
import {
  FIELD_SAMPLING_STORAGE_KEY,
  calculateFieldAverage,
  calculateLocationAverage,
  createId,
  createSession,
  deleteSession,
  loadSessions,
  saveSession,
  validateReading,
} from '../services/samplingService';

interface ReadingDraft {
  soilMoisture: string;
  temperature: string;
  humidity: string;
  ph: string;
  notes: string;
  source: SamplingSource;
}

const emptyDraft = (source: SamplingSource): ReadingDraft => ({
  soilMoisture: '',
  temperature: '',
  humidity: '',
  ph: '',
  notes: '',
  source,
});

function parseOptional(value: string): number | null {
  if (value.trim() === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export const FieldSamplingPage: React.FC = () => {
  const { currentReading, dataSourceMode } = useSensor();
  const [sessions, setSessions] = useState<SamplingSession[]>(() => loadSessions());
  const [activeSessionId, setActiveSessionId] = useState<string | null>(sessions[0]?.id ?? null);
  const [fieldName, setFieldName] = useState(sessions[0]?.fieldName ?? '');
  const [locationQuery, setLocationQuery] = useState(() =>
    isVerifiedIndianLocation(sessions[0]?.fieldLocation) ? sessions[0].fieldLocation.formattedAddress : '',
  );
  const [selectedLocation, setSelectedLocation] = useState<VerifiedLocation | null>(() =>
    isVerifiedIndianLocation(sessions[0]?.fieldLocation) ? sessions[0].fieldLocation : null,
  );
  const [suggestions, setSuggestions] = useState<Array<{ placeId: string; displayName: string; formattedAddress: string }>>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [locationMessage, setLocationMessage] = useState<string | null>(null);
  const [locationLabel, setLocationLabel] = useState('');
  const [drafts, setDrafts] = useState<Record<string, ReadingDraft>>({});
  const [message, setMessage] = useState<string | null>(null);
  const locationServiceAvailable = true;

  const activeSession = sessions.find((session) => session.id === activeSessionId) ?? null;

  useEffect(() => {
    const query = locationQuery.trim();
    if (!locationServiceAvailable || query.length < 3 ||
        (selectedLocation && (query === selectedLocation.displayName || query === selectedLocation.formattedAddress))) {
      setSuggestions([]);
      setIsSearching(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      setLocationMessage(null);
      try {
        const results = await fetchIndianPlacePredictions(query, controller.signal);
        if (!controller.signal.aborted) setSuggestions(results);
      } catch (error) {
        if (!controller.signal.aborted) {
          setSuggestions([]);
          setLocationMessage(error instanceof Error ? error.message : 'Location search failed. Try again.');
        }
      } finally {
        if (!controller.signal.aborted) setIsSearching(false);
      }
    }, 350);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [locationQuery, selectedLocation, locationServiceAvailable]);

  const setActiveField = (session: SamplingSession) => {
    setActiveSessionId(session.id);
    setFieldName(session.fieldName);
    const verified = isVerifiedIndianLocation(session.fieldLocation) ? session.fieldLocation : null;
    setSelectedLocation(verified);
    setLocationQuery(verified?.formattedAddress ?? '');
    setSuggestions([]);
    setLocationMessage(verified ? null : 'This older session has no verified field location. Select an OpenStreetMap result or use GPS to verify it.');
  };

  const startNewSession = () => {
    setActiveSessionId(null);
    setFieldName('');
    setLocationQuery('');
    setSelectedLocation(null);
    setSuggestions([]);
    setLocationMessage(null);
    setLocationLabel('');
    setMessage(null);
  };

  const createNewSession = () => {
    if (!fieldName.trim()) {
      setMessage('Enter a field name before creating a session.');
      return;
    }
    if (!isVerifiedIndianLocation(selectedLocation)) {
      setMessage('Select and verify a real location in India before creating this session.');
      return;
    }
    try {
      const session = createSession(fieldName, selectedLocation);
      const updated = saveSession(session);
      setSessions(updated);
      setActiveSessionId(session.id);
      setMessage('Sampling session created with a verified Indian field location.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to create the sampling session.');
    }
  };

  const updateActiveSession = (updater: (session: SamplingSession) => SamplingSession) => {
    if (!activeSession) return;
    if (!isVerifiedIndianLocation(selectedLocation)) {
      setMessage('Select and verify an Indian field location before saving sampling changes.');
      return;
    }
    try {
      const updatedSession = {
        ...updater(activeSession),
        fieldName: fieldName.trim() || activeSession.fieldName,
        fieldLocation: selectedLocation,
        updatedAt: new Date().toISOString(),
      };
      const updated = saveSession(updatedSession);
      setSessions(updated);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to save the sampling session.');
    }
  };

  const chooseGooglePlace = async (placeId: string) => {
    setIsVerifying(true);
    setLocationMessage('Verifying place details and country with OpenStreetMap…');
    setSuggestions([]);
    try {
      const verified = await verifyIndianPlace(placeId);
      setSelectedLocation(verified);
      setLocationQuery(verified.formattedAddress);
      setLocationMessage('Verified by OpenStreetMap as an Indian location. Save it with this sampling session.');
    } catch (error) {
      setSelectedLocation(null);
      setLocationMessage(error instanceof Error ? error.message : 'This result could not be verified as an Indian location.');
    } finally {
      setIsVerifying(false);
    }
  };

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationMessage('Geolocation is not supported by this browser. You can search for an Indian location instead.');
      return;
    }
    setIsVerifying(true);
    setLocationMessage('Waiting for browser location permission…');
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          setLocationMessage('GPS captured. Checking the country through OpenStreetMap reverse geocoding…');
          const verified = await reverseGeocodeIndianCoordinates(coords.latitude, coords.longitude);
          setSelectedLocation(verified);
          setLocationQuery(verified.formattedAddress);
          setLocationMessage('GPS location verified in India. Confirm and save it to the sampling session.');
        } catch (error) {
          setSelectedLocation(null);
          setLocationMessage(error instanceof Error ? error.message : 'GPS coordinates could not be verified.');
        } finally {
          setIsVerifying(false);
        }
      },
      (error) => {
        setIsVerifying(false);
        const reason = error.code === error.PERMISSION_DENIED
          ? 'Location permission was denied. Allow location access or search manually.'
          : error.code === error.POSITION_UNAVAILABLE
            ? 'Your current location is unavailable. You can search manually.'
            : 'Getting your location timed out. You can search manually.';
        setLocationMessage(reason);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  };

  const saveVerifiedFieldLocation = () => {
    if (!isVerifiedIndianLocation(selectedLocation)) {
      setLocationMessage('Select a verified Indian location before saving.');
      return;
    }
    if (!activeSession) {
      setLocationMessage('Verified field location ready. Create a sampling session to save it.');
      return;
    }
    updateActiveSession((session) => ({ ...session, fieldLocation: selectedLocation }));
    setLocationMessage('Verified field location saved with this session.');
  };

  const addLocation = () => {
    if (!activeSession) {
      setMessage('Create a sampling session first.');
      return;
    }
    if (!isVerifiedIndianLocation(selectedLocation) || !isVerifiedIndianLocation(activeSession.fieldLocation) ||
        selectedLocation.placeId !== activeSession.fieldLocation.placeId ||
        selectedLocation.latitude !== activeSession.fieldLocation.latitude ||
        selectedLocation.longitude !== activeSession.fieldLocation.longitude) {
      setMessage('Verify and save the field location before adding a sampling point.');
      return;
    }
    if (!locationLabel.trim()) {
      setMessage('Enter a sampling-point label within this field.');
      return;
    }
    const location: SamplingLocation = {
      id: createId('location'),
      label: locationLabel.trim(),
      locationLabel: locationLabel.trim(),
      readings: [],
      createdAt: new Date().toISOString(),
    };
    updateActiveSession((session) => ({ ...session, locations: [...session.locations, location] }));
    setDrafts((prev) => ({ ...prev, [location.id]: emptyDraft(dataSourceMode === 'esp32' ? 'esp32' : dataSourceMode === 'demo' ? 'demo' : 'manual') }));
    setLocationLabel('');
  };

  const deleteLocation = (locationId: string) => {
    updateActiveSession((session) => ({
      ...session,
      locations: session.locations.filter((location) => location.id !== locationId),
    }));
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[locationId];
      return next;
    });
  };

  const captureCurrentReading = (locationId: string) => {
    const source: SamplingSource = dataSourceMode === 'esp32' ? 'esp32' : dataSourceMode === 'demo' ? 'demo' : 'manual';
    setDrafts((prev) => ({
      ...prev,
      [locationId]: {
        ...(prev[locationId] ?? emptyDraft(source)),
        soilMoisture: currentReading.soilMoisture === null ? '' : String(currentReading.soilMoisture),
        temperature: currentReading.temperature === null ? '' : String(currentReading.temperature),
        humidity: currentReading.humidity === null ? '' : String(currentReading.humidity),
        ph: currentReading.ph === null ? '' : String(currentReading.ph),
        source,
      },
    }));
  };

  const addReading = (locationId: string) => {
    const draft = drafts[locationId] ?? emptyDraft('manual');
    if (draft.source === 'demo') {
      setMessage('Demo readings cannot be saved as genuine field samples.');
      return;
    }
    const reading: FieldReading = {
      id: createId('reading'),
      timestamp: new Date().toISOString(),
      source: draft.source,
      soilMoisture: parseOptional(draft.soilMoisture),
      temperature: parseOptional(draft.temperature),
      humidity: parseOptional(draft.humidity),
      ph: parseOptional(draft.ph),
      notes: draft.notes.trim(),
    };
    const error = validateReading(reading);
    if (error) {
      setMessage(error);
      return;
    }
    updateActiveSession((session) => ({
      ...session,
      locations: session.locations.map((location) =>
        location.id === locationId
          ? { ...location, readings: [...location.readings, reading] }
          : location,
      ),
    }));
    setDrafts((prev) => ({ ...prev, [locationId]: emptyDraft(draft.source) }));
    setMessage('Reading saved to this location.');
  };

  const fieldAverage = useMemo(
    () => activeSession ? calculateFieldAverage(activeSession) : null,
    [activeSession],
  );
  const activeLocationMatches =
    !!activeSession &&
    isVerifiedIndianLocation(activeSession.fieldLocation) &&
    isVerifiedIndianLocation(selectedLocation) &&
    activeSession.fieldLocation.provider === selectedLocation.provider &&
    activeSession.fieldLocation.placeId === selectedLocation.placeId &&
    activeSession.fieldLocation.latitude === selectedLocation.latitude &&
    activeSession.fieldLocation.longitude === selectedLocation.longitude;

  const calculateAverage = () => {
    if (!activeSession) return;
    const result = calculateFieldAverage(activeSession);
    if (result.validLocations < 3) {
      setMessage(`At least three valid locations are required. Currently valid: ${result.validLocations}.`);
      return;
    }
    updateActiveSession((session) => ({ ...session, finalCalculatedAt: result.calculatedAt }));
    setMessage('Field average calculated and sampling session saved.');
  };

  const removeSession = (sessionId: string) => {
    const updated = deleteSession(sessionId);
    setSessions(updated);
    if (activeSessionId === sessionId) {
      setActiveSessionId(updated[0]?.id ?? null);
      setFieldName(updated[0]?.fieldName ?? '');
    }
  };

  const chartData = fieldAverage?.locationAverages.map((item) => ({
    name: item.location.label,
    score: item.score ?? 0,
  })) ?? [];

  return (
    <div className="space-y-6 pb-12">
      <div>
        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Field Sampling</h2>
        <p className="text-xs text-slate-500 mt-1">Multi-location soil sampling within one field session</p>
      </div>

      {message && (
        <div className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs font-semibold text-sky-800">
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card title="Sampling Session" subtitle="Create or retrieve a field session" icon={<ClipboardList className="w-4 h-4" />}>
          <div className="space-y-3">
            <label className="block text-xs font-bold text-slate-600">Field name</label>
            <input
              value={fieldName}
              onChange={(event) => setFieldName(event.target.value)}
              placeholder="e.g. Farm Test 01"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-400"
            />
            <label htmlFor="verified-field-location" className="block text-xs font-bold text-slate-600">
              Verified field location in India
            </label>
            <div className="relative">
              <input
                id="verified-field-location"
                value={locationQuery}
                onChange={(event) => {
                  setLocationQuery(event.target.value);
                  setSelectedLocation(null);
                  setSuggestions([]);
                  setLocationMessage(event.target.value.trim() ? 'Select a fresh OpenStreetMap result to verify this location.' : null);
                }}
                placeholder="Search an Indian address or place"
                autoComplete="off"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-400"
                disabled={isVerifying}
              />
              {suggestions.length > 0 && (
                <div className="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg">
                  {suggestions.map((suggestion) => (
                    <button
                      type="button"
                      key={suggestion.placeId}
                      onClick={() => void chooseGooglePlace(suggestion.placeId)}
                      className="block w-full border-b border-slate-100 px-3 py-2 text-left last:border-0 hover:bg-emerald-50"
                    >
                      <span className="block text-xs font-bold text-slate-800">{suggestion.displayName}</span>
                      <span className="mt-0.5 block text-[11px] text-slate-500">{suggestion.formattedAddress}</span>
                    </button>
                  ))}
                  <div className="px-3 py-2 text-right text-[10px] text-slate-500" aria-label="Search results by OpenStreetMap">
                    © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline">OpenStreetMap contributors</a>
                  </div>
                </div>
              )}
            </div>
            {isSearching && <p className="text-[11px] text-slate-500">Searching OpenStreetMap…</p>}
            {locationMessage && <p className="text-[11px] font-medium text-slate-600">{locationMessage}</p>}
            <button
              type="button"
              onClick={useCurrentLocation}
              disabled={isVerifying}
              className="w-full rounded-xl border border-sky-200 bg-sky-50 px-4 py-2 text-xs font-bold text-sky-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isVerifying ? 'Verifying location…' : 'Use My Current Location'}
            </button>
            {selectedLocation && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs">
                <p className="font-bold text-emerald-800">{selectedLocation.displayName} • India verified</p>
                <p className="mt-1 text-slate-600">{selectedLocation.formattedAddress}</p>
                <p className="mt-1 text-[10px] text-slate-500">
                  {selectedLocation.latitude.toFixed(6)}, {selectedLocation.longitude.toFixed(6)} • {selectedLocation.provider}
                </p>
              </div>
            )}
            {!activeSession ? (
              <button
                onClick={createNewSession}
                disabled={!fieldName.trim() || !isVerifiedIndianLocation(selectedLocation)}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus className="w-4 h-4" /> Create Session & Save Location
              </button>
            ) : (
              <button
                onClick={saveVerifiedFieldLocation}
                disabled={!isVerifiedIndianLocation(selectedLocation) || activeLocationMatches}
                className="w-full rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Save Verified Field Location
              </button>
            )}
            {activeSession && !isVerifiedIndianLocation(activeSession.fieldLocation) && (
              <p className="text-[11px] text-amber-700">This older session has no verified field location. Verify and save one before adding sampling points.</p>
            )}

            {sessions.length > 0 && (
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Saved sessions</p>
                <button
                  type="button"
                  onClick={startNewSession}
                  className="w-full rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-left text-xs font-bold text-emerald-800"
                >
                  + Start a new field session
                </button>
                {sessions.map((session) => (
                  <div key={session.id} className="flex items-center gap-2">
                    <button
                      onClick={() => setActiveField(session)}
                      className={`flex-1 text-left rounded-lg px-3 py-2 text-xs font-semibold ${activeSessionId === session.id ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-slate-50 text-slate-700 border border-slate-200'}`}
                    >
                      {session.fieldName}
                    </button>
                    <button onClick={() => removeSession(session.id)} className="p-2 text-slate-400 hover:text-rose-600" title="Delete session">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <p className="text-[10px] text-slate-400">Storage key: {FIELD_SAMPLING_STORAGE_KEY}</p>
          </div>
        </Card>

        <Card title="Add Location" subtitle="Sampling regions within this field" icon={<MapPin className="w-4 h-4" />}>
          <div className="space-y-3">
            <p className="text-[11px] text-slate-500">
              Sampling point inside the verified field; this is a label, not a separate address.
            </p>
            <input
              value={locationLabel}
              onChange={(event) => setLocationLabel(event.target.value)}
              placeholder="North Region, Centre, etc."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-400"
              disabled={!activeLocationMatches}
            />
            <button onClick={addLocation} disabled={!activeLocationMatches || !locationLabel.trim()} className="w-full flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800 disabled:cursor-not-allowed disabled:opacity-50">
              <Plus className="w-4 h-4" /> Add Sampling Point
            </button>
            {activeSession && <p className="text-xs text-slate-500">{activeSession.locations.length} location(s) in this field</p>}
          </div>
        </Card>

        <Card title="Field Average" subtitle="Three valid locations are required" icon={<Calculator className="w-4 h-4" />}>
          {fieldAverage ? (
            <div className="space-y-3">
              {fieldAverage.fieldScore !== null ? (
                <div className="flex items-center justify-center"><CircularScore score={fieldAverage.fieldScore} size={150} /></div>
              ) : (
                <div className="text-center text-sm font-bold text-slate-500 py-6">
                  Valid locations: {fieldAverage.validLocations}/3 minimum
                </div>
              )}
              <button onClick={calculateAverage} className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white">
                <Calculator className="w-4 h-4" /> Calculate Field Average
              </button>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Formula: field score = mean of all individual location soil scores. Every valid location has equal weight.
              </p>
            </div>
          ) : (
            <p className="text-xs text-slate-500">Create a session to begin sampling.</p>
          )}
        </Card>
      </div>

      {activeSession && (
        <>
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-slate-900">{activeSession.fieldName}</h3>
              <p className="text-xs text-slate-500">
                {isVerifiedIndianLocation(activeSession.fieldLocation)
                  ? `Field: ${activeSession.fieldLocation.formattedAddress}`
                  : 'Field location is unverified. Verify an OpenStreetMap place or GPS result before sampling.'}
              </p>
            </div>
            <button
              onClick={() => {
                if (!isVerifiedIndianLocation(selectedLocation)) {
                  setMessage('Select and verify an Indian field location before saving.');
                  return;
                }
                try {
                  const updated = saveSession({
                    ...activeSession,
                    fieldName: fieldName.trim() || activeSession.fieldName,
                    fieldLocation: selectedLocation,
                  });
                  setSessions(updated);
                  setMessage('Sampling session saved to localStorage.');
                } catch (error) {
                  setMessage(error instanceof Error ? error.message : 'Unable to save the sampling session.');
                }
              }}
              disabled={!isVerifiedIndianLocation(selectedLocation)}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Save className="w-4 h-4" /> Save Session
            </button>
          </div>

          {activeSession.locations.length === 0 ? (
            <Card title="No Locations" subtitle="Add at least three sampling locations">
              <p className="text-sm text-slate-500">Examples: North Region, South Region, East Region, West Region, Centre.</p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              {activeSession.locations.map((location) => {
                const average = calculateLocationAverage(location);
                const draft = drafts[location.id] ?? emptyDraft(dataSourceMode === 'esp32' ? 'esp32' : dataSourceMode === 'demo' ? 'demo' : 'manual');
                return (
                  <Card
                    key={location.id}
                    title={location.label}
                    subtitle={`${location.readings.length} reading(s)`}
                    icon={<MapPin className="w-4 h-4" />}
                    headerAction={
                      <button onClick={() => deleteLocation(location.id)} disabled={!activeLocationMatches} className="p-2 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40" title="Delete location">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    }
                  >
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[
                        ['Moisture', average.soilMoisture, '%'],
                        ['Temperature', average.temperature, '°C'],
                        ['Humidity', average.humidity, '%'],
                        ['pH', average.ph, ''],
                      ].map(([label, value, unit]) => (
                        <div key={label as string} className="rounded-lg bg-slate-50 border border-slate-100 p-2">
                          <p className="text-[10px] font-bold text-slate-400">{label as string}</p>
                          <p className="text-sm font-bold text-slate-800 mt-1">
                            {value === null ? 'Not measured' : `${typeof value === 'number' ? value.toFixed(label === 'pH' ? 2 : 1) : value}${unit}`}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="mt-3 flex items-center gap-2">
                      {average.score !== null ? <Badge variant={average.score >= 75 ? 'success' : average.score >= 55 ? 'warning' : 'danger'}>{average.score}/100 • {average.status}</Badge> : <Badge variant="neutral">Missing required moisture data</Badge>}
                      {location.readings.some((reading) => reading.source === 'esp32') && <Badge variant="success" size="sm">ESP32</Badge>}
                      {location.readings.some((reading) => reading.source === 'manual') && <Badge variant="info" size="sm">Manual</Badge>}
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2">
                      {[
                        ['soilMoisture', 'Moisture %'],
                        ['temperature', 'Temperature °C'],
                        ['humidity', 'Humidity %'],
                        ['ph', 'pH'],
                      ].map(([key, label]) => (
                        <label key={key} className="text-[11px] font-bold text-slate-500">
                          {label}
                          <input
                            type="number"
                            value={draft[key as keyof ReadingDraft] as string}
                            onChange={(event) => setDrafts((prev) => ({
                              ...prev,
                              [location.id]: { ...draft, [key]: event.target.value },
                            }))}
                            disabled={!activeLocationMatches}
                            className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-2 text-sm text-slate-800"
                          />
                        </label>
                      ))}
                    </div>
                    <input
                      value={draft.notes}
                      onChange={(event) => setDrafts((prev) => ({ ...prev, [location.id]: { ...draft, notes: event.target.value } }))}
                      placeholder="Optional notes"
                      disabled={!activeLocationMatches}
                      className="mt-2 w-full rounded-lg border border-slate-200 px-2 py-2 text-xs"
                    />
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button onClick={() => captureCurrentReading(location.id)} disabled={!activeLocationMatches} className="flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-[11px] font-bold text-sky-800 disabled:cursor-not-allowed disabled:opacity-50">
                        <Camera className="w-3.5 h-3.5" /> Capture Current
                      </button>
                      <button onClick={() => addReading(location.id)} disabled={!activeLocationMatches} className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-[11px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">
                        <Database className="w-3.5 h-3.5" /> Add Reading
                      </button>
                    </div>
                    {draft.source === 'demo' && (
                      <p className="mt-2 text-[11px] font-semibold text-amber-700">Demo readings are excluded from saved field samples.</p>
                    )}
                    {location.readings.length > 0 && (
                      <div className="mt-4 border-t border-slate-100 pt-3 space-y-1">
                        {location.readings.slice(-3).map((reading) => (
                          <div key={reading.id} className="flex items-center justify-between text-[10px] text-slate-500">
                            <span>{new Date(reading.timestamp).toLocaleString()} • {reading.source}</span>
                            <span>M {reading.soilMoisture ?? '-'}% / T {reading.temperature ?? '-'}°C / pH {reading.ph ?? '-'}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}

          {fieldAverage && (
            <Card title="Location Comparison" subtitle="Individual location soil scores" icon={<Calculator className="w-4 h-4" />}>
              {chartData.length > 0 ? (
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="score" fill="#10b981" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-sm text-slate-500">Add readings to locations to view comparison data.</p>
              )}

              {fieldAverage.fieldScore !== null && (
                <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  {[
                    ['Locations', `${fieldAverage.validLocations}/${fieldAverage.totalLocations}`],
                    ['Field Score', `${fieldAverage.fieldScore}/100`],
                    ['Avg Moisture', fieldAverage.soilMoisture === null ? 'Not measured' : `${fieldAverage.soilMoisture.toFixed(1)}%`],
                    ['Avg Temperature', fieldAverage.temperature === null ? 'Not measured' : `${fieldAverage.temperature.toFixed(1)}°C`],
                    ['Avg Humidity', fieldAverage.humidity === null ? 'Not measured' : `${fieldAverage.humidity.toFixed(1)}%`],
                    ['Avg pH', fieldAverage.ph === null ? 'Not measured – sensor unavailable' : `${fieldAverage.ph.toFixed(2)} • ${classifyPh(fieldAverage.ph)}`],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <p className="text-[10px] font-bold text-slate-400">{label}</p>
                      <p className="text-sm font-black text-slate-800 mt-1">{value}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}
        </>
      )}
    </div>
  );
};
