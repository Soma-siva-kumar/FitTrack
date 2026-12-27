import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useFitness } from '../../context/FitnessContext';
import { useAuth } from '../../context/AuthContext';
import { CloudStatusBadge } from './CloudStatusBadge';
import { useDailyReminders } from './RemindersPopupModal';
import { Bell, BellOff, Flame, Download, LogOut, Menu, ShieldCheck, Smartphone, User } from 'lucide-react';

interface Props {
  onToggleSidebar?: () => void;
  onOpenCloudModal?: () => void;
  onOpenRemindersModal?: () => void;
}

export const Navbar: React.FC<Props> = ({
  onToggleSidebar,
  onOpenCloudModal,
  onOpenRemindersModal,
}) => {
  const { stats, settings, exportDataToExcel, showToast } = useFitness();
  const { user, openAuthModal, signOut, preferences } = useAuth();
  const { pendingCount } = useDailyReminders();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    showToast('Logged out successfully.', 'info');
  };

  const shortPhone = user?.phoneNumber
    ? `${user.phoneNumber.slice(0, 3)}••${user.phoneNumber.slice(-4)}`
    : 'Account';

  return (
    <header className="bg-charcoal-900/90 backdrop-blur-md border-b border-charcoal-800 h-16 sticky top-0 z-40 px-4 flex items-center justify-between">
      <div className="flex items-center gap-3">
        {onToggleSidebar && (
          <button
            onClick={onToggleSidebar}
            className="md:hidden p-2 rounded-lg bg-charcoal-850 hover:bg-charcoal-800 text-slate-300"
            aria-label="Toggle Navigation"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}

        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center shadow-lg shadow-emerald-950/50">
            <Flame className="w-5 h-5 text-charcoal-950 fill-charcoal-950" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-base font-extrabold tracking-tight text-white">FitTrack</span>
            </div>
            <p className="text-[10px] text-slate-400 hidden sm:block tracking-wide">
              Personal Six-Pack & Muscle Dashboard
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {/* Streak indicator */}
        <div className="hidden lg:flex items-center gap-1.5 px-3 py-1 rounded-full bg-charcoal-850 border border-charcoal-800 text-xs text-amber-300 font-semibold">
          <Flame className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
          <span>{stats.streakDays} Day Streak</span>
        </div>

        {/* Cloud Status Badge */}
        <CloudStatusBadge onOpenSetup={onOpenCloudModal} />

        {/* Reminders Pop-up Button with Pending Badge */}
        {onOpenRemindersModal && (
          <button
            onClick={onOpenRemindersModal}
            title="Open today's reminders pop-up"
            aria-label="Open reminders"
            className="relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-charcoal-850 hover:bg-charcoal-800 text-slate-200 hover:text-emerald-300 text-xs font-medium border border-charcoal-800 transition"
          >
            <Bell className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden lg:inline">Reminders</span>
            {pendingCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 text-charcoal-950 text-[10px] font-extrabold flex items-center justify-center shadow">
                {pendingCount}
              </span>
            )}
          </button>
        )}

        {/* Dedicated Profile Button */}
        <button
          onClick={() => navigate('/profile')}
          title="Open my profile & saved data"
          className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-charcoal-850 hover:bg-charcoal-800 text-slate-200 hover:text-emerald-300 text-xs font-semibold border border-charcoal-800 transition"
        >
          <User className="w-3.5 h-3.5 text-emerald-400" />
          <span className="hidden sm:inline">
            {settings.displayName ? settings.displayName.split(' ')[0] : 'Profile'}
          </span>
        </button>

        {/* Mobile OTP Auth, Notification Indicator & Logout */}
        <button
          onClick={() => (user ? navigate('/profile') : openAuthModal())}
          title={
            user
              ? `Signed in as ${user.phoneNumber} — manage profile & notifications`
              : 'Sign in with mobile OTP'
          }
          className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
            user
              ? 'bg-emerald-950/40 hover:bg-emerald-950/70 text-emerald-300 border-emerald-800/60'
              : 'bg-charcoal-850 hover:bg-charcoal-800 text-slate-200 border-charcoal-800'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
          <span className="hidden sm:inline">{user ? shortPhone : 'Login OTP'}</span>
          {preferences.enabled ? (
            <Bell className="w-3 h-3 text-emerald-400" />
          ) : (
            <BellOff className="w-3 h-3 text-slate-500" />
          )}
        </button>

        {user && (
          <button
            onClick={handleLogout}
            title="Logout"
            aria-label="Logout"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-charcoal-850 hover:bg-red-950/60 text-slate-300 hover:text-red-300 text-xs font-medium border border-charcoal-800 hover:border-red-800/60 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Logout</span>
          </button>
        )}

        {/* Quick Excel Export button */}
        <button
          onClick={exportDataToExcel}
          title="Download complete .xlsx backup"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-charcoal-850 hover:bg-charcoal-800 text-slate-200 hover:text-emerald-400 text-xs font-medium border border-charcoal-800 transition"
        >
          <Download className="w-3.5 h-3.5 text-emerald-400" />
          <span className="hidden sm:inline">Export Excel</span>
        </button>

        {/* Vegetarian badge */}
        <div className="hidden xl:flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-950/40 text-emerald-400 border border-emerald-800/40 text-[11px] font-medium">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Vegetarian • 50kg</span>
        </div>
      </div>
    </header>
  );
};
