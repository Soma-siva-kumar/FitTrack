import React, { useEffect, useMemo, useState } from 'react';
import { Save, Calculator, Sparkles, CheckCircle2 } from 'lucide-react';
import { useFitness } from '../../context/FitnessContext';
import { useAuth } from '../../context/AuthContext';
import {
  ActivityLevel,
  DietPreference,
  EquipmentLevel,
  ExperienceLevel,
  FitnessGoal,
  PreferredWorkoutTime,
  UserSettings,
  WorkoutLocation,
} from '../../types';
import { calculatePersonalizedNutrition } from '../../services/fitnessPlansData';

export const PlanConfigTab: React.FC = () => {
  const { settings, updateSettings, isSaving } = useFitness();
  const { user, saveUserProfile } = useAuth();
  const [form, setForm] = useState<UserSettings>(settings);
  const [savedOk, setSavedOk] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const preview = useMemo(() => calculatePersonalizedNutrition(form), [form]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const updated: UserSettings = {
      ...form,
      calorieTarget: preview.calories,
      calorieTargetMin: preview.calories - 100,
      calorieTargetMax: preview.calories + 100,
      proteinTarget: preview.proteinG,
      proteinTargetMin: Math.max(50, preview.proteinG - 10),
      proteinTargetMax: preview.proteinG + 10,
      waterTargetLiters: preview.waterL,
      activePlan: form.activePlan
        ? {
            ...form.activePlan,
            level: form.experienceLevel || form.activePlan.level,
            dietPreference: form.dietPreference || form.activePlan.dietPreference,
            targetCalories: preview.calories,
            targetProtein: preview.proteinG,
            targetCarbs: preview.carbsG,
            targetFat: preview.fatG,
            targetFibre: preview.fibreG,
          }
        : null,
    };
    const ok = await updateSettings(updated);
    if (ok) {
      if (user) {
        try {
          await saveUserProfile(updated);
        } catch {
          // auto-sync retries silently
        }
      }
      setSavedOk(true);
      window.setTimeout(() => setSavedOk(false), 3000);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-5 text-xs">
      {/* Live Personalized Calculation Banner */}
      <div className="p-5 rounded-2xl card-elevated card-glow-green space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-emerald-400" />
            <div>
              <h3 className="text-sm font-bold text-white">
                Live Personalized Nutrition Preview (Mifflin-St Jeor)
              </h3>
              <p className="text-[11px] text-slate-400">{preview.rationale}</p>
            </div>
          </div>
          {savedOk && (
            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-700 font-bold flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> Saved!
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {[
            { label: 'BMR / TDEE', value: `${preview.bmr} / ${preview.tdee}`, color: 'text-slate-200' },
            { label: 'Calories', value: `${preview.calories} kcal`, color: 'text-amber-300' },
            { label: 'Protein', value: `${preview.proteinG} g`, color: 'text-emerald-300' },
            { label: 'Carbs', value: `${preview.carbsG} g`, color: 'text-cyan-300' },
            { label: 'Fat', value: `${preview.fatG} g`, color: 'text-purple-300' },
            { label: 'Fibre / Water', value: `${preview.fibreG}g / ${preview.waterL}L`, color: 'text-lime-300' },
          ].map((b) => (
            <div key={b.label} className="p-2.5 rounded-xl bg-charcoal-900 border border-charcoal-800">
              <span className="text-[10px] text-slate-400 block">{b.label}</span>
              <span className={`text-sm font-black font-mono ${b.color}`}>{b.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Form Reusing Existing Profile Fields */}
      <div className="card-base p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-charcoal-800 pb-3">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <h4 className="text-sm font-bold text-white">
            Fitness Plan Profile Configuration (Reuses Your Existing Profile)
          </h4>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-slate-300 font-medium mb-1">Age (years)</label>
            <input
              type="number"
              min="15"
              max="85"
              value={form.age}
              onChange={(e) => setForm({ ...form, age: Number(e.target.value) })}
              className="w-full bg-charcoal-850 border border-charcoal-800 rounded-lg p-2.5 text-white"
            />
          </div>
          <div>
            <label className="block text-slate-300 font-medium mb-1">Gender (optional)</label>
            <select
              value={form.gender || 'male'}
              onChange={(e) => setForm({ ...form, gender: e.target.value as UserSettings['gender'] })}
              className="w-full bg-charcoal-850 border border-charcoal-800 rounded-lg p-2.5 text-white"
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other / Prefer not to say</option>
            </select>
          </div>
          <div>
            <label className="block text-slate-300 font-medium mb-1">Height (cm)</label>
            <input
              type="number"
              value={form.heightCm}
              onChange={(e) => setForm({ ...form, heightCm: Number(e.target.value) })}
              className="w-full bg-charcoal-850 border border-charcoal-800 rounded-lg p-2.5 text-white"
            />
          </div>
          <div>
            <label className="block text-slate-300 font-medium mb-1">Current Weight (kg)</label>
            <input
              type="number"
              step="0.1"
              value={form.startingWeightKg}
              onChange={(e) => setForm({ ...form, startingWeightKg: Number(e.target.value) })}
              className="w-full bg-charcoal-850 border border-charcoal-800 rounded-lg p-2.5 text-white"
            />
          </div>
          <div>
            <label className="block text-slate-300 font-medium mb-1">Target Weight (kg, opt)</label>
            <input
              type="number"
              step="0.1"
              value={form.targetWeightKg ?? ''}
              onChange={(e) =>
                setForm({ ...form, targetWeightKg: e.target.value ? Number(e.target.value) : undefined })
              }
              className="w-full bg-charcoal-850 border border-charcoal-800 rounded-lg p-2.5 text-white"
            />
          </div>
          <div>
            <label className="block text-slate-300 font-medium mb-1">Fitness Experience</label>
            <select
              value={form.experienceLevel || 'beginner'}
              onChange={(e) => setForm({ ...form, experienceLevel: e.target.value as ExperienceLevel })}
              className="w-full bg-charcoal-850 border border-charcoal-800 rounded-lg p-2.5 text-white"
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
          <div>
            <label className="block text-slate-300 font-medium mb-1">Primary Goal</label>
            <select
              value={form.fitnessGoal || 'six_pack'}
              onChange={(e) => setForm({ ...form, fitnessGoal: e.target.value as FitnessGoal })}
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
            <label className="block text-slate-300 font-medium mb-1">Workout Location</label>
            <select
              value={form.workoutLocation || 'home'}
              onChange={(e) => setForm({ ...form, workoutLocation: e.target.value as WorkoutLocation })}
              className="w-full bg-charcoal-850 border border-charcoal-800 rounded-lg p-2.5 text-white"
            >
              <option value="home">Home</option>
              <option value="gym">Gym</option>
              <option value="both">Both</option>
            </select>
          </div>
          <div>
            <label className="block text-slate-300 font-medium mb-1">Available Equipment</label>
            <select
              value={form.equipment || 'backpack'}
              onChange={(e) => setForm({ ...form, equipment: e.target.value as EquipmentLevel })}
              className="w-full bg-charcoal-850 border border-charcoal-800 rounded-lg p-2.5 text-white"
            >
              <option value="bodyweight">No Equipment (Bodyweight)</option>
              <option value="backpack">Backpack / Basic Home</option>
              <option value="dumbbells">Dumbbells</option>
              <option value="resistance_bands">Resistance Bands</option>
              <option value="full_gym">Full Gym</option>
            </select>
          </div>
          <div>
            <label className="block text-slate-300 font-medium mb-1">Daily Workout Time (min)</label>
            <input
              type="number"
              min="15"
              max="150"
              value={form.workoutDurationMin || 45}
              onChange={(e) => setForm({ ...form, workoutDurationMin: Number(e.target.value) })}
              className="w-full bg-charcoal-850 border border-charcoal-800 rounded-lg p-2.5 text-white"
            />
          </div>
          <div>
            <label className="block text-slate-300 font-medium mb-1">Preferred Time</label>
            <select
              value={form.preferredWorkoutTime || 'evening'}
              onChange={(e) => setForm({ ...form, preferredWorkoutTime: e.target.value as PreferredWorkoutTime })}
              className="w-full bg-charcoal-850 border border-charcoal-800 rounded-lg p-2.5 text-white"
            >
              <option value="morning">Morning</option>
              <option value="afternoon">Afternoon</option>
              <option value="evening">Evening</option>
            </select>
          </div>
          <div>
            <label className="block text-slate-300 font-medium mb-1">Dietary Preference</label>
            <select
              value={form.dietPreference || 'vegetarian'}
              onChange={(e) => setForm({ ...form, dietPreference: e.target.value as DietPreference })}
              className="w-full bg-charcoal-850 border border-charcoal-800 rounded-lg p-2.5 text-white"
            >
              <option value="vegetarian">Vegetarian</option>
              <option value="eggetarian">Eggetarian</option>
              <option value="non_vegetarian">Non-Vegetarian</option>
              <option value="vegan">Vegan</option>
            </select>
          </div>
          <div>
            <label className="block text-slate-300 font-medium mb-1">Activity Level</label>
            <select
              value={form.activityLevel || 'lightly_active'}
              onChange={(e) => setForm({ ...form, activityLevel: e.target.value as ActivityLevel })}
              className="w-full bg-charcoal-850 border border-charcoal-800 rounded-lg p-2.5 text-white"
            >
              <option value="sedentary">Sedentary (desk job)</option>
              <option value="lightly_active">Lightly Active (1–3 days/wk)</option>
              <option value="moderately_active">Moderately Active (3–5 days/wk)</option>
              <option value="very_active">Very Active (6–7 days/wk)</option>
            </select>
          </div>
          <div>
            <label className="block text-slate-300 font-medium mb-1">Daily Food Budget (₹)</label>
            <input
              type="number"
              min="50"
              placeholder="e.g. 200"
              value={form.dailyFoodBudgetInr ?? ''}
              onChange={(e) =>
                setForm({ ...form, dailyFoodBudgetInr: e.target.value ? Number(e.target.value) : undefined })
              }
              className="w-full bg-charcoal-850 border border-charcoal-800 rounded-lg p-2.5 text-white"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-slate-300 font-medium mb-1">Allergies / Dietary Restrictions</label>
            <input
              type="text"
              placeholder="e.g. Lactose intolerant, no peanuts"
              value={form.allergies || ''}
              onChange={(e) => setForm({ ...form, allergies: e.target.value })}
              className="w-full bg-charcoal-850 border border-charcoal-800 rounded-lg p-2.5 text-white placeholder-slate-500"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={isSaving}
            className="px-6 py-2.5 rounded-xl btn-primary flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'Saving...' : 'Save & Recalculate Targets'}</span>
          </button>
        </div>
      </div>
    </form>
  );
};
