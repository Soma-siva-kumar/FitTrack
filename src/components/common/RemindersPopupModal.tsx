import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  Droplets,
  Dumbbell,
  Utensils,
  Scale,
  Clock,
  ArrowRight,
  X,
  Sparkles,
  Plus,
  Smartphone,
} from 'lucide-react';
import { useFitness } from '../../context/FitnessContext';
import { useAuth } from '../../context/AuthContext';
import { getCurrentISTDate } from '../../utils/dateUtils';
import {
  analyzeTimetableAdherence,
  formatOverdueLabel,
} from '../../utils/scheduleUtils';

export const REMINDERS_DISMISS_PREFIX = 'ft82_reminders_popup_dismissed_';

export function isRemindersDismissedToday(): boolean {
  try {
    const today = getCurrentISTDate();
    return localStorage.getItem(`${REMINDERS_DISMISS_PREFIX}${today}`) === 'true';
  } catch {
    return false;
  }
}

export function setRemindersDismissedToday(dismissed: boolean): void {
  try {
    const today = getCurrentISTDate();
    const key = `${REMINDERS_DISMISS_PREFIX}${today}`;
    if (dismissed) {
      localStorage.setItem(key, 'true');
    } else {
      localStorage.removeItem(key);
    }
  } catch {
    // ignore storage errors
  }
}

export interface ReminderCardItem {
  id: string;
  title: string;
  subtitle: string;
  status: 'pending' | 'done';
  category: 'workout' | 'meal' | 'water' | 'checkin';
  actionLabel: string;
  route: string;
  accent: 'emerald' | 'amber' | 'cyan' | 'purple';
}

