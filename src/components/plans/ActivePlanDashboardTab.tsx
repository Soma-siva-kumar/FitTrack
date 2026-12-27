import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Play,
  Pause,
  StopCircle,
  CheckCircle2,
  Circle,
  Flame,
  Dumbbell,
  Droplets,
  Target,
  Utensils,
  Award,
  ArrowRight,
  Calendar,
} from 'lucide-react';
import { useFitness } from '../../context/FitnessContext';
import { storageService } from '../../services/storageService';
import { getActivePlanProgress } from '../../services/planCatalog';
import { calculatePersonalizedNutrition } from '../../services/fitnessPlansData';
import { DietPreference, PlanChecklistState } from '../../types';
import { formatDisplayDate } from '../../utils/dateUtils';

interface Props {
  onGoToTab: (tab: 'overview' | 'active' | 'config' | 'workouts' | 'diet' | 'history') => void;
}

export const ActivePlanDashboardTab: React.FC<Props> = ({ onGoToTab }) => {
  const {
    settings,
    stats,
    selectedDate,
    dailyProgress,
    foodLogs,
    currentWorkoutPlan,
    pauseActivePlan,
    resumeActivePlan,
    endActivePlan,
    switchDietPreference,
    quickAddWater,
    isSaving,
  } = useFitness();

  const activePlan = settings.activePlan ?? null;
  const planProgress = getActivePlanProgress(activePlan, selectedDate);
  const [checklist, setChecklist] = useState<PlanChecklistState>(() =>
    storageService.getPlanChecklist(selectedDate)
  );

  useEffect(() => {
    setChecklist(storageService.getPlanChecklist(selectedDate));
  }, [selectedDate]);

  const calc = useMemo(() => calculatePersonalizedNutrition(settings), [settings]);

  const totals = useMemo(() => {
    const calories = Math.round(foodLogs.reduce((s, f) => s + (Number(f.calories) || 0), 0));
    const protein = Math.round(foodLogs.reduce((s, f) => s + (Number(f.protein) || 0), 0) * 10) / 10;
    const carbs = Math.round(foodLogs.reduce((s, f) => s + (Number(f.carbs) || 0), 0) * 10) / 10;
    const fat = Math.round(foodLogs.reduce((s, f) => s + (Number(f.fats) || 0), 0) * 10) / 10;
    const fibre = Math.round((carbs * 0.12) * 10) / 10; // conservative fibre estimate from carbs when not entered per item
    return { calories, protein, carbs, fat, fibre };
  }, [foodLogs]);

  const targetCal = activePlan?.targetCalories || settings.calorieTarget || calc.calories;
  const targetProt = activePlan?.targetProtein || settings.proteinTarget || calc.proteinG;
  const targetCarbs = activePlan?.targetCarbs || calc.carbsG;
  const targetFat = activePlan?.targetFat || calc.fatG;
  const targetFibre = activePlan?.targetFibre || calc.fibreG;
  const targetWater = settings.waterTargetLiters || calc.waterL;

  const toggleCheck = (key: keyof PlanChecklistState) => {
    const next = { ...checklist, [key]: !checklist[key] };
    setChecklist(next);
    storageService.savePlanChecklist(selectedDate, next);
  };

  if (!activePlan || !planProgress) {
    return (
      <div className="card-base p-8 text-center space-y-3 border-dashed border-slate-700/60">
        <Target className="w-10 h-10 text-emerald-400 mx-auto" />
        <h3 className="text-lg font-extrabold text-white">No Active Fitness Plan Yet</h3>
        <p className="text-xs text-slate-400 max-w-md mx-auto">
          Select one of the 6 primary fitness categories from the Overview tab to unlock your
          dedicated active plan dashboard, weekly workouts, and personalized diet plan.
        </p>
        <button
          type="button"
          onClick={() => onGoToTab('overview')}
          className="px-5 py-2.5 rounded-xl btn-primary text-xs inline-flex items-center gap-1.5"
        >
          <span>Browse Fitness Plans</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  const isPaused = activePlan.status === 'paused';
  const checklistItems: { key: keyof PlanChecklistState; label: string; autoDone: boolean }[] = [
    { key: 'workoutCompleted', label: 'Workout completed', autoDone: dailyProgress.workoutCompleted },
    { key: 'dietFollowed', label: 'Diet followed', autoDone: dailyProgress.foodLoggingCompleted },
    { key: 'proteinTargetReached', label: 'Protein target reached', autoDone: totals.protein >= targetProt * 0.9 },
    { key: 'fibreTargetReached', label: 'Fibre target reached', autoDone: totals.fibre >= targetFibre * 0.85 },
    { key: 'waterTargetReached', label: 'Water target reached', autoDone: dailyProgress.waterLiters >= targetWater },
    { key: 'cardioCompleted', label: 'Cardio / walking completed', autoDone: false },
    { key: 'recoveryCompleted', label: 'Recovery activities completed', autoDone: dailyProgress.sleepHours >= 7.5 },
  ];

  const doneCount = checklistItems.filter((c) => checklist[c.key] || c.autoDone).length;
  const pct = (val: number, goal: number) => Math.min(100, Math.round((val / Math.max(1, goal)) * 100));

  return (
    <div className="space-y-5">
      {/* Hero Active Plan Status Card */}
      <div className={`p-5 rounded-2xl card-elevated space-y-4 ${isPaused ? 'border-amber-600/60' : 'card-glow-green'}`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`text-[10px] uppercase font-extrabold tracking-wider px-2.5 py-0.5 rounded-full border ${
                  isPaused
                    ? 'bg-amber-950 text-amber-300 border-amber-700/70'
                    : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                }`}
              >
                {isPaused ? 'Paused Plan' : 'Active Plan'}
              </span>
              <span className="text-xs text-slate-400 capitalize">
                {activePlan.level || settings.experienceLevel || 'beginner'} •{' '}
                {activePlan.workoutsPerWeek} workouts/wk
              </span>
            </div>
            <h3 className="text-2xl font-black text-white">{activePlan.name}</h3>
            <p className="text-xs text-slate-300">
              {formatDisplayDate(activePlan.startDate)} → {formatDisplayDate(activePlan.endDate)} •
              Current: <strong className="text-white">{stats.currentWeight} kg</strong>
              {settings.targetWeightKg ? (
                <> → Target: <strong className="text-emerald-300">{settings.targetWeightKg} kg</strong></>
              ) : null}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isPaused ? (
              <button
                type="button"
                disabled={isSaving}
                onClick={resumeActivePlan}
                className="px-3.5 py-2 rounded-xl btn-primary text-xs flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Resume</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={isSaving}
                onClick={pauseActivePlan}
                className="px-3.5 py-2 rounded-xl bg-amber-600/20 hover:bg-amber-600/35 border border-amber-600/50 text-amber-200 text-xs font-bold flex items-center gap-1.5 transition"
              >
                <Pause className="w-3.5 h-3.5" />
                <span>Pause</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onGoToTab('overview')}
              className="px-3 py-2 rounded-xl btn-ghost-glass text-xs font-semibold"
            >
              Switch Plan
            </button>

            <button
              type="button"
              disabled={isSaving}
              onClick={() => endActivePlan(true)}
              className="px-3 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-600/50 text-emerald-200 text-xs font-bold flex items-center gap-1 transition"
            >
              <Award className="w-3.5 h-3.5" />
              <span>Mark Completed</span>
            </button>

            <button
              type="button"
              disabled={isSaving}
              onClick={() => {
                if (window.confirm('End this plan and save it to Plan History?')) {
                  endActivePlan(false);
                }
              }}
              className="px-3 py-2 rounded-xl bg-charcoal-850 hover:bg-rose-950/60 border border-charcoal-750 hover:border-rose-700/60 text-slate-300 hover:text-rose-200 text-xs font-semibold flex items-center gap-1 transition"
            >
              <StopCircle className="w-3.5 h-3.5" />
              <span>End</span>
            </button>
          </div>
        </div>

        {/* Timeline Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-slate-300 flex items-center gap-1.5 font-semibold">
              <Calendar className="w-3.5 h-3.5 text-emerald-400" />
              Day {planProgress.dayNumber} of {planProgress.totalDays}
            </span>
            <span className="text-emerald-400 font-bold">{planProgress.percent}%</span>
          </div>
          <div className="w-full h-3 rounded-full bg-charcoal-800 overflow-hidden p-0.5">
            <div
              className="progress-shimmer h-full bg-gradient-to-r from-emerald-500 via-green-400 to-cyan-400 rounded-full transition-all duration-500"
              style={{ width: `${planProgress.percent}%` }}
            />
          </div>
        </div>

        {/* Switch Dietary Preference Without Changing Goal */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-charcoal-800 text-xs">
          <span className="text-slate-400 font-medium">
            Diet Preference (switch anytime without changing your goal):
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {(['vegetarian', 'eggetarian', 'non_vegetarian'] as DietPreference[]).map((d) => {
              const active = (settings.dietPreference || 'vegetarian') === d;
              return (
                <button
                  key={d}
                  type="button"
                  disabled={isSaving}
                  onClick={() => switchDietPreference(d)}
                  className={`px-3 py-1 rounded-lg text-[11px] font-bold capitalize border transition ${
                    active
                      ? 'bg-emerald-600/25 text-emerald-300 border-emerald-500/60'
                      : 'bg-charcoal-900 text-slate-400 border-charcoal-800 hover:text-white'
                  }`}
                >
                  {d.replace('_', '-')}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live Nutrition & Hydration Progress Bars */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        {[
          { label: 'Calories', value: totals.calories, goal: targetCal, unit: 'kcal', color: 'from-amber-500 to-orange-400', text: 'text-amber-300', icon: Flame },
          { label: 'Protein', value: totals.protein, goal: targetProt, unit: 'g', color: 'from-emerald-500 to-green-400', text: 'text-emerald-300', icon: Award },
          { label: 'Carbs', value: totals.carbs, goal: targetCarbs, unit: 'g', color: 'from-cyan-500 to-sky-400', text: 'text-cyan-300', icon: Utensils },
          { label: 'Fat', value: totals.fat, goal: targetFat, unit: 'g', color: 'from-purple-500 to-violet-400', text: 'text-purple-300', icon: Target },
          { label: 'Fibre (est)', value: totals.fibre, goal: targetFibre, unit: 'g', color: 'from-lime-500 to-emerald-400', text: 'text-lime-300', icon: CheckCircle2 },
          { label: 'Water', value: dailyProgress.waterLiters, goal: targetWater, unit: 'L', color: 'from-sky-500 to-cyan-300', text: 'text-sky-300', icon: Droplets },
        ].map((m) => {
          const Icon = m.icon;
          const p = pct(m.value, m.goal);
          return (
            <div key={m.label} className="card-base p-3.5 space-y-2">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span className="flex items-center gap-1 font-semibold">
                  <Icon className={`w-3.5 h-3.5 ${m.text}`} />
                  {m.label}
                </span>
                <span className={`font-bold ${m.text}`}>{p}%</span>
              </div>
              <div className="text-sm font-black text-white font-mono">
                {m.value} <span className="text-[10px] text-slate-400 font-normal">/ {m.goal}{m.unit}</span>
              </div>
              <div className="w-full h-1.5 bg-charcoal-800 rounded-full overflow-hidden">
                <div className={`h-full bg-gradient-to-r ${m.color} rounded-full transition-all duration-500`} style={{ width: `${p}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Grid: Today's Focus + Interactive Daily Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Today's Workout & Meals Shortcut */}
        <div className="card-base p-5 space-y-3">
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <Dumbbell className="w-4 h-4 text-emerald-400" />
            Today’s Plan Focus ({formatDisplayDate(selectedDate)})
          </h4>
          <div className="p-3.5 rounded-xl bg-charcoal-900 border border-charcoal-800 flex items-center justify-between gap-3">
            <div>
              <div className="text-[10px] uppercase font-bold text-emerald-400">Today’s Workout</div>
              <div className="text-sm font-bold text-white mt-0.5">
                {currentWorkoutPlan?.title || 'Scheduled Session'}
              </div>
              <div className="text-[11px] text-slate-400">
                {currentWorkoutPlan?.workoutType || 'Full Body'} •{' '}
                {dailyProgress.workoutCompleted ? 'Completed' : 'Pending'}
              </div>
            </div>
            <Link to="/workouts" className="px-3 py-1.5 rounded-lg btn-primary text-xs">
              Open
            </Link>
          </div>

          <div className="p-3.5 rounded-xl bg-charcoal-900 border border-charcoal-800 flex items-center justify-between gap-3">
            <div>
              <div className="text-[10px] uppercase font-bold text-amber-400">Today’s Meals</div>
              <div className="text-sm font-bold text-white mt-0.5">
                {foodLogs.length} item(s) logged • {totals.calories} / {targetCal} kcal
              </div>
              <div className="text-[11px] text-slate-400 capitalize">
                {(settings.dietPreference || 'vegetarian').replace('_', '-')} plan
              </div>
            </div>
            <button
              type="button"
              onClick={() => onGoToTab('diet')}
              className="px-3 py-1.5 rounded-lg btn-ghost-glass text-xs font-semibold"
            >
              Diet Plan
            </button>
          </div>

          <button
            type="button"
            onClick={() => quickAddWater(0.25)}
            className="w-full py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-200 text-xs font-bold flex items-center justify-center gap-1.5 transition"
          >
            <Droplets className="w-4 h-4 text-cyan-400" />
            <span>Quick Add +250 ml Water ({dailyProgress.waterLiters.toFixed(2)}L / {targetWater}L)</span>
          </button>
        </div>

        {/* 7-Item Daily Checklist */}
        <div className="card-base p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-white">Daily Plan Checklist</h4>
            <span className="text-xs font-bold text-emerald-400">
              {doneCount} / {checklistItems.length} Done
            </span>
          </div>

          <div className="space-y-1.5">
            {checklistItems.map((item) => {
              const checked = checklist[item.key] || item.autoDone;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => toggleCheck(item.key)}
                  className={`w-full px-3 py-2 rounded-xl border text-left text-xs flex items-center justify-between transition ${
                    checked
                      ? 'bg-emerald-950/35 border-emerald-700/60 text-emerald-200'
                      : 'bg-charcoal-900 hover:bg-charcoal-850 border-charcoal-800 text-slate-300'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {checked ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-500 flex-shrink-0" />
                    )}
                    <span className={checked ? 'line-through text-emerald-200/90' : ''}>
                      {item.label}
                    </span>
                  </span>
                  {item.autoDone && (
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 font-bold">
                      AUTO
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
