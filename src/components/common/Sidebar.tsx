import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Target,
  Clock,
  CheckCircle2,
  Utensils,
  Dumbbell,
  Activity,
  Scale,
  Ruler,
  BarChart3,
  Settings,
  User,
  X,
  Calendar,
  LogOut,
  Smartphone,
} from 'lucide-react';
import { useFitness } from '../../context/FitnessContext';
import { useAuth } from '../../context/AuthContext';
import { getActivePlanProgress } from '../../services/planCatalog';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

const navItems = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard, tint: 'text-emerald-400', chip: 'bg-emerald-500/15' },
  { path: '/plans', label: 'Plans', icon: Target, tint: 'text-cyan-400', chip: 'bg-cyan-500/15' },
  { path: '/schedule', label: 'Daily Timetable', icon: Clock, tint: 'text-sky-400', chip: 'bg-sky-500/15' },
  { path: '/checkin', label: 'Daily Check-in', icon: CheckCircle2, tint: 'text-lime-400', chip: 'bg-lime-500/15' },
  { path: '/food', label: 'Food Tracker', icon: Utensils, tint: 'text-amber-400', chip: 'bg-amber-500/15' },
  { path: '/workouts', label: 'Workout Planner', icon: Dumbbell, tint: 'text-orange-400', chip: 'bg-orange-500/15' },
  { path: '/abs', label: 'Abs Tracker', icon: Activity, tint: 'text-rose-400', chip: 'bg-rose-500/15' },
  { path: '/weight', label: 'Weight Tracker', icon: Scale, tint: 'text-purple-400', chip: 'bg-purple-500/15' },
  { path: '/measurements', label: 'Body Measurements', icon: Ruler, tint: 'text-indigo-400', chip: 'bg-indigo-500/15' },
  { path: '/reports', label: 'Reports & Charts', icon: BarChart3, tint: 'text-teal-400', chip: 'bg-teal-500/15' },
  { path: '/profile', label: 'My Profile', icon: User, tint: 'text-emerald-300', chip: 'bg-emerald-500/15' },
  { path: '/settings', label: 'Settings & Cloud', icon: Settings, tint: 'text-slate-300', chip: 'bg-slate-500/15' },
];

export const Sidebar: React.FC<Props> = ({ isOpen, onClose }) => {
  const { stats, settings, selectedDate, showToast } = useFitness();
  const { user, preferences, openAuthModal, signOut } = useAuth();
  const activePlan = settings.activePlan ?? null;
  const planProgress = getActivePlanProgress(activePlan, selectedDate);

  const handleLogout = async () => {
    await signOut();
    onClose();
    showToast('Logged out successfully.', 'info');
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/75 backdrop-blur-sm z-40 md:hidden animate-fade-in"
          onClick={onClose}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed md:sticky top-0 md:top-16 left-0 h-full md:h-[calc(100vh-4rem)] w-64 bg-charcoal-900/80 backdrop-blur-xl border-r border-slate-800/70 z-50 transition-transform duration-200 ease-in-out flex flex-col justify-between ${
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="p-3.5 flex flex-col flex-1 overflow-y-auto">
          {/* Mobile close button */}
          <div className="flex items-center justify-between pb-3 mb-2 border-b border-charcoal-800 md:hidden">
            <span className="font-black text-gradient-brand text-base">FitTrack Menu</span>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-charcoal-800 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1 flex-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `relative group flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                      isActive
                        ? 'bg-gradient-to-r from-emerald-500/18 via-emerald-500/8 to-transparent text-white border border-emerald-500/35 shadow-[0_6px_20px_-10px_rgba(16,185,129,0.5)]'
                        : 'text-slate-400 hover:text-white hover:bg-white/[0.04] hover:translate-x-0.5 border border-transparent'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-gradient-to-b from-emerald-400 to-cyan-400 shadow-glow-green" />
                      )}
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                          isActive ? `${item.chip} ring-1 ring-white/10` : 'bg-charcoal-850/90'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 ${item.tint} transition-opacity duration-200 ${
                            isActive ? 'opacity-100' : 'opacity-65 group-hover:opacity-100'
                          }`}
                        />
                      </span>
                      <span className="truncate">{item.label}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>

          {/* Mini Active Plan widget in sidebar */}
          <div className="mt-5 p-3.5 rounded-2xl bg-gradient-to-br from-charcoal-850/95 to-charcoal-900 border border-slate-700/40 shadow-card">
            {activePlan && planProgress ? (
              <>
                <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
                  <span className="text-white flex items-center gap-1.5 font-bold truncate">
                    <Calendar className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                    <span className="truncate">{activePlan.name}</span>
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] mb-1.5">
                  <span className="text-slate-400">Ongoing</span>
                  <span className="text-emerald-400 font-bold">
                    Day {planProgress.dayNumber} / {planProgress.totalDays}
                  </span>
                </div>
                <div className="w-full bg-charcoal-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="progress-shimmer bg-gradient-to-r from-emerald-500 via-green-400 to-cyan-400 h-full rounded-full transition-all duration-500"
                    style={{ width: `${planProgress.percent}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2">
                  <span>{stats.daysCompleted} logged</span>
                  <span className="text-cyan-300 font-medium">{planProgress.daysRemaining} left</span>
                </div>
              </>
            ) : (
              <div className="space-y-2 text-center">
                <div className="text-xs font-bold text-slate-200">No Ongoing Plan</div>
                <p className="text-[10px] text-slate-400">
                  Pick a fitness plan to track your progress.
                </p>
                <Link
                  to="/plans"
                  onClick={onClose}
                  className="block w-full py-1.5 rounded-xl btn-primary text-xs text-center"
                >
                  Choose a Plan
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Footer Account & Challenge Tag */}
        <div className="p-3.5 border-t border-slate-800/70 space-y-2.5 bg-charcoal-950/40">
          {user ? (
            <div className="p-2.5 rounded-xl bg-charcoal-850/90 border border-slate-700/40 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">
                    {settings.displayName || 'Verified Member'}
                  </div>
                  <div className="text-[11px] font-mono text-emerald-400 truncate">
                    {user.phoneNumber}
                  </div>
                </div>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold flex-shrink-0 border ${
                    preferences.enabled
                      ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/70'
                      : 'bg-charcoal-900 text-slate-400 border-charcoal-700'
                  }`}
                >
                  {preferences.enabled ? 'Alerts ON' : 'Alerts OFF'}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-1.5 px-3 rounded-lg bg-charcoal-900 hover:bg-rose-950/60 border border-charcoal-800 hover:border-rose-700/60 text-slate-300 hover:text-rose-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                onClose();
                openAuthModal();
              }}
              className="w-full py-2 px-3 rounded-xl btn-primary text-xs flex items-center justify-center gap-1.5"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Login with Mobile OTP</span>
            </button>
          )}

          <div className="text-xs text-slate-400 flex items-center justify-between px-0.5">
            <div className="min-w-0">
              <div className="font-semibold text-slate-300 truncate">
                {activePlan ? activePlan.name : 'FitTrack'}
              </div>
              <div className="text-[10px] text-slate-400">
                {activePlan
                  ? `${activePlan.startDate} – ${activePlan.endDate}`
                  : 'No active plan'}
              </div>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold flex-shrink-0">
              v2.0
            </span>
          </div>
        </div>
      </aside>
    </>
  );
};
