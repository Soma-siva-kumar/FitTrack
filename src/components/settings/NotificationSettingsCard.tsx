import React, { useState } from 'react';
import {
  Bell,
  BellOff,
  Smartphone,
  LogOut,
  Plus,
  Trash2,
  Send,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  Utensils,
  Droplets,
  Loader2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const NotificationSettingsCard: React.FC = () => {
  const {
    user,
    firebaseReady,
    openAuthModal,
    signOut,
    preferences,
    notificationPermission,
    isUpdatingNotifications,
    toggleNotifications,
    updateNotificationPreferences,
    sendTestNotification,
  } = useAuth();

  const [newTime, setNewTime] = useState('20:30');
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [showSetupGuide, setShowSetupGuide] = useState(!firebaseReady);
  const [isSendingTest, setIsSendingTest] = useState(false);

  const handleToggleMaster = async () => {
    setFeedback(null);
    const result = await toggleNotifications(!preferences.enabled);
    setFeedback(result);
  };

  const handleAddTime = async () => {
    if (!/^\d{2}:\d{2}$/.test(newTime)) return;
    if (preferences.reminderTimes.includes(newTime)) {
      setFeedback({ ok: false, message: `${newTime} is already in your reminder list.` });
      return;
    }
    const updated = [...preferences.reminderTimes, newTime].sort();
    const res = await updateNotificationPreferences({ reminderTimes: updated });
    setFeedback(res);
  };

  const handleRemoveTime = async (time: string) => {
    const updated = preferences.reminderTimes.filter((t) => t !== time);
    const res = await updateNotificationPreferences({ reminderTimes: updated });
    setFeedback(res);
  };

  const handleToggleCategory = async (
    key: 'workoutReminders' | 'mealReminders' | 'waterReminders'
  ) => {
    const res = await updateNotificationPreferences({ [key]: !preferences[key] });
    setFeedback(res);
  };

  const handleSendTest = async () => {
    setFeedback(null);
    setIsSendingTest(true);
    const res = await sendTestNotification();
    setFeedback(res);
    setIsSendingTest(false);
  };

  return (
    <div className="card-base p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-charcoal-800 pb-3">
        <div className="flex items-center gap-2">
          {preferences.enabled ? (
            <Bell className="w-5 h-5 text-emerald-400" />
          ) : (
            <BellOff className="w-5 h-5 text-slate-400" />
          )}
          <div>
            <h3 className="text-sm font-bold text-white">Mobile Login & Phone Notifications</h3>
            <p className="text-[11px] text-slate-400">
              Firebase Phone OTP Auth + Cloud Messaging (FCM) reminders
            </p>
          </div>
        </div>

        <span
          className={`text-[11px] px-2.5 py-1 rounded-full font-bold flex items-center gap-1.5 ${
            preferences.enabled
              ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
              : 'bg-charcoal-850 text-slate-400 border border-charcoal-800'
          }`}
        >
          {preferences.enabled ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Notifications ON</span>
            </>
          ) : (
            <>
              <BellOff className="w-3.5 h-3.5" />
              <span>Notifications OFF</span>
            </>
          )}
        </span>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-3 rounded-xl text-xs border flex items-start gap-2 ${
            feedback.ok
              ? 'bg-emerald-950/60 border-emerald-800/70 text-emerald-200'
              : 'bg-amber-950/60 border-amber-800/70 text-amber-200'
          }`}
        >
          {feedback.ok ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Mobile Account Row */}
      <div className="p-4 rounded-xl bg-charcoal-850 border border-charcoal-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-charcoal-900 border border-charcoal-800 flex items-center justify-center">
            <Smartphone className={`w-4 h-4 ${user ? 'text-emerald-400' : 'text-slate-400'}`} />
          </div>
          <div>
            <div className="text-xs font-bold text-white">
              {user ? user.phoneNumber || 'Authenticated User' : 'Not signed in with mobile number'}
            </div>
            <div className="text-[11px] text-slate-400">
              {user
                ? 'Verified via Firebase OTP • Preferences synced to Firestore'
                : 'Sign in with OTP to link notification settings to your mobile number'}
            </div>
          </div>
        </div>

        {user ? (
          <button
            type="button"
            onClick={signOut}
            className="px-3.5 py-2 rounded-xl bg-charcoal-900 hover:bg-red-950/50 border border-charcoal-800 hover:border-red-800/70 text-slate-200 hover:text-red-300 text-xs font-semibold flex items-center gap-1.5 transition"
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
      </div>

      {/* Master On/Off Toggle */}
      <div className="p-4 rounded-xl bg-charcoal-850 border border-charcoal-800 flex items-center justify-between gap-4">
        <div className="space-y-0.5">
          <div className="text-xs font-bold text-white">Send Notifications to This Phone</div>
          <div className="text-[11px] text-slate-400">
            Browser permission:{' '}
            <span
              className={
                notificationPermission === 'granted'
                  ? 'text-emerald-400 font-semibold'
                  : notificationPermission === 'denied'
                  ? 'text-red-400 font-semibold'
                  : 'text-amber-400 font-semibold'
              }
            >
              {notificationPermission}
            </span>
            {preferences.fcmToken ? ' • FCM push token active' : ' • No active FCM token'}
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={preferences.enabled}
          disabled={isUpdatingNotifications}
          onClick={handleToggleMaster}
          className={`relative inline-flex h-7 w-12 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${
            preferences.enabled ? 'bg-emerald-500' : 'bg-charcoal-700'
          } ${isUpdatingNotifications ? 'opacity-60 cursor-wait' : ''}`}
        >
          <span
            className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow transition duration-200 ${
              preferences.enabled ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      {/* Reminder Categories */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {[
          {
            key: 'workoutReminders' as const,
            label: 'Workout Reminders',
            icon: Dumbbell,
            active: preferences.workoutReminders,
          },
          {
            key: 'mealReminders' as const,
            label: 'Meals & Protein',
            icon: Utensils,
            active: preferences.mealReminders,
          },
          {
            key: 'waterReminders' as const,
            label: 'Water Intake',
            icon: Droplets,
            active: preferences.waterReminders,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              disabled={isUpdatingNotifications}
              onClick={() => handleToggleCategory(item.key)}
              className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-between transition ${
                item.active
                  ? 'bg-emerald-950/40 border-emerald-700/60 text-emerald-300'
                  : 'bg-charcoal-850 border-charcoal-800 text-slate-400'
              }`}
            >
              <span className="flex items-center gap-2">
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </span>
              <span className="text-[10px] uppercase">{item.active ? 'ON' : 'OFF'}</span>
            </button>
          );
        })}
      </div>

      {/* Daily Reminder Times */}
      <div className="p-4 rounded-xl bg-charcoal-850 border border-charcoal-800 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-xs font-bold text-white flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-emerald-400" />
            <span>Daily Reminder Times ({preferences.timezone})</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {preferences.reminderTimes.map((time) => (
            <span
              key={time}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-charcoal-900 border border-charcoal-800 text-xs font-mono text-white"
            >
              {time}
              <button
                type="button"
                onClick={() => handleRemoveTime(time)}
                aria-label={`Remove ${time}`}
                className="text-slate-400 hover:text-red-400 transition"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </span>
          ))}
          {preferences.reminderTimes.length === 0 && (
            <span className="text-xs text-slate-400">No reminder times configured.</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <input
            type="time"
            value={newTime}
            onChange={(e) => setNewTime(e.target.value)}
            className="bg-charcoal-900 border border-charcoal-800 rounded-lg px-3 py-1.5 text-xs text-white font-mono"
          />
          <button
            type="button"
            onClick={handleAddTime}
            disabled={isUpdatingNotifications}
            className="px-3 py-1.5 rounded-lg bg-charcoal-900 hover:bg-charcoal-800 border border-charcoal-800 text-xs font-semibold text-emerald-400 flex items-center gap-1 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Time</span>
          </button>

          <button
            type="button"
            onClick={handleSendTest}
            disabled={!preferences.enabled || isSendingTest}
            className="ml-auto px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold flex items-center gap-1.5 transition"
          >
            {isSendingTest ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5" />
            )}
            <span>Send Test Notification</span>
          </button>
        </div>
      </div>

      {/* Collapsible Firebase Setup Guide */}
      <div className="border border-charcoal-800 rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() => setShowSetupGuide((prev) => !prev)}
          className="w-full px-4 py-2.5 bg-charcoal-850 hover:bg-charcoal-800 text-xs font-semibold text-slate-200 flex items-center justify-between transition"
        >
          <span>Firebase Setup Guide (Phone OTP + Firestore + Push)</span>
          {showSetupGuide ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {showSetupGuide && (
          <ol className="p-4 text-[11px] text-slate-300 space-y-2 list-decimal list-inside bg-charcoal-900/60 leading-relaxed">
            <li>
              Create a project in the Firebase Console and register a <strong>Web app</strong>. Copy the{' '}
              <code className="font-mono text-emerald-300">VITE_FIREBASE_*</code> keys into{' '}
              <code className="font-mono text-emerald-300">.env</code> (and Netlify env vars).
            </li>
            <li>
              Enable <strong>Authentication → Sign-in method → Phone</strong>. For free testing without
              SMS charges, add test phone numbers (e.g. <code className="font-mono">+919999999999</code> /
              OTP <code className="font-mono">123456</code>).
            </li>
            <li>
              Create a <strong>Firestore Database</strong> (stores each user's{' '}
              <code className="font-mono">users/&#123;uid&#125;</code> notification toggle, times, and
              FCM token).
            </li>
            <li>
              Go to <strong>Project Settings → Cloud Messaging → Web Push certificates</strong>, generate
              a key pair, and set it as{' '}
              <code className="font-mono text-emerald-300">VITE_FIREBASE_VAPID_KEY</code>.
            </li>
            <li>
              Go to <strong>Project Settings → Service accounts → Generate new private key</strong>, then
              set <code className="font-mono text-emerald-300">FIREBASE_PROJECT_ID</code>,{' '}
              <code className="font-mono text-emerald-300">FIREBASE_CLIENT_EMAIL</code>, and{' '}
              <code className="font-mono text-emerald-300">FIREBASE_PRIVATE_KEY</code> on Netlify for the
              scheduled reminder function.
            </li>
            <li>
              On iPhone (iOS 16.4+), open the site in Safari → <strong>Add to Home Screen</strong> to
              receive background Web Push notifications.
            </li>
          </ol>
        )}
      </div>
    </div>
  );
};
