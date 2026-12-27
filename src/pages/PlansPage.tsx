import React, { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Dumbbell,
  Flame,
  Play,
  Plus,
  StopCircle,
  Target,
  Trophy,
} from 'lucide-react';
import { useFitness } from '../context/FitnessContext';
import {
  PLAN_CATALOG,
  getActivePlanProgress,
} from '../services/planCatalog';
import { FitnessGoal, PlanTemplate } from '../types';
import { formatDisplayDate, getCurrentISTDate } from '../utils/dateUtils';

const ACCENT_CARD: Record<PlanTemplate['accent'], { badge: string; border: string; icon: string }> = {
  emerald: {
    badge: 'bg-emerald-950 text-emerald-300 border-emerald-800',
    border: 'hover:border-emerald-600/70',
    icon: 'text-emerald-400',
  },
  cyan: {
    badge: 'bg-cyan-950 text-cyan-300 border-cyan-800',
    border: 'hover:border-cyan-600/70',
    icon: 'text-cyan-400',
  },
  amber: {
    badge: 'bg-amber-950 text-amber-300 border-amber-800',
    border: 'hover:border-amber-600/70',
    icon: 'text-amber-400',
  },
  purple: {
    badge: 'bg-purple-950 text-purple-300 border-purple-800',
    border: 'hover:border-purple-600/70',
    icon: 'text-purple-400',
  },
  rose: {
    badge: 'bg-rose-950 text-rose-300 border-rose-800',
    border: 'hover:border-rose-600/70',
    icon: 'text-rose-400',
  },
  blue: {
    badge: 'bg-blue-950 text-blue-300 border-blue-800',
    border: 'hover:border-blue-600/70',
    icon: 'text-blue-400',
  },
};

