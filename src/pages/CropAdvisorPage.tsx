import React, { useState, useMemo } from 'react';
import { useSensor } from '../context/SensorContext';
import { CropCard } from '../components/crops/CropCard';
import { CropDetailModal } from '../components/crops/CropDetailModal';
import { CropEvaluation } from '../types/crop';
import { 
  Sparkles, 
  Search, 
  Filter, 
  BrainCircuit, 
  HelpCircle, 
  Info,
  SlidersHorizontal,
  CheckCircle2
} from 'lucide-react';
import { Badge } from '../components/common/Badge';

export const CropAdvisorPage: React.FC = () => {
  const { cropEvaluations, currentReading } = useSensor();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedCrop, setSelectedCrop] = useState<CropEvaluation | null>(null);

  const categories = ['All', 'Vegetable', 'Grain', 'Legume', 'Cash Crop'];

  const filteredCrops = useMemo(() => {
    return cropEvaluations.filter((item) => {
      const matchesSearch = item.crop.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.crop.scientificName.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCat = selectedCategory === 'All' || item.crop.category === selectedCategory;
      return matchesSearch && matchesCat;
    });
  }, [cropEvaluations, searchQuery, selectedCategory]);

  return (
    <div className="space-y-6 pb-12">
      
      {/* Top Banner with AI-assisted label */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-800 text-white shadow-md relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-white/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />
        
        <div className="relative z-10 max-w-3xl space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-300 bg-white/10 px-3 py-1 rounded-full border border-white/20">
              AI-assisted recommendation
            </span>
            <span className="text-emerald-200 text-xs">
              Live Sensor Ingestion Active
            </span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
            AI Crop Advisor
          </h2>
          <p className="text-emerald-100 text-sm font-medium leading-relaxed">
            "Based on your current soil and environmental conditions" — our multi-factor agronomic engine correlates real-time soil moisture ({currentReading.soilMoisture}%), temperature ({currentReading.temperature === null ? 'not measured' : `${currentReading.temperature}°C`}), pH ({currentReading.ph === null ? 'not measured' : currentReading.ph}), and air humidity ({currentReading.humidity === null ? 'not measured' : `${currentReading.humidity}%`}) against species-specific physiological thresholds.
          </p>

          <div className="pt-2 flex items-center gap-2 text-[11px] text-emerald-200/90 italic">
            <Info className="w-3.5 h-3.5 shrink-0" />
            <span>
              Note: Current prototype utilizes transparent rule-based agronomic scoring; architected to be replaced with a trained Random Forest or XGBoost ML classifier in production.
            </span>
          </div>
        </div>
      </div>

      {/* Search and Category Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        
        {/* Search input */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search crops (e.g. Potato, Wheat)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-emerald-500 bg-slate-50/50"
          />
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                selectedCategory === cat
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

      </div>

      {/* Crops Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredCrops.map((evalItem, idx) => (
          <CropCard
            key={evalItem.crop.id}
            evaluation={evalItem}
            rank={idx + 1}
            onSelect={(item) => setSelectedCrop(item)}
          />
        ))}
      </div>

      {filteredCrops.length === 0 && (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
          <p className="text-sm font-semibold text-slate-600">No matching crops found for "{searchQuery}".</p>
          <button
            onClick={() => { setSearchQuery(''); setSelectedCategory('All'); }}
            className="mt-2 text-xs font-bold text-emerald-700 hover:underline"
          >
            Clear Search & Filters
          </button>
        </div>
      )}

      {/* Detailed Crop Modal */}
      <CropDetailModal
        evaluation={selectedCrop}
        onClose={() => setSelectedCrop(null)}
      />

    </div>
  );
};
