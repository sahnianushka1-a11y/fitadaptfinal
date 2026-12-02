import { Check } from 'lucide-react';
import type { DayPlan } from '@/types';

export function WeeklyCalendarStrip({
  days,
  selectedDate,
  onSelectDate,
}: {
  days: DayPlan[];
  selectedDate: string;
  onSelectDate: (dateISO: string) => void;
}) {
  return (
    <div className="grid grid-cols-7 gap-2 text-center">
      {days.map((day) => {
        const isSelected = day.date === selectedDate;
        const dayNum = new Date(day.date + 'T00:00:00').getDate();

        return (
          <button
            key={day.date}
            type="button"
            onClick={() => onSelectDate(day.date)}
            className="flex flex-col items-center gap-1.5 focus-visible:outline-none"
          >
            <span className="text-[10px] font-semibold uppercase tracking-wider text-white/45">
              {day.label}
            </span>
            <div
              className={`relative flex h-10 w-10 items-center justify-center rounded-xl text-sm font-semibold transition ${
                isSelected
                  ? 'bg-[#F15A24] text-white ring-2 ring-[#D7F36A] shadow-[0_0_16px_rgba(241,90,36,0.45)]'
                  : day.type === 'workout'
                  ? 'bg-[#181512] text-white/85 hover:bg-[#221d18]'
                  : 'bg-[#111111] text-white/40 hover:bg-[#181512]'
              }`}
            >
              {dayNum}
              {day.completed && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#D7F36A] text-[#0A0A0A]">
                  <Check className="h-2.5 w-2.5" strokeWidth={3} />
                </span>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
