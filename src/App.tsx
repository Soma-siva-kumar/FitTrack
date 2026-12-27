import React, { useEffect, useRef, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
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
import { useAuth } from './context/AuthContext';
import { NotificationResponseEntry } from './types';
import { DashboardPage } from './pages/DashboardPage';
import { CheckinPage } from './pages/CheckinPage';
import { FoodPage } from './pages/FoodPage';
import { WorkoutPage } from './pages/WorkoutPage';
import { AbsPage } from './pages/AbsPage';
import { WeightTrackerPage } from './pages/WeightTrackerPage';
import { DailySchedulePage } from './pages/DailySchedulePage';
import { MeasurementsPage } from './pages/MeasurementsPage';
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
      <div className="min-h-screen bg-charcoal-950 flex flex-col items-center justify-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center shadow-xl shadow-emerald-950/60 animate-pulse">
          <Flame className="w-6 h-6 text-charcoal-950 fill-charcoal-950" />
        </div>
        <p className="text-sm font-semibold text-slate-300">Loading FitTrack...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-charcoal-950 text-slate-100 flex flex-col">
      {/* Top Navbar */}
      <Navbar
        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        onOpenCloudModal={() => setCloudModalOpen(true)}
        onOpenRemindersModal={() => setRemindersModalOpen(true)}
      />

      {/* Date Header Switcher */}
      <DateHeader />

      <div className="flex flex-1">
        {/* Desktop Sidebar */}
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        {/* Main Content Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/plans" element={<PlansPage />} />
            <Route path="/schedule" element={<DailySchedulePage />} />
            <Route path="/checkin" element={<CheckinPage />} />
            <Route path="/food" element={<FoodPage />} />
            <Route path="/workouts" element={<WorkoutPage />} />
            <Route path="/abs" element={<AbsPage />} />
            <Route path="/weight" element={<WeightTrackerPage />} />
            <Route path="/measurements" element={<MeasurementsPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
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
