import type {
  CoachLanguage,
  CoachPersonality,
  Equipment,
  FitnessGoal,
  FitnessLevel,
  GymReason,
  OnboardingData,
} from '@/types';

export type MascotEmotion =
  | 'happy'
  | 'excited'
  | 'curious'
  | 'concerned'
  | 'sleepy'
  | 'proud'
  | 'cheering'
  | 'surprised';

export type GearPropType = 'dumbbell' | 'kettlebell' | 'barbell' | 'plate' | 'band' | 'mat';

export const TOTAL_STEPS = 8;

export const GYM_REASONS: { id: GymReason; label: string; emoji: string }[] = [
  { id: 'Gym membership but never go', label: 'I have a gym membership but never go', emoji: '💸' },
  { id: 'Too expensive', label: 'Too expensive', emoji: '🏷️' },
  { id: 'Chaotic schedule', label: 'Work / college schedule is chaotic', emoji: '🌀' },
  { id: 'Gym anxiety', label: 'Gym anxiety', emoji: '😰' },
  { id: 'Prefer home workouts', label: 'I prefer working out at home', emoji: '🏠' },
  { id: 'Need accountability', label: 'I just need someone to keep me accountable', emoji: '🤝' },
];

export const GOALS: { id: FitnessGoal; label: string; desc: string }[] = [
  { id: 'Build strength', label: 'Build strength', desc: 'Muscle & power' },
  { id: 'Improve stamina', label: 'Improve stamina', desc: 'Endurance & cardio' },
  { id: 'General fitness', label: 'General fitness', desc: 'Stay active & healthy' },
  { id: 'Improve mobility', label: 'Improve mobility', desc: 'Flexibility & movement' },
  { id: 'Weight management', label: 'Weight management', desc: 'Sustainable habits' },
];

export const LEVELS: { id: FitnessLevel; label: string; desc: string }[] = [
  { id: 'Beginner', label: 'Beginner', desc: 'New to working out or restarting' },
  { id: 'Intermediate', label: 'Intermediate', desc: 'Work out occasionally' },
  { id: 'Advanced', label: 'Advanced', desc: 'Consistent training for 6+ months' },
];

export const EQUIPMENT_LIST: { id: Equipment; label: string }[] = [
  { id: 'No equipment', label: 'No equipment' },
  { id: 'Chair', label: 'Chair' },
  { id: 'Yoga mat', label: 'Yoga mat' },
  { id: 'Dumbbells', label: 'Dumbbells' },
  { id: 'Water bottles', label: 'Water bottles' },
  { id: 'Backpack', label: 'Backpack' },
  { id: 'Stairs', label: 'Stairs' },
];

export const LANGUAGES: CoachLanguage[] = ['English', 'Hindi', 'Kannada', 'Hinglish'];

export const PERSONALITIES: { id: CoachPersonality; label: string; desc: string }[] = [
  { id: 'Supportive bestie', label: 'Supportive bestie', desc: 'Hype, encouragement, gentle nudges' },
  { id: 'Savage motivator', label: 'Savage motivator', desc: 'Witty, honest, slightly ruthless' },
  { id: 'Calm coach', label: 'Calm coach', desc: 'Steady, mindful, no pressure' },
  { id: 'Strict accountability partner', label: 'Strict accountability partner', desc: 'No excuses, no zero days' },
];

export const DURATIONS: (10 | 15 | 20 | 30 | 45)[] = [10, 15, 20, 30, 45];

export const WORKOUT_TIMES = ['morning', 'afternoon', 'evening', 'night'] as const;

export const EMPTY_ONBOARDING: OnboardingData = {
  gymReasons: [],
  goal: 'General fitness',
  level: 'Beginner',
  age: '',
  height: '',
  weight: '',
  wakeTime: '07:00',
  workStart: '09:00',
  workEnd: '18:00',
  sleepTime: '23:00',
  workoutTime: 'morning',
  workoutDuration: 20,
  equipment: [],
  avoidMovements: '',
  limitations: '',
  coachLanguage: 'English',
  coachPersonality: 'Supportive bestie',
};

export const STEP_META: {
  title: string;
  subtitle: string;
  prop: GearPropType;
}[] = [
  {
    title: "What's your gym situation?",
    subtitle: 'Pick whatever feels true. No judgment — only solutions.',
    prop: 'dumbbell',
  },
  {
    title: "What's your main goal?",
    subtitle: "We'll tune your workouts around this.",
    prop: 'kettlebell',
  },
  {
    title: 'Your current fitness level',
    subtitle: "Be honest — we'll progress you up gradually.",
    prop: 'barbell',
  },
  {
    title: 'Basic profile',
    subtitle: 'Used to personalise intensity. Weight is optional.',
    prop: 'plate',
  },
  {
    title: 'Your daily schedule',
    subtitle: "We'll find the best workout window for you.",
    prop: 'band',
  },
  {
    title: 'Equipment you have',
    subtitle: "Select all that apply. We'll work with what you've got.",
    prop: 'dumbbell',
  },
  {
    title: 'Movement preferences & limitations',
    subtitle: "We'll avoid anything that bothers you. This isn't medical advice — see a pro for pain.",
    prop: 'mat',
  },
  {
    title: 'Your coach preferences',
    subtitle: 'Pick the vibe and language that keeps you showing up.',
    prop: 'kettlebell',
  },
];

export const EMOTION_MAP: Record<string, MascotEmotion> = {
  'Gym anxiety': 'concerned',
  'Chaotic schedule': 'surprised',
  'Need accountability': 'proud',
  'Build strength': 'excited',
  'Improve stamina': 'excited',
  'Improve mobility': 'happy',
  'General fitness': 'happy',
  'Weight management': 'proud',
  Beginner: 'happy',
  Intermediate: 'excited',
  Advanced: 'proud',
  night: 'sleepy',
  morning: 'excited',
  'No equipment': 'happy',
  Dumbbells: 'excited',
  'Savage motivator': 'excited',
  'Calm coach': 'happy',
  'Strict accountability partner': 'proud',
  'Supportive bestie': 'cheering',
};
