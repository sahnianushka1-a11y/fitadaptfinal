import { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  Plus,
  Trash2,
  AlertTriangle,
  Clock,
  Dumbbell,
  Bell,
  BellOff,
  Check,
  X,
  Sparkles,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Card, SectionHeader } from '@/components/ui';
import {
  findConflictForWorkout,
  isEventActiveOnDate,
  suggestAlternativeSlots,
} from '@/lib/lifeSync';
import { requestBrowserNotificationPermission } from '@/lib/notifications';
import { todayISO } from '@/lib/storage';
import type {
  CalendarEventCategory,
  GeneratedWorkout,
  LifeMode,
  Tab,
} from '@/types';

const CATEGORIES: { value: CalendarEventCategory; label: string }[] = [
  { value: 'exam', label: 'Exam' },
  { value: 'assignment', label: 'Assignment' },
  { value: 'deadline', label: 'Deadline' },
  { value: 'interview', label: 'Interview' },
  { value: 'work', label: 'Work' },
  { value: 'travel', label: 'Travel' },
  { value: 'personal', label: 'Personal' },
  { value: 'custom', label: 'Custom' },
];

const LIFE_MODES: { value: LifeMode | 'auto'; label: string }[] = [
  { value: 'auto', label: 'Auto-Detect' },
  { value: 'normal', label: 'Normal' },
  { value: 'exam', label: 'Exam Mode' },
  { value: 'interview', label: 'Interview Mode' },
  { value: 'travel', label: 'Travel Mode' },
  { value: 'busy', label: 'Busy Day' },
  { value: 'recovery', label: 'Recovery Mode' },
];

