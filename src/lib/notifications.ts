import type { AppNotification, LifeMode, NotificationSettings } from '@/types';

const SETTINGS_KEY = 'fitadapt:notification-settings';
const NOTIFS_KEY = 'fitadapt:notifications';

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  enabled: false,
  dailyReminder: true,
  minutesBeforeWorkout: 15,
  browserNotifications: false,
};

export function loadNotificationSettings(): NotificationSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw
      ? { ...DEFAULT_NOTIFICATION_SETTINGS, ...JSON.parse(raw) }
      : DEFAULT_NOTIFICATION_SETTINGS;
  } catch {
    return DEFAULT_NOTIFICATION_SETTINGS;
  }
}

export function saveNotificationSettings(settings: NotificationSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function loadNotifications(): AppNotification[] {
  try {
    const raw = localStorage.getItem(NOTIFS_KEY);
    return raw ? (JSON.parse(raw) as AppNotification[]) : [];
  } catch {
    return [];
  }
}

export function saveNotifications(list: AppNotification[]): void {
  localStorage.setItem(NOTIFS_KEY, JSON.stringify(list.slice(0, 30)));
}

export function buildLifeModeReminderText(
  workoutTitle: string,
  time: string,
  lifeMode: LifeMode
): string {
  switch (lifeMode) {
    case 'exam':
      return `Take 15 minutes for yourself. Your exam-friendly session (${workoutTitle}) is ready at ${time}.`;
    case 'interview':
      return `Quick confidence & mobility reset (${workoutTitle}) scheduled for ${time}.`;
    case 'travel':
      return `No-equipment travel session (${workoutTitle}) ready at ${time}.`;
    case 'recovery':
      return `Gentle recovery session (${workoutTitle}) scheduled for ${time}.`;
    case 'busy':
      return `Short, focused session (${workoutTitle}) fits your busy day at ${time}.`;
    default:
      return `Your ${time} workout (${workoutTitle}) is ready!`;
  }
}

export async function requestBrowserNotificationPermission(): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  const result = await Notification.requestPermission();
  return result === 'granted';
}

export function sendBrowserNotification(title: string, body: string): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;
  try {
    new Notification(title, { body });
  } catch {
    // Ignore environments where Notification constructor is restricted
  }
}
