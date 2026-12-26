import React from 'react';

interface CircularScoreProps {
  score: number; // 0-100
  size?: number; // width & height in px
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
}

export const CircularScore: React.FC<CircularScoreProps> = ({
  score,
  size = 180,
  strokeWidth = 14,
  label = 'Score',
  sublabel = 'out of 100',
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  // Determine color theme based on score
  let strokeColor = '#10b981'; // emerald-500
  let glowColor = 'rgba(16, 185, 129, 0.25)';
  let textColor = 'text-emerald-600';

  if (score < 45) {
    strokeColor = '#ef4444'; // rose-500
    glowColor = 'rgba(239, 68, 68, 0.25)';
    textColor = 'text-rose-600';
  } else if (score < 70) {
    strokeColor = '#f59e0b'; // amber-500
    glowColor = 'rgba(245, 158, 11, 0.25)';
    textColor = 'text-amber-600';
  } else if (score >= 88) {
    strokeColor = '#059669'; // emerald-600
    glowColor = 'rgba(5, 150, 105, 0.3)';
    textColor = 'text-emerald-700';
  }

  return (
    <div className="relative flex flex-col items-center justify-center" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        className="transform -rotate-90"
        style={{ filter: `drop-shadow(0 4px 12px ${glowColor})` }}
      >
        {/* Background track circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="#e2e8f0"
          strokeWidth={strokeWidth}
          fill="transparent"
          strokeLinecap="round"
        />
        {/* Animated Progress circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          fill="transparent"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-1000 ease-out"
        />
      </svg>

      {/* Center content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className={`text-4xl font-extrabold tracking-tight ${textColor} transition-colors duration-300`}>
          {score}
        </span>
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider mt-0.5">
          {label}
        </span>
        <span className="text-[10px] text-slate-400 font-medium">
          {sublabel}
        </span>
      </div>
    </div>
  );
};
