import type { Handler, HandlerEvent } from '@netlify/functions';
import { CORS_HEADERS, extractBearerToken, getFirebaseAdmin } from './lib/firebaseAdmin';
import { runScheduledReminderSweep } from './lib/reminderRunner';

export const handler: Handler = async (event: HandlerEvent) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers: CORS_HEADERS, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: CORS_HEADERS,
      body: JSON.stringify({ error: 'Use POST for this endpoint.' }),
    };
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

  const bearerToken = extractBearerToken(
    event.headers.authorization || event.headers.Authorization
  );
  if (!bearerToken) {
    return {
      statusCode: 401,
      headers: CORS_HEADERS,
      body: JSON.stringify({ error: 'Missing Authorization Bearer token.' }),
    };
  }

  // Mode 1: Manual/external cron trigger protected by NOTIFICATION_CRON_SECRET
  const cronSecret = process.env.NOTIFICATION_CRON_SECRET;
  if (cronSecret && bearerToken === cronSecret) {
    try {
      const summary = await runScheduledReminderSweep();
      return {
        statusCode: 200,
        headers: CORS_HEADERS,
        body: JSON.stringify({ ok: true, mode: 'sweep', summary }),
      };
    } catch (err) {
      return {
        statusCode: 500,
        headers: CORS_HEADERS,
        body: JSON.stringify({
          error: err instanceof Error ? err.message : 'Scheduled reminder sweep failed.',
        }),
      };
    }
  }

  // Mode 2: Authenticated user sending a test push notification to their own phone
  let uid: string;
  try {
    const decoded = await admin.auth.verifyIdToken(bearerToken);
    uid = decoded.uid;
  } catch {
    return {
      statusCode: 401,
      headers: CORS_HEADERS,
      body: JSON.stringify({ error: 'Invalid or expired Firebase ID token.' }),
    };
  }

  const userSnap = await admin.db.collection('users').doc(uid).get();
  if (!userSnap.exists) {
    return {
      statusCode: 404,
      headers: CORS_HEADERS,
      body: JSON.stringify({ error: 'User notification preferences not found.' }),
    };
  }

  const data = userSnap.data() || {};
  if (!data.notificationsEnabled) {
    return {
      statusCode: 400,
      headers: CORS_HEADERS,
      body: JSON.stringify({
        error: 'Notifications are switched OFF for this account. Turn them ON first.',
      }),
    };
  }

  const fcmToken = typeof data.fcmToken === 'string' ? data.fcmToken.trim() : '';
  if (!fcmToken) {
    return {
      statusCode: 400,
      headers: CORS_HEADERS,
      body: JSON.stringify({
        error: 'No active FCM device token found. Toggle notifications OFF and back ON to re-register.',
      }),
    };
  }

  let body: { title?: string; body?: string; url?: string } = {};
  try {
    body = event.body ? JSON.parse(event.body) : {};
  } catch {
    body = {};
  }

  const title = body.title || 'FitTrack Test Reminder';
  const messageBody =
    body.body || 'Your mobile push notifications are turned ON and connected!';
  const url = body.url || '/settings';

  try {
    const messageId = await admin.messaging.send({
      token: fcmToken,
      notification: { title, body: messageBody },
      data: { title, body: messageBody, url, tag: 'fittrack-test' },
      webpush: {
        fcmOptions: { link: url },
      },
    });

    return {
      statusCode: 200,
      headers: CORS_HEADERS,
      body: JSON.stringify({ ok: true, mode: 'test', messageId }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: CORS_HEADERS,
      body: JSON.stringify({
        error: err instanceof Error ? err.message : 'Failed to send FCM push notification.',
      }),
    };
  }
};
