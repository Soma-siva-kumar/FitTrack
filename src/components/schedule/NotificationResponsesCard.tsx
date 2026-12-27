import React from 'react';
import {
  CheckCircle2,
  Utensils,
  SkipForward,
  FileSpreadsheet,
  Clock,
  MessageSquareCheck,
  Trash2,
} from 'lucide-react';
import { useFitness } from '../../context/FitnessContext';

export const NotificationResponsesCard: React.FC = () => {
  const {
    notificationResponses,
    allNotificationResponses,
    deleteNotificationResponse,
    exportDataToExcel,
    selectedDate,
  } = useFitness();

  const acceptedCount = notificationResponses.filter((r) => r.response === 'accepted').length;
  const otherFoodCount = notificationResponses.filter((r) => r.response === 'ate_other').length;
  const skippedCount = notificationResponses.filter((r) => r.response === 'skipped').length;

  return (
    <div className="card-elevated p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-charcoal-800 pb-3">
        <div>
          <h3 className="font-bold text-white text-sm sm:text-base flex items-center gap-2">
            <MessageSquareCheck className="w-4 h-4 text-emerald-400" />
            <span>Notification Responses & Other Food Log</span>
          </h3>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Track accepted reminders, substitute foods, and skipped items for {selectedDate} (
            {allNotificationResponses.length} total saved)
          </p>
        </div>

        <button
          type="button"
          onClick={exportDataToExcel}
          className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition"
        >
          <FileSpreadsheet className="w-3.5 h-3.5" />
          <span>Export Excel (.xlsx)</span>
        </button>
      </div>

      {/* Summary Chips */}
      <div className="grid grid-cols-3 gap-2.5 text-center">
        <div className="p-2.5 rounded-xl bg-emerald-950/30 border border-emerald-800/50">
          <div className="text-lg font-extrabold text-emerald-400">{acceptedCount}</div>
          <div className="text-[10px] text-slate-300 font-semibold">Accepted</div>
        </div>
        <div className="p-2.5 rounded-xl bg-amber-950/30 border border-amber-800/50">
          <div className="text-lg font-extrabold text-amber-400">{otherFoodCount}</div>
          <div className="text-[10px] text-slate-300 font-semibold">Other Food</div>
        </div>
        <div className="p-2.5 rounded-xl bg-rose-950/30 border border-rose-800/50">
          <div className="text-lg font-extrabold text-rose-400">{skippedCount}</div>
          <div className="text-[10px] text-slate-300 font-semibold">Skipped</div>
        </div>
      </div>

      {/* Response List */}
      {notificationResponses.length === 0 ? (
        <div className="p-5 rounded-xl bg-charcoal-900 border border-charcoal-800 text-center text-xs text-slate-400">
          No notification responses recorded for {selectedDate} yet. Tap{' '}
          <strong className="text-slate-200">Respond</strong> on any timetable item or accept a
          notification to start tracking.
        </div>
      ) : (
        <div className="space-y-2">
          {notificationResponses.map((entry) => (
            <div
              key={entry.id}
              className="p-3 rounded-xl bg-charcoal-850 border border-charcoal-800 flex flex-wrap items-start justify-between gap-2"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${
                    entry.response === 'accepted'
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : entry.response === 'ate_other'
                      ? 'bg-amber-500/20 text-amber-400'
                      : 'bg-rose-500/20 text-rose-400'
                  }`}
                >
                  {entry.response === 'accepted' ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : entry.response === 'ate_other' ? (
                    <Utensils className="w-4 h-4" />
                  ) : (
                    <SkipForward className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white">{entry.title}</div>
                  <div className="text-[10px] text-slate-400 flex items-center gap-1.5 mt-0.5 font-mono">
                    <Clock className="w-3 h-3" />
                    <span>
                      {entry.date} • {entry.time}
                      {entry.scheduledTime ? ` (plan: ${entry.scheduledTime})` : ''}
                    </span>
                  </div>
                  {entry.response === 'ate_other' && entry.alternativeFoodName && (
                    <div className="text-[11px] text-amber-300 mt-1 font-medium">
                      Ate instead: {entry.alternativeFoodName}
                      {entry.alternativeQuantity
                        ? ` (${entry.alternativeQuantity} ${entry.alternativeUnit || 'serving'})`
                        : ''}
                      {entry.alternativeCalories ? ` • ${entry.alternativeCalories} kcal` : ''}
                      {entry.alternativeProtein ? ` • ${entry.alternativeProtein}g P` : ''}
                    </div>
                  )}
                  {entry.notes && (
                    <div className="text-[11px] text-slate-400 mt-0.5 italic">
                      Note: {entry.notes}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 flex-shrink-0">
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase border ${
                    entry.response === 'accepted'
                      ? 'bg-emerald-950 text-emerald-300 border-emerald-700/60'
                      : entry.response === 'ate_other'
                      ? 'bg-amber-950 text-amber-300 border-amber-700/60'
                      : 'bg-rose-950 text-rose-300 border-rose-700/60'
                  }`}
                >
                  {entry.response === 'accepted'
                    ? 'Accepted'
                    : entry.response === 'ate_other'
                    ? 'Other Food'
                    : 'Skipped'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Delete response for "${entry.title}"?`)) {
                      deleteNotificationResponse(entry.id);
                    }
                  }}
                  className="p-1.5 rounded-lg bg-charcoal-900 hover:bg-rose-950/60 border border-charcoal-750 hover:border-rose-700/60 text-slate-400 hover:text-rose-300 transition"
                  title="Delete response"
                  aria-label="Delete response"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
