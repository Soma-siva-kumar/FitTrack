import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  ConfirmationResult,
  onAuthStateChanged,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { deleteToken, getToken, onMessage } from 'firebase/messaging';
import {
  firebaseAuth,
  firebaseDb,
  firebaseVapidKey,
  getFirebaseMessaging,
  isFirebaseConfigured,
  registerMessagingServiceWorker,
} from '../services/firebase';
import { AuthUserSummary, NotificationPreferences, UserSettings } from '../types';

const LOCAL_PREFS_KEY = 'ft82_notification_prefs';

const DEFAULT_PREFERENCES: NotificationPreferences = {
  enabled: false,
  channel: 'fcm_push',
  phoneNumber: null,
  fcmToken: null,
  reminderTimes: ['07:00', '13:00', '18:00'],
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
  workoutReminders: true,
  mealReminders: true,
  waterReminders: true,
  consentUpdatedAt: new Date().toISOString(),
  lastSentSlot: null,
};

function readLocalPrefs(): NotificationPreferences {
  try {
    const raw = localStorage.getItem(LOCAL_PREFS_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    return { ...DEFAULT_PREFERENCES, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

function writeLocalPrefs(prefs: NotificationPreferences): void {
  try {
    localStorage.setItem(LOCAL_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
}

interface AuthContextValue {
  user: AuthUserSummary | null;
  userProfile: Partial<UserSettings> | null;
  saveUserProfile: (profile: UserSettings) => Promise<void>;
  authLoading: boolean;
  firebaseReady: boolean;
  authModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  sendOtp: (phoneE164: string, recaptchaContainerId: string) => Promise<void>;
  verifyOtp: (code: string) => Promise<void>;
  resetOtpFlow: () => void;
  signOut: () => Promise<void>;
  preferences: NotificationPreferences;
  notificationPermission: NotificationPermission | 'unsupported';
  isUpdatingNotifications: boolean;
  toggleNotifications: (enabled: boolean) => Promise<{ ok: boolean; message: string }>;
  updateNotificationPreferences: (
    patch: Partial<
      Pick<
        NotificationPreferences,
        'reminderTimes' | 'timezone' | 'workoutReminders' | 'mealReminders' | 'waterReminders'
      >
    >
  ) => Promise<{ ok: boolean; message: string }>;
  sendTestNotification: () => Promise<{ ok: boolean; message: string }>;
  foregroundNotice: { title: string; body: string } | null;
  clearForegroundNotice: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUserSummary | null>(null);
  const [userProfile, setUserProfile] = useState<Partial<UserSettings> | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isFirebaseConfigured);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [preferences, setPreferences] = useState<NotificationPreferences>(() => readLocalPrefs());
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  );
  const [isUpdatingNotifications, setIsUpdatingNotifications] = useState(false);
  const [foregroundNotice, setForegroundNotice] = useState<{ title: string; body: string } | null>(
    null
  );

  const confirmationResultRef = useRef<ConfirmationResult | null>(null);
  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);
  const recaptchaContainerRef = useRef<string | null>(null);

  const clearRecaptcha = useCallback(() => {
    if (recaptchaVerifierRef.current) {
      try {
        recaptchaVerifierRef.current.clear();
      } catch {
        // ignore cleanup errors
      }
      recaptchaVerifierRef.current = null;
    }
    if (recaptchaContainerRef.current && typeof document !== 'undefined') {
      const el = document.getElementById(recaptchaContainerRef.current);
      if (el) {
        el.innerHTML = '';
      }
    }
    recaptchaContainerRef.current = null;
  }, []);

  const persistPreferences = useCallback(
    async (next: NotificationPreferences, uid?: string | null) => {
      setPreferences(next);
      writeLocalPrefs(next);

      const targetUid = uid ?? user?.uid;
      if (firebaseDb && targetUid) {
        const userRef = doc(firebaseDb, 'users', targetUid);
        await setDoc(
          userRef,
          {
            uid: targetUid,
            phoneNumber: next.phoneNumber ?? user?.phoneNumber ?? null,
            notificationsEnabled: next.enabled,
            channel: next.channel,
            fcmToken: next.fcmToken,
            reminderTimes: next.reminderTimes,
            timezone: next.timezone,
            workoutReminders: next.workoutReminders,
            mealReminders: next.mealReminders,
            waterReminders: next.waterReminders,
            consentUpdatedAt: next.consentUpdatedAt,
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );
      }
    },
    [user?.uid, user?.phoneNumber]
  );

  // Sync Firebase auth state and hydrate user preferences from Firestore
  useEffect(() => {
    if (!firebaseAuth) {
      setAuthLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(firebaseAuth, async (fbUser) => {
      if (fbUser) {
        setUser({ uid: fbUser.uid, phoneNumber: fbUser.phoneNumber });

        if (firebaseDb) {
          try {
            const userRef = doc(firebaseDb, 'users', fbUser.uid);
            const snap = await getDoc(userRef);
            if (snap.exists()) {
              const data = snap.data();
              if (data.profile && typeof data.profile === 'object') {
                setUserProfile(data.profile as Partial<UserSettings>);
              } else {
                setUserProfile(null);
              }
              const hydrated: NotificationPreferences = {
                enabled: Boolean(data.notificationsEnabled),
                channel: 'fcm_push',
                phoneNumber: (data.phoneNumber as string | null) ?? fbUser.phoneNumber ?? null,
                fcmToken: (data.fcmToken as string | null) ?? null,
                reminderTimes: Array.isArray(data.reminderTimes)
                  ? (data.reminderTimes as string[])
                  : DEFAULT_PREFERENCES.reminderTimes,
                timezone: (data.timezone as string) || DEFAULT_PREFERENCES.timezone,
                workoutReminders:
                  typeof data.workoutReminders === 'boolean' ? data.workoutReminders : true,
                mealReminders: typeof data.mealReminders === 'boolean' ? data.mealReminders : true,
                waterReminders:
                  typeof data.waterReminders === 'boolean' ? data.waterReminders : true,
                consentUpdatedAt:
                  (data.consentUpdatedAt as string) || new Date().toISOString(),
                lastSentSlot: (data.lastSentSlot as string | null) ?? null,
              };
              setPreferences(hydrated);
              writeLocalPrefs(hydrated);
            } else {
              // Ensure initial user document exists
              const initial: NotificationPreferences = {
                ...DEFAULT_PREFERENCES,
                phoneNumber: fbUser.phoneNumber ?? null,
                consentUpdatedAt: new Date().toISOString(),
              };
              await persistPreferences(initial, fbUser.uid);
              setUserProfile(null);
            }
          } catch (err) {
            console.warn('Could not load Firestore notification preferences:', err);
          }
        }
      } else {
        setUser(null);
        setUserProfile(null);
      }
      setAuthLoading(false);
    });

    return () => {
      unsubscribe();
      clearRecaptcha();
    };
  }, [clearRecaptcha, persistPreferences]);

  // Listen for foreground FCM messages while the app tab is open
  useEffect(() => {
    if (!isFirebaseConfigured) return;
    let unsub: (() => void) | undefined;

    getFirebaseMessaging().then((messaging) => {
      if (!messaging) return;
      unsub = onMessage(messaging, (payload) => {
        const title = payload.notification?.title || payload.data?.title || 'FitTrack Reminder';
        const body =
          payload.notification?.body ||
          payload.data?.body ||
          'Time to check in on your workout and meals!';

        setForegroundNotice({ title, body });
        if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
          try {
            new Notification(title, { body, icon: '/favicon.svg' });
          } catch {
            // Mobile Chrome requires ServiceWorker showNotification; banner covers it
          }
        }
      });
    });

    return () => {
      if (unsub) unsub();
    };
  }, []);

  const sendOtp = useCallback(
    async (phoneE164: string, recaptchaContainerId: string) => {
      if (!firebaseAuth) {
        throw new Error(
          'Firebase is not configured yet. Add VITE_FIREBASE_* variables to your .env file.'
        );
      }

      if (!recaptchaVerifierRef.current || recaptchaContainerRef.current !== recaptchaContainerId) {
        clearRecaptcha();
        const container = document.getElementById(recaptchaContainerId);
        if (container) {
          container.innerHTML = '';
        }
        const verifier = new RecaptchaVerifier(firebaseAuth, recaptchaContainerId, {
          size: 'invisible',
        });
        await verifier.render();
        recaptchaVerifierRef.current = verifier;
        recaptchaContainerRef.current = recaptchaContainerId;
      }

      try {
        const result = await signInWithPhoneNumber(
          firebaseAuth,
          phoneE164,
          recaptchaVerifierRef.current
        );
        confirmationResultRef.current = result;
      } catch (err) {
        clearRecaptcha();
        throw err;
      }
    },
    [clearRecaptcha]
  );

  const verifyOtp = useCallback(
    async (code: string) => {
      if (!confirmationResultRef.current) {
        throw new Error('Please request an OTP code first.');
      }
      await confirmationResultRef.current.confirm(code);
      confirmationResultRef.current = null;
      clearRecaptcha();
      setAuthModalOpen(false);
    },
    [clearRecaptcha]
  );

  const resetOtpFlow = useCallback(() => {
    confirmationResultRef.current = null;
    clearRecaptcha();
  }, [clearRecaptcha]);

  const saveUserProfile = useCallback(
    async (profile: UserSettings) => {
      setUserProfile(profile);
      if (firebaseDb && user?.uid) {
        const userRef = doc(firebaseDb, 'users', user.uid);
        await setDoc(
          userRef,
          {
            uid: user.uid,
            phoneNumber: user.phoneNumber ?? null,
            profile,
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );
      }
    },
    [user?.uid, user?.phoneNumber]
  );

  const signOut = useCallback(async () => {
    if (firebaseAuth) {
      await firebaseSignOut(firebaseAuth);
    }
    setUser(null);
    setUserProfile(null);
    const resetPrefs: NotificationPreferences = {
      ...DEFAULT_PREFERENCES,
      consentUpdatedAt: new Date().toISOString(),
    };
    setPreferences(resetPrefs);
    try {
      localStorage.removeItem(LOCAL_PREFS_KEY);
    } catch {
      // ignore storage errors
    }
    confirmationResultRef.current = null;
    clearRecaptcha();
  }, [clearRecaptcha]);

  const toggleNotifications = useCallback(
    async (enabled: boolean): Promise<{ ok: boolean; message: string }> => {
      setIsUpdatingNotifications(true);
      try {
        if (!enabled) {
          // Turning OFF: clear active FCM token and record opt-out immediately
          try {
            const messaging = await getFirebaseMessaging();
            if (messaging && preferences.fcmToken) {
              await deleteToken(messaging);
            }
          } catch {
            // token may already be invalidated
          }

          const next: NotificationPreferences = {
            ...preferences,
            enabled: false,
            fcmToken: null,
            consentUpdatedAt: new Date().toISOString(),
          };
          await persistPreferences(next);
          return {
            ok: true,
            message: 'Phone notifications turned OFF. You will not receive reminders.',
          };
        }

        // Turning ON
        if (typeof window === 'undefined' || !('Notification' in window)) {
          setNotificationPermission('unsupported');
          return {
            ok: false,
            message:
              'This browser does not support Web Push notifications. On iOS, add FitTrack to your Home Screen (iOS 16.4+) first.',
          };
        }

        const permission = await Notification.requestPermission();
        setNotificationPermission(permission);

        if (permission !== 'granted') {
          return {
            ok: false,
            message:
              permission === 'denied'
                ? 'Notifications are blocked in your browser settings. Please allow them for this site.'
                : 'Notification permission was dismissed.',
          };
        }

        let fcmToken: string | null = null;
        if (isFirebaseConfigured && firebaseVapidKey) {
          const messaging = await getFirebaseMessaging();
          if (messaging) {
            const swReg = await registerMessagingServiceWorker();
            fcmToken = await getToken(messaging, {
              vapidKey: firebaseVapidKey,
              serviceWorkerRegistration: swReg || undefined,
            });
          }
        }

        const next: NotificationPreferences = {
          ...preferences,
          enabled: true,
          phoneNumber: user?.phoneNumber ?? preferences.phoneNumber,
          fcmToken,
          consentUpdatedAt: new Date().toISOString(),
        };
        await persistPreferences(next);

        if (fcmToken) {
          return {
            ok: true,
            message: 'Phone notifications turned ON and registered with Firebase Cloud Messaging!',
          };
        }
        return {
          ok: true,
          message:
            'Notifications preference saved as ON. Add VITE_FIREBASE_VAPID_KEY to enable background push delivery.',
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to update notification settings.';
        return { ok: false, message: msg };
      } finally {
        setIsUpdatingNotifications(false);
      }
    },
    [persistPreferences, preferences, user?.phoneNumber]
  );

  const updateNotificationPreferences = useCallback(
    async (
      patch: Partial<
        Pick<
          NotificationPreferences,
          'reminderTimes' | 'timezone' | 'workoutReminders' | 'mealReminders' | 'waterReminders'
        >
      >
    ): Promise<{ ok: boolean; message: string }> => {
      setIsUpdatingNotifications(true);
      try {
        const next: NotificationPreferences = {
          ...preferences,
          ...patch,
          consentUpdatedAt: new Date().toISOString(),
        };
        await persistPreferences(next);
        return { ok: true, message: 'Reminder schedule saved.' };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to save reminder schedule.';
        return { ok: false, message: msg };
      } finally {
        setIsUpdatingNotifications(false);
      }
    },
    [persistPreferences, preferences]
  );

  const sendTestNotification = useCallback(async (): Promise<{ ok: boolean; message: string }> => {
    if (!preferences.enabled) {
      return { ok: false, message: 'Turn notifications ON first to send a test push.' };
    }

    // If signed in with Firebase and FCM token is active, hit backend Netlify Function
    if (firebaseAuth?.currentUser && preferences.fcmToken) {
      try {
        const idToken = await firebaseAuth.currentUser.getIdToken();
        const res = await fetch('/.netlify/functions/send-notifications', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            title: 'FitTrack Test Reminder',
            body: 'Your mobile notifications are switched ON and working!',
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          return {
            ok: false,
            message: data.error || `Backend returned status ${res.status}.`,
          };
        }
        return {
          ok: true,
          message: 'Test push sent via Firebase Cloud Messaging!',
        };
      } catch {
        return {
          ok: false,
          message:
            'Could not reach /.netlify/functions/send-notifications. Run via `netlify dev` or deploy to Netlify.',
        };
      }
    }

    // Local browser notification fallback when testing without backend/Netlify CLI
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification('FitTrack Test Reminder (Local)', {
          body: 'Browser notifications work! Connect Firebase Admin on Netlify for remote background push.',
          icon: '/favicon.svg',
        });
        return {
          ok: true,
          message: 'Local browser test notification triggered.',
        };
      } catch {
        setForegroundNotice({
          title: 'FitTrack Test Reminder',
          body: 'Notifications are enabled locally. Deploy with Firebase credentials for remote push.',
        });
        return { ok: true, message: 'In-app test notification shown.' };
      }
    }

    return {
      ok: false,
      message: 'Sign in with mobile OTP and enable browser notification permission first.',
    };
  }, [preferences.enabled, preferences.fcmToken]);

  return (
    <AuthContext.Provider
      value={{
        user,
        userProfile,
        saveUserProfile,
        authLoading,
        firebaseReady: isFirebaseConfigured,
        authModalOpen,
        openAuthModal: () => setAuthModalOpen(true),
        closeAuthModal: () => setAuthModalOpen(false),
        sendOtp,
        verifyOtp,
        resetOtpFlow,
        signOut,
        preferences,
        notificationPermission,
        isUpdatingNotifications,
        toggleNotifications,
        updateNotificationPreferences,
        sendTestNotification,
        foregroundNotice,
        clearForegroundNotice: () => setForegroundNotice(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
