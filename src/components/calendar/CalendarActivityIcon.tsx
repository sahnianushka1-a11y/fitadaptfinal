import {
  AlertCircle,
  BookOpen,
  Briefcase,
  Calendar,
  ClipboardList,
  Dumbbell,
  Flame,
  Footprints,
  Heart,
  Laptop,
  Plane,
  Sparkles,
  User,
} from 'lucide-react';
import type { CalendarEventCategory } from '@/types';

export type CalendarActivityType =
  | CalendarEventCategory
  | 'rest'
  | 'full-body'
  | 'lower-body'
  | 'cardio'
  | 'upper-body'
  | 'hiit'
  | 'yoga';

export interface ActivityVisualStyle {
  label: string;
  textColor: string;
  bgColor: string;
  borderColor: string;
}

export const ACTIVITY_STYLES: Record<CalendarActivityType, ActivityVisualStyle> = {
  exam: { label: 'EXAM', textColor: '#C65C55', bgColor: '#F9E8E5', borderColor: '#E8B7B3' },
  assignment: { label: 'ASSIGNMENT', textColor: '#B4692B', bgColor: '#FBF1E4', borderColor: '#EBD0AD' },
  deadline: { label: 'DEADLINE', textColor: '#C65C55', bgColor: '#F9E8E5', borderColor: '#E8B7B3' },
  interview: { label: 'INTERVIEW', textColor: '#4E657D', bgColor: '#EAF0F5', borderColor: '#C7D6E4' },
  work: { label: 'WORK', textColor: '#4E657D', bgColor: '#EAF0F5', borderColor: '#C7D6E4' },
  travel: { label: 'TRAVEL', textColor: '#2E7D78', bgColor: '#E5F4F2', borderColor: '#B9DFDC' },
  personal: { label: 'PERSONAL', textColor: '#6D5B8A', bgColor: '#F1ECF7', borderColor: '#D8CBE8' },
  custom: { label: 'EVENT', textColor: '#424C36', bgColor: '#E9EDE3', borderColor: '#CBD4BF' },
  rest: { label: 'REST', textColor: '#82936B', bgColor: '#FFFFFF', borderColor: '#E5E4DC' },
  'full-body': { label: 'FULL BODY', textColor: '#424C36', bgColor: '#FFFFFF', borderColor: '#E5E4DC' },
  'lower-body': { label: 'LOWER BODY', textColor: '#424C36', bgColor: '#FFFFFF', borderColor: '#E5E4DC' },
  cardio: { label: 'CARDIO', textColor: '#424C36', bgColor: '#FFFFFF', borderColor: '#E5E4DC' },
  'upper-body': { label: 'UPPER BODY', textColor: '#424C36', bgColor: '#FFFFFF', borderColor: '#E5E4DC' },
  hiit: { label: 'HIIT', textColor: '#424C36', bgColor: '#FFFFFF', borderColor: '#E5E4DC' },
  yoga: { label: 'YOGA', textColor: '#424C36', bgColor: '#FFFFFF', borderColor: '#E5E4DC' },
};

export function CalendarActivityIcon({
  type,
  className = 'h-5 w-5',
}: {
  type: CalendarActivityType;
  className?: string;
}) {
  const color = ACTIVITY_STYLES[type]?.textColor ?? '#424C36';
  const props = { className, style: { color }, strokeWidth: 1.8 };

  switch (type) {
    case 'exam':
      return <BookOpen {...props} />;
    case 'assignment':
      return <ClipboardList {...props} />;
    case 'deadline':
      return <AlertCircle {...props} />;
    case 'interview':
      return <Briefcase {...props} />;
    case 'work':
      return <Laptop {...props} />;
    case 'travel':
      return <Plane {...props} />;
    case 'personal':
      return <User {...props} />;
    case 'custom':
      return <Calendar {...props} />;
    case 'rest':
      return <Heart {...props} />;
    case 'cardio':
      return <Footprints {...props} />;
    case 'hiit':
      return <Flame {...props} />;
    case 'yoga':
      return <Sparkles {...props} />;
    case 'upper-body':
    case 'lower-body':
    case 'full-body':
    default:
      return <Dumbbell {...props} />;
  }
}
