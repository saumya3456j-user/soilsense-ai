import React from 'react';
import { ClimateWidget } from '../components/climate/ClimateWidget';
import { CloudSun, Sun, Wind, Droplets, Thermometer, ShieldCheck, Flame } from 'lucide-react';
import { useSensor } from '../context/SensorContext';

export const ClimatePage: React.FC = () => {
  const { currentReading } = useSensor();

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Climate Intelligence & Environmental Monitoring
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Real-time agro-meteorological indices, thermal stress models, and canopy transpiration
        </p>
      </div>

      {/* Main Climate Widget */}
      <ClimateWidget />
    </div>
  );
};
