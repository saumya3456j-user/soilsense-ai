import React from 'react';

interface MoistureGaugeProps {
  moisture: number; // 0-100
  size?: number;
}

export const MoistureGauge: React.FC<MoistureGaugeProps> = ({ moisture, size = 260 }) => {
  // Semi-circle gauge: angle from -90 deg (0%) to +90 deg (100%)
  const clampedMoisture = Math.max(0, Math.min(100, moisture));
  const angle = (clampedMoisture / 100) * 180 - 90;

  // Determine status label & color
  let statusText = 'Optimal Moisture';
  let statusColor = '#10b981';
  let badgeBg = 'bg-emerald-50 text-emerald-700 border-emerald-200';

  if (clampedMoisture < 35) {
    statusText = 'Dry (Critically Low)';
    statusColor = '#ef4444';
    badgeBg = 'bg-rose-50 text-rose-700 border-rose-200';
  } else if (clampedMoisture < 55) {
    statusText = 'Moderate Moisture';
    statusColor = '#f59e0b';
    badgeBg = 'bg-amber-50 text-amber-700 border-amber-200';
  } else if (clampedMoisture <= 75) {
    statusText = 'Optimal Moisture';
    statusColor = '#10b981';
    badgeBg = 'bg-emerald-50 text-emerald-700 border-emerald-200';
  } else if (clampedMoisture <= 85) {
    statusText = 'High Moisture';
    statusColor = '#0ea5e9';
    badgeBg = 'bg-sky-50 text-sky-700 border-sky-200';
  } else {
    statusText = 'Waterlogged Risk';
    statusColor = '#6366f1';
    badgeBg = 'bg-indigo-50 text-indigo-700 border-indigo-200';
  }

  const radius = 100;
  const cx = size / 2;
  const cy = size / 2 + 10;
  const strokeWidth = 20;

  return (
    <div className="flex flex-col items-center justify-center p-4">
      <div className="relative" style={{ width: size, height: size / 2 + 40 }}>
        <svg width={size} height={size / 2 + 40} viewBox={`0 0 ${size} ${size / 2 + 40}`} className="overflow-visible">
          <defs>
            <linearGradient id="gaugeGradient" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#ef4444" />   {/* Red: < 35% */}
              <stop offset="35%" stopColor="#f59e0b" />  {/* Amber: 35-55% */}
              <stop offset="60%" stopColor="#10b981" />  {/* Green: 55-75% */}
              <stop offset="80%" stopColor="#0ea5e9" />  {/* Blue: 75-85% */}
              <stop offset="100%" stopColor="#6366f1" /> {/* Indigo: > 85% */}
            </linearGradient>
          </defs>

          {/* Background Arc */}
          <path
            d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
            fill="none"
            stroke="#f1f5f9"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />

          {/* Color Arc track */}
          <path
            d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
            fill="none"
            stroke="url(#gaugeGradient)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            opacity={0.85}
          />

          {/* Needle / Indicator Pin */}
          <g transform={`rotate(${angle}, ${cx}, ${cy})`} className="transition-transform duration-700 ease-out">
            <line
              x1={cx}
              y1={cy}
              x2={cx}
              y2={cy - radius + 10}
              stroke="#0f172a"
              strokeWidth={3.5}
              strokeLinecap="round"
            />
            <circle cx={cx} cy={cy} r={8} fill="#0f172a" />
            <circle cx={cx} cy={cy} r={4} fill="#ffffff" />
          </g>

          {/* Range Labels */}
          <text x={cx - radius} y={cy + 22} fontSize={10} fill="#94a3b8" textAnchor="middle" fontWeight="bold">0%</text>
          <text x={cx} y={cy - radius - 10} fontSize={10} fill="#94a3b8" textAnchor="middle" fontWeight="bold">50%</text>
          <text x={cx + radius} y={cy + 22} fontSize={10} fill="#94a3b8" textAnchor="middle" fontWeight="bold">100%</text>
        </svg>

        {/* Center Digital Display */}
        <div className="absolute inset-x-0 bottom-0 flex flex-col items-center justify-center text-center">
          <div className="text-4xl font-extrabold text-slate-900 font-mono tracking-tight">
            {clampedMoisture}%
          </div>
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            Soil Moisture Level
          </span>
        </div>
      </div>

      {/* Status Badge */}
      <div className={`mt-3 px-3 py-1 rounded-full text-xs font-bold border ${badgeBg}`}>
        {statusText}
      </div>
    </div>
  );
};