export function LifeSyncCalendar({
  onNavigate,
  onStartWorkout,
}: {
  onNavigate: (t: Tab) => void;
  onStartWorkout: (w: GeneratedWorkout) => void;
}) {
  const {
    calendarEvents,
    addCalendarEvent,
    deleteCalendarEvent,
    scheduledWorkouts,
    scheduleWorkout,
    rescheduleScheduledWorkout,
    skipScheduledWorkout,
    schedulerPrefs,
    setSchedulerPrefs,
    lifeModeOverride,
    setLifeModeOverride,
    activeLifeMode,
    notificationSettings,
    setNotificationSettings,
    onboarding,
  } = useApp();

  const [view, setView] = useState<'month' | 'week' | 'day'>('week');
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [showAddEvent, setShowAddEvent] = useState(false);

  // New event form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CalendarEventCategory>('exam');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('high');
  const [startDate, setStartDate] = useState(todayISO());
  const [endDate, setEndDate] = useState(todayISO());
  const [startTime, setStartTime] = useState('14:00');
  const [endTime, setEndTime] = useState('17:00');
  const [availability, setAvailability] = useState<'busy' | 'flexible'>('busy');
  const [notes, setNotes] = useState('');

  const visibleDates = useMemo(() => {
    const base = new Date(selectedDate + 'T00:00:00');
    if (view === 'day') return [selectedDate];
    if (view === 'week') {
      const start = new Date(base);
      start.setDate(base.getDate() - base.getDay());
      return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        return d.toISOString().slice(0, 10);
      });
    }
    // Month grid (28-31 days)
    const year = base.getFullYear();
    const month = base.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    return Array.from({ length: daysInMonth }, (_, i) => {
      const d = new Date(year, month, i + 1);
      return d.toISOString().slice(0, 10);
    });
  }, [selectedDate, view]);

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addCalendarEvent({
      title: title.trim(),
      category,
      priority,
      startDate,
      endDate: endDate >= startDate ? endDate : startDate,
      startTime,
      endTime,
      availability,
      recurring: 'none',
      notes: notes.trim() || undefined,
    });
    setTitle('');
    setNotes('');
    setShowAddEvent(false);
  };

  const handleQuickScheduleToday = () => {
    scheduleWorkout({
      date: selectedDate,
      time: schedulerPrefs.preferredTime,
      durationMinutes: onboarding?.workoutDuration ?? 20,
      workoutTitle: `${activeLifeMode.mode.toUpperCase()} Adaptive Session`,
      intensity: activeLifeMode.mode === 'exam' || activeLifeMode.mode === 'recovery' ? 'Low' : 'Moderate',
      status: 'scheduled',
      lifeMode: activeLifeMode.mode,
    });
  };

  const toggleNotifications = async () => {
    const nextEnabled = !notificationSettings.enabled;
    let browserAllowed = notificationSettings.browserNotifications;
    if (nextEnabled) {
      browserAllowed = await requestBrowserNotificationPermission();
    }
    setNotificationSettings({
      ...notificationSettings,
      enabled: nextEnabled,
      browserNotifications: browserAllowed,
    });
  };

  const dayEvents = calendarEvents.filter((ev) => isEventActiveOnDate(ev, selectedDate));
  const dayWorkouts = scheduledWorkouts.filter((w) => w.date === selectedDate);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">LifeSync Calendar</h1>
          <p className="mt-1 text-sm text-white/50">
            Life-aware scheduling, automatic Life Modes, and conflict-free workouts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleNotifications}
            className="btn-ghost py-2 text-xs"
          >
            {notificationSettings.enabled ? (
              <>
                <Bell className="h-4 w-4 text-lime-300" />
                Reminders On
              </>
            ) : (
              <>
                <BellOff className="h-4 w-4 text-white/40" />
                Reminders Off
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowAddEvent((s) => !s)}
            className="btn-primary py-2 text-xs"
          >
            <Plus className="h-4 w-4" />
            Add Life Event
          </button>
        </div>
      </div>

      {/* Active Life Mode Banner */}
      <Card className="border-lime-400/20 bg-lime-400/5 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lime-400/15 text-lime-300">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-lime-300">
                Active Life Mode: {activeLifeMode.mode}
                {activeLifeMode.isOverride ? ' (Manual Override)' : ' (Auto)'}
              </p>
              <p className="text-xs text-white/65">{activeLifeMode.reason}</p>
            </div>
          </div>

          <select
            value={lifeModeOverride ?? 'auto'}
            onChange={(e) =>
              setLifeModeOverride(e.target.value === 'auto' ? null : (e.target.value as LifeMode))
            }
            className="rounded-xl border border-white/10 bg-ink-900 px-3 py-1.5 text-xs text-white outline-none"
          >
            {LIFE_MODES.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {/* Add Event Form */}
      {showAddEvent && (
        <Card className="p-5">
          <form onSubmit={handleAddEvent} className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-white">
                Add Calendar Event
              </h3>
              <button
                type="button"
                onClick={() => setShowAddEvent(false)}
                className="text-white/40 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                placeholder="Event title (e.g. Preliminary Exams)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="rounded-xl border border-white/10 bg-ink-900 px-3 py-2 text-sm text-white outline-none focus:border-lime-400/50"
              />

              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CalendarEventCategory)}
                className="rounded-xl border border-white/10 bg-ink-900 px-3 py-2 text-sm text-white outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-2">
                <span className="text-xs text-white/50">From</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="flex-1 rounded-xl border border-white/10 bg-ink-900 px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-white/50">To</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="flex-1 rounded-xl border border-white/10 bg-ink-900 px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-white/50">Start</span>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="flex-1 rounded-xl border border-white/10 bg-ink-900 px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-white/50">End</span>
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="flex-1 rounded-xl border border-white/10 bg-ink-900 px-3 py-2 text-xs text-white"
                />
              </div>

              <select
                value={availability}
                onChange={(e) => setAvailability(e.target.value as 'busy' | 'flexible')}
                className="rounded-xl border border-white/10 bg-ink-900 px-3 py-2 text-xs text-white"
              >
                <option value="busy">Busy (blocks workouts)</option>
                <option value="flexible">Flexible</option>
              </select>

              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as 'low' | 'medium' | 'high')}
                className="rounded-xl border border-white/10 bg-ink-900 px-3 py-2 text-xs text-white"
              >
                <option value="high">High Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="low">Low Priority</option>
              </select>
            </div>

            <input
              type="text"
              placeholder="Optional notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-ink-900 px-3 py-2 text-xs text-white outline-none"
            />

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowAddEvent(false)} className="btn-ghost py-2 text-xs">
                Cancel
              </button>
              <button type="submit" className="btn-primary py-2 text-xs">
                Save Event
              </button>
            </div>
          </form>
        </Card>
      )}

      {/* View switcher + Date picker */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-xl border border-white/10 bg-white/5 p-1">
          {(['day', 'week', 'month'] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition ${
                view === v ? 'bg-lime-400 text-ink-950' : 'text-white/60 hover:text-white'
              }`}
            >
              {v}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="rounded-xl border border-white/10 bg-ink-900 px-3 py-1.5 text-xs text-white"
          />
          <button
            type="button"
            onClick={handleQuickScheduleToday}
            className="btn-ghost py-1.5 text-xs"
          >
            <Dumbbell className="h-3.5 w-3.5 text-lime-300" />
            Schedule Workout
          </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div
        className={`grid gap-2 ${
          view === 'day' ? 'grid-cols-1' : 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-7'
        }`}
      >
        {visibleDates.map((d) => {
          const evs = calendarEvents.filter((ev) => isEventActiveOnDate(ev, d));
          const wos = scheduledWorkouts.filter((w) => w.date === d);
          const isSelected = d === selectedDate;

          return (
            <button
              key={d}
              type="button"
              onClick={() => setSelectedDate(d)}
              className={`flex min-h-[96px] flex-col items-start rounded-2xl border p-3 text-left transition ${
                isSelected
                  ? 'border-lime-400/50 bg-lime-400/10'
                  : 'border-white/5 bg-white/[0.02] hover:bg-white/[0.04]'
              }`}
            >
              <span className="text-xs font-semibold text-white/80">{d.slice(5)}</span>
              <div className="mt-2 flex w-full flex-col gap-1">
                {evs.slice(0, 2).map((ev) => (
                  <span
                    key={ev.id}
                    className="truncate rounded bg-violet-500/20 px-1.5 py-0.5 text-[10px] text-violet-200"
                  >
                    {ev.title}
                  </span>
                ))}
                {wos.map((w) => (
                  <span
                    key={w.id}
                    className="truncate rounded bg-lime-400/20 px-1.5 py-0.5 text-[10px] text-lime-200"
                  >
                    {w.time} · {w.workoutTitle}
                  </span>
                ))}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Day Agenda & Conflict Resolution */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <SectionHeader title={`Agenda · ${selectedDate}`} subtitle="Life events & availability" />
          {dayEvents.length === 0 ? (
            <p className="text-xs text-white/40">No life events on this date.</p>
          ) : (
            <div className="space-y-2">
              {dayEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] p-3"
                >
                  <div>
                    <p className="text-sm font-medium text-white">{ev.title}</p>
                    <p className="text-xs text-white/50">
                      {ev.category} · {ev.startTime}–{ev.endTime} · {ev.availability}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteCalendarEvent(ev.id)}
                    className="rounded-lg p-1.5 text-white/40 hover:bg-rose-500/10 hover:text-rose-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <SectionHeader title="Scheduled Workouts" subtitle={`Preferred time: ${schedulerPrefs.preferredTime}`} />
          {dayWorkouts.length === 0 ? (
            <p className="text-xs text-white/40">No workout scheduled for {selectedDate}.</p>
          ) : (
            <div className="space-y-3">
              {dayWorkouts.map((w) => {
                const conflict = findConflictForWorkout(w, calendarEvents);
                const suggestions = conflict
                  ? suggestAlternativeSlots(w.date, w.durationMinutes, calendarEvents, schedulerPrefs)
                  : [];

                return (
                  <div
                    key={w.id}
                    className="space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-3"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-semibold text-white">{w.workoutTitle}</p>
                        <p className="text-xs text-white/50">
                          <Clock className="mr-1 inline h-3 w-3" />
                          {w.time} · {w.durationMinutes} min · Status: {w.status}
                        </p>
                      </div>
                      <div className="flex gap-1.5">
                        {w.workout && (
                          <button
                            type="button"
                            onClick={() => {
                              onStartWorkout(w.workout!);
                              onNavigate('workouts');
                            }}
                            className="rounded-lg bg-lime-400 px-2.5 py-1 text-xs font-semibold text-ink-950"
                          >
                            Start
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => skipScheduledWorkout(w.id)}
                          className="rounded-lg border border-white/10 px-2.5 py-1 text-xs text-white/60 hover:text-white"
                        >
                          Skip
                        </button>
                      </div>
                    </div>

                    {conflict && (
                      <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-200">
                        <p className="flex items-center gap-1.5 font-medium">
                          <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                          Conflict with &ldquo;{conflict.title}&rdquo; ({conflict.startTime}–{conflict.endTime})
                        </p>
                        {suggestions.length > 0 ? (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            <span className="text-[11px] text-white/60">Suggested slots:</span>
                            {suggestions.map((slot) => (
                              <button
                                key={slot}
                                type="button"
                                onClick={() =>
                                  rescheduleScheduledWorkout(
                                    w.id,
                                    w.date,
                                    slot,
                                    `Moved due to conflict with ${conflict.title}`
                                  )
                                }
                                className="rounded-md bg-lime-400/20 px-2 py-0.5 text-[11px] font-medium text-lime-200 hover:bg-lime-400/30"
                              >
                                <Check className="mr-0.5 inline h-3 w-3" />
                                Move to {slot}
                              </button>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-1 text-[11px] text-white/60">
                            No free slot found in your preferred window today.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Scheduler Preferences */}
      <Card className="p-5">
        <SectionHeader title="Scheduler Preferences" subtitle={`Timezone: ${schedulerPrefs.timezone}`} />
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-xs text-white/60">
            Preferred Time
            <input
              type="time"
              value={schedulerPrefs.preferredTime}
              onChange={(e) =>
                setSchedulerPrefs({ ...schedulerPrefs, preferredTime: e.target.value })
              }
              className="mt-1 block w-full rounded-xl border border-white/10 bg-ink-900 px-3 py-2 text-xs text-white"
            />
          </label>
          <label className="text-xs text-white/60">
            Window Start
            <input
              type="time"
              value={schedulerPrefs.windowStart}
              onChange={(e) =>
                setSchedulerPrefs({ ...schedulerPrefs, windowStart: e.target.value })
              }
              className="mt-1 block w-full rounded-xl border border-white/10 bg-ink-900 px-3 py-2 text-xs text-white"
            />
          </label>
          <label className="text-xs text-white/60">
            Window End
            <input
              type="time"
              value={schedulerPrefs.windowEnd}
              onChange={(e) =>
                setSchedulerPrefs({ ...schedulerPrefs, windowEnd: e.target.value })
              }
              className="mt-1 block w-full rounded-xl border border-white/10 bg-ink-900 px-3 py-2 text-xs text-white"
            />
          </label>
        </div>
      </Card>
    </div>
  );
}
