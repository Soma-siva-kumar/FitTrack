import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Utensils,
  Dumbbell,
  Scale,
  Activity,
  CheckCircle2,
} from 'lucide-react';

const mobileNavItems = [
  { path: '/', label: 'Home', icon: LayoutDashboard, activeColor: 'text-emerald-400', glow: 'bg-emerald-500/20 shadow-glow-green' },
  { path: '/food', label: 'Food', icon: Utensils, activeColor: 'text-amber-400', glow: 'bg-amber-500/20 shadow-glow-amber' },
  { path: '/workouts', label: 'Workout', icon: Dumbbell, activeColor: 'text-orange-400', glow: 'bg-orange-500/20 shadow-glow-amber' },
  { path: '/weight', label: 'Weight', icon: Scale, activeColor: 'text-purple-400', glow: 'bg-purple-500/20 shadow-glow-purple' },
  { path: '/abs', label: 'Abs', icon: Activity, activeColor: 'text-rose-400', glow: 'bg-rose-500/20 shadow-glow-rose' },
  { path: '/checkin', label: 'Check-in', icon: CheckCircle2, activeColor: 'text-cyan-400', glow: 'bg-cyan-500/20 shadow-glow-cyan' },
];

export const BottomNav: React.FC = () => {
  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-charcoal-900/88 backdrop-blur-2xl border-t border-slate-700/40 h-16 z-40 px-2 flex items-center justify-around shadow-[0_-10px_40px_-10px_rgba(0,0,0,0.85)]">
      {mobileNavItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center py-1 px-2 rounded-xl transition-all duration-200 ${
                isActive ? `${item.activeColor} font-bold -translate-y-0.5` : 'text-slate-400 hover:text-slate-200'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <div
                  className={`p-1.5 rounded-xl transition-all duration-200 ${
                    isActive ? `${item.glow} ring-1 ring-white/10` : 'bg-transparent'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" />
                </div>
                <span className="text-[10px] mt-0.5 tracking-tight">{item.label}</span>
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
};
