import type {
  CalendarEvent,
  LifeMode,
  RescheduleRecord,
  ScheduledWorkout,
  SchedulerPreferences,
} from '@/types';

const EVENTS_KEY = 'fitadapt:calendar-events';
const SCHEDULED_KEY = 'fitadapt:scheduled-workouts';
const PREFS_KEY = 'fitadapt:scheduler-prefs';
const OVERRIDE_KEY = 'fitadapt:life-mode-override';

export const DEFAULT_SCHEDULER_PREFS: SchedulerPreferences = {
  preferredTime: '15:00',
  windowStart: '07:00',
  windowEnd: '21:00',
  preferredDays: [1, 2, 4, 5, 6],
  restDays: [0, 3],
  autoReschedule: false,
  askBeforeReschedule: true,
  maxWorkoutsPerDay: 1,
  timezone: 'Asia/Kolkata',
};

export function loadCalendarEvents(): CalendarEvent[] {
  try {
    const raw = localStorage.getItem(EVENTS_KEY);
    return raw ? (JSON.parse(raw) as CalendarEvent[]) : [];
  } catch {
    return [];
  }
}

export function saveCalendarEvents(events: CalendarEvent[]): void {
  localStorage.setItem(EVENTS_KEY, JSON.stringify(events));
}

export function loadScheduledWorkouts(): ScheduledWorkout[] {
  try {
    const raw = localStorage.getItem(SCHEDULED_KEY);
    return raw ? (JSON.parse(raw) as ScheduledWorkout[]) : [];
  } catch {
    return [];
  }
}

export function saveScheduledWorkouts(items: ScheduledWorkout[]): void {
  localStorage.setItem(SCHEDULED_KEY, JSON.stringify(items));
}

export function loadSchedulerPrefs(): SchedulerPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    return raw ? { ...DEFAULT_SCHEDULER_PREFS, ...JSON.parse(raw) } : DEFAULT_SCHEDULER_PREFS;
  } catch {
    return DEFAULT_SCHEDULER_PREFS;
  }
}

export function saveSchedulerPrefs(prefs: SchedulerPreferences): void {
  localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
}

export function loadLifeModeOverride(): LifeMode | null {
  try {
    const raw = localStorage.getItem(OVERRIDE_KEY);
    return raw ? (raw as LifeMode) : null;
  } catch {
    return null;
  }
}

export function saveLifeModeOverride(mode: LifeMode | null): void {
  if (mode) localStorage.setItem(OVERRIDE_KEY, mode);
  else localStorage.removeItem(OVERRIDE_KEY);
}

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
}

export function fromMinutes(total: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, total));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function isEventActiveOnDate(ev: CalendarEvent, dateISO: string): boolean {
  if (dateISO >= ev.startDate && dateISO <= ev.endDate) return true;
  if (ev.recurring === 'daily' && dateISO >= ev.startDate) return true;
  if (ev.recurring === 'weekly' && dateISO >= ev.startDate) {
    const d1 = new Date(ev.startDate + 'T00:00:00').getDay();
    const d2 = new Date(dateISO + 'T00:00:00').getDay();
    return d1 === d2;
  }
  return false;
}

export function detectLifeMode(
  dateISO: string,
  events: CalendarEvent[],
  overrideMode: LifeMode | null,
  energy?: string,
  soreness?: string
): { mode: LifeMode; reason: string; isOverride: boolean } {
  if (overrideMode) {
    return { mode: overrideMode, reason: 'Manually selected by you', isOverride: true };
  }

  const active = events.filter((e) => isEventActiveOnDate(e, dateISO));

  const examEvent = active.find(
    (e) => e.category === 'exam' || e.category === 'assignment' || e.category === 'deadline'
  );
  if (examEvent) {
    return {
      mode: 'exam',
      reason: `Active event: ${examEvent.title} (${examEvent.startDate} to ${examEvent.endDate})`,
      isOverride: false,
    };
  }

  const interviewEvent = active.find((e) => e.category === 'interview');
  if (interviewEvent) {
    return {
      mode: 'interview',
      reason: `Interview scheduled: ${interviewEvent.title}`,
      isOverride: false,
    };
  }

  const travelEvent = active.find((e) => e.category === 'travel');
  if (travelEvent) {
    return {
      mode: 'travel',
      reason: `Travel mode active: ${travelEvent.title}`,
      isOverride: false,
    };
  }

  if (soreness === 'heavy' || energy === 'low') {
    return {
      mode: 'recovery',
      reason: soreness === 'heavy' ? 'High muscle soreness reported' : 'Low energy reported',
      isOverride: false,
    };
  }

  const busyMinutes = active
    .filter((e) => e.availability === 'busy')
    .reduce((sum, e) => sum + Math.max(0, toMinutes(e.endTime) - toMinutes(e.startTime)), 0);

  if (busyMinutes >= 240) {
    return {
      mode: 'busy',
      reason: `${Math.round(busyMinutes / 60)}h of busy commitments today`,
      isOverride: false,
    };
  }

  return { mode: 'normal', reason: 'Standard training schedule', isOverride: false };
}

export function findConflictForWorkout(
  workout: ScheduledWorkout,
  events: CalendarEvent[]
): CalendarEvent | null {
  if (workout.status === 'completed' || workout.status === 'skipped' || workout.status === 'cancelled') {
    return null;
  }

  const wStart = toMinutes(workout.time);
  const wEnd = wStart + workout.durationMinutes;

  for (const ev of events) {
    if (ev.availability !== 'busy') continue;
    if (!isEventActiveOnDate(ev, workout.date)) continue;

    const eStart = toMinutes(ev.startTime);
    const eEnd = toMinutes(ev.endTime);

    if (wStart < eEnd && wEnd > eStart) {
      return ev;
    }
  }

  return null;
}

export function suggestAlternativeSlots(
  dateISO: string,
  durationMinutes: number,
  events: CalendarEvent[],
  prefs: SchedulerPreferences
): string[] {
  const winStart = toMinutes(prefs.windowStart);
  const winEnd = toMinutes(prefs.windowEnd);
  const busyIntervals = events
    .filter((e) => e.availability === 'busy' && isEventActiveOnDate(e, dateISO))
    .map((e) => ({ start: toMinutes(e.startTime), end: toMinutes(e.endTime) }));

  const candidates: string[] = [];
  for (let t = winStart; t + durationMinutes <= winEnd; t += 30) {
    const tEnd = t + durationMinutes;
    const overlaps = busyIntervals.some((b) => t < b.end && tEnd > b.start);
    if (!overlaps) {
      candidates.push(fromMinutes(t));
    }
  }

  const prefMin = toMinutes(prefs.preferredTime);
  candidates.sort((a, b) => Math.abs(toMinutes(a) - prefMin) - Math.abs(toMinutes(b) - prefMin));
  return candidates.slice(0, 4);
}

export function applyReschedule(
  workout: ScheduledWorkout,
  toDate: string,
  toTime: string,
  reason: string
): ScheduledWorkout {
  const record: RescheduleRecord = {
    fromDate: workout.date,
    fromTime: workout.time,
    toDate,
    toTime,
    reason,
    at: new Date().toISOString(),
  };

  return {
    ...workout,
    date: toDate,
    time: toTime,
    status: 'rescheduled',
    rescheduleHistory: [...(workout.rescheduleHistory ?? []), record],
  };
}
