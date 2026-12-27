import { useEffect, useMemo, useState } from 'react';
import { DailyScheduleItem } from '../types';
import { getCurrentISTDate } from './dateUtils';

export type ScheduleItemState = 'completed' | 'missed' | 'due_now' | 'upcoming';

export interface ScheduleItemStatus {
  state: ScheduleItemState;
  minutesOverdue: number;
  scheduledMinutes: number;
}

export interface TimetableAdherenceReport {
  dateRelation: 'past' | 'today' | 'future';
  nowMinutes: number;
  statusById: Record<string, ScheduleItemStatus>;
  missedItems: Array<DailyScheduleItem & { minutesOverdue: number }>;
  dueNowItems: DailyScheduleItem[];
  upcomingItems: DailyScheduleItem[];
  totalCount: number;
  completedCount: number;
  dueSoFarCount: number;
  completedDueCount: number;
  overallPercent: number;
  dueSoFarPercent: number;
  adherenceStatus: 'completed_all' | 'on_track' | 'slightly_behind' | 'off_track' | 'upcoming';
}

/**
 * Parses both 12-hour ("06:30 AM", "07:15 PM") and 24-hour ("17:30", "08:00")
 * timetable time strings into minutes since midnight (0..1439).
 */
export function parseScheduleTimeToMinutes(timeStr: string): number {
  if (!timeStr) return 0;
  const cleaned = timeStr.trim().toUpperCase();
  const match12 = cleaned.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
  if (match12) {
    let hour = Number(match12[1]);
    const minute = Number(match12[2]);
    const period = match12[3];
    if (period === 'PM' && hour !== 12) hour += 12;
    if (period === 'AM' && hour === 12) hour = 0;
    return hour * 60 + minute;
  }

  const match24 = cleaned.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    return Number(match24[1]) * 60 + Number(match24[2]);
  }

  return 0;
}

/**
 * Returns the current IST (Asia/Kolkata) clock time as minutes since midnight.
 */
export function getCurrentISTMinutes(now = new Date()): number {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = formatter.formatToParts(now);
  const hourPart = parts.find((p) => p.type === 'hour')?.value || '0';
  const minPart = parts.find((p) => p.type === 'minute')?.value || '0';
  const hour = Number(hourPart === '24' ? '0' : hourPart);
  const minute = Number(minPart);
  return hour * 60 + minute;
}

/**
 * Formats overdue duration nicely (e.g. "45m overdue", "2h 15m overdue", or "Missed").
 */
export function formatOverdueLabel(minutesOverdue: number, isPastDate = false): string {
  if (isPastDate) return 'Missed';
  if (minutesOverdue <= 0) return 'Overdue';
  const hours = Math.floor(minutesOverdue / 60);
  const mins = minutesOverdue % 60;
  if (hours > 0 && mins > 0) return `${hours}h ${mins}m overdue`;
  if (hours > 0) return `${hours}h overdue`;
  return `${mins}m overdue`;
}

/**
 * Analyzes whether the user is following their daily timetable or missing items.
 */
export function analyzeTimetableAdherence(
  items: DailyScheduleItem[],
  selectedDate: string,
  now = new Date()
): TimetableAdherenceReport {
  const todayIST = getCurrentISTDate();
  const dateRelation: 'past' | 'today' | 'future' =
    selectedDate < todayIST ? 'past' : selectedDate > todayIST ? 'future' : 'today';
  const nowMinutes = getCurrentISTMinutes(now);

  const statusById: Record<string, ScheduleItemStatus> = {};
  const missedItems: Array<DailyScheduleItem & { minutesOverdue: number }> = [];
  const dueNowItems: DailyScheduleItem[] = [];
  const upcomingItems: DailyScheduleItem[] = [];

  let completedCount = 0;
  let dueSoFarCount = 0;
  let completedDueCount = 0;

  for (const item of items) {
    const scheduledMinutes = parseScheduleTimeToMinutes(item.time);
    // Allow at least 20 minutes grace period (or item duration if longer) before flagging as missed
    const graceWindow = Math.max(20, item.durationMin || 20);

    if (item.completed) {
      completedCount++;
      statusById[item.id] = { state: 'completed', minutesOverdue: 0, scheduledMinutes };
      if (dateRelation === 'past' || (dateRelation === 'today' && nowMinutes >= scheduledMinutes)) {
        dueSoFarCount++;
        completedDueCount++;
      }
      continue;
    }

    if (dateRelation === 'past') {
      dueSoFarCount++;
      statusById[item.id] = { state: 'missed', minutesOverdue: 0, scheduledMinutes };
      missedItems.push({ ...item, minutesOverdue: 0 });
    } else if (dateRelation === 'future') {
      statusById[item.id] = { state: 'upcoming', minutesOverdue: 0, scheduledMinutes };
      upcomingItems.push(item);
    } else {
      // Today
      if (nowMinutes > scheduledMinutes + graceWindow) {
        dueSoFarCount++;
        const minutesOverdue = nowMinutes - scheduledMinutes;
        statusById[item.id] = { state: 'missed', minutesOverdue, scheduledMinutes };
        missedItems.push({ ...item, minutesOverdue });
      } else if (nowMinutes >= scheduledMinutes - 15 && nowMinutes <= scheduledMinutes + graceWindow) {
        statusById[item.id] = { state: 'due_now', minutesOverdue: 0, scheduledMinutes };
        dueNowItems.push(item);
      } else {
        statusById[item.id] = { state: 'upcoming', minutesOverdue: 0, scheduledMinutes };
        upcomingItems.push(item);
      }
    }
  }

  missedItems.sort(
    (a, b) => parseScheduleTimeToMinutes(a.time) - parseScheduleTimeToMinutes(b.time)
  );

  const totalCount = items.length;
  const overallPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const dueSoFarPercent =
    dueSoFarCount > 0 ? Math.round((completedDueCount / dueSoFarCount) * 100) : 100;

  let adherenceStatus: TimetableAdherenceReport['adherenceStatus'];
  if (totalCount > 0 && completedCount === totalCount) {
    adherenceStatus = 'completed_all';
  } else if (dateRelation === 'future' || (dueSoFarCount === 0 && missedItems.length === 0)) {
    adherenceStatus = 'upcoming';
  } else if (missedItems.length === 0) {
    adherenceStatus = 'on_track';
  } else if (missedItems.length === 1) {
    adherenceStatus = 'slightly_behind';
  } else {
    adherenceStatus = 'off_track';
  }

  return {
    dateRelation,
    nowMinutes,
    statusById,
    missedItems,
    dueNowItems,
    upcomingItems,
    totalCount,
    completedCount,
    dueSoFarCount,
    completedDueCount,
    overallPercent,
    dueSoFarPercent,
    adherenceStatus,
  };
}

/**
 * React hook that recomputes timetable adherence live and refreshes every 60 seconds
 * so tasks automatically move from Upcoming → Due Now → Missed as the day progresses.
 */
export function useTimetableAdherence(
  items: DailyScheduleItem[],
  selectedDate: string
): TimetableAdherenceReport {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 60_000);
    return () => window.clearInterval(id);
  }, []);

  return useMemo(
    () => analyzeTimetableAdherence(items, selectedDate, new Date()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, selectedDate, tick]
  );
}
