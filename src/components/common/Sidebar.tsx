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
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/plans', label: 'Plans', icon: Target },
  { path: '/schedule', label: 'Daily Timetable', icon: Clock },
  { path: '/checkin', label: 'Daily Check-in', icon: CheckCircle2 },
  { path: '/food', label: 'Food Tracker', icon: Utensils },
  { path: '/workouts', label: 'Workout Planner', icon: Dumbbell },
  { path: '/abs', label: 'Abs Tracker', icon: Activity },
  { path: '/weight', label: 'Weight Tracker', icon: Scale },
  { path: '/measurements', label: 'Body Measurements', icon: Ruler },
  { path: '/reports', label: 'Reports & Charts', icon: BarChart3 },
  { path: '/profile', label: 'My Profile', icon: User },
  { path: '/settings', label: 'Settings & Cloud', icon: Settings },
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
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 md:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed md:sticky top-0 md:top-16 left-0 h-full md:h-[calc(100vh-4rem)] w-64 bg-charcoal-900 border-r border-charcoal-800 z-50 transition-transform duration-200 ease-in-out flex flex-col justify-between ${
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="p-4 flex flex-col flex-1 overflow-y-auto">
          {/* Mobile close button */}
          <div className="flex items-center justify-between pb-4 mb-2 border-b border-charcoal-800 md:hidden">
            <span className="font-bold text-white text-base">Navigation</span>
            <button
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-charcoal-800 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5 flex-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 shadow-sm shadow-emerald-950'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-charcoal-850'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Mini Active Plan widget in sidebar */}
          <div className="mt-6 p-3 rounded-xl bg-charcoal-850 border border-charcoal-800">
            {activePlan && planProgress ? (
              <>
                <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
                  <span className="text-slate-300 flex items-center gap-1.5 font-semibold truncate">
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
                    className="bg-gradient-to-r from-emerald-500 to-green-400 h-full rounded-full transition-all duration-500"
                    style={{ width: `${planProgress.percent}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2">
                  <span>{stats.daysCompleted} logged</span>
                  <span>{planProgress.daysRemaining} left</span>
                </div>
              </>
            ) : (
              <div className="space-y-2 text-center">
                <div className="text-xs font-semibold text-slate-300">No Ongoing Plan</div>
                <p className="text-[10px] text-slate-400">
                  Pick a fitness plan to track your progress.
                </p>
                <Link
                  to="/plans"
                  onClick={onClose}
                  className="block w-full py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-700/60 text-emerald-300 text-xs font-bold transition"
                >
                  Choose a Plan
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Footer Account & Challenge Tag */}
        <div className="p-4 border-t border-charcoal-800 space-y-3">
          {user ? (
            <div className="p-2.5 rounded-xl bg-charcoal-850 border border-charcoal-800 space-y-2">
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
                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold flex-shrink-0 ${
                    preferences.enabled
                      ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                      : 'bg-charcoal-900 text-slate-400 border border-charcoal-700'
                  }`}
                >
                  {preferences.enabled ? 'Alerts ON' : 'Alerts OFF'}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-1.5 px-3 rounded-lg bg-charcoal-900 hover:bg-red-950/60 border border-charcoal-800 hover:border-red-800/60 text-slate-300 hover:text-red-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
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
              className="w-full py-2 px-3 rounded-xl bg-emerald-600/15 hover:bg-emerald-600/25 border border-emerald-700/50 text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5 transition"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Login with Mobile OTP</span>
            </button>
          )}

          <div className="text-xs text-slate-400 flex items-center justify-between">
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
            <span className="text-xs px-2 py-0.5 rounded bg-charcoal-800 text-emerald-400 font-bold flex-shrink-0">
              v1.1
            </span>
          </div>
        </div>
      </aside>
    </>
  );
};
