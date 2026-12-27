import React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { History, Trophy, Pause, CheckCircle2, StopCircle, TrendingUp } from 'lucide-react';
import { useFitness } from '../../context/FitnessContext';
import { SPECIALIZED_PROGRAMS } from '../../services/fitnessPlansData';

export const PlanHistoryTab: React.FC = () => {
  const { planHistory, measurements, settings } = useFitness();

  const weightData = measurements.slice(-14).map((m) => ({
    date: m.date.slice(5),
    weight: m.weightKg,
  }));

  return (
    <div className="space-y-5">
      {/* Weight Trend Snapshot */}
      <div className="card-elevated p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            Historical Progress (Preserved Across Plan Switches)
          </h3>
          <span className="text-[11px] text-slate-400">
            Baseline: {settings.startingWeightKg} kg
          </span>
        </div>

        {weightData.length > 0 ? (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weightData} margin={{ top: 8, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#222c38" />
                <XAxis dataKey="date" stroke="#64748b" tick={{ fontSize: 11 }} />
                <YAxis domain={['dataMin - 1', 'dataMax + 1']} stroke="#64748b" tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#11161d',
                    borderColor: '#2a3644',
                    borderRadius: '0.75rem',
                    color: '#f1f5f9',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="weight"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#10b981' }}
                  name="Weight (kg)"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="p-6 text-center text-xs text-slate-400 bg-charcoal-900 rounded-xl border border-charcoal-800">
            Log body measurements to see your long-term weight progression chart.
          </div>
        )}
      </div>

      {/* Plan Versions History */}
      <div className="card-base p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-charcoal-800 pb-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <History className="w-4 h-4 text-cyan-400" />
            Plan History ({planHistory.length} Versions)
          </h3>
          <span className="text-[11px] text-slate-400">
            Switching plans always archives a new version
          </span>
        </div>

        {planHistory.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-400 bg-charcoal-900 rounded-xl border border-charcoal-800">
            No plan history recorded yet. Activate any plan from the Overview tab to begin tracking.
          </div>
        ) : (
          <div className="space-y-2.5">
            {planHistory.map((entry) => (
              <div
                key={entry.versionId}
                className="p-4 rounded-xl bg-charcoal-900 border border-charcoal-800 flex flex-wrap items-start justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-white">{entry.name}</span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase border flex items-center gap-1 ${
                        entry.status === 'active'
                          ? 'bg-emerald-950 text-emerald-300 border-emerald-700/70'
                          : entry.status === 'paused'
                          ? 'bg-amber-950 text-amber-300 border-amber-700/70'
                          : entry.status === 'completed'
                          ? 'bg-cyan-950 text-cyan-300 border-cyan-700/70'
                          : 'bg-charcoal-850 text-slate-300 border-charcoal-700'
                      }`}
                    >
                      {entry.status === 'active' ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : entry.status === 'paused' ? (
                        <Pause className="w-3 h-3" />
                      ) : entry.status === 'completed' ? (
                        <Trophy className="w-3 h-3" />
                      ) : (
                        <StopCircle className="w-3 h-3" />
                      )}
                      {entry.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono">
                    {entry.startDate} → {entry.endDate} ({entry.durationDays} days)
                  </div>
                  <div className="text-[11px] text-slate-300 capitalize">
                    {entry.level} • {entry.dietPreference.replace('_', '-')} • {entry.targetCalories} kcal • {entry.targetProtein}g protein
                  </div>
                  {entry.specializedPrograms?.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {entry.specializedPrograms.map((id) => (
                        <span
                          key={id}
                          className="text-[10px] px-2 py-0.5 rounded-full bg-charcoal-850 text-cyan-300 border border-charcoal-750"
                        >
                          {SPECIALIZED_PROGRAMS.find((p) => p.id === id)?.name || id}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="text-right text-[11px] text-slate-400">
                  <div>Start: <strong className="text-white">{entry.startingWeightKg} kg</strong></div>
                  {entry.targetWeightKg && (
                    <div>Target: <strong className="text-emerald-300">{entry.targetWeightKg} kg</strong></div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
