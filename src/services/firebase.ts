import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import { getMessaging, isSupported, Messaging } from 'firebase/messaging';

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

export const firebaseVapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY || '';

export const missingFirebaseKeys: string[] = [
  !firebaseConfig.apiKey ? 'VITE_FIREBASE_API_KEY' : '',
  !firebaseConfig.authDomain ? 'VITE_FIREBASE_AUTH_DOMAIN' : '',
  !firebaseConfig.projectId ? 'VITE_FIREBASE_PROJECT_ID' : '',
  !firebaseConfig.messagingSenderId ? 'VITE_FIREBASE_MESSAGING_SENDER_ID' : '',
  !firebaseConfig.appId ? 'VITE_FIREBASE_APP_ID' : '',
].filter(Boolean);

export const isFirebaseConfigured: boolean = missingFirebaseKeys.length === 0;

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;

if (isFirebaseConfigured) {
  appInstance = getApps().length ? getApp() : initializeApp(firebaseConfig);
  authInstance = getAuth(appInstance);
  dbInstance = getFirestore(appInstance);
}

export const firebaseApp = appInstance;
export const firebaseAuth = authInstance;
export const firebaseDb = dbInstance;

/**
 * Lazily initialize Firebase Cloud Messaging when supported by the browser.
 */
export async function getFirebaseMessaging(): Promise<Messaging | null> {
  if (!appInstance) return null;
  try {
    const supported = await isSupported();
    if (!supported) return null;
    return getMessaging(appInstance);
  } catch {
    return null;
  }
}

/**
 * Register the FCM service worker with public Firebase config passed via query string
 * so no secrets or hardcoded project IDs are baked into public/firebase-messaging-sw.js.
 */
export async function registerMessagingServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }
  const params = new URLSearchParams({
    apiKey: firebaseConfig.apiKey,
    authDomain: firebaseConfig.authDomain,
    projectId: firebaseConfig.projectId,
    storageBucket: firebaseConfig.storageBucket,
    messagingSenderId: firebaseConfig.messagingSenderId,
    appId: firebaseConfig.appId,
  });
  return navigator.serviceWorker.register(`/firebase-messaging-sw.js?${params.toString()}`, {
    scope: '/',
  });
}
