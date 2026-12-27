import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useFitness } from '../../context/FitnessContext';
import { useAuth } from '../../context/AuthContext';
import { CloudStatusBadge } from './CloudStatusBadge';
import { useDailyReminders } from './RemindersPopupModal';
import { Bell, Flame, LogOut, Menu, User } from 'lucide-react';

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
  const { stats, settings, showToast } = useFitness();
  const { user, openAuthModal, signOut } = useAuth();
  const { pendingCount } = useDailyReminders();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    showToast('Logged out successfully.', 'info');
  };

  return (
    <header className="bg-charcoal-900/75 backdrop-blur-xl h-16 sticky top-0 z-40 px-4 flex items-center justify-between shadow-[0_8px_32px_-16px_rgba(0,0,0,0.85)] relative">
      {/* Subtle gradient bottom hairline */}
      <div className="absolute bottom-0 inset-x-0 h-px hairline-gradient pointer-events-none" />

      <div className="flex items-center gap-3">
        {onToggleSidebar && (
          <button
            onClick={onToggleSidebar}
            className="md:hidden p-2 rounded-xl btn-ghost-glass"
            aria-label="Toggle Navigation"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}

        <button
          type="button"
          onClick={() => navigate('/')}
          className="flex items-center gap-2.5 group text-left"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 via-emerald-500 to-cyan-500 flex items-center justify-center shadow-glow-green group-hover:scale-105 transition-transform">
            <Flame className="w-5 h-5 text-charcoal-950 fill-charcoal-950" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-base font-black tracking-tight text-gradient-brand">
                FitTrack
              </span>
            </div>
            <p className="text-[10px] text-slate-400 hidden sm:block tracking-wide">
              Personal Fitness & Transformation
            </p>
          </div>
        </button>
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5">
        {/* Streak indicator */}
        <div className="hidden lg:flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500/15 to-orange-500/10 border border-amber-500/35 text-xs text-amber-300 font-bold shadow-[0_0_20px_-8px_rgba(245,158,11,0.5)]">
          <Flame className="w-3.5 h-3.5 text-amber-400 fill-amber-400 animate-pulse" />
          <span>{stats.streakDays} Day Streak</span>
        </div>

        {/* Cloud Status Badge (hidden when connected; shows Saving... or Local Mode) */}
        <CloudStatusBadge onOpenSetup={onOpenCloudModal} />

        {/* Reminders Pop-up Button with Pending Badge */}
        {onOpenRemindersModal && (
          <button
            onClick={onOpenRemindersModal}
            title="Open today's reminders pop-up"
            aria-label="Open reminders"
            className="relative flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl btn-ghost-glass text-xs font-semibold"
          >
            <Bell className={`w-3.5 h-3.5 text-emerald-400 ${pendingCount > 0 ? 'animate-pulse' : ''}`} />
            <span className="hidden lg:inline">Reminders</span>
            {pendingCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[19px] h-[19px] px-1 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-charcoal-950 text-[10px] font-black flex items-center justify-center shadow-glow-amber ring-2 ring-charcoal-950">
                {pendingCount}
              </span>
            )}
          </button>
        )}

        {/* Dedicated Profile Button */}
        <button
          onClick={() => navigate('/profile')}
          title="Open my profile & saved data"
          className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl btn-ghost-glass text-xs font-semibold"
        >
          <span className="w-5 h-5 rounded-md bg-gradient-to-br from-emerald-500/25 to-cyan-500/25 border border-emerald-400/35 flex items-center justify-center">
            <User className="w-3 h-3 text-emerald-300" />
          </span>
          <span className="hidden sm:inline">
            {settings.displayName ? settings.displayName.split(' ')[0] : 'Profile'}
          </span>
        </button>

        {/* Login OTP (when logged out) OR Logout (when logged in) */}
        {user ? (
          <button
            onClick={handleLogout}
            title="Logout"
            aria-label="Logout"
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-charcoal-850/80 hover:bg-gradient-to-r hover:from-rose-600/25 hover:to-red-600/20 text-slate-300 hover:text-rose-200 text-xs font-semibold border border-charcoal-750 hover:border-rose-500/50 hover:shadow-glow-rose transition-all"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        ) : (
          <button
            onClick={openAuthModal}
            title="Sign in with mobile OTP"
            className="flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-xl btn-primary text-xs"
          >
            <span>Login OTP</span>
          </button>
        )}
      </div>
    </header>
  );
};
