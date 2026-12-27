import React from 'react';
import { Link } from 'react-router-dom';
import { Bell, BellOff, Target, User, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useFitness } from '../../context/FitnessContext';

export const UserProfileBanner: React.FC = () => {
  const { user, preferences, isUpdatingNotifications, toggleNotifications } = useAuth();
  const { settings, showToast } = useFitness();

  if (!user) return null;

  const handleToggle = async () => {
    const res = await toggleNotifications(!preferences.enabled);
    showToast(res.message, res.ok ? 'success' : 'error');
  };

  const displayName = settings.displayName?.trim();

  return (
    <div className="p-3.5 sm:p-4 rounded-2xl card-elevated card-glow-green flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/25 to-cyan-500/20 border border-emerald-400/40 flex items-center justify-center flex-shrink-0">
          <User className="w-5 h-5 text-emerald-300" />
        </div>
        <div className="min-w-0">
          <div className="text-sm font-extrabold text-white truncate">
            {displayName ? `Welcome back, ${displayName}` : 'Welcome back'}
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-300 mt-0.5">
            <span className="capitalize">
              {(settings.dietPreference || 'vegetarian').replace('_', '-')}
            </span>
            <span className="inline-flex items-center gap-1 text-amber-300">
              <Target className="w-3 h-3" />
              {settings.calorieTarget} kcal • {settings.proteinTarget}g protein
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleToggle}
          disabled={isUpdatingNotifications}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-all ${
            preferences.enabled
              ? 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/50'
              : 'btn-ghost-glass'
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
          to="/profile"
          className="px-3 py-1.5 rounded-xl btn-ghost-glass text-xs font-semibold flex items-center gap-1"
        >
          <span>Profile</span>
          <ArrowRight className="w-3 h-3" />
        </Link>
      </div>
    </div>
  );
};
