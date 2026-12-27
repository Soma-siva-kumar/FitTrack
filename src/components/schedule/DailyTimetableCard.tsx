import React, { useState } from 'react';
import { useFitness } from '../../context/FitnessContext';
import { DailyScheduleItem } from '../../types';
import { FitnessImage } from '../common/FitnessImage';
import { formatDisplayDate } from '../../utils/dateUtils';
import { formatOverdueLabel, useTimetableAdherence } from '../../utils/scheduleUtils';
import { AddEditScheduleItemModal } from './AddEditScheduleItemModal';
import {
  Clock,
  CheckCircle2,
  Circle,
  Dumbbell,
  Utensils,
  Moon,
  Sun,
  Droplets,
  Sparkles,
  ArrowRight,
  Info,
  AlertTriangle,
  Plus,
  Edit2,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';

interface Props {
  onOpenPlanConfig?: () => void;
}

export const DailyTimetableCard: React.FC<Props> = ({ onOpenPlanConfig }) => {
  const {
    dailySchedule,
    toggleScheduleItem,
    addScheduleItem,
    updateScheduleItem,
    deleteScheduleItem,
    openResponseModal,
    selectedDate,
    settings,
  } = useFitness();
  const [activeFilter, setActiveFilter] = useState<'all' | 'missed' | 'meals' | 'workouts'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<DailyScheduleItem | null>(null);
  const adherence = useTimetableAdherence(dailySchedule, selectedDate);
  const isPastDate = adherence.dateRelation === 'past';

  const handleSaveTask = (
    data: Omit<DailyScheduleItem, 'id' | 'date' | 'completed'>,
    existing?: DailyScheduleItem | null
  ) => {
    if (existing) {
      updateScheduleItem({ ...existing, ...data });
    } else {
      addScheduleItem(data);
    }
  };

  const handleDeleteTask = (item: DailyScheduleItem) => {
    if (window.confirm(`Remove "${item.title}" from your timetable?`)) {
      deleteScheduleItem(item.id);
    }
  };

  const filteredItems = dailySchedule.filter((item) => {
    if (activeFilter === 'missed') return adherence.statusById[item.id]?.state === 'missed';
    if (activeFilter === 'meals') return item.category === 'meal' || item.category === 'snack';
    if (activeFilter === 'workouts') return item.category === 'workout' || item.category === 'recovery';
    return true;
  });

  const completedCount = adherence.completedCount;
  const progressPercent = adherence.overallPercent;

  const getCategoryIcon = (category: DailyScheduleItem['category']) => {
    switch (category) {
      case 'wake':
        return <Sun className="w-3.5 h-3.5 text-amber-400" />;
      case 'workout':
        return <Dumbbell className="w-3.5 h-3.5 text-emerald-400" />;
      case 'meal':
      case 'snack':
        return <Utensils className="w-3.5 h-3.5 text-amber-400" />;
      case 'hydration':
        return <Droplets className="w-3.5 h-3.5 text-cyan-400" />;
      case 'sleep':
      case 'recovery':
        return <Moon className="w-3.5 h-3.5 text-purple-400" />;
      default:
        return <Clock className="w-3.5 h-3.5 text-slate-400" />;
    }
  };

  return (
    <div className="card-elevated p-5 space-y-4">
      {/* Header & Goal Pill */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-charcoal-800 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-cyan-400" />
            <h3 className="font-bold text-white text-base">
              Daily Schedule & Timetable (Morning to Evening)
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Synchronized for {formatDisplayDate(selectedDate)} • Goal:{' '}
            <span className="text-emerald-400 font-semibold capitalize">
              {(settings.fitnessGoal || 'six_pack').replace('_', ' ')}
            </span>{' '}
            • Timing:{' '}
            <span className="text-white font-medium capitalize">
              {settings.preferredWorkoutTime || 'evening'} Workout
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setEditingItem(null);
              setModalOpen(true);
            }}
            className="px-3 py-1.5 rounded-xl btn-primary text-xs flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Task</span>
          </button>

          {onOpenPlanConfig && (
            <button
              onClick={onOpenPlanConfig}
              className="px-3 py-1.5 rounded-xl bg-charcoal-850 hover:bg-charcoal-800 border border-charcoal-800 hover:border-emerald-500/50 text-slate-200 hover:text-white text-xs font-medium transition flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>Change Goal & Timing</span>
            </button>
          )}

          <div className="text-right">
            <div className="text-xs font-bold text-white">
              {completedCount}/{dailySchedule.length} Done
            </div>
            <span className="text-[10px] text-emerald-400 font-medium">{progressPercent}% Adherence</span>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-charcoal-800 h-2 rounded-full overflow-hidden">
        <div
          className="bg-gradient-to-r from-cyan-500 via-emerald-500 to-green-400 h-full rounded-full transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Live Timetable Adherence Status Strip */}
      {adherence.missedItems.length > 0 ? (
        <div className="p-3.5 rounded-xl bg-rose-950/35 border border-rose-700/60 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs">
            <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-rose-200">
                Missing {adherence.missedItems.length}{' '}
                {adherence.missedItems.length === 1 ? 'task' : 'tasks'} from your timetable!
              </span>
              <span className="text-slate-300 ml-1.5">
                ({adherence.dueSoFarPercent}% on-schedule adherence so far)
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveFilter(activeFilter === 'missed' ? 'all' : 'missed')}
            className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition"
          >
            {activeFilter === 'missed' ? 'Show All Tasks' : `View Missed (${adherence.missedItems.length})`}
          </button>
        </div>
      ) : adherence.dueNowItems.length > 0 ? (
        <div className="p-3 rounded-xl bg-cyan-950/30 border border-cyan-700/60 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-cyan-200">
            <Clock className="w-4 h-4 text-cyan-400 flex-shrink-0" />
            <span>
              <strong>Due now:</strong> {adherence.dueNowItems[0].title} ({adherence.dueNowItems[0].time})
            </span>
          </div>
          <span className="text-[11px] text-emerald-300 font-semibold">0 missed so far</span>
        </div>
      ) : null}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <button
          onClick={() => setActiveFilter('all')}
          className={`px-3 py-1 rounded-lg transition font-medium ${
            activeFilter === 'all'
              ? 'bg-charcoal-800 text-white border border-charcoal-700'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          All Timeline ({dailySchedule.length})
        </button>
        <button
          onClick={() => setActiveFilter('missed')}
          className={`px-3 py-1 rounded-lg transition font-medium flex items-center gap-1.5 ${
            activeFilter === 'missed'
              ? 'bg-rose-950 text-rose-200 border border-rose-700/70'
              : adherence.missedItems.length > 0
              ? 'text-rose-300 hover:text-rose-200 border border-rose-900/50 bg-rose-950/20'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <span>Missed</span>
          <span
            className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
              adherence.missedItems.length > 0
                ? 'bg-rose-600 text-white'
                : 'bg-charcoal-800 text-slate-400'
            }`}
          >
            {adherence.missedItems.length}
          </span>
        </button>
        <button
          onClick={() => setActiveFilter('meals')}
          className={`px-3 py-1 rounded-lg transition font-medium ${
            activeFilter === 'meals'
              ? 'bg-charcoal-800 text-amber-300 border border-amber-900/60'
              : 'text-slate-400 hover:text-amber-300'
          }`}
        >
          Meals & Fuel
        </button>
        <button
          onClick={() => setActiveFilter('workouts')}
          className={`px-3 py-1 rounded-lg transition font-medium ${
            activeFilter === 'workouts'
              ? 'bg-charcoal-800 text-emerald-300 border border-emerald-900/60'
              : 'text-slate-400 hover:text-emerald-300'
          }`}
        >
          Workouts & Recovery
        </button>
      </div>

      {/* Timeline Stream */}
      <div className="space-y-3 pt-1">
        {dailySchedule.length === 0 && (
          <div className="p-8 rounded-2xl bg-charcoal-900/70 border border-dashed border-slate-700/70 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-charcoal-850 border border-charcoal-750 flex items-center justify-center mx-auto">
              <Clock className="w-6 h-6 text-cyan-400" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-white">Your Timetable Is Empty</h4>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Select a fitness plan to automatically fill your daily food intake & schedule based
                on your goal — or add your own custom tasks.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <Link
                to="/plans"
                className="px-4 py-2 rounded-xl btn-primary text-xs flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Choose a Plan</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  setEditingItem(null);
                  setModalOpen(true);
                }}
                className="px-4 py-2 rounded-xl btn-ghost-glass text-xs font-semibold flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5 text-emerald-400" />
                <span>Add Custom Task</span>
              </button>
            </div>
          </div>
        )}
        {dailySchedule.length > 0 && filteredItems.length === 0 && activeFilter === 'missed' && (
          <div className="p-6 rounded-xl bg-emerald-950/20 border border-emerald-800/40 text-center space-y-1">
            <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto" />
            <div className="text-sm font-bold text-white">Nothing missed!</div>
            <p className="text-xs text-slate-400">You’re following your timetable nicely.</p>
          </div>
        )}
        {filteredItems.map((item) => {
          const status = adherence.statusById[item.id];
          const isMissed = status?.state === 'missed';
          const isDueNow = status?.state === 'due_now';

          return (
          <div
            key={item.id}
            className={`p-3 sm:p-4 rounded-xl border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
              item.completed
                ? 'bg-emerald-950/20 border-emerald-800/50 text-slate-300'
                : isMissed
                ? 'bg-rose-950/25 border-rose-700/70 text-white shadow-sm shadow-rose-950/40'
                : isDueNow
                ? 'bg-cyan-950/25 border-cyan-600/70 text-white shadow-sm shadow-cyan-950/40'
                : 'bg-charcoal-850 hover:bg-charcoal-800/80 border-charcoal-800 text-white'
            }`}
          >
            {/* Left: Checkbox + Time + Icon */}
            <div className="flex items-start sm:items-center gap-3 flex-1 min-w-0">
              <button
                type="button"
                onClick={() => toggleScheduleItem(item.id)}
                className="mt-0.5 sm:mt-0 p-1 rounded-lg hover:scale-110 transition"
                title={item.completed ? 'Mark Incomplete' : 'Mark Completed'}
              >
                {item.completed ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                ) : (
                  <Circle className="w-5 h-5 text-slate-500 hover:text-emerald-400" />
                )}
              </button>

              {/* Time pill */}
              <div className="w-20 sm:w-24 flex-shrink-0">
                <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-charcoal-900 text-cyan-300 border border-charcoal-750 flex items-center gap-1 w-fit">
                  {getCategoryIcon(item.category)}
                  <span>{item.time}</span>
                </span>
                {item.durationMin && (
                  <span className="text-[10px] text-slate-400 block mt-0.5 pl-0.5">
                    {item.durationMin} mins
                  </span>
                )}
              </div>

              {/* Image Preview thumbnail if available */}
              {item.imageUrl && (
                <div className="w-14 h-14 rounded-xl overflow-hidden flex-shrink-0 border border-charcoal-750 hidden md:block">
                  <FitnessImage
                    src={item.imageUrl}
                    alt={item.title}
                    fallbackType={item.category === 'workout' ? 'exercise' : 'food'}
                    enableZoom
                  />
                </div>
              )}

              {/* Title & Description */}
              <div className="flex-1 min-w-0">
                <h4
                  className={`text-sm font-bold flex items-center gap-2 flex-wrap ${
                    item.completed ? 'line-through text-slate-400' : 'text-white'
                  }`}
                >
                  {item.title}
                  {isMissed && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-rose-950 text-rose-300 font-bold border border-rose-700/70 flex items-center gap-1">
                      <AlertTriangle className="w-2.5 h-2.5" />
                      {formatOverdueLabel(status.minutesOverdue, isPastDate)}
                    </span>
                  )}
                  {isDueNow && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-cyan-950 text-cyan-300 font-bold border border-cyan-600/70 animate-pulse">
                      DUE NOW
                    </span>
                  )}
                  {item.calories && (
                    <span className="text-[11px] px-1.5 py-0.2 rounded bg-amber-950/60 text-amber-300 font-mono font-normal border border-amber-900/60">
                      {item.calories} kcal • {item.protein}g P
                    </span>
                  )}
                </h4>
                <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                  {item.description}
                </p>
                {item.researchNote && (
                  <div className="text-[10px] text-cyan-400/90 mt-1 flex items-center gap-1 italic">
                    <Info className="w-3 h-3 flex-shrink-0" />
                    <span>{item.researchNote}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Edit / Delete / Respond / Open */}
            <div className="w-full sm:w-auto flex flex-wrap items-center justify-end gap-1.5 pt-2 sm:pt-0">
              <button
                type="button"
                onClick={() => {
                  setEditingItem(item);
                  setModalOpen(true);
                }}
                className="p-1.5 rounded-lg bg-charcoal-900 hover:bg-charcoal-800 border border-charcoal-750 text-slate-300 hover:text-cyan-300 transition"
                title="Edit task"
                aria-label="Edit task"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleDeleteTask(item)}
                className="p-1.5 rounded-lg bg-charcoal-900 hover:bg-rose-950/60 border border-charcoal-750 hover:border-rose-700/60 text-slate-400 hover:text-rose-300 transition"
                title="Delete task"
                aria-label="Delete task"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  openResponseModal({
                    title: item.title,
                    body: item.description,
                    category:
                      item.category === 'meal' ||
                      item.category === 'snack' ||
                      item.category === 'workout' ||
                      item.category === 'hydration'
                        ? item.category
                        : 'general',
                    scheduledTime: item.time,
                    scheduleItemId: item.id,
                    date: item.date || selectedDate,
                  })
                }
                className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-700/60 text-emerald-300 text-xs font-bold transition"
                title="Accept, log another food item, or skip"
              >
                Respond
              </button>
              {item.actionLink && (
                <Link
                  to={item.actionLink}
                  className="px-3 py-1.5 rounded-lg bg-charcoal-900 hover:bg-emerald-950/60 border border-charcoal-750 hover:border-emerald-700/60 text-slate-200 hover:text-emerald-300 text-xs font-medium transition flex items-center gap-1"
                >
                  <span>Open</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              )}
            </div>
          </div>
          );
        })}
      </div>

      {/* Add / Edit Timetable Task Modal */}
      <AddEditScheduleItemModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingItem(null);
        }}
        editingItem={editingItem}
        onSave={handleSaveTask}
      />
    </div>
  );
};
