import React, { useEffect, useState } from 'react';
import { X, Save, Clock, Plus } from 'lucide-react';
import { DailyScheduleItem } from '../../types';
import { parseScheduleTimeToMinutes } from '../../utils/scheduleUtils';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  editingItem?: DailyScheduleItem | null;
  onSave: (data: Omit<DailyScheduleItem, 'id' | 'date' | 'completed'>, existing?: DailyScheduleItem | null) => void;
}

function minutesToInputTime(timeStr?: string): string {
  if (!timeStr) return '08:00';
  const mins = parseScheduleTimeToMinutes(timeStr);
  const h = String(Math.floor(mins / 60) % 24).padStart(2, '0');
  const m = String(mins % 60).padStart(2, '0');
  return `${h}:${m}`;
}

function inputTimeToDisplay(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  let h = Number(hStr);
  const m = mStr || '00';
  const period = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${String(h).padStart(2, '0')}:${m} ${period}`;
}

export const AddEditScheduleItemModal: React.FC<Props> = ({
  isOpen,
  onClose,
  editingItem,
  onSave,
}) => {
  const [timeInput, setTimeInput] = useState('08:00');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DailyScheduleItem['category']>('meal');
  const [description, setDescription] = useState('');
  const [durationMin, setDurationMin] = useState('30');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [researchNote, setResearchNote] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingItem) {
      setTimeInput(minutesToInputTime(editingItem.time));
      setTitle(editingItem.title);
      setCategory(editingItem.category);
      setDescription(editingItem.description || '');
      setDurationMin(editingItem.durationMin ? String(editingItem.durationMin) : '');
      setCalories(editingItem.calories ? String(editingItem.calories) : '');
      setProtein(editingItem.protein ? String(editingItem.protein) : '');
      setResearchNote(editingItem.researchNote || '');
    } else {
      setTimeInput('08:00');
      setTitle('');
      setCategory('meal');
      setDescription('');
      setDurationMin('30');
      setCalories('');
      setProtein('');
      setResearchNote('');
    }
  }, [isOpen, editingItem]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;

    const actionLink =
      category === 'meal' || category === 'snack'
        ? '/food'
        : category === 'workout' || category === 'recovery'
        ? '/workouts'
        : category === 'hydration'
        ? '/checkin'
        : editingItem?.actionLink;

    onSave(
      {
        time: inputTimeToDisplay(timeInput),
        title: trimmedTitle,
        category,
        description: description.trim(),
        durationMin: durationMin ? Number(durationMin) : undefined,
        calories: calories ? Number(calories) : undefined,
        protein: protein ? Number(protein) : undefined,
        researchNote: researchNote.trim() || undefined,
        imageUrl: editingItem?.imageUrl,
        actionLink,
      },
      editingItem
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-charcoal-900/95 backdrop-blur-xl border border-slate-700/60 shadow-2xl overflow-hidden animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-charcoal-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center">
              {editingItem ? (
                <Clock className="w-4 h-4 text-emerald-400" />
              ) : (
                <Plus className="w-4 h-4 text-emerald-400" />
              )}
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                {editingItem ? 'Edit Timetable Task' : 'Add Timetable Task'}
              </h3>
              <p className="text-[11px] text-slate-400">
                Changes save immediately & sync automatically
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-charcoal-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Time *</label>
              <input
                type="time"
                required
                value={timeInput}
                onChange={(e) => setTimeInput(e.target.value)}
                className="w-full bg-charcoal-850 border border-charcoal-750 rounded-xl px-3 py-2.5 text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as DailyScheduleItem['category'])}
                className="w-full bg-charcoal-850 border border-charcoal-750 rounded-xl px-3 py-2.5 text-white"
              >
                <option value="wake">Wake Up</option>
                <option value="meal">Meal</option>
                <option value="snack">Snack</option>
                <option value="workout">Workout</option>
                <option value="hydration">Hydration</option>
                <option value="recovery">Recovery</option>
                <option value="sleep">Sleep</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Title *</label>
            <input
              type="text"
              required
              autoFocus
              placeholder="e.g. Breakfast: Oats, Milk & Banana"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-charcoal-850 border border-charcoal-750 rounded-xl px-3 py-2.5 text-white placeholder-slate-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Description</label>
            <textarea
              rows={2}
              placeholder="Short notes or food items for this slot..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-charcoal-850 border border-charcoal-750 rounded-xl px-3 py-2 text-white placeholder-slate-500"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-slate-300 font-medium mb-1">Duration (min)</label>
              <input
                type="number"
                min="0"
                placeholder="30"
                value={durationMin}
                onChange={(e) => setDurationMin(e.target.value)}
                className="w-full bg-charcoal-850 border border-charcoal-750 rounded-lg px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-medium mb-1">Calories (opt)</label>
              <input
                type="number"
                min="0"
                placeholder="450"
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
                className="w-full bg-charcoal-850 border border-charcoal-750 rounded-lg px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-medium mb-1">Protein g (opt)</label>
              <input
                type="number"
                min="0"
                step="0.5"
                placeholder="25"
                value={protein}
                onChange={(e) => setProtein(e.target.value)}
                className="w-full bg-charcoal-850 border border-charcoal-750 rounded-lg px-3 py-2 text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Tip / Note (optional)</label>
            <input
              type="text"
              placeholder="e.g. Drink 500ml water before eating"
              value={researchNote}
              onChange={(e) => setResearchNote(e.target.value)}
              className="w-full bg-charcoal-850 border border-charcoal-750 rounded-lg px-3 py-2 text-white placeholder-slate-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-charcoal-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl btn-ghost-glass font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl btn-primary flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" />
              <span>{editingItem ? 'Save Changes' : 'Add Task'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
