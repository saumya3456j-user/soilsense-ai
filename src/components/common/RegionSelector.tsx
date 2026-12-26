import React, { useState } from 'react';
import { MapPin, ChevronDown, Check, Globe, Layers } from 'lucide-react';
import { useSensor } from '../../context/SensorContext';
import { AGRO_REGIONS, AgroRegion } from '../../data/regionsDatabase';

export const RegionSelector: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { selectedRegion, setSelectedRegion } = useSensor();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative inline-block text-left">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2 rounded-xl transition-all border ${
          compact
            ? 'px-2.5 py-1 text-xs bg-white/90 border-slate-200 text-slate-700 hover:border-emerald-300'
            : 'px-3.5 py-2 text-xs font-semibold bg-white border-slate-200 text-slate-800 hover:border-emerald-400 shadow-2xs'
        }`}
        title="Select Agro-Climatic Region & Soil Type"
      >
        <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        <div className="text-left">
          <div className="font-bold flex items-center gap-1.5 leading-tight">
            <span>{selectedRegion.name}</span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </div>
          {!compact && (
            <span className="text-[10px] text-slate-400 font-medium block">
              {selectedRegion.predominantSoil}
            </span>
          )}
        </div>
      </button>

      {isOpen && (
        <>
          {/* Backdrop for closing */}
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />

          {/* Menu */}
          <div className="absolute left-0 sm:right-0 sm:left-auto mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 p-2 z-50 animate-in fade-in zoom-in-95">
            <div className="px-3 py-2 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-emerald-600" />
                <span className="text-xs font-bold text-slate-900">Select Agricultural Region</span>
              </div>
              <span className="text-[10px] text-slate-400 font-semibold uppercase">6 Zones</span>
            </div>

            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 p-1">
              {AGRO_REGIONS.map((region) => {
                const isSelected = selectedRegion.id === region.id;
                return (
                  <button
                    key={region.id}
                    onClick={() => {
                      setSelectedRegion(region);
                      setIsOpen(false);
                    }}
                    className={`w-full text-left p-3 rounded-xl transition-colors flex items-start justify-between gap-3 ${
                      isSelected
                        ? 'bg-emerald-50/90 text-emerald-900 border border-emerald-200/80 font-semibold'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-900">{region.name}</span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                      </div>
                      <div className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
                        <Layers className="w-3 h-3" />
                        <span>{region.predominantSoil}</span>
                      </div>
                      <p className="text-[10px] text-slate-500 line-clamp-1">
                        {region.statesOrCountries}
                      </p>
                      <div className="pt-1 flex flex-wrap gap-1">
                        {region.recommendedCrops.map((c) => (
                          <span key={c} className="text-[9px] font-mono uppercase px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">
                            {c}
                          </span>
                        ))}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