export function useDailyReminders() {
  const { dailyProgress, settings, currentWorkoutPlan, dailySchedule, selectedDate } = useFitness();
  const { preferences } = useAuth();

  const reminders = useMemo<ReminderCardItem[]>(() => {
    const list: ReminderCardItem[] = [];

    // 1. Workout Reminder
    if (preferences.workoutReminders) {
      const isRest = Boolean(currentWorkoutPlan?.isRestDay || dailyProgress.restDay);
      const done = isRest || Boolean(dailyProgress.workoutCompleted);
      list.push({
        id: 'workout',
        title: isRest
          ? 'Recovery / Rest Day'
          : currentWorkoutPlan?.title || 'Today’s Workout Session',
        subtitle: done
          ? isRest
            ? 'Active recovery & stretching day — keep moving lightly!'
            : 'Workout logged for today. Great consistency!'
          : currentWorkoutPlan?.workoutType
          ? `${currentWorkoutPlan.workoutType} is still pending today.`
          : 'Complete and log today’s workout sets.',
        status: done ? 'done' : 'pending',
        category: 'workout',
        actionLabel: done ? 'View Plan' : 'Start Workout',
        route: '/workouts',
        accent: 'emerald',
      });
    }

    // 2. Nutrition & Protein Reminder
    if (preferences.mealReminders) {
      const calLeft = Math.max(0, Math.round(settings.calorieTarget - dailyProgress.caloriesConsumed));
      const protLeft = Math.max(0, Math.round(settings.proteinTarget - dailyProgress.proteinGrams));
      const done =
        dailyProgress.caloriesConsumed >= settings.calorieTarget * 0.9 &&
        dailyProgress.proteinGrams >= settings.proteinTarget * 0.9;

      list.push({
        id: 'nutrition',
        title: 'Meals & Protein Target',
        subtitle: done
          ? `On track! ${Math.round(dailyProgress.caloriesConsumed)} kcal • ${Math.round(
              dailyProgress.proteinGrams
            )}g protein logged.`
          : `${Math.round(dailyProgress.caloriesConsumed)}/${settings.calorieTarget} kcal • ${Math.round(
              dailyProgress.proteinGrams
            )}/${settings.proteinTarget}g protein (${calLeft} kcal, ${protLeft}g left).`,
        status: done ? 'done' : 'pending',
        category: 'meal',
        actionLabel: done ? 'View Food' : 'Log Meal',
        route: '/food',
        accent: 'amber',
      });
    }

    // 3. Water Hydration Reminder
    if (preferences.waterReminders) {
      const waterDone = dailyProgress.waterLiters >= settings.waterTargetLiters;
      const remainingL = Math.max(
        0,
        Number((settings.waterTargetLiters - dailyProgress.waterLiters).toFixed(2))
      );
      list.push({
        id: 'water',
        title: 'Water Hydration',
        subtitle: waterDone
          ? `Goal met! ${dailyProgress.waterLiters.toFixed(2)}L / ${settings.waterTargetLiters.toFixed(
              1
            )}L drank today.`
          : `${dailyProgress.waterLiters.toFixed(2)}L / ${settings.waterTargetLiters.toFixed(
              1
            )}L today (${remainingL}L remaining).`,
        status: waterDone ? 'done' : 'pending',
        category: 'water',
        actionLabel: 'Check-in',
        route: '/checkin',
        accent: 'cyan',
      });
    }

    // 4. Morning Weight & Daily Check-in
    const hasWeight = typeof dailyProgress.weightKg === 'number' && dailyProgress.weightKg > 0;
    const hasSleep = dailyProgress.sleepHours > 0;
    const checkinDone = hasWeight && hasSleep;
    list.push({
      id: 'checkin',
      title: 'Weight, Sleep & Check-in',
      subtitle: checkinDone
        ? `Logged: ${dailyProgress.weightKg} kg • ${dailyProgress.sleepHours}h sleep.`
        : !hasWeight && !hasSleep
        ? 'Log today’s morning weight and sleep hours.'
        : !hasWeight
        ? 'Morning weight not logged yet.'
        : 'Sleep duration not logged yet.',
      status: checkinDone ? 'done' : 'pending',
      category: 'checkin',
      actionLabel: checkinDone ? 'Update' : 'Log Now',
      route: '/checkin',
      accent: 'purple',
    });

    return list;
  }, [dailyProgress, settings, currentWorkoutPlan, preferences]);

  const timetableReport = useMemo(
    () => analyzeTimetableAdherence(dailySchedule, selectedDate),
    [dailySchedule, selectedDate]
  );

  const missedSchedule = timetableReport.missedItems;
  const isPastDate = timetableReport.dateRelation === 'past';

  const upcomingSchedule = useMemo(
    () => timetableReport.upcomingItems.slice(0, 3),
    [timetableReport]
  );

  const pendingCount = useMemo(
    () => reminders.filter((r) => r.status === 'pending').length + missedSchedule.length,
    [reminders, missedSchedule.length]
  );

  return { reminders, missedSchedule, isPastDate, upcomingSchedule, pendingCount };
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

const ACCENT_STYLES: Record<
  ReminderCardItem['accent'],
  { box: string; icon: string; badge: string; btn: string }
> = {
  emerald: {
    box: 'border-emerald-800/50 bg-emerald-950/20',
    icon: 'bg-emerald-500/15 text-emerald-400',
    badge: 'bg-emerald-950 text-emerald-300 border-emerald-700/60',
    btn: 'bg-emerald-600 hover:bg-emerald-500 text-white',
  },
  amber: {
    box: 'border-amber-800/50 bg-amber-950/20',
    icon: 'bg-amber-500/15 text-amber-400',
    badge: 'bg-amber-950 text-amber-300 border-amber-700/60',
    btn: 'bg-amber-600 hover:bg-amber-500 text-charcoal-950',
  },
  cyan: {
    box: 'border-cyan-800/50 bg-cyan-950/20',
    icon: 'bg-cyan-500/15 text-cyan-400',
    badge: 'bg-cyan-950 text-cyan-300 border-cyan-700/60',
    btn: 'bg-cyan-600 hover:bg-cyan-500 text-charcoal-950',
  },
  purple: {
    box: 'border-purple-800/50 bg-purple-950/20',
    icon: 'bg-purple-500/15 text-purple-400',
    badge: 'bg-purple-950 text-purple-300 border-purple-700/60',
    btn: 'bg-purple-600 hover:bg-purple-500 text-white',
  },
};

function renderCategoryIcon(category: ReminderCardItem['category']) {
  switch (category) {
    case 'workout':
      return <Dumbbell className="w-4 h-4" />;
    case 'meal':
      return <Utensils className="w-4 h-4" />;
    case 'water':
      return <Droplets className="w-4 h-4" />;
    case 'checkin':
      return <Scale className="w-4 h-4" />;
  }
}

export const RemindersPopupModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const { dailyProgress, settings, quickAddWater, toggleScheduleItem, showToast } = useFitness();
  const { user, preferences, openAuthModal } = useAuth();
  const { reminders, missedSchedule, isPastDate, upcomingSchedule, pendingCount } = useDailyReminders();
  const [dontShowToday, setDontShowToday] = useState(false);

  if (!isOpen) return null;

  const handleClose = () => {
    if (dontShowToday) {
      setRemindersDismissedToday(true);
    }
    onClose();
  };

  const handleNavigate = (route: string) => {
    if (dontShowToday) {
      setRemindersDismissedToday(true);
    }
    onClose();
    navigate(route);
  };

  const handleQuickWater = async () => {
    await quickAddWater(0.25);
    showToast('Added +250 ml water!', 'success');
  };

  const greetingName = settings.displayName ? `, ${settings.displayName}` : '';
  const completionPct = dailyProgress.completionPercentage || 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl bg-charcoal-900/95 backdrop-blur-xl border border-slate-700/60 shadow-2xl overflow-hidden animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-charcoal-800 bg-gradient-to-r from-emerald-950/60 via-charcoal-900 to-charcoal-900 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center flex-shrink-0">
              <Bell className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold text-white">
                  Today’s Reminders{greetingName}
                </h2>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                    pendingCount > 0
                      ? 'bg-amber-950 text-amber-300 border-amber-700/60'
                      : 'bg-emerald-950 text-emerald-300 border-emerald-700/60'
                  }`}
                >
                  {pendingCount > 0 ? `${pendingCount} Pending` : 'All Done!'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Day {dailyProgress.dayNumber} • {dailyProgress.date}
                {user?.phoneNumber ? ` • ${user.phoneNumber}` : ''}
              </p>
            </div>
          </div>

          <button
            onClick={handleClose}
            aria-label="Close reminders popup"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-charcoal-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Daily Progress Bar */}
        <div className="px-5 py-2.5 bg-charcoal-950/60 border-b border-charcoal-800 flex items-center gap-3">
          <Sparkles className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
          <div className="flex-1 bg-charcoal-800 h-2 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-green-400 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, completionPct)}%` }}
            />
          </div>
          <span className="text-[11px] font-bold text-emerald-400 w-10 text-right">
            {completionPct}%
          </span>
        </div>

        {/* Scrollable Reminder Cards */}
        <div className="p-5 overflow-y-auto space-y-3 flex-1">
          {/* Missed Timetable Items Highlight */}
          {missedSchedule.length > 0 && (
            <div className="p-3.5 rounded-xl bg-rose-950/35 border border-rose-700/70 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-rose-200 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-rose-400" />
                  Missed from Timetable ({missedSchedule.length})
                </span>
                <button
                  type="button"
                  onClick={() => handleNavigate('/schedule')}
                  className="text-[11px] text-rose-300 hover:text-white font-semibold"
                >
                  Open Timetable
                </button>
              </div>
              <div className="space-y-1.5">
                {missedSchedule.slice(0, 4).map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => toggleScheduleItem(task.id)}
                    className="w-full px-3 py-2 rounded-lg bg-charcoal-900/90 hover:bg-charcoal-800 border border-rose-800/50 text-left flex items-center justify-between gap-2 transition"
                  >
                    <div className="min-w-0">
                      <span className="text-[10px] font-mono text-rose-300 mr-2">
                        {task.time} • {formatOverdueLabel(task.minutesOverdue, isPastDate)}
                      </span>
                      <div className="text-xs font-semibold text-white truncate">
                        {task.title}
                      </div>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-600/20 text-emerald-300 border border-emerald-700/60 font-bold flex-shrink-0">
                      Mark Done
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {reminders.map((item) => {
            const styles = ACCENT_STYLES[item.accent];
            const isDone = item.status === 'done';

            return (
              <div
                key={item.id}
                className={`p-3.5 rounded-xl border transition ${
                  isDone ? 'border-charcoal-800 bg-charcoal-850/50 opacity-85' : styles.box
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                        isDone ? 'bg-emerald-950 text-emerald-400' : styles.icon
                      }`}
                    >
                      {isDone ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        renderCategoryIcon(item.category)
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-xs font-bold ${
                            isDone ? 'text-slate-300 line-through' : 'text-white'
                          }`}
                        >
                          {item.title}
                        </span>
                        {isDone && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 font-semibold">
                            Done
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {item.id === 'water' && !isDone && (
                      <button
                        type="button"
                        onClick={handleQuickWater}
                        className="px-2.5 py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/35 border border-cyan-600/50 text-cyan-300 text-[11px] font-bold flex items-center gap-1 transition"
                        title="Quick add 250 ml water"
                      >
                        <Plus className="w-3 h-3" />
                        <span>250ml</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleNavigate(item.route)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition ${
                        isDone
                          ? 'bg-charcoal-800 hover:bg-charcoal-700 text-slate-200'
                          : styles.btn
                      }`}
                    >
                      <span>{item.actionLabel}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Next Upcoming Timetable Items */}
          {upcomingSchedule.length > 0 && (
            <div className="pt-2 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-emerald-400" />
                  Next on Today’s Schedule
                </span>
                <button
                  type="button"
                  onClick={() => handleNavigate('/schedule')}
                  className="text-emerald-400 hover:text-emerald-300 normal-case font-semibold"
                >
                  View Full Timetable
                </button>
              </div>
              <div className="space-y-1.5">
                {upcomingSchedule.map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => toggleScheduleItem(task.id)}
                    className="w-full px-3 py-2 rounded-lg bg-charcoal-850 hover:bg-charcoal-800 border border-charcoal-800 text-left flex items-center justify-between gap-2 transition"
                  >
                    <div className="min-w-0">
                      <span className="text-[10px] font-mono text-emerald-400 mr-2">
                        {task.time}
                      </span>
                      <span className="text-xs font-medium text-slate-200 truncate">
                        {task.title}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400 flex-shrink-0">Tap to mark done</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Optional CTA for Mobile OTP / Push Alerts */}
          {(!user || !preferences.enabled) && (
            <div className="p-3 rounded-xl bg-charcoal-850 border border-charcoal-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[11px] text-slate-300">
                <Smartphone className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span>
                  {!user
                    ? 'Sign in with mobile OTP to sync reminders & data across devices.'
                    : 'Turn on phone push alerts to receive reminders even when the tab is closed.'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  if (!user) {
                    openAuthModal();
                  } else {
                    navigate('/settings');
                  }
                }}
                className="px-2.5 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-700/60 text-emerald-300 text-[11px] font-bold flex-shrink-0 transition"
              >
                {!user ? 'Login OTP' : 'Enable'}
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-charcoal-800 bg-charcoal-950/60 flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={dontShowToday}
              onChange={(e) => setDontShowToday(e.target.checked)}
              className="rounded border-charcoal-700 bg-charcoal-850 text-emerald-500 focus:ring-emerald-500"
            />
            <span>Don’t show automatically again today</span>
          </label>

          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition shadow-md"
          >
            Got it, let’s go!
          </button>
        </div>
      </div>
    </div>
  );
};
