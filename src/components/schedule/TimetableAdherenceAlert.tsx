import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ArrowRight,
  Flame,
  CalendarClock,
} from 'lucide-react';
import { useFitness } from '../../context/FitnessContext';
import { formatOverdueLabel, useTimetableAdherence } from '../../utils/scheduleUtils';

interface Props {
  compact?: boolean;
  hideWhenOnTrack?: boolean;
}

export const TimetableAdherenceAlert: React.FC<Props> = ({
  compact = false,
  hideWhenOnTrack = false,
}) => {
  const { dailySchedule, selectedDate, toggleScheduleItem, showToast } = useFitness();
  const report = useTimetableAdherence(dailySchedule, selectedDate);

  if (report.totalCount === 0) return null;

  const isPastDate = report.dateRelation === 'past';
  const hasMissed = report.missedItems.length > 0;
  const dueNow = report.dueNowItems[0];

  if (hideWhenOnTrack && !hasMissed && !dueNow) return null;

  const handleMarkDone = (id: string, title: string) => {
    toggleScheduleItem(id);
    showToast(`Marked "${title}" as done!`, 'success');
  };

  if (!hasMissed) {
    // On Track / All Complete / Upcoming
    const isAllDone = report.adherenceStatus === 'completed_all';
    const isUpcoming = report.adherenceStatus === 'upcoming';

    return (
      <div
        className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
          isAllDone
            ? 'bg-emerald-950/35 border-emerald-700/60'
            : dueNow
            ? 'bg-cyan-950/30 border-cyan-700/60'
            : 'bg-charcoal-900 border-charcoal-800'
        }`}
      >
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
              isAllDone
                ? 'bg-emerald-500/20 text-emerald-400'
                : dueNow
                ? 'bg-cyan-500/20 text-cyan-400'
                : 'bg-emerald-500/15 text-emerald-400'
            }`}
          >
            {isAllDone ? (
              <Flame className="w-5 h-5" />
            ) : dueNow ? (
              <CalendarClock className="w-5 h-5" />
            ) : (
              <CheckCircle2 className="w-5 h-5" />
            )}
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-bold text-white flex flex-wrap items-center gap-2">
              <span>
                {isAllDone
                  ? 'Perfect Day — You Completed Your Entire Timetable!'
                  : dueNow
                  ? `Happening Now: ${dueNow.title}`
                  : isUpcoming
                  ? 'Timetable Ready — Nothing Missed Yet'
                  : 'You’re On Track with Your Timetable!'}
              </span>
              {!isUpcoming && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-700/60 font-bold">
                  {report.dueSoFarPercent}% On Schedule
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-300 mt-0.5">
              {dueNow
                ? `Scheduled at ${dueNow.time}. Tap "Mark Done" once you finish it.`
                : isAllDone
                ? `${report.completedCount}/${report.totalCount} timetable tasks finished.`
                : `${report.completedCount}/${report.totalCount} completed so far • 0 missed tasks.`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          {dueNow && (
            <button
              type="button"
              onClick={() => handleMarkDone(dueNow.id, dueNow.title)}
              className="px-3 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-charcoal-950 text-xs font-bold transition"
            >
              Mark Done
            </button>
          )}
          <Link
            to="/schedule"
            className="px-3 py-1.5 rounded-xl bg-charcoal-850 hover:bg-charcoal-800 border border-charcoal-750 text-slate-200 text-xs font-semibold flex items-center gap-1 transition"
          >
            <span>Timetable</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>
    );
  }

  // Off Track / Slightly Behind (Missed items!)
  const isOffTrack = report.adherenceStatus === 'off_track';
  const visibleMissed = compact ? report.missedItems.slice(0, 3) : report.missedItems.slice(0, 5);
  const extraCount = report.missedItems.length - visibleMissed.length;

  return (
    <div
      className={`p-4 rounded-2xl border space-y-3 ${
        isOffTrack
          ? 'bg-rose-950/35 border-rose-700/70'
          : 'bg-amber-950/30 border-amber-700/70'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
              isOffTrack
                ? 'bg-rose-500/20 text-rose-400'
                : 'bg-amber-500/20 text-amber-400'
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs sm:text-sm font-extrabold text-white">
                {isOffTrack
                  ? 'You’re Falling Behind Your Timetable'
                  : 'You Missed 1 Timetable Item'}
              </span>
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                  isOffTrack
                    ? 'bg-rose-950 text-rose-300 border-rose-700/70'
                    : 'bg-amber-950 text-amber-300 border-amber-700/70'
                }`}
              >
                {report.missedItems.length} Missed • {report.dueSoFarPercent}% On Time
              </span>
            </div>
            <p className="text-[11px] text-slate-300 mt-0.5">
              {report.completedDueCount} of {report.dueSoFarCount} scheduled tasks due so far are completed.
              Tap any item below to mark it done now.
            </p>
          </div>
        </div>

        <Link
          to="/schedule"
          className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 transition flex-shrink-0 ${
            isOffTrack
              ? 'bg-rose-600 hover:bg-rose-500 text-white'
              : 'bg-amber-600 hover:bg-amber-500 text-charcoal-950'
          }`}
        >
          <span>Open Timetable</span>
          <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      {/* Missed Item Quick-Catch-Up List */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {visibleMissed.map((item) => (
          <div
            key={item.id}
            className="px-3 py-2 rounded-xl bg-charcoal-900/80 border border-charcoal-800 flex items-center justify-between gap-2"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] font-mono">
                <Clock className="w-3 h-3 text-rose-400 flex-shrink-0" />
                <span className="text-slate-300">{item.time}</span>
                <span className="text-rose-300 font-bold truncate">
                  {formatOverdueLabel(item.minutesOverdue, isPastDate)}
                </span>
              </div>
              <div className="text-xs font-semibold text-white truncate mt-0.5">
                {item.title}
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleMarkDone(item.id, item.title)}
              className="px-2 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/40 border border-emerald-700/60 text-emerald-300 text-[10px] font-bold flex-shrink-0 transition"
              title="Mark as completed"
            >
              Done
            </button>
          </div>
        ))}
      </div>

      {extraCount > 0 && (
        <div className="text-[11px] text-slate-300">
          + {extraCount} more missed {extraCount === 1 ? 'item' : 'items'} —{' '}
          <Link to="/schedule" className="text-emerald-400 hover:text-emerald-300 font-semibold underline">
            view all in Timetable
          </Link>
        </div>
      )}
    </div>
  );
};
