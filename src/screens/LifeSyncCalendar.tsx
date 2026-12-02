import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Pencil,
  AlertTriangle,
  Check,
  CheckCircle2,
  X,
  Dumbbell,
  Clock,
  Heart,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import {
  findConflictForWorkout,
  isEventActiveOnDate,
  suggestAlternativeSlots,
} from '@/lib/lifeSync';
import {
  ACTIVITY_STYLES,
  CalendarActivityIcon,
  type CalendarActivityType,
} from '@/components/calendar/CalendarActivityIcon';
import type {
  CalendarEvent,
  CalendarEventCategory,
  GeneratedWorkout,
  Tab,
} from '@/types';

const WEEKDAYS = [
  'SUNDAY',
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
];

const DEFAULT_WEEK_PATTERN: { type: CalendarActivityType; title: string }[] = [
  { type: 'rest', title: 'Rest & Recover' },
  { type: 'full-body', title: 'Full Body Workout' },
  { type: 'lower-body', title: 'Lower Body Workout' },
  { type: 'cardio', title: 'Cardio Session' },
  { type: 'upper-body', title: 'Upper Body Workout' },
  { type: 'hiit', title: 'HIIT Session' },
  { type: 'yoga', title: 'Yoga & Mobility' },
];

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

const PRIORITY_RANK: Record<CalendarEvent['priority'], number> = {
  high: 3,
  medium: 2,
  low: 1,
};

