import { schedule } from '@netlify/functions';
import { runScheduledReminderSweep } from './lib/reminderRunner';

/**
 * Netlify Scheduled Function running every 15 minutes in production.
 * Checks Firestore for users who switched notifications ON and whose reminder
 * time matches the current 15-minute window in their timezone.
 */
export const handler = schedule('*/15 * * * *', async () => {
  try {
    const summary = await runScheduledReminderSweep();
    console.log('Scheduled reminder sweep completed:', JSON.stringify(summary));
    return { statusCode: 200 };
  } catch (err) {
    console.error('Scheduled reminder sweep failed:', err);
    return { statusCode: 500 };
  }
});
