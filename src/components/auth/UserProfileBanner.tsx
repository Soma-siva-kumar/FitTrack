import React from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  BellOff,
  LogOut,
  Settings,
  Smartphone,
  Target,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useFitness } from '../../context/FitnessContext';

export const UserProfileBanner: React.FC = () => {
  const { user, preferences, isUpdatingNotifications, toggleNotifications, signOut } = useAuth();
  const { settings, showToast } = useFitness();

  if (!user) return null;

  const handleToggle = async () => {
    const res = await toggleNotifications(!preferences.enabled);
    showToast(res.message, res.ok ? 'success' : 'error');
  };

  const handleLogout = async () => {
    await signOut();
    showToast('Logged out successfully.', 'info');
  };

  return (
    <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/50 via-charcoal-900 to-charcoal-900 border border-emerald-800/50 shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div className="flex items-start sm:items-center gap-3.5">
        <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center flex-shrink-0">
          <User className="w-5 h-5 text-emerald-400" />
        </div>
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-white truncate">
              {settings.displayName ? settings.displayName : 'Logged-in Member'}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-950 border border-emerald-700/60 text-emerald-300 text-[11px] font-mono font-semibold">
              <Smartphone className="w-3 h-3" />
              {user.phoneNumber || 'Verified Account'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-300">
            <span>Age: {settings.age}y</span>
            <span>Height: {settings.heightCm} cm</span>
            <span>Start: {settings.startingWeightKg} kg</span>
            <span className="inline-flex items-center gap-1 text-amber-300">
              <Target className="w-3 h-3" />
              {settings.calorieTarget} kcal • {settings.proteinTarget}g protein
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleToggle}
          disabled={isUpdatingNotifications}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition ${
            preferences.enabled
              ? 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-600/60'
              : 'bg-charcoal-850 hover:bg-charcoal-800 text-slate-300 border-charcoal-700'
          }`}
        >
          {preferences.enabled ? (
            <>
              <Bell className="w-3.5 h-3.5 text-emerald-400" />
              <span>Alerts: ON</span>
            </>
          ) : (
            <>
              <BellOff className="w-3.5 h-3.5 text-slate-400" />
              <span>Alerts: OFF</span>
            </>
          )}
        </button>

        <Link
          to="/settings"
          className="px-3 py-1.5 rounded-xl bg-charcoal-850 hover:bg-charcoal-800 border border-charcoal-800 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition"
        >
          <Settings className="w-3.5 h-3.5 text-slate-300" />
          <span>Edit Details</span>
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="px-3 py-1.5 rounded-xl bg-charcoal-850 hover:bg-red-950/60 border border-charcoal-800 hover:border-red-700/60 text-slate-200 hover:text-red-300 text-xs font-semibold flex items-center gap-1.5 transition"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
};