export const PlansPage: React.FC = () => {
  const { settings, stats, selectedDate, startPlan, stopActivePlan, isSaving } = useFitness();
  const activePlan = settings.activePlan ?? null;
  const activeProgress = getActivePlanProgress(activePlan, selectedDate);

  const [startDate, setStartDate] = useState(getCurrentISTDate());
  const [customName, setCustomName] = useState('');
  const [customDays, setCustomDays] = useState(30);
  const [customGoal, setCustomGoal] = useState<FitnessGoal>('six_pack');
  const [customWorkoutsPerWeek, setCustomWorkoutsPerWeek] = useState(4);

  const handleStartTemplate = async (template: PlanTemplate) => {
    await startPlan(template, startDate);
  };

  const handleCreateCustomPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customName.trim();
    if (!trimmed) return;
    await startPlan(
      {
        id: `custom-${Date.now()}`,
        name: trimmed,
        description: `Custom ${customDays}-day ${customGoal.replace('_', ' ')} plan with ${customWorkoutsPerWeek} training sessions per week.`,
        durationDays: Math.max(1, Math.min(365, Number(customDays) || 30)),
        goal: customGoal,
        workoutsPerWeek: Math.max(1, Math.min(7, Number(customWorkoutsPerWeek) || 3)),
        level: 'beginner',
        highlights: [
          `${customDays}-day custom duration`,
          `${customWorkoutsPerWeek} workouts/week`,
          `Goal: ${customGoal.replace('_', ' ')}`,
        ],
        accent: 'emerald',
      },
      startDate
    );
    setCustomName('');
  };

  return (
    <div className="space-y-6 pb-20 max-w-6xl mx-auto">
      {/* Page Header */}
      <div className="card-elevated p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-emerald-400" />
            <h2 className="text-xl font-bold text-white">Plans</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Select a plan to start tracking it as your ongoing plan. You can switch or stop anytime.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <label className="text-slate-400 font-medium">Start Date:</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => e.target.value && setStartDate(e.target.value)}
            className="bg-charcoal-850 border border-charcoal-800 rounded-lg px-2.5 py-1.5 text-white text-xs"
          />
        </div>
      </div>

      {/* Ongoing Plan Section */}
      {activePlan && activeProgress ? (
        <div className="p-5 rounded-2xl bg-gradient-to-r from-emerald-950/50 via-charcoal-900 to-charcoal-900 border border-emerald-700/70 shadow-lg space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase font-extrabold tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-600/60">
                  Ongoing Plan
                </span>
                <span className="text-[11px] text-slate-400 capitalize">
                  {activePlan.goal.replace('_', ' ')} • {activePlan.workoutsPerWeek} workouts/wk
                </span>
              </div>
              <h3 className="text-xl font-black text-white mt-1.5">{activePlan.name}</h3>
              <p className="text-xs text-slate-300 mt-0.5">{activePlan.description}</p>
            </div>

            <button
              type="button"
              onClick={stopActivePlan}
              disabled={isSaving}
              className="px-4 py-2 rounded-xl bg-charcoal-900 hover:bg-rose-950/60 border border-charcoal-750 hover:border-rose-700/70 text-slate-200 hover:text-rose-300 text-xs font-bold flex items-center gap-1.5 transition"
            >
              <StopCircle className="w-4 h-4" />
              <span>Stop Plan</span>
            </button>
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap justify-between gap-2 text-xs">
              <span className="text-slate-300 flex items-center gap-1.5 font-medium">
                <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                Day {activeProgress.dayNumber} of {activeProgress.totalDays}
              </span>
              <span className="text-emerald-400 font-bold">{activeProgress.percent}%</span>
            </div>
            <div className="w-full bg-charcoal-800 h-3 rounded-full overflow-hidden p-0.5">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 via-green-400 to-emerald-300 rounded-full transition-all duration-500"
                style={{ width: `${activeProgress.percent}%` }}
              />
            </div>
            <div className="flex flex-wrap justify-between text-[11px] text-slate-400 gap-2">
              <span>Start: {formatDisplayDate(activePlan.startDate)}</span>
              <span className="text-emerald-300 font-semibold">
                {activeProgress.isCompleted
                  ? 'Plan completed!'
                  : `${activeProgress.daysRemaining} days remaining`}
              </span>
              <span>End: {formatDisplayDate(activePlan.endDate)}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs">
            <div className="px-3 py-1.5 rounded-xl bg-amber-950/40 border border-amber-800/60 text-amber-300 font-bold flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5" />
              <span>{stats.streakDays} Day Streak</span>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-charcoal-900 border border-charcoal-800 text-slate-200 font-semibold flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-emerald-400" />
              <span>{stats.daysCompleted} days logged</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="card-base p-6 text-center space-y-2 border-dashed border-charcoal-700">
          <div className="w-11 h-11 rounded-2xl bg-charcoal-850 border border-charcoal-800 flex items-center justify-center mx-auto">
            <Target className="w-5 h-5 text-slate-400" />
          </div>
          <h3 className="text-base font-bold text-white">No Ongoing Plan Active</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            The previous 82-day plan has been stopped. Pick any plan below — or create your own custom
            plan — and it will appear here and on your Dashboard as your ongoing plan.
          </p>
        </div>
      )}

      {/* Available Plans Grid */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider text-slate-300">
          Choose a Plan
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {PLAN_CATALOG.map((plan) => {
            const style = ACCENT_CARD[plan.accent];
            const isCurrent = activePlan?.id === plan.id;

            return (
              <div
                key={plan.id}
                className={`card-base p-5 flex flex-col justify-between gap-4 transition ${
                  isCurrent ? 'border-emerald-500/80 bg-emerald-950/20' : style.border
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold border ${style.badge}`}
                    >
                      {plan.durationDays} Days
                    </span>
                    <span className="text-[11px] text-slate-400 capitalize flex items-center gap-1">
                      <Dumbbell className={`w-3.5 h-3.5 ${style.icon}`} />
                      {plan.workoutsPerWeek}x / week
                    </span>
                  </div>

                  <div>
                    <h4 className="text-base font-extrabold text-white">{plan.name}</h4>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      {plan.description}
                    </p>
                  </div>

                  <ul className="space-y-1 pt-1">
                    {plan.highlights.map((h) => (
                      <li key={h} className="text-[11px] text-slate-300 flex items-center gap-1.5">
                        <CheckCircle2 className={`w-3.5 h-3.5 flex-shrink-0 ${style.icon}`} />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={isSaving || isCurrent}
                  onClick={() => handleStartTemplate(plan)}
                  className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                    isCurrent
                      ? 'bg-emerald-950 text-emerald-300 border border-emerald-700/70 cursor-default'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  }`}
                >
                  {isCurrent ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Ongoing Plan</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>{activePlan ? 'Switch to This Plan' : 'Start This Plan'}</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Create Custom Plan */}
      <form onSubmit={handleCreateCustomPlan} className="card-base p-5 space-y-4 text-xs">
        <div className="flex items-center gap-2 border-b border-charcoal-800 pb-3">
          <Plus className="w-4 h-4 text-emerald-400" />
          <h3 className="text-sm font-bold text-white">Create Your Own Custom Plan</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-slate-300 font-medium mb-1">Plan Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. 21-Day Pushup Challenge"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              className="w-full bg-charcoal-850 border border-charcoal-800 rounded-lg p-2.5 text-white placeholder-slate-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Duration (Days)</label>
            <input
              type="number"
              min="1"
              max="365"
              value={customDays}
              onChange={(e) => setCustomDays(Number(e.target.value))}
              className="w-full bg-charcoal-850 border border-charcoal-800 rounded-lg p-2.5 text-white"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Primary Goal</label>
            <select
              value={customGoal}
              onChange={(e) => setCustomGoal(e.target.value as FitnessGoal)}
              className="w-full bg-charcoal-850 border border-charcoal-800 rounded-lg p-2.5 text-white"
            >
              <option value="six_pack">Six-Pack & Abs</option>
              <option value="bulking">Lean Muscle Bulking</option>
              <option value="fat_loss">Fat Loss & Definition</option>
              <option value="strength">Strength</option>
              <option value="general_fitness">General Fitness</option>
              <option value="beginner">Beginner Habits</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Workouts / Week</label>
            <input
              type="number"
              min="1"
              max="7"
              value={customWorkoutsPerWeek}
              onChange={(e) => setCustomWorkoutsPerWeek(Number(e.target.value))}
              className="w-full bg-charcoal-850 border border-charcoal-800 rounded-lg p-2.5 text-white"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSaving || !customName.trim()}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold flex items-center gap-1.5 transition"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Start Custom Plan</span>
          </button>
        </div>
      </form>
    </div>
  );
};
