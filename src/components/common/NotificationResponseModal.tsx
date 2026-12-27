import React, { useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Utensils,
  SkipForward,
  X,
  Save,
  FileSpreadsheet,
  Clock,
} from 'lucide-react';
import { useFitness } from '../../context/FitnessContext';
import { NotificationResponseStatus } from '../../types';

export const NotificationResponseModal: React.FC = () => {
  const {
    responseModalRequest,
    closeResponseModal,
    recordNotificationResponse,
    selectedDate,
    isSaving,
  } = useFitness();

  const [mode, setMode] = useState<'choose' | 'ate_other' | 'skipped'>('choose');
  const [altFoodName, setAltFoodName] = useState('');
  const [altQty, setAltQty] = useState('1');
  const [altUnit, setAltUnit] = useState('serving');
  const [altCalories, setAltCalories] = useState('');
  const [altProtein, setAltProtein] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (responseModalRequest) {
      setMode('choose');
      setAltFoodName('');
      setAltQty('1');
      setAltUnit('serving');
      setAltCalories('');
      setAltProtein('');
      setNotes('');
      setError(null);
    }
  }, [responseModalRequest]);

  if (!responseModalRequest) return null;

  const submit = async (status: NotificationResponseStatus) => {
    setError(null);
    if (status === 'ate_other' && !altFoodName.trim()) {
      setError('Please enter the food item you took instead.');
      return;
    }

    const ok = await recordNotificationResponse({
      date: responseModalRequest.date || selectedDate,
      scheduledTime: responseModalRequest.scheduledTime,
      scheduleItemId: responseModalRequest.scheduleItemId,
      title: responseModalRequest.title,
      category: responseModalRequest.category || 'general',
      response: status,
      alternativeFoodName: status === 'ate_other' ? altFoodName.trim() : undefined,
      alternativeQuantity: status === 'ate_other' ? Number(altQty) || 1 : undefined,
      alternativeUnit: status === 'ate_other' ? altUnit : undefined,
      alternativeCalories:
        status === 'ate_other' && altCalories ? Number(altCalories) : undefined,
      alternativeProtein:
        status === 'ate_other' && altProtein ? Number(altProtein) : undefined,
      notes: notes.trim() || undefined,
    });

    if (ok) {
      closeResponseModal();
    }
  };

  const isFoodOrGeneral =
    !responseModalRequest.category ||
    responseModalRequest.category === 'meal' ||
    responseModalRequest.category === 'snack' ||
    responseModalRequest.category === 'hydration' ||
    responseModalRequest.category === 'general';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      onClick={closeResponseModal}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-charcoal-900/95 backdrop-blur-xl border border-emerald-500/50 shadow-2xl overflow-hidden animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-charcoal-800 bg-gradient-to-r from-emerald-950/60 via-charcoal-900 to-charcoal-900 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center flex-shrink-0">
              <Bell className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-white">
                {responseModalRequest.title}
              </h2>
              <p className="text-[11px] text-slate-300 mt-0.5 flex items-center gap-1.5">
                <Clock className="w-3 h-3 text-cyan-400" />
                <span>
                  {responseModalRequest.date || selectedDate}
                  {responseModalRequest.scheduledTime
                    ? ` • Scheduled ${responseModalRequest.scheduledTime}`
                    : ''}
                </span>
              </p>
            </div>
          </div>

          <button
            onClick={closeResponseModal}
            aria-label="Close response dialog"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-charcoal-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {responseModalRequest.body && (
            <p className="text-xs text-slate-300 leading-relaxed bg-charcoal-850 p-3 rounded-xl border border-charcoal-800">
              {responseModalRequest.body}
            </p>
          )}

          {error && (
            <div className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-800/70 text-rose-200 text-xs">
              {error}
            </div>
          )}

          {mode === 'choose' && (
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-slate-200">
                Did you follow this scheduled item? Your response is saved for your daily progress & Excel export.
              </p>

              <button
                type="button"
                disabled={isSaving}
                onClick={() => submit('accepted')}
                className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold flex items-center justify-center gap-2 transition shadow-md"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Accept — I Followed This Plan</span>
              </button>

              {isFoodOrGeneral && (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setMode('ate_other')}
                  className="w-full py-2.5 px-4 rounded-xl bg-amber-600/20 hover:bg-amber-600/35 border border-amber-600/60 text-amber-200 text-xs font-bold flex items-center justify-center gap-2 transition"
                >
                  <Utensils className="w-4 h-4" />
                  <span>I Took Another Food Item Instead</span>
                </button>
              )}

              <button
                type="button"
                disabled={isSaving}
                onClick={() => setMode('skipped')}
                className="w-full py-2.5 px-4 rounded-xl bg-charcoal-850 hover:bg-charcoal-800 border border-charcoal-750 text-slate-300 text-xs font-semibold flex items-center justify-center gap-2 transition"
              >
                <SkipForward className="w-4 h-4" />
                <span>Skip This Item</span>
              </button>
            </div>
          )}

          {mode === 'ate_other' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submit('ate_other');
              }}
              className="space-y-3 text-xs"
            >
              <div className="p-2.5 rounded-lg bg-amber-950/30 border border-amber-800/50 text-amber-200 text-[11px] flex items-start gap-2">
                <FileSpreadsheet className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <span>
                  This food item will be stored with today’s date & timetable slot in your{' '}
                  <strong>Food Log</strong>, <strong>Firebase Firestore</strong>, and exported{' '}
                  <strong>Excel sheet</strong>.
                </span>
              </div>

              <div>
                <label className="block text-slate-200 font-semibold mb-1">
                  What food item did you take instead? *
                </label>
                <input
                  type="text"
                  autoFocus
                  required
                  placeholder="e.g. 2 Idli with Sambar, Poha, Milkshake"
                  value={altFoodName}
                  onChange={(e) => setAltFoodName(e.target.value)}
                  className="w-full bg-charcoal-850 border border-charcoal-750 rounded-xl px-3 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Quantity</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.1"
                    value={altQty}
                    onChange={(e) => setAltQty(e.target.value)}
                    className="w-full bg-charcoal-850 border border-charcoal-750 rounded-lg px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Unit</label>
                  <select
                    value={altUnit}
                    onChange={(e) => setAltUnit(e.target.value)}
                    className="w-full bg-charcoal-850 border border-charcoal-750 rounded-lg px-3 py-2 text-white"
                  >
                    <option value="serving">serving</option>
                    <option value="piece">piece</option>
                    <option value="katori">katori</option>
                    <option value="cup">cup</option>
                    <option value="g">g</option>
                    <option value="ml">ml</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">
                    Calories (kcal, optional)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 280"
                    value={altCalories}
                    onChange={(e) => setAltCalories(e.target.value)}
                    className="w-full bg-charcoal-850 border border-charcoal-750 rounded-lg px-3 py-2 text-white placeholder-slate-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-medium mb-1">
                    Protein (g, optional)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    placeholder="e.g. 12"
                    value={altProtein}
                    onChange={(e) => setAltProtein(e.target.value)}
                    className="w-full bg-charcoal-850 border border-charcoal-750 rounded-lg px-3 py-2 text-white placeholder-slate-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Notes (optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Had outside due to travel"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full bg-charcoal-850 border border-charcoal-750 rounded-lg px-3 py-2 text-white placeholder-slate-500"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setMode('choose')}
                  className="px-4 py-2.5 rounded-xl bg-charcoal-850 hover:bg-charcoal-800 border border-charcoal-750 text-slate-300 font-semibold transition"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSaving ? 'Saving...' : 'Save Other Food & Log'}</span>
                </button>
              </div>
            </form>
          )}

          {mode === 'skipped' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submit('skipped');
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-slate-200 font-semibold mb-1">
                  Reason for skipping (optional)
                </label>
                <input
                  type="text"
                  autoFocus
                  placeholder="e.g. Busy meeting, not hungry, resting"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full bg-charcoal-850 border border-charcoal-750 rounded-xl px-3 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setMode('choose')}
                  className="px-4 py-2.5 rounded-xl bg-charcoal-850 hover:bg-charcoal-800 border border-charcoal-750 text-slate-300 font-semibold transition"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold transition"
                >
                  {isSaving ? 'Saving...' : 'Confirm Skip & Save'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
