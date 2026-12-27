import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Dumbbell,
  Clock,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  SkipForward,
} from 'lucide-react';
import { useFitness } from '../../context/FitnessContext';
import { buildWeeklyWorkoutSchedule, SPECIALIZED_PROGRAMS } from '../../services/fitnessPlansData';

export const WeeklyWorkoutsTab: React.FC = () => {
  const { settings, showToast } = useFitness();
  const goal = settings.activePlan?.goal || settings.fitnessGoal || 'six_pack';
  const level = settings.activePlan?.level || settings.experienceLevel || 'beginner';
  const location = settings.workoutLocation || 'home';
  const specialized = settings.activePlan?.specializedPrograms || settings.specializedPrograms || [];

  const schedule = useMemo(
    () => buildWeeklyWorkoutSchedule(goal, level, location, specialized),
    [goal, level, location, specialized]
  );

  const [completedDays, setCompletedDays] = useState<Record<string, boolean>>({});
  const [skippedExercises, setSkippedExercises] = useState<Record<string, boolean>>({});
  const [expandedEx, setExpandedEx] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      <div className="card-elevated p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Dumbbell className="w-4 h-4 text-emerald-400" />
            Monday–Sunday Personalized Workout Schedule
          </h3>
          <p className="text-[11px] text-slate-400 mt-0.5 capitalize">
            Goal: <strong className="text-emerald-300">{goal.replace('_', ' ')}</strong> • Level:{' '}
            <strong className="text-white">{level}</strong> • Location:{' '}
            <strong className="text-cyan-300">{location}</strong>
            {specialized.length > 0 && (
              <>
                {' '}• Focus:{' '}
                <strong className="text-amber-300">
                  {specialized
                    .map((id) => SPECIALIZED_PROGRAMS.find((p) => p.id === id)?.name || id)
                    .join(' + ')}
                </strong>
              </>
            )}
          </p>
        </div>

        <Link
          to="/workouts"
          className="px-3.5 py-2 rounded-xl btn-primary text-xs flex items-center gap-1.5"
        >
          <span>Open Full Logger</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {schedule.map((day) => {
          const isDone = Boolean(completedDays[day.day]);
          return (
            <div
              key={day.day}
              className={`card-base p-4 space-y-3 ${
                day.isRest ? 'opacity-90' : isDone ? 'border-emerald-600/60 bg-emerald-950/15' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2 border-b border-charcoal-800 pb-2.5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold text-white">{day.day}</span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                        day.isRest
                          ? 'bg-blue-950 text-blue-300 border-blue-800'
                          : 'bg-emerald-950 text-emerald-300 border-emerald-800'
                      }`}
                    >
                      {day.isRest ? 'Recovery' : `${day.durationMin} min`}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">{day.focus}</p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setCompletedDays((prev) => ({ ...prev, [day.day]: !prev[day.day] }));
                    showToast(
                      !isDone ? `${day.day} workout marked completed!` : `${day.day} reset to pending.`,
                      !isDone ? 'success' : 'info'
                    );
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 border transition ${
                    isDone
                      ? 'bg-emerald-600 text-white border-emerald-500'
                      : 'bg-charcoal-900 hover:bg-charcoal-800 text-slate-300 border-charcoal-750'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{isDone ? 'Done' : 'Complete'}</span>
                </button>
              </div>

              <div className="space-y-2">
                {day.exercises.map((ex, idx) => {
                  const key = `${day.day}-${idx}`;
                  const isExpanded = expandedEx === key;
                  const isSkipped = Boolean(skippedExercises[key]);
                  return (
                    <div
                      key={key}
                      className={`p-2.5 rounded-xl bg-charcoal-900/90 border border-charcoal-800 text-xs ${
                        isSkipped ? 'opacity-50 line-through' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setExpandedEx(isExpanded ? null : key)}
                          className="text-left flex-1 min-w-0"
                        >
                          <div className="font-bold text-white flex items-center gap-1.5">
                            <span className="truncate">{ex.name}</span>
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5 flex flex-wrap items-center gap-2">
                            <span className="text-emerald-300 font-mono">
                              {ex.sets} × {ex.repsOrDuration}
                            </span>
                            {ex.restSec > 0 && (
                              <span className="flex items-center gap-0.5">
                                <Clock className="w-2.5 h-2.5" /> {ex.restSec}s rest
                              </span>
                            )}
                            <span>{ex.equipment}</span>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setSkippedExercises((prev) => ({ ...prev, [key]: !prev[key] }))
                          }
                          title={isSkipped ? 'Undo skip' : 'Skip exercise'}
                          className="p-1 rounded hover:bg-charcoal-800 text-slate-400 hover:text-amber-300"
                        >
                          <SkipForward className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {isExpanded && (
                        <div className="mt-2 pt-2 border-t border-charcoal-800 space-y-1.5 text-[11px] text-slate-300 no-underline">
                          <div>
                            <strong className="text-emerald-300">Target:</strong> {ex.targetMuscle}
                          </div>
                          <div>
                            <strong className="text-cyan-300">Instructions:</strong> {ex.instructions}
                          </div>
                          <div className="flex items-start gap-1 text-rose-300">
                            <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                            <span>
                              <strong>Avoid:</strong> {ex.commonMistake}
                            </span>
                          </div>
                          <div>
                            <strong className="text-amber-300">Beginner Alt:</strong>{' '}
                            {ex.beginnerAlternative}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
