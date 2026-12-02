import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type {
  UserProfile,
  OnboardingData,
  Progress,
  CompletedWorkout,
  CalendarEvent,
  ScheduledWorkout,
  SchedulerPreferences,
  LifeMode,
  NotificationSettings,
  AppNotification,
  CoachLanguage,
} from '@/types';
import {
  loadProfile,
  saveProfile,
  loadOnboarding,
  saveOnboarding,
  loadProgress,
  saveProgress,
  defaultProgress,
  todayISO,
  daysBetween,
} from '@/lib/storage';
import {
  loadCalendarEvents,
  saveCalendarEvents,
  loadScheduledWorkouts,
  saveScheduledWorkouts,
  loadSchedulerPrefs,
  saveSchedulerPrefs,
  loadLifeModeOverride,
  saveLifeModeOverride,
  detectLifeMode,
  applyReschedule,
} from '@/lib/lifeSync';
import {
  loadNotificationSettings,
  saveNotificationSettings,
  loadNotifications,
  saveNotifications,
  buildLifeModeReminderText,
} from '@/lib/notifications';

interface AppContextValue {
  profile: UserProfile | null;
  onboarding: OnboardingData | null;
  progress: Progress;
  isOnboarded: boolean;
  setProfile: (p: UserProfile) => void;
  setOnboarding: (o: OnboardingData) => void;
  recordWorkout: (workout: Omit<CompletedWorkout, 'id' | 'xpEarned'>) => number;
  recordRestDay: () => void;
  recordCheckIn: () => void;
  resetProgress: () => void;
  logout: () => void;
  calendarEvents: CalendarEvent[];
  addCalendarEvent: (ev: Omit<CalendarEvent, 'id'>) => void;
  updateCalendarEvent: (id: string, patch: Partial<Omit<CalendarEvent, 'id'>>) => void;
  deleteCalendarEvent: (id: string) => void;
  scheduledWorkouts: ScheduledWorkout[];
  scheduleWorkout: (w: Omit<ScheduledWorkout, 'id' | 'rescheduleHistory'>) => void;
  rescheduleScheduledWorkout: (id: string, toDate: string, toTime: string, reason: string) => void;
  skipScheduledWorkout: (id: string) => void;
  schedulerPrefs: SchedulerPreferences;
  setSchedulerPrefs: (p: SchedulerPreferences) => void;
  lifeModeOverride: LifeMode | null;
  setLifeModeOverride: (m: LifeMode | null) => void;
  activeLifeMode: { mode: LifeMode; reason: string; isOverride: boolean };
  notificationSettings: NotificationSettings;
  setNotificationSettings: (s: NotificationSettings) => void;
  notifications: AppNotification[];
  dismissNotification: (id: string) => void;
  coachLanguage: CoachLanguage;
  setCoachLanguage: (lang: CoachLanguage) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const XP_PER_WORKOUT = 50;
const XP_PER_CHECKIN = 10;

function recomputeStreak(progress: Progress): Progress {
  const today = todayISO();
  if (!progress.lastWorkoutDate && !progress.lastRestDayDate) {
    return { ...progress, streak: 0 };
  }
  const lastActive = progress.lastWorkoutDate ?? progress.lastRestDayDate!;
  const gap = daysBetween(lastActive, today);
  if (gap <= 1) return progress;
  return { ...progress, streak: 0 };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [profile, setProfileState] = useState<UserProfile | null>(() => loadProfile());
  const [onboarding, setOnboardingState] = useState<OnboardingData | null>(() => loadOnboarding());
  const [progress, setProgress] = useState<Progress>(() => {
    const p = loadProgress();
    return recomputeStreak(p);
  });
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>(() => loadCalendarEvents());
  const [scheduledWorkouts, setScheduledWorkouts] = useState<ScheduledWorkout[]>(() =>
    loadScheduledWorkouts()
  );
  const [schedulerPrefs, setSchedulerPrefsState] = useState<SchedulerPreferences>(() =>
    loadSchedulerPrefs()
  );
  const [lifeModeOverride, setLifeModeOverrideState] = useState<LifeMode | null>(() =>
    loadLifeModeOverride()
  );
  const [notificationSettings, setNotificationSettingsState] = useState<NotificationSettings>(() =>
    loadNotificationSettings()
  );
  const [notifications, setNotifications] = useState<AppNotification[]>(() => loadNotifications());
  const [coachLanguage, setCoachLanguageState] = useState<CoachLanguage>(() => {
    try {
      const saved = localStorage.getItem('fitadapt:coach-language') as CoachLanguage | null;
      return saved ?? loadOnboarding()?.coachLanguage ?? 'English';
    } catch {
      return 'English';
    }
  });

  useEffect(() => { saveProfile(profile); }, [profile]);
  useEffect(() => { saveOnboarding(onboarding); }, [onboarding]);
  useEffect(() => { saveProgress(progress); }, [progress]);
  useEffect(() => { saveCalendarEvents(calendarEvents); }, [calendarEvents]);
  useEffect(() => { saveScheduledWorkouts(scheduledWorkouts); }, [scheduledWorkouts]);
  useEffect(() => { saveSchedulerPrefs(schedulerPrefs); }, [schedulerPrefs]);
  useEffect(() => { saveLifeModeOverride(lifeModeOverride); }, [lifeModeOverride]);
  useEffect(() => { saveNotificationSettings(notificationSettings); }, [notificationSettings]);
  useEffect(() => { saveNotifications(notifications); }, [notifications]);

  const activeLifeMode = useMemo(
    () => detectLifeMode(todayISO(), calendarEvents, lifeModeOverride),
    [calendarEvents, lifeModeOverride]
  );

  const value = useMemo<AppContextValue>(() => ({
    profile,
    onboarding,
    progress,
    isOnboarded: !!profile && !!onboarding,
    setProfile: (p) => setProfileState(p),
    setOnboarding: (o) => setOnboardingState(o),
    recordWorkout: (workout) => {
      const xp = XP_PER_WORKOUT;
      setProgress((prev) => {
        const today = todayISO();
        const wasYesterday = prev.lastWorkoutDate && daysBetween(prev.lastWorkoutDate, today) === 1;
        const newStreak = wasYesterday ? prev.streak + 1 : (prev.lastWorkoutDate === today ? prev.streak : 1);
        const completed: CompletedWorkout = {
          ...workout,
          id: crypto.randomUUID(),
          xpEarned: xp,
        };
        const newProgress: Progress = {
          ...prev,
          xp: prev.xp + xp,
          streak: Math.max(prev.streak, newStreak),
          lastWorkoutDate: today,
          completedWorkouts: [...prev.completedWorkouts, completed],
        };
        return unlockAchievements(newProgress, today, workout.date);
      });
      return xp;
    },
    recordRestDay: () => {
      setProgress((prev) => {
        const today = todayISO();
        if (prev.lastRestDayDate === today) return prev;
        const wasYesterday = prev.lastRestDayDate && daysBetween(prev.lastRestDayDate, today) === 1;
        const newStreak = wasYesterday ? prev.streak + 1 : prev.streak;
        return { ...prev, streak: Math.max(prev.streak, newStreak), lastRestDayDate: today };
      });
    },
    recordCheckIn: () => {
      setProgress((prev) => {
        const today = todayISO();
        if (prev.weeklyCheckIns.includes(today)) return prev;
        return {
          ...prev,
          xp: prev.xp + XP_PER_CHECKIN,
          weeklyCheckIns: [...prev.weeklyCheckIns, today],
        };
      });
    },
    resetProgress: () => setProgress(defaultProgress()),
    logout: () => {
      setProfileState(null);
      setOnboardingState(null);
      setProgress(defaultProgress());
    },
    calendarEvents,
    addCalendarEvent: (ev) => {
      setCalendarEvents((prev) => [...prev, { ...ev, id: crypto.randomUUID() }]);
    },
    updateCalendarEvent: (id, patch) => {
      setCalendarEvents((prev) =>
        prev.map((e) => (e.id === id ? { ...e, ...patch } : e))
      );
    },
    deleteCalendarEvent: (id) => {
      setCalendarEvents((prev) => prev.filter((e) => e.id !== id));
    },
    scheduledWorkouts,
    scheduleWorkout: (w) => {
      const id = crypto.randomUUID();
      setScheduledWorkouts((prev) => [
        ...prev.filter((item) => !(item.date === w.date && item.status === 'scheduled')),
        { ...w, id, rescheduleHistory: [] },
      ]);
      if (notificationSettings.enabled) {
        const body = buildLifeModeReminderText(w.workoutTitle, w.time, activeLifeMode.mode);
        setNotifications((prev) => [
          {
            id: crypto.randomUUID(),
            title: 'Workout Scheduled',
            body,
            createdAt: new Date().toISOString(),
            read: false,
            lifeMode: activeLifeMode.mode,
          },
          ...prev,
        ]);
      }
    },
    rescheduleScheduledWorkout: (id, toDate, toTime, reason) => {
      setScheduledWorkouts((prev) =>
        prev.map((w) => (w.id === id ? applyReschedule(w, toDate, toTime, reason) : w))
      );
      if (notificationSettings.enabled) {
        setNotifications((prev) => [
          {
            id: crypto.randomUUID(),
            title: 'Workout Rescheduled',
            body: `Moved to ${toDate} at ${toTime} (${reason}).`,
            createdAt: new Date().toISOString(),
            read: false,
            lifeMode: activeLifeMode.mode,
          },
          ...prev,
        ]);
      }
    },
    skipScheduledWorkout: (id) => {
      setScheduledWorkouts((prev) =>
        prev.map((w) => (w.id === id ? { ...w, status: 'skipped' } : w))
      );
    },
    schedulerPrefs,
    setSchedulerPrefs: (p) => setSchedulerPrefsState(p),
    lifeModeOverride,
    setLifeModeOverride: (m) => setLifeModeOverrideState(m),
    activeLifeMode,
    notificationSettings,
    setNotificationSettings: (s) => setNotificationSettingsState(s),
    notifications,
    dismissNotification: (id) => {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    },
    coachLanguage,
    setCoachLanguage: (lang) => {
      setCoachLanguageState(lang);
      try {
        localStorage.setItem('fitadapt:coach-language', lang);
      } catch {
        // Ignore storage errors
      }
    },
  }), [
    profile,
    onboarding,
    progress,
    calendarEvents,
    scheduledWorkouts,
    schedulerPrefs,
    lifeModeOverride,
    activeLifeMode,
    notificationSettings,
    notifications,
    coachLanguage,
  ]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}

function unlockAchievements(progress: Progress, today: string, workoutDate: string): Progress {
  const ach = [...progress.achievements];
  const count = progress.completedWorkouts.length;
  const unlock = (id: string) => {
    const idx = ach.findIndex((a) => a.id === id);
    if (idx >= 0 && !ach[idx].unlocked) {
      ach[idx] = { ...ach[idx], unlocked: true, unlockedAt: today };
    }
  };
  if (count >= 1) unlock('first-step');
  if (progress.streak >= 3) unlock('streak-3');
  if (progress.streak >= 7) unlock('streak-7');
  if (count >= 5) unlock('workouts-5');
  if (count >= 15) unlock('workouts-15');
  if (count >= 30) unlock('workouts-30');
  if (progress.xp >= 500) unlock('xp-500');
  const d = new Date(workoutDate + 'T07:00:00');
  const hour = new Date().getHours();
  if (hour < 8) unlock('early-bird');
  return { ...progress, achievements: ach };
}