function toLocalISO(year: number, monthIdx: number, day: number): string {
  return `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function todayLocalISO(): string {
  const d = new Date();
  return toLocalISO(d.getFullYear(), d.getMonth(), d.getDate());
}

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
    updateCalendarEvent,
    deleteCalendarEvent,
    scheduledWorkouts,
    rescheduleScheduledWorkout,
    schedulerPrefs,
    activeLifeMode,
    progress,
    recordWorkout,
    onboarding,
  } = useApp();

  const today = todayLocalISO();
  const [selectedDate, setSelectedDate] = useState(today);
  const [viewYear, setViewYear] = useState(() => Number(today.slice(0, 4)));
  const [viewMonth, setViewMonth] = useState(() => Number(today.slice(5, 7)) - 1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CalendarEventCategory>('exam');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('high');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('12:00');
  const [notes, setNotes] = useState('');

  const monthLabel = useMemo(() => {
    const d = new Date(viewYear, viewMonth, 1);
    return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }).toUpperCase();
  }, [viewYear, viewMonth]);

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [viewYear, viewMonth]);

  const completedDates = useMemo(
    () => new Set(progress.completedWorkouts.map((w) => w.date)),
    [progress.completedWorkouts]
  );

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedDate(todayLocalISO());
  };

  const openAddForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('exam');
    setPriority('high');
    setStartTime('09:00');
    setEndTime('12:00');
    setNotes('');
    setFormOpen(true);
  };

  const openEditForm = (ev: CalendarEvent) => {
    setEditingId(ev.id);
    setTitle(ev.title);
    setCategory(ev.category);
    setPriority(ev.priority);
    setStartTime(ev.startTime);
    setEndTime(ev.endTime);
    setNotes(ev.notes ?? '');
    setFormOpen(true);
  };

  const handleSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const payload = {
      title: title.trim(),
      category,
      priority,
      startDate: selectedDate,
      endDate: selectedDate,
      startTime,
      endTime,
      availability: (category === 'personal' ? 'flexible' : 'busy') as 'busy' | 'flexible',
      recurring: 'none' as const,
      notes: notes.trim() || undefined,
    };

    if (editingId) {
      updateCalendarEvent(editingId, payload);
    } else {
      addCalendarEvent(payload);
    }
    setFormOpen(false);
    setEditingId(null);
  };

  const dayEvents = useMemo(
    () =>
      calendarEvents
        .filter((ev) => isEventActiveOnDate(ev, selectedDate))
        .sort((a, b) => PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority]),
    [calendarEvents, selectedDate]
  );

  const selectedWeekday = new Date(selectedDate + 'T00:00:00').getDay();
  const defaultWorkout = DEFAULT_WEEK_PATTERN[selectedWeekday];
  const scheduledForDay = scheduledWorkouts.find((w) => w.date === selectedDate);
  const conflict = scheduledForDay ? findConflictForWorkout(scheduledForDay, calendarEvents) : null;
  const suggestions =
    scheduledForDay && conflict
      ? suggestAlternativeSlots(
          scheduledForDay.date,
          scheduledForDay.durationMinutes,
          calendarEvents,
          schedulerPrefs
        )
      : [];

  return (
    <div className="-mx-4 -my-6 min-h-screen bg-ink-950 px-4 pb-28 pt-6 text-bone lg:-mx-8 lg:-my-8 lg:rounded-3xl lg:px-8 lg:pb-12">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Kinetic Header */}
        <div className="relative flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-blaze">
              MONTHLY
            </p>
            <div className="flex items-baseline gap-2.5">
              <h1 className="font-display text-4xl font-extrabold tracking-tight text-bone sm:text-5xl">
                WORKOUT
              </h1>
              <span className="font-display text-2xl font-semibold text-blaze sm:text-3xl">
                Calendar
              </span>
            </div>
            <p className="mt-1 text-xs text-cream/60">
              Life Mode: <span className="font-semibold uppercase text-bone">{activeLifeMode.mode}</span> · {activeLifeMode.reason}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-20 w-20 flex-col items-center justify-center rounded-full border border-blaze/40 bg-gradient-to-br from-blaze/20 to-ink-850 p-2 text-center shadow-glow">
              <span className="text-[9px] font-bold uppercase leading-tight tracking-wider text-bone">
                Stronger Every Day
              </span>
              <Heart className="mt-1 h-3.5 w-3.5 text-blaze" fill="#f45b16" />
            </div>
          </div>
        </div>

        {/* Month Controls */}
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm font-bold tracking-[0.18em] text-bone sm:text-base">
            {monthLabel}
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="Previous month"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-ink-850 text-bone hover:border-blaze/50 hover:bg-ink-800"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={goToday}
              className="rounded-lg border border-white/10 bg-ink-850 px-3 py-1.5 text-xs font-semibold text-bone hover:border-blaze/50 hover:bg-ink-800"
            >
              Today
            </button>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="Next month"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-ink-850 text-bone hover:border-blaze/50 hover:bg-ink-800"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 7-Column Monthly Calendar */}
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-ink-900 shadow-card">
          <div className="grid grid-cols-7 bg-gradient-to-r from-ember via-blaze to-flare text-center text-[10px] font-bold tracking-wider text-bone sm:text-xs">
            {WEEKDAYS.map((w) => (
              <div key={w} className="py-2.5">
                <span className="hidden sm:inline">{w}</span>
                <span className="sm:hidden">{w.slice(0, 3)}</span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7">
            {calendarCells.map((day, idx) => {
              if (day === null) {
                return (
                  <div
                    key={`empty-${idx}`}
                    className="min-h-[76px] border-b border-r border-white/5 bg-ink-950/60 sm:min-h-[96px]"
                  />
                );
              }

              const dateISO = toLocalISO(viewYear, viewMonth, day);
              const weekday = (idx % 7);
              const eventsOnDay = calendarEvents
                .filter((ev) => isEventActiveOnDate(ev, dateISO))
                .sort((a, b) => PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority]);

              const topEvent = eventsOnDay[0];
              const activityType: CalendarActivityType = topEvent
                ? topEvent.category
                : DEFAULT_WEEK_PATTERN[weekday].type;
              const style = ACTIVITY_STYLES[activityType];
              const isSelected = dateISO === selectedDate;
              const isCompleted = completedDates.has(dateISO);

              return (
                <button
                  key={dateISO}
                  type="button"
                  onClick={() => {
                    setSelectedDate(dateISO);
                    setFormOpen(false);
                  }}
                  className={`relative flex min-h-[76px] flex-col items-center justify-between border-b border-r border-white/10 p-1.5 text-center transition hover:bg-white/5 sm:min-h-[96px] sm:p-2 ${
                    isSelected
                      ? 'bg-blaze/15 ring-2 ring-inset ring-blaze'
                      : 'bg-ink-900/80'
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className={`text-xs font-semibold ${isSelected ? 'text-blaze' : 'text-bone'}`}>
                      {day}
                    </span>
                    <div className="flex items-center gap-1">
                      {eventsOnDay.length > 1 && (
                        <span className="rounded bg-blaze/20 px-1 text-[9px] font-bold text-blaze">
                          +{eventsOnDay.length - 1}
                        </span>
                      )}
                      {isCompleted && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-blaze" />
                      )}
                    </div>
                  </div>

                  <span
                    className="max-w-full truncate text-[8px] font-bold uppercase tracking-wider text-cream/75 sm:text-[10px]"
                  >
                    {style.label}
                  </span>

                  <CalendarActivityIcon type={activityType} className="h-4 w-4 sm:h-5 sm:w-5" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected-Day Details & Quick Event Form */}
        <div className="rounded-2xl border border-white/10 bg-ink-900 p-5 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-blaze">
                Selected Day
              </p>
              <h3 className="font-display text-xl font-bold text-bone">{selectedDate}</h3>
            </div>
            <button
              type="button"
              onClick={openAddForm}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blaze px-3.5 py-2 text-xs font-semibold text-bone transition hover:bg-flare hover:shadow-glow"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Event
            </button>
          </div>

          {formOpen && (
            <form onSubmit={handleSaveEvent} className="mt-4 space-y-3 rounded-xl border border-white/10 bg-ink-850 p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-blaze">
                  {editingId ? 'Edit Event' : `New Event · ${selectedDate}`}
                </p>
                <button type="button" onClick={() => setFormOpen(false)} className="text-cream/60 hover:text-bone">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  placeholder="Event title (e.g. Mathematics Exam)"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="rounded-lg border border-white/10 bg-ink-950 px-3 py-2 text-xs text-bone placeholder:text-cream/40 outline-none focus:border-blaze"
                />
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as CalendarEventCategory)}
                  className="rounded-lg border border-white/10 bg-ink-950 px-3 py-2 text-xs text-bone outline-none focus:border-blaze"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="rounded-lg border border-white/10 bg-ink-950 px-3 py-2 text-xs text-bone outline-none focus:border-blaze"
                />
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="rounded-lg border border-white/10 bg-ink-950 px-3 py-2 text-xs text-bone outline-none focus:border-blaze"
                />
              </div>
              <input
                type="text"
                placeholder="Optional notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-ink-950 px-3 py-2 text-xs text-bone placeholder:text-cream/40 outline-none focus:border-blaze"
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setFormOpen(false)} className="rounded-lg border border-white/10 bg-ink-900 px-3 py-1.5 text-xs text-bone hover:bg-white/10">
                  Cancel
                </button>
                <button type="submit" className="rounded-lg bg-blaze px-4 py-1.5 text-xs font-semibold text-bone hover:bg-flare">
                  Save Event
                </button>
              </div>
            </form>
          )}

          {/* Events + Underlying Workout */}
          <div className="mt-4 space-y-3">
            {dayEvents.map((ev) => {
              const st = ACTIVITY_STYLES[ev.category];
              return (
                <div
                  key={ev.id}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-ink-850 p-3"
                >
                  <div className="flex items-center gap-3">
                    <CalendarActivityIcon type={ev.category} className="h-5 w-5" />
                    <div>
                      <p className="text-sm font-semibold text-bone">{ev.title}</p>
                      <p className="text-xs text-cream/60">
                        {ev.startTime} – {ev.endTime} · {st.label} · {ev.priority} priority
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditForm(ev)}
                      aria-label="Edit event"
                      className="rounded-lg p-1.5 text-cream/60 hover:bg-white/10 hover:text-bone"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCalendarEvent(ev.id)}
                      aria-label="Delete event"
                      className="rounded-lg p-1.5 text-cream/60 hover:bg-white/10 hover:text-flare"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}

            {/* Underlying Workout (always preserved!) */}
            <div className="rounded-xl border border-white/10 bg-ink-850 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <CalendarActivityIcon type={defaultWorkout.type} className="h-5 w-5" />
                  <div>
                    <p className="text-sm font-semibold text-bone">
                      {scheduledForDay?.workoutTitle ?? defaultWorkout.title}
                    </p>
                    <p className="text-xs text-cream/60">
                      <Clock className="mr-1 inline h-3 w-3" />
                      {scheduledForDay?.durationMinutes ?? onboarding?.workoutDuration ?? 20} min ·{' '}
                      {completedDates.has(selectedDate) ? 'Completed' : 'Originally scheduled'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (scheduledForDay?.workout) {
                        onStartWorkout(scheduledForDay.workout);
                      }
                      onNavigate(defaultWorkout.type === 'yoga' ? 'yoga' : 'workouts');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-blaze px-3 py-1.5 text-xs font-semibold text-bone hover:bg-flare"
                  >
                    <Dumbbell className="h-3.5 w-3.5" />
                    View Workout
                  </button>
                  {!completedDates.has(selectedDate) && (
                    <button
                      type="button"
                      onClick={() =>
                        recordWorkout({
                          date: selectedDate,
                          title: scheduledForDay?.workoutTitle ?? defaultWorkout.title,
                          durationMinutes:
                            scheduledForDay?.durationMinutes ?? onboarding?.workoutDuration ?? 20,
                          intensity: 'Moderate',
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-blaze/50 bg-ink-900 px-3 py-1.5 text-xs font-semibold text-bone hover:bg-blaze/20"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Mark Complete
                    </button>
                  )}
                </div>
              </div>

              {conflict && scheduledForDay && (
                <div className="mt-3 rounded-lg border border-flare/40 bg-flare/10 p-2.5 text-xs text-bone">
                  <p className="flex items-center gap-1.5 font-semibold text-flare">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Conflict with {conflict.title} ({conflict.startTime}–{conflict.endTime})
                  </p>
                  {suggestions.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {suggestions.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() =>
                            rescheduleScheduledWorkout(
                              scheduledForDay.id,
                              scheduledForDay.date,
                              slot,
                              `Moved due to conflict with ${conflict.title}`
                            )
                          }
                          className="rounded-md bg-ink-900 px-2 py-0.5 text-[11px] font-semibold text-bone ring-1 ring-blaze/50 hover:bg-blaze/20"
                        >
                          Move to {slot}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Information Panel */}
        <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-ink-900 via-ink-850 to-ember/15 p-6">
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <h4 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-blaze">
                Focus Areas
              </h4>
              <ul className="mt-3 space-y-2 text-xs font-medium text-cream/85">
                {['Strength', 'Endurance', 'Flexibility', 'Recovery'].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-blaze" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-blaze">
                Remember
              </h4>
              <ul className="mt-3 space-y-2 text-xs font-medium text-cream/85">
                {[
                  'Be consistent',
                  'Listen to your body',
                  'Stay hydrated',
                  'Fuel your body',
                  'Celebrate progress',
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-blaze" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <p className="mt-5 border-t border-white/10 pt-4 text-center font-display text-xs font-bold tracking-[0.22em] text-blaze">
            YOU GOT THIS!
          </p>
        </div>
      </div>
    </div>
  );
}
