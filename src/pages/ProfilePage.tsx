import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  User,
  Smartphone,
  Save,
  LogOut,
  Cloud,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  Target,
  Dumbbell,
  Utensils,
  Scale,
  MessageSquareCheck,
  Bell,
} from 'lucide-react';
import { useFitness } from '../context/FitnessContext';
import { useAuth } from '../context/AuthContext';
import { DietPreference, UserSettings } from '../types';

export const ProfilePage: React.FC = () => {
  const {
    settings,
    updateSettings,
    allFoodLogs,
    allWorkoutLogs,
    allDailyProgress,
    measurements,
    allNotificationResponses,
    cloudStatus,
    exportDataToExcel,
    isSaving,
    showToast,
  } = useFitness();
  const { user, saveUserProfile, openAuthModal, signOut, preferences } = useAuth();

  const [form, setForm] = useState<UserSettings>(settings);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedBanner(false);
    const ok = await updateSettings(form);
    if (ok) {
      if (user) {
        try {
          await saveUserProfile(form);
        } catch (err) {
          console.warn('Could not sync profile to Firestore:', err);
        }
      }
      setSavedBanner(true);
      window.setTimeout(() => setSavedBanner(false), 4000);
    }
  };

  const handleLogout = async () => {
    await signOut();
    showToast('Logged out successfully.', 'info');
  };

  return (
    <div className="space-y-6 pb-20 max-w-4xl mx-auto">
      {/* Top Profile Identity Card */}
      <div className="card-elevated p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500/25 to-cyan-500/20 border border-emerald-500/40 flex items-center justify-center flex-shrink-0">
              <User className="w-7 h-7 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-xl font-black text-white">
                {settings.displayName || 'My Profile'}
              </h2>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                {user ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-950 border border-emerald-700/70 text-emerald-300 text-xs font-mono font-semibold">
                    <Smartphone className="w-3 h-3" />
                    {user.phoneNumber || 'Verified Member'}
                  </span>
                ) : (
                  <span className="text-xs text-slate-400">
                    Not signed in — data is saved on this browser
                  </span>
                )}
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-950/50 border border-emerald-800/60 text-emerald-300 text-[11px] font-semibold capitalize">
                  {(settings.dietPreference || 'vegetarian').replace('_', '-')} • {settings.startingWeightKg} kg
                </span>
                {!cloudStatus.connected && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border bg-amber-950/60 border-amber-800 text-amber-300">
                    <AlertTriangle className="w-3 h-3" />
                    <span>Local Storage</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="px-3.5 py-2 rounded-xl bg-charcoal-850 hover:bg-rose-950/60 border border-charcoal-750 hover:border-rose-700/70 text-slate-200 hover:text-rose-300 text-xs font-bold flex items-center gap-1.5 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={openAuthModal}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Login with Mobile OTP</span>
              </button>
            )}

            <button
              type="button"
              onClick={exportDataToExcel}
              className="px-3.5 py-2 rounded-xl bg-charcoal-850 hover:bg-charcoal-800 border border-charcoal-750 text-emerald-300 text-xs font-bold flex items-center gap-1.5 transition"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Export Excel</span>
            </button>
          </div>
        </div>

        {/* Saved Data Counters */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 pt-2 border-t border-charcoal-800">
          <Link
            to="/checkin"
            className="p-3 rounded-xl bg-charcoal-900 hover:bg-charcoal-850 border border-charcoal-800 transition"
          >
            <div className="text-lg font-extrabold text-white">{allDailyProgress.length}</div>
            <div className="text-[11px] text-slate-400">Daily Check-ins</div>
          </Link>
          <Link
            to="/food"
            className="p-3 rounded-xl bg-charcoal-900 hover:bg-charcoal-850 border border-charcoal-800 transition"
          >
            <div className="text-lg font-extrabold text-amber-400 flex items-center gap-1.5">
              <Utensils className="w-4 h-4" />
              {allFoodLogs.length}
            </div>
            <div className="text-[11px] text-slate-400">Food Logs</div>
          </Link>
          <Link
            to="/workouts"
            className="p-3 rounded-xl bg-charcoal-900 hover:bg-charcoal-850 border border-charcoal-800 transition"
          >
            <div className="text-lg font-extrabold text-emerald-400 flex items-center gap-1.5">
              <Dumbbell className="w-4 h-4" />
              {allWorkoutLogs.length}
            </div>
            <div className="text-[11px] text-slate-400">Workout Sets</div>
          </Link>
          <Link
            to="/measurements"
            className="p-3 rounded-xl bg-charcoal-900 hover:bg-charcoal-850 border border-charcoal-800 transition"
          >
            <div className="text-lg font-extrabold text-purple-400 flex items-center gap-1.5">
              <Scale className="w-4 h-4" />
              {measurements.length}
            </div>
            <div className="text-[11px] text-slate-400">Measurements</div>
          </Link>
          <Link
            to="/schedule"
            className="p-3 rounded-xl bg-charcoal-900 hover:bg-charcoal-850 border border-charcoal-800 transition col-span-2 sm:col-span-1"
          >
            <div className="text-lg font-extrabold text-cyan-400 flex items-center gap-1.5">
              <MessageSquareCheck className="w-4 h-4" />
              {allNotificationResponses.length}
            </div>
            <div className="text-[11px] text-slate-400">Alert Responses</div>
          </Link>
        </div>

        {/* Ongoing Plan + Notification Quick Links */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
          <div className="flex items-center gap-2 text-slate-300">
            <Target className="w-4 h-4 text-emerald-400" />
            <span>
              Ongoing Plan:{' '}
              <strong className="text-white">
                {settings.activePlan ? settings.activePlan.name : 'None selected'}
              </strong>
            </span>
            <Link to="/plans" className="text-emerald-400 hover:text-emerald-300 font-semibold">
              Manage Plans →
            </Link>
          </div>
          <Link
            to="/settings"
            className="text-slate-300 hover:text-emerald-300 flex items-center gap-1.5 font-medium"
          >
            <Bell className="w-3.5 h-3.5 text-emerald-400" />
            <span>Phone Alerts: {preferences.enabled ? 'ON' : 'OFF'}</span>
          </Link>
        </div>
      </div>

      {/* Saved Personal Details Form */}
      <form onSubmit={handleSave} className="card-base p-5 space-y-5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-charcoal-800 pb-3">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-bold text-white">My Personal Details & Targets</h3>
          </div>
          {savedBanner && (
            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-700/70 font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              Saved!
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div>
            <label className="block text-slate-300 font-medium mb-1">Full Name</label>
            <input
              type="text"
              placeholder="Enter your name"
              value={form.displayName || ''}
              onChange={(e) => setForm({ ...form, displayName: e.target.value })}
              className="w-full bg-charcoal-850 border border-charcoal-800 rounded-lg p-2.5 text-white placeholder-slate-500"
            />
          </div>
          <div>
            <label className="block text-slate-300 font-medium mb-1">Age (Years)</label>
            <input
              type="number"
              value={form.age}
              onChange={(e) => setForm({ ...form, age: Number(e.target.value) })}
              className="w-full bg-charcoal-850 border border-charcoal-800 rounded-lg p-2.5 text-white"
            />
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
            <label className="block text-slate-300 font-medium mb-1">Starting Weight (kg)</label>
            <input
              type="number"
              step="0.1"
              value={form.startingWeightKg}
              onChange={(e) => setForm({ ...form, startingWeightKg: Number(e.target.value) })}
              className="w-full bg-charcoal-850 border border-charcoal-800 rounded-lg p-2.5 text-white font-bold"
            />
          </div>
          <div>
            <label className="block text-slate-300 font-medium mb-1">Target Weight (kg)</label>
            <input
              type="number"
              step="0.1"
              placeholder="Optional"
              value={form.targetWeightKg ?? ''}
              onChange={(e) =>
                setForm({
                  ...form,
                  targetWeightKg: e.target.value ? Number(e.target.value) : undefined,
                })
              }
              className="w-full bg-charcoal-850 border border-charcoal-800 rounded-lg p-2.5 text-white"
            />
          </div>
          <div>
            <label className="block text-slate-300 font-medium mb-1">Diet Preference</label>
            <select
              value={form.dietPreference || 'vegetarian'}
              onChange={(e) => {
                const pref = e.target.value as DietPreference;
                setForm({
                  ...form,
                  dietPreference: pref,
                  diet:
                    pref === 'vegetarian'
                      ? 'Vegetarian; no eggs or meat'
                      : pref === 'vegan'
                      ? 'Vegan (plant-based only)'
                      : 'Non-vegetarian',
                });
              }}
              className="w-full bg-charcoal-850 border border-charcoal-800 rounded-lg p-2.5 text-white"
            >
              <option value="vegetarian">Vegetarian</option>
              <option value="vegan">Vegan</option>
              <option value="non_vegetarian">Non-Vegetarian</option>
            </select>
          </div>
          <div>
            <label className="block text-slate-300 font-medium mb-1">Diet Notes</label>
            <input
              type="text"
              value={form.diet}
              onChange={(e) => setForm({ ...form, diet: e.target.value })}
              className="w-full bg-charcoal-850 border border-charcoal-800 rounded-lg p-2.5 text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-slate-300 font-medium mb-1">Training Location</label>
            <input
              type="text"
              value={form.trainingLocation}
              onChange={(e) => setForm({ ...form, trainingLocation: e.target.value })}
              className="w-full bg-charcoal-850 border border-charcoal-800 rounded-lg p-2.5 text-white"
            />
          </div>
          <div>
            <label className="block text-slate-300 font-medium mb-1">Wake Time</label>
            <input
              type="time"
              value={form.wakeTime || '06:30'}
              onChange={(e) => setForm({ ...form, wakeTime: e.target.value })}
              className="w-full bg-charcoal-850 border border-charcoal-800 rounded-lg p-2.5 text-white font-mono"
            />
          </div>
          <div>
            <label className="block text-slate-300 font-medium mb-1">Sleep Time</label>
            <input
              type="time"
              value={form.sleepTime || '22:30'}
              onChange={(e) => setForm({ ...form, sleepTime: e.target.value })}
              className="w-full bg-charcoal-850 border border-charcoal-800 rounded-lg p-2.5 text-white font-mono"
            />
          </div>
          <div>
            <label className="block text-slate-300 font-medium mb-1">Work / Study Hours</label>
            <input
              type="text"
              placeholder="09:00 - 17:00"
              value={form.workSchedule || ''}
              onChange={(e) => setForm({ ...form, workSchedule: e.target.value })}
              className="w-full bg-charcoal-850 border border-charcoal-800 rounded-lg p-2.5 text-white"
            />
          </div>
        </div>

        {/* Daily Targets */}
        <div className="p-4 rounded-xl bg-charcoal-850 border border-charcoal-800 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-slate-300 font-medium mb-1">Calories (kcal)</label>
            <input
              type="number"
              value={form.calorieTarget}
              onChange={(e) => setForm({ ...form, calorieTarget: Number(e.target.value) })}
              className="w-full bg-charcoal-900 border border-charcoal-800 rounded-lg p-2 text-amber-400 font-bold"
            />
          </div>
          <div>
            <label className="block text-slate-300 font-medium mb-1">Protein (g)</label>
            <input
              type="number"
              value={form.proteinTarget}
              onChange={(e) => setForm({ ...form, proteinTarget: Number(e.target.value) })}
              className="w-full bg-charcoal-900 border border-charcoal-800 rounded-lg p-2 text-emerald-400 font-bold"
            />
          </div>
          <div>
            <label className="block text-slate-300 font-medium mb-1">Water (L)</label>
            <input
              type="number"
              step="0.1"
              value={form.waterTargetLiters}
              onChange={(e) => setForm({ ...form, waterTargetLiters: Number(e.target.value) })}
              className="w-full bg-charcoal-900 border border-charcoal-800 rounded-lg p-2 text-cyan-400 font-bold"
            />
          </div>
          <div>
            <label className="block text-slate-300 font-medium mb-1">Sleep (Hours)</label>
            <input
              type="number"
              step="0.5"
              value={form.sleepTargetHours}
              onChange={(e) => setForm({ ...form, sleepTargetHours: Number(e.target.value) })}
              className="w-full bg-charcoal-900 border border-charcoal-800 rounded-lg p-2 text-purple-400 font-bold"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          {cloudStatus.connected ? (
            <span className="text-[11px] text-emerald-300 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              Your data saves & syncs automatically.
            </span>
          ) : (
            <span className="text-[11px] text-slate-400 flex items-center gap-1.5">
              <Cloud className="w-3.5 h-3.5 text-amber-400" />
              Log in with Mobile OTP to back up your profile across devices.
            </span>
          )}

          <button
            type="submit"
            disabled={isSaving}
            className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-2 transition shadow-md"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'Saving...' : 'Save My Profile Data'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
