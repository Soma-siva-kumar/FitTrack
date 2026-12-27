import React from 'react';
import { Link } from 'react-router-dom';
import { useFitness } from '../../context/FitnessContext';
import { getActivePlanProgress } from '../../services/planCatalog';
import { formatDisplayDate } from '../../utils/dateUtils';
import {
  Flame,
  Trophy,
  Calendar,
  CheckCircle2,
  Dumbbell,
  Target,
  ArrowRight,
  StopCircle,
} from 'lucide-react';

export const ChallengeProgressCard: React.FC = () => {
  const { stats, settings, currentWorkoutPlan, selectedDate, dailyProgress, stopActivePlan } =
    useFitness();
  const activePlan = settings.activePlan ?? null;
  const planProgress = getActivePlanProgress(activePlan, selectedDate);

  return (
    <div className="card-elevated p-5 space-y-4">
      {activePlan && planProgress ? (
        <>
          {/* Ongoing Plan Header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs uppercase font-extrabold tracking-wider text-emerald-400">
                  Ongoing Plan • {activePlan.goal.replace('_', ' ')}
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-white mt-0.5">
                {activePlan.name}
              </h2>
              <p className="text-xs text-slate-400">
                Day {planProgress.dayNumber} of {planProgress.totalDays} •{' '}
                {formatDisplayDate(selectedDate)}
              </p>
            </div>

            {/* Badges & Actions */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-950/40 border border-amber-800/60 text-amber-300 text-xs font-bold">
                <Flame className="w-4 h-4 text-amber-400 fill-amber-400" />
                <span>{stats.streakDays} Day Streak</span>
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-950/40 border border-emerald-800/60 text-emerald-300 text-xs font-bold">
                <Trophy className="w-4 h-4 text-emerald-400" />
                <span>
                  {stats.daysCompleted} / {planProgress.totalDays} Logged
                </span>
              </div>
              <Link
                to="/plans"
                className="px-3 py-1.5 rounded-xl bg-charcoal-850 hover:bg-charcoal-800 border border-charcoal-750 text-slate-200 text-xs font-semibold transition"
              >
                Switch Plan
              </Link>
              <button
                type="button"
                onClick={stopActivePlan}
                className="px-2.5 py-1.5 rounded-xl bg-charcoal-850 hover:bg-rose-950/60 border border-charcoal-750 hover:border-rose-700/70 text-slate-300 hover:text-rose-300 text-xs font-semibold flex items-center gap-1 transition"
                title="Stop ongoing plan"
              >
                <StopCircle className="w-3.5 h-3.5" />
                <span>Stop</span>
              </button>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-slate-400 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                Timeline Progress (Day {planProgress.dayNumber} / {planProgress.totalDays})
              </span>
              <span className="text-white font-bold">{planProgress.percent}%</span>
            </div>
            <div className="w-full bg-charcoal-800 h-3 rounded-full overflow-hidden p-0.5 border border-charcoal-700/50">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 via-green-400 to-emerald-300 rounded-full transition-all duration-700 shadow-sm"
                style={{ width: `${planProgress.percent}%` }}
              />
            </div>
            <div className="flex flex-wrap justify-between text-[11px] text-slate-400 gap-2">
              <span>Start: {formatDisplayDate(activePlan.startDate)}</span>
              <span className="text-emerald-400 font-medium">
                {planProgress.isCompleted
                  ? 'Plan completed!'
                  : `${planProgress.daysRemaining} days remaining`}
              </span>
              <span>End: {formatDisplayDate(activePlan.endDate)}</span>
            </div>
          </div>
        </>
      ) : (
        <div className="p-4 rounded-xl bg-charcoal-900 border border-dashed border-charcoal-700 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-white">
                No Ongoing Plan Selected
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                The previous 82-day plan has been stopped. Choose any plan in{' '}
                <strong className="text-slate-200">Plans</strong> to start tracking your journey.
              </p>
            </div>
          </div>

          <Link
            to="/plans"
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition shadow-md"
          >
            <span>Open Plans</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* Today's Workout Schedule Spotlight */}
      <div className="p-3.5 rounded-xl bg-charcoal-900 border border-charcoal-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-charcoal-800 text-emerald-400 mt-0.5">
            <Dumbbell className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Workout Focus
              </span>
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                  currentWorkoutPlan?.isRestDay
                    ? 'bg-blue-950 text-blue-300 border border-blue-800'
                    : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                }`}
              >
                {currentWorkoutPlan?.workoutType || 'Rest'}
              </span>
            </div>
            <div className="text-sm font-bold text-white mt-0.5">
              {currentWorkoutPlan?.title || 'Rest and Recharge'}
            </div>
            <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">
              {currentWorkoutPlan?.description || 'Take time to recover and hydrate.'}
            </p>
          </div>
        </div>

        <div className="flex items-center sm:self-center gap-2">
          {dailyProgress.workoutCompleted ? (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Completed</span>
            </div>
          ) : currentWorkoutPlan?.isRestDay ? (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-950/40 border border-blue-900 text-blue-300 text-xs font-semibold">
              <span>Rest Day</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-charcoal-800 text-slate-300 text-xs font-medium">
              <span>Pending</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
