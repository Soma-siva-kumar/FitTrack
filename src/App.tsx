import React, { useEffect, useRef, useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Navbar } from './components/common/Navbar';
import { Sidebar } from './components/common/Sidebar';
import { BottomNav } from './components/common/BottomNav';
import { DateHeader } from './components/common/DateHeader';
import { Toast } from './components/common/Toast';
import { CloudSetupModal } from './components/settings/CloudSetupModal';
import { PhoneAuthModal } from './components/auth/PhoneAuthModal';
import {
  RemindersPopupModal,
  isRemindersDismissedToday,
} from './components/common/RemindersPopupModal';
import { NotificationResponseModal } from './components/common/NotificationResponseModal';
import { FloatingWaterBottle } from './components/common/FloatingWaterBottle';
import { PwaInstallPrompt } from './components/common/PwaInstallPrompt';
import { useAuth } from './context/AuthContext';
import { NotificationResponseEntry } from './types';
import { DashboardPage } from './pages/DashboardPage';
import { CheckinPage } from './pages/CheckinPage';
import { FoodPage } from './pages/FoodPage';
import { WorkoutPage } from './pages/WorkoutPage';
import { AbsPage } from './pages/AbsPage';
import { WeightAndBodyPage } from './pages/WeightAndBodyPage';
import { DailySchedulePage } from './pages/DailySchedulePage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { PlansPage } from './pages/PlansPage';
import { ProfilePage } from './pages/ProfilePage';
import { useFitness } from './context/FitnessContext';

import { Bell, Flame, X } from 'lucide-react';

