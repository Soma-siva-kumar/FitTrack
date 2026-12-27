import React, { useState } from 'react';
import {
  Target,
  LayoutGrid,
  Activity,
  SlidersHorizontal,
  Dumbbell,
  Utensils,
  History,
  CheckCircle2,
  Play,
  Eye,
  Plus,
  X,
  Calendar,
  Sparkles,
} from 'lucide-react';
import { useFitness } from '../context/FitnessContext';
import {
  PRIMARY_FITNESS_PLANS,
  SPECIALIZED_PROGRAMS,
  PrimaryFitnessPlanMeta,
} from '../services/fitnessPlansData';
import { FitnessGoal, SpecializedProgramId } from '../types';
import { getCurrentISTDate } from '../utils/dateUtils';
import { ActivePlanDashboardTab } from '../components/plans/ActivePlanDashboardTab';
import { PlanConfigTab } from '../components/plans/PlanConfigTab';
import { WeeklyWorkoutsTab } from '../components/plans/WeeklyWorkoutsTab';
import { DietAndFoodDbTab } from '../components/plans/DietAndFoodDbTab';
import { PlanHistoryTab } from '../components/plans/PlanHistoryTab';

type PlansTab = 'overview' | 'active' | 'config' | 'workouts' | 'diet' | 'history';

const ACCENT_MAP: Record<
  PrimaryFitnessPlanMeta['accent'],
  { badge: string; border: string; icon: string }
> = {
  emerald: { badge: 'bg-emerald-950 text-emerald-300 border-emerald-800', border: 'hover:border-emerald-500/70', icon: 'text-emerald-400' },
  cyan: { badge: 'bg-cyan-950 text-cyan-300 border-cyan-800', border: 'hover:border-cyan-500/70', icon: 'text-cyan-400' },
  amber: { badge: 'bg-amber-950 text-amber-300 border-amber-800', border: 'hover:border-amber-500/70', icon: 'text-amber-400' },
  purple: { badge: 'bg-purple-950 text-purple-300 border-purple-800', border: 'hover:border-purple-500/70', icon: 'text-purple-400' },
  rose: { badge: 'bg-rose-950 text-rose-300 border-rose-800', border: 'hover:border-rose-500/70', icon: 'text-rose-400' },
  blue: { badge: 'bg-blue-950 text-blue-300 border-blue-800', border: 'hover:border-blue-500/70', icon: 'text-blue-400' },
};

