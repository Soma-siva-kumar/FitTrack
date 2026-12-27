import React, { useState } from 'react';
import { Scale, Ruler } from 'lucide-react';
import { WeightTrackerPage } from './WeightTrackerPage';
import { MeasurementsPage } from './MeasurementsPage';

interface Props {
  initialTab?: 'weight' | 'measurements';
}

export const WeightAndBodyPage: React.FC<Props> = ({ initialTab = 'weight' }) => {
  const [tab, setTab] = useState<'weight' | 'measurements'>(initialTab);

  return (
    <div className="space-y-5">
      {/* Unified Tab Switcher */}
      <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-charcoal-900/80 border border-slate-700/40 w-fit backdrop-blur-md">
        <button
          type="button"
          onClick={() => setTab('weight')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
            tab === 'weight'
              ? 'bg-gradient-to-r from-purple-500/25 to-emerald-500/20 text-white border border-purple-400/40 shadow-glow-purple'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Scale className="w-4 h-4 text-purple-400" />
          <span>Weight & Forecast</span>
        </button>

        <button
          type="button"
          onClick={() => setTab('measurements')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
            tab === 'measurements'
              ? 'bg-gradient-to-r from-indigo-500/25 to-cyan-500/20 text-white border border-indigo-400/40 shadow-glow-cyan'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Ruler className="w-4 h-4 text-indigo-400" />
          <span>Body Measurements</span>
        </button>
      </div>

      {tab === 'weight' ? <WeightTrackerPage /> : <MeasurementsPage />}
    </div>
  );
};