export const App: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [cloudModalOpen, setCloudModalOpen] = useState(false);
  const [remindersModalOpen, setRemindersModalOpen] = useState(false);
  const {
    isLoading,
    applyRemoteProfile,
    loadUserCloudData,
    clearUserCloudSession,
    openResponseModal,
  } = useFitness();
  const { user, authLoading, userProfile, foregroundNotice, clearForegroundNotice } = useAuth();
  const lastLoadedUidRef = useRef<string | null>(null);
  const hasAutoOpenedRemindersRef = useRef(false);
  const location = useLocation();

  // Open NotificationResponseModal if launched by clicking a background push notification
  useEffect(() => {
    if (isLoading) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('respond') === '1') {
      const rawCat = params.get('category') || 'general';
      const validCats = ['meal', 'snack', 'workout', 'hydration', 'general'];
      const category = (
        validCats.includes(rawCat) ? rawCat : 'general'
      ) as NotificationResponseEntry['category'];

      openResponseModal({
        title: params.get('title') || 'FitTrack Reminder',
        body: params.get('body') || undefined,
        category,
        scheduledTime: params.get('time') || undefined,
      });

      // Clean URL params so refreshing doesn't re-open the modal
      params.delete('respond');
      params.delete('title');
      params.delete('body');
      params.delete('category');
      params.delete('time');
      const nextSearch = params.toString();
      const cleanUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}`;
      window.history.replaceState({}, '', cleanUrl);
    }
  }, [isLoading, openResponseModal]);

  // Automatically pop up today's reminders once when opening the website
  useEffect(() => {
    if (isLoading || hasAutoOpenedRemindersRef.current) return;
    hasAutoOpenedRemindersRef.current = true;
    if (!isRemindersDismissedToday()) {
      const timer = window.setTimeout(() => {
        setRemindersModalOpen(true);
      }, 450);
      return () => window.clearTimeout(timer);
    }
  }, [isLoading]);

  // Bridge Firebase Auth session -> per-user Firestore data storage
  useEffect(() => {
    if (authLoading) return;
    if (user?.uid && lastLoadedUidRef.current !== user.uid) {
      lastLoadedUidRef.current = user.uid;
      loadUserCloudData(user.uid, user.phoneNumber);
    } else if (!user && lastLoadedUidRef.current !== null) {
      lastLoadedUidRef.current = null;
      clearUserCloudSession();
    }
  }, [user, authLoading, loadUserCloudData, clearUserCloudSession]);

  // Automatically hydrate local fitness profile whenever Firestore user profile loads on login
  useEffect(() => {
    if (userProfile) {
      applyRemoteProfile(userProfile);
    }
  }, [userProfile, applyRemoteProfile]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-charcoal-950 flex flex-col items-center justify-center space-y-5 relative overflow-hidden">
        <div className="absolute w-72 h-72 rounded-full bg-emerald-500/15 blur-3xl animate-float-slow pointer-events-none" />
        <div className="absolute w-64 h-64 rounded-full bg-cyan-500/10 blur-3xl animate-float-reverse pointer-events-none" />
        <div className="relative">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-400 via-emerald-500 to-cyan-500 flex items-center justify-center shadow-glow-green animate-glow-pulse">
            <Flame className="w-8 h-8 text-charcoal-950 fill-charcoal-950" />
          </div>
          <div className="absolute -inset-2 rounded-3xl border border-emerald-400/25 animate-ping" />
        </div>
        <div className="text-center space-y-1 relative">
          <p className="text-lg font-black text-gradient-brand tracking-tight">FitTrack</p>
          <p className="text-xs font-medium text-slate-400">Preparing your personalized dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-charcoal-950 text-slate-100 flex flex-col relative overflow-x-clip">
      {/* Ambient background aurora orbs (GPU-composited, non-interactive) */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-emerald-500/[0.08] blur-[100px] animate-float-slow" />
        <div className="absolute top-1/4 -right-24 w-80 h-80 rounded-full bg-cyan-500/[0.07] blur-[100px] animate-float-reverse" />
        <div className="absolute bottom-0 left-1/3 w-96 h-96 rounded-full bg-violet-500/[0.06] blur-[110px] animate-float-slow" />
      </div>
      {/* Top Navbar */}
      <Navbar
        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        onOpenCloudModal={() => setCloudModalOpen(true)}
        onOpenRemindersModal={() => setRemindersModalOpen(true)}
      />

      <div className="flex flex-1 min-w-0">
        {/* Full-Height Left Sidebar */}
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        {/* Right Column: Date Bar occupies remaining horizontal width + Page Content */}
        <div className="flex-1 min-w-0 flex flex-col">
          <DateHeader />

          {/* Main Content Area with smooth route entrance animation */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
            <div key={location.pathname} className="animate-page-in">
              <Routes>
                <Route path="/" element={<DashboardPage />} />
                <Route path="/plans" element={<PlansPage />} />
                <Route path="/schedule" element={<DailySchedulePage />} />
                <Route path="/checkin" element={<CheckinPage />} />
                <Route path="/food" element={<FoodPage />} />
                <Route path="/workouts" element={<WorkoutPage />} />
                <Route path="/abs" element={<AbsPage />} />
                <Route path="/weight" element={<WeightAndBodyPage initialTab="weight" />} />
                <Route path="/measurements" element={<WeightAndBodyPage initialTab="measurements" />} />
                <Route path="/reports" element={<ReportsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </div>
          </main>
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <BottomNav />

      {/* Toast Notifications */}
      <Toast />

      {/* Cloud Setup Modal */}
      <CloudSetupModal
        isOpen={cloudModalOpen}
        onClose={() => setCloudModalOpen(false)}
      />

      {/* Mobile Number OTP Login Modal */}
      <PhoneAuthModal />

      {/* Daily Startup Reminders Pop-Up Box */}
      <RemindersPopupModal
        isOpen={remindersModalOpen}
        onClose={() => setRemindersModalOpen(false)}
      />

      {/* Interactive Notification Response (Accept / Other Food / Skip) Modal */}
      <NotificationResponseModal />

      {/* Floating Animated Water Bottle & Mini Water Intake Page */}
      <FloatingWaterBottle />

      {/* Install FitTrack as App (PWA) Prompt */}
      <PwaInstallPrompt />

      {/* Foreground FCM Notification Banner */}
      {foregroundNotice && (
        <div className="fixed top-20 right-4 z-50 max-w-sm rounded-2xl bg-charcoal-900 border border-emerald-500/60 shadow-2xl p-4 space-y-2.5">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 flex items-center justify-center flex-shrink-0">
              <Bell className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-white">{foregroundNotice.title}</p>
              <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
                {foregroundNotice.body}
              </p>
            </div>
            <button
              onClick={clearForegroundNotice}
              aria-label="Dismiss notification"
              className="text-slate-400 hover:text-white p-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                openResponseModal({
                  title: foregroundNotice.title,
                  body: foregroundNotice.body,
                  category: 'general',
                });
                clearForegroundNotice();
              }}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold transition"
            >
              Accept / Log Response
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
