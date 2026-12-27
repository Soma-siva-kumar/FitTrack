import type { Handler, HandlerEvent } from '@netlify/functions';
import { CORS_HEADERS, extractBearerToken, getFirebaseAdmin } from './lib/firebaseAdmin';

export const handler: Handler = async (event: HandlerEvent) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers: CORS_HEADERS, body: '' };
  }

  const admin = getFirebaseAdmin();
  if (!admin) {
    return {
      statusCode: 503,
      headers: CORS_HEADERS,
      body: JSON.stringify({
        error:
          'Firebase Admin is not configured. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY.',
      }),
    };
  }

  const idToken = extractBearerToken(
    event.headers.authorization || event.headers.Authorization
  );
  if (!idToken) {
    return {
      statusCode: 401,
      headers: CORS_HEADERS,
      body: JSON.stringify({ error: 'Missing Authorization Bearer token.' }),
    };
  }

  let uid: string;
  let phoneNumber: string | null = null;
  try {
    const decoded = await admin.auth.verifyIdToken(idToken);
    uid = decoded.uid;
    phoneNumber = decoded.phone_number || null;
  } catch {
    return {
      statusCode: 401,
      headers: CORS_HEADERS,
      body: JSON.stringify({ error: 'Invalid or expired Firebase ID token.' }),
    };
  }

  const userRef = admin.db.collection('users').doc(uid);

  if (event.httpMethod === 'GET') {
    const snap = await userRef.get();
    return {
      statusCode: 200,
      headers: CORS_HEADERS,
      body: JSON.stringify({
        uid,
        phoneNumber,
        preferences: snap.exists ? snap.data() : null,
      }),
    };
  }

  if (event.httpMethod === 'PUT') {
    let body: Record<string, unknown> = {};
    try {
      body = event.body ? JSON.parse(event.body) : {};
    } catch {
      return {
        statusCode: 400,
        headers: CORS_HEADERS,
        body: JSON.stringify({ error: 'Invalid JSON body.' }),
      };
    }

    const enabled = Boolean(body.notificationsEnabled);
    const reminderTimes = Array.isArray(body.reminderTimes)
      ? body.reminderTimes.filter(
          (t): t is string => typeof t === 'string' && /^\d{2}:\d{2}$/.test(t)
        )
      : undefined;

    const payload: Record<string, unknown> = {
      uid,
      phoneNumber,
      notificationsEnabled: enabled,
      channel: 'fcm_push',
      fcmToken: enabled && typeof body.fcmToken === 'string' ? body.fcmToken : null,
      consentUpdatedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (reminderTimes) payload.reminderTimes = reminderTimes;
    if (typeof body.timezone === 'string' && body.timezone) {
      payload.timezone = body.timezone;
    }
    if (typeof body.workoutReminders === 'boolean') {
      payload.workoutReminders = body.workoutReminders;
    }
    if (typeof body.mealReminders === 'boolean') {
      payload.mealReminders = body.mealReminders;
    }
    if (typeof body.waterReminders === 'boolean') {
      payload.waterReminders = body.waterReminders;
    }

    await userRef.set(payload, { merge: true });

    return {
      statusCode: 200,
      headers: CORS_HEADERS,
      body: JSON.stringify({ ok: true, preferences: payload }),
    };
  }

  return {
    statusCode: 405,
    headers: CORS_HEADERS,
    body: JSON.stringify({ error: `Method ${event.httpMethod} not allowed.` }),
  };
};
