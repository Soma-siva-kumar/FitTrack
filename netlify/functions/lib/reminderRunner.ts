import { getFirebaseAdmin } from './firebaseAdmin';

interface SweepSummary {
  checked: number;
  sent: number;
  skipped: number;
  cleanedTokens: number;
  errors: string[];
}

function getLocalDateAndMinutes(now: Date, timeZone: string): { dateKey: string; totalMinutes: number } {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(now);
  const map: Record<string, string> = {};
  for (const part of parts) {
    map[part.type] = part.value;
  }

  const hour = Number(map.hour === '24' ? '0' : map.hour);
  const minute = Number(map.minute);
  return {
    dateKey: `${map.year}-${map.month}-${map.day}`,
    totalMinutes: hour * 60 + minute,
  };
}

function pickReminderMessage(
  hour: number,
  workoutReminders: boolean,
  mealReminders: boolean,
  waterReminders: boolean
): { title: string; body: string; url: string; category: string } {
  if (hour < 11 && workoutReminders) {
    return {
      title: 'Morning Workout Check-in',
      body: 'Ready for today’s FitTrack session? Warm up and log your sets!',
      url: '/workouts',
      category: 'workout',
    };
  }
  if (hour >= 11 && hour < 16 && mealReminders) {
    return {
      title: 'Nutrition & Protein Reminder',
      body: 'Have you logged lunch yet? Keep pushing toward your daily protein goal.',
      url: '/food',
      category: 'meal',
    };
  }
  if (hour >= 16 && workoutReminders) {
    return {
      title: 'Evening Fitness Check-in',
      body: 'Finish strong — log your evening workout, meals, and water intake.',
      url: '/checkin',
      category: 'workout',
    };
  }
  if (waterReminders) {
    return {
      title: 'Hydration Reminder',
      body: 'Grab a glass of water and update your daily water tracker.',
      url: '/checkin',
      category: 'hydration',
    };
  }
  return {
    title: 'FitTrack Daily Reminder',
    body: 'Time to update today’s workout, food, and progress log!',
    url: '/',
    category: 'general',
  };
}

/**
 * Queries all Firestore users with notificationsEnabled === true, checks whether
 * any configured reminderTime matches the current 15-minute window in their timezone,
 * sends FCM push notifications, and deduplicates via lastSentSlot.
 */
export async function runScheduledReminderSweep(now = new Date()): Promise<SweepSummary> {
  const admin = getFirebaseAdmin();
  if (!admin) {
    throw new Error(
      'Firebase Admin is not configured. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY.'
    );
  }

  const snapshot = await admin.db
    .collection('users')
    .where('notificationsEnabled', '==', true)
    .get();

  const summary: SweepSummary = {
    checked: snapshot.size,
    sent: 0,
    skipped: 0,
    cleanedTokens: 0,
    errors: [],
  };

  for (const docSnap of snapshot.docs) {
    const data = docSnap.data();
    const fcmToken = typeof data.fcmToken === 'string' ? data.fcmToken.trim() : '';
    if (!fcmToken) {
      summary.skipped++;
      continue;
    }

    const timeZone =
      typeof data.timezone === 'string' && data.timezone ? data.timezone : 'Asia/Kolkata';
    const reminderTimes: string[] = Array.isArray(data.reminderTimes)
      ? data.reminderTimes.filter((t): t is string => typeof t === 'string' && /^\d{2}:\d{2}$/.test(t))
      : [];

    if (reminderTimes.length === 0) {
      summary.skipped++;
      continue;
    }

    let localInfo: { dateKey: string; totalMinutes: number };
    try {
      localInfo = getLocalDateAndMinutes(now, timeZone);
    } catch {
      localInfo = getLocalDateAndMinutes(now, 'Asia/Kolkata');
    }

    const matchingTime = reminderTimes.find((timeStr) => {
      const [h, m] = timeStr.split(':').map(Number);
      const targetMinutes = h * 60 + m;
      const diff = Math.abs(localInfo.totalMinutes - targetMinutes);
      return diff < 15;
    });

    if (!matchingTime) {
      summary.skipped++;
      continue;
    }

    const slotKey = `${localInfo.dateKey}T${matchingTime}`;
    if (data.lastSentSlot === slotKey) {
      summary.skipped++;
      continue;
    }

    const hour = Number(matchingTime.split(':')[0]);
    const msg = pickReminderMessage(
      hour,
      data.workoutReminders !== false,
      data.mealReminders !== false,
      data.waterReminders !== false
    );

    try {
      await admin.messaging.send({
        token: fcmToken,
        notification: {
          title: msg.title,
          body: msg.body,
        },
        data: {
          title: msg.title,
          body: msg.body,
          url: msg.url,
          category: msg.category,
          scheduledTime: matchingTime,
          tag: `fittrack-${slotKey}`,
        },
        webpush: {
          fcmOptions: {
            link: msg.url,
          },
        },
      });

      await docSnap.ref.set(
        {
          lastSentSlot: slotKey,
          lastNotifiedAt: now.toISOString(),
        },
        { merge: true }
      );
      summary.sent++;
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: string }).code || '')
          : '';
      const message = err instanceof Error ? err.message : String(err);

      // Clean up invalid or expired browser push tokens automatically
      if (
        code === 'messaging/registration-token-not-registered' ||
        code === 'messaging/invalid-registration-token'
      ) {
        await docSnap.ref.set(
          {
            fcmToken: null,
            notificationsEnabled: false,
            updatedAt: now.toISOString(),
          },
          { merge: true }
        );
        summary.cleanedTokens++;
      } else {
        summary.errors.push(`${docSnap.id}: ${message}`);
      }
    }
  }

  return summary;
}