export const PlansPage: React.FC = () => {
  const {
    settings,
    startPlan,
    updateSpecializedPrograms,
    planHistory,
    isSaving,
  } = useFitness();

  const activePlan = settings.activePlan ?? null;
  const [activeTab, setActiveTab] = useState<PlansTab>(activePlan ? 'active' : 'overview');
  const [startDate, setStartDate] = useState(getCurrentISTDate());
  const [previewPlan, setPreviewPlan] = useState<PrimaryFitnessPlanMeta | null>(null);

  const selectedSpecialized: SpecializedProgramId[] =
    activePlan?.specializedPrograms || settings.specializedPrograms || [];

  const [customName, setCustomName] = useState('');
  const [customDays, setCustomDays] = useState(30);
  const [customGoal, setCustomGoal] = useState<FitnessGoal>('six_pack');
  const [customWorkoutsPerWeek, setCustomWorkoutsPerWeek] = useState(4);

  const handleActivatePrimary = async (plan: PrimaryFitnessPlanMeta) => {
    const ok = await startPlan(
      {
        id: plan.id,
        name: plan.name,
        description: plan.shortDesc,
        durationDays: plan.recommendedDurationDays,
        goal: plan.goal,
        workoutsPerWeek: plan.workoutsPerWeek,
        level: settings.experienceLevel || 'beginner',
        highlights: plan.milestones,
        accent: plan.accent,
      },
      startDate
    );
    if (ok) {
      setPreviewPlan(null);
      setActiveTab('active');
    }
  };

  const toggleSpecialized = async (id: SpecializedProgramId) => {
    const exists = selectedSpecialized.includes(id);
    const next = exists
      ? selectedSpecialized.filter((p) => p !== id)
      : [...selectedSpecialized, id];
    await updateSpecializedPrograms(next);
  };

  const handleCreateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customName.trim();
    if (!trimmed) return;
    const ok = await startPlan(
      {
        id: `custom-${Date.now()}`,
        name: trimmed,
        description: `Custom ${customDays}-day ${customGoal.replace('_', ' ')} plan with ${customWorkoutsPerWeek} workouts/week.`,
        durationDays: Math.max(1, Math.min(365, Number(customDays) || 30)),
        goal: customGoal,
        workoutsPerWeek: Math.max(1, Math.min(7, Number(customWorkoutsPerWeek) || 3)),
        level: settings.experienceLevel || 'beginner',
        highlights: [`${customDays} days`, `${customWorkoutsPerWeek}x/week`],
        accent: 'emerald',
      },
      startDate
    );
    if (ok) {
      setCustomName('');
      setActiveTab('active');
    }
  };

  const tabs: { id: PlansTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutGrid },
    { id: 'active', label: activePlan ? 'Active Plan' : 'Dashboard', icon: Activity },
    { id: 'config', label: 'Configure', icon: SlidersHorizontal },
    { id: 'workouts', label: 'Workouts', icon: Dumbbell },
    { id: 'diet', label: 'Diet & Foods', icon: Utensils },
    { id: 'history', label: `History (${planHistory.length})`, icon: History },
  ];

  return (
    <div className="space-y-5 pb-20 max-w-6xl mx-auto">
      {/* Header */}
      <div className="card-elevated p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Target className="w-5 h-5 text-emerald-400" />
              <h2 className="text-xl font-black text-white">Fitness Plans</h2>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Choose a primary goal, attach specialized programs, personalize your workouts & diet, and track long-term history.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <label className="text-slate-400 font-medium">Start:</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => e.target.value && setStartDate(e.target.value)}
              className="bg-charcoal-850 border border-charcoal-750 rounded-lg px-2.5 py-1.5 text-white text-xs"
            />
          </div>
        </div>

        {/* Tab Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-all ${
                  active
                    ? 'bg-gradient-to-r from-emerald-500/25 to-cyan-500/15 text-white border border-emerald-500/50 shadow-glow-green'
                    : 'text-slate-400 hover:text-white bg-charcoal-900/60 border border-charcoal-800'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-emerald-300' : 'text-slate-400'}`} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* OVERVIEW TAB: 6 Primary Plans + 11 Specialized Programs + Custom Plan */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* 6 Primary Fitness Categories */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Primary Fitness Plans (Pick One Active Goal)
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {PRIMARY_FITNESS_PLANS.map((plan) => {
                const st = ACCENT_MAP[plan.accent];
                const isCurrent = activePlan?.id === plan.id;
                const activeLevel = settings.experienceLevel || 'beginner';
                return (
                  <div
                    key={plan.id}
                    className={`card-base p-5 flex flex-col justify-between gap-4 transition ${
                      isCurrent ? 'border-emerald-500/80 bg-emerald-950/20 card-glow-green' : st.border
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold border ${st.badge}`}>
                          {plan.recommendedDurationDays} Days
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {plan.workoutsPerWeek}x / week
                        </span>
                      </div>

                      <div>
                        <h4 className="text-base font-extrabold text-white">{plan.name}</h4>
                        <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                          {plan.shortDesc}
                        </p>
                      </div>

                      <div className="p-2.5 rounded-xl bg-charcoal-900/80 border border-charcoal-800 text-[11px] space-y-1">
                        <div className="text-slate-300 capitalize">
                          <strong className={st.icon}>{activeLevel}:</strong>{' '}
                          {plan.levelVariations[activeLevel].sets}
                        </div>
                        <div className="text-slate-400">
                          {plan.levelVariations[activeLevel].cardio}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewPlan(plan)}
                        className="px-3 py-2 rounded-xl btn-ghost-glass text-xs font-semibold flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Details</span>
                      </button>

                      <button
                        type="button"
                        disabled={isSaving || isCurrent}
                        onClick={() => handleActivatePrimary(plan)}
                        className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                          isCurrent
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-700/70 cursor-default'
                            : 'btn-primary'
                        }`}
                      >
                        {isCurrent ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Active</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5" />
                            <span>{activePlan ? 'Switch Plan' : 'Activate'}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 11 Specialized Workout Programs (Multi-select!) */}
          <div className="card-base p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-charcoal-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-cyan-400" />
                  Specialized Workout Programs (Combine With Your Primary Goal)
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Select one or more focuses — they automatically integrate into your weekly workout schedule.
                </p>
              </div>
              <span className="text-xs font-bold text-emerald-300">
                {selectedSpecialized.length} Selected
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {SPECIALIZED_PROGRAMS.map((prog) => {
                const selected = selectedSpecialized.includes(prog.id);
                return (
                  <button
                    key={prog.id}
                    type="button"
                    onClick={() => toggleSpecialized(prog.id)}
                    className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-2 ${
                      selected
                        ? 'bg-gradient-to-r from-emerald-500/20 to-cyan-500/10 border-emerald-500/60 text-white shadow-glow-green'
                        : 'bg-charcoal-900 hover:bg-charcoal-850 border-charcoal-800 text-slate-300'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{prog.name}</div>
                      <div className="text-[10px] text-slate-400 truncate">{prog.tagline}</div>
                    </div>
                    <CheckCircle2
                      className={`w-4 h-4 flex-shrink-0 ${
                        selected ? 'text-emerald-400' : 'text-slate-600'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Create Custom Plan */}
          <form onSubmit={handleCreateCustom} className="card-base p-5 space-y-4 text-xs">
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
                  placeholder="e.g. 21-Day Core Challenge"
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
                <label className="block text-slate-300 font-medium mb-1">Goal</label>
                <select
                  value={customGoal}
                  onChange={(e) => setCustomGoal(e.target.value as FitnessGoal)}
                  className="w-full bg-charcoal-850 border border-charcoal-800 rounded-lg p-2.5 text-white"
                >
                  <option value="general_fitness">General Fitness</option>
                  <option value="bulking">Muscle Building / Bulking</option>
                  <option value="six_pack">Six-Pack / Abs & Core</option>
                  <option value="fat_loss">Weight Loss / Fat Loss</option>
                  <option value="beginner">Lean & Athletic Body</option>
                  <option value="strength">Strength & Endurance</option>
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
                className="px-5 py-2.5 rounded-xl btn-primary flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Start Custom Plan</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {activeTab === 'active' && <ActivePlanDashboardTab onGoToTab={setActiveTab} />}
      {activeTab === 'config' && <PlanConfigTab />}
      {activeTab === 'workouts' && <WeeklyWorkoutsTab />}
      {activeTab === 'diet' && <DietAndFoodDbTab />}
      {activeTab === 'history' && <PlanHistoryTab />}

      {/* Plan Details Preview Modal */}
      {previewPlan && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={() => setPreviewPlan(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-charcoal-900/95 backdrop-blur-xl border border-slate-700/60 shadow-2xl overflow-hidden animate-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-charcoal-800 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-black text-white">{previewPlan.name}</h3>
                <p className="text-xs text-slate-400 mt-0.5">{previewPlan.shortDesc}</p>
              </div>
              <button
                onClick={() => setPreviewPlan(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-charcoal-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-charcoal-850 border border-charcoal-800">
                  <div className="font-bold text-emerald-300 mb-1">Suitable For</div>
                  <p className="text-slate-300">{previewPlan.suitableFor}</p>
                </div>
                <div className="p-3 rounded-xl bg-charcoal-850 border border-charcoal-800">
                  <div className="font-bold text-cyan-300 mb-1">Training Focus</div>
                  <p className="text-slate-300">{previewPlan.trainingFocus}</p>
                </div>
                <div className="p-3 rounded-xl bg-charcoal-850 border border-charcoal-800">
                  <div className="font-bold text-amber-300 mb-1">Diet Recommendation</div>
                  <p className="text-slate-300">{previewPlan.dietGuidance}</p>
                </div>
                <div className="p-3 rounded-xl bg-charcoal-850 border border-charcoal-800">
                  <div className="font-bold text-purple-300 mb-1">Recovery Notes</div>
                  <p className="text-slate-300">{previewPlan.recoveryNotes}</p>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold text-white uppercase text-[11px] tracking-wider">
                  Beginner / Intermediate / Advanced Variations
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {(['beginner', 'intermediate', 'advanced'] as const).map((lvl) => (
                    <div key={lvl} className="p-3 rounded-xl bg-charcoal-900 border border-charcoal-800 space-y-1">
                      <div className="font-bold text-emerald-400 capitalize">{lvl}</div>
                      <div className="text-white font-mono text-[11px]">{previewPlan.levelVariations[lvl].sets}</div>
                      <div className="text-slate-400 text-[10px]">{previewPlan.levelVariations[lvl].summary}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold text-white uppercase text-[11px] tracking-wider">
                  Weekly Structure
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {previewPlan.weeklyStructure.map((d) => (
                    <div key={d.day} className="p-2 rounded-lg bg-charcoal-900 border border-charcoal-800">
                      <div className="font-bold text-white text-[11px]">{d.day}</div>
                      <div className="text-[10px] text-slate-400">{d.focus}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-bold text-white uppercase text-[11px] tracking-wider">
                  Progress Milestones
                </h4>
                <ul className="space-y-1">
                  {previewPlan.milestones.map((m) => (
                    <li key={m} className="text-slate-300 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                      <span>{m}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-charcoal-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPreviewPlan(null)}
                className="px-4 py-2 rounded-xl btn-ghost-glass text-xs font-semibold"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => handleActivatePrimary(previewPlan)}
                className="px-5 py-2 rounded-xl btn-primary text-xs flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Activate This Plan</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
