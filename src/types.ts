
export type CoachPersonality =
  | 'Supportive bestie'
  | 'Savage motivator'
  | 'Calm coach'
  | 'Strict accountability partner';

export type CoachLanguage = 'English' | 'Hindi' | 'Kannada' | 'Hinglish';

export type FitnessGoal =
  | 'Build strength'
  | 'Improve stamina'
  | 'General fitness'
  | 'Improve mobility'
  | 'Weight management';

export type FitnessLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type Equipment =
  | 'No equipment'
  | 'Chair'
  | 'Yoga mat'
  | 'Dumbbells'
  | 'Water bottles'
  | 'Backpack'
  | 'Stairs';

export type GymReason =
  | 'Gym membership but never go'
  | 'Too expensive'
  | 'Chaotic schedule'
  | 'Gym anxiety'
  | 'Prefer home workouts'
  | 'Need accountability';

export interface UserProfile {
  name: string;
  email: string;
  createdAt: string;
}

export interface OnboardingData {
  gymReasons: GymReason[];
  goal: FitnessGoal;
  level: FitnessLevel;
  age: string;
  height: string;
  weight: string;
  wakeTime: string;
  workStart: string;
  workEnd: string;
  sleepTime: string;
  workoutTime: string;
  workoutDuration: 10 | 15 | 20 | 30 | 45;
  equipment: Equipment[];
  avoidMovements: string;
  limitations: string;
  coachLanguage: CoachLanguage;
  coachPersonality: CoachPersonality;
}

export type MovementCategory =
  | 'squat'
  | 'hinge'
  | 'push'
  | 'pull'
  | 'lunge'
  | 'core'
  | 'cardio'
  | 'mobility'
  | 'balance'
  | 'isolation'
  | 'isometric'
  | 'general';

export type BodyOrientation =
  | 'front'
  | 'side'
  | 'three-quarter'
  | 'floor-side'
  | 'floor-front';

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface MovementPhaseSpec {
  name: string;
  cue: string;
  targetDurationMs?: number;
}

export interface Exercise {
  name: string;
  exerciseName?: string;
  sets: number;
  reps: string;
  duration?: number;
  instructions: string;
  restSeconds: number;
  restDuration?: number;
  equipment?: string;
  difficulty?: DifficultyLevel | string;
  movementCategory?: MovementCategory | string;
  startingPosition?: string;
  bodyOrientation?: BodyOrientation | string;
  movementPhases?: MovementPhaseSpec[] | string[];
  movementDirection?: string;
  movementTempo?: string;
  targetJoints?: string[];
  targetJointAngles?: Record<string, string>;
  alignmentRequirements?: string[];
  safetyInstructions?: string;
  cameraPositionInstructions?: string;
  setupInstructions?: string;
  commonMistakes?: string[];
  coachingCues?: string[];
  supportedPoseChecks?: string[];
}

export interface NormalizedExercise {
  name: string;
  exerciseName: string;
  sets: number;
  reps: string;
  targetRepsCount: number | null;
  isHold: boolean;
  duration: number;
  instructions: string;
  restSeconds: number;
  restDuration: number;
  equipment: string;
  difficulty: DifficultyLevel;
  movementCategory: MovementCategory;
  startingPosition: string;
  bodyOrientation: BodyOrientation;
  movementPhases: MovementPhaseSpec[];
  movementDirection: string;
  movementTempo: string;
  targetJoints: string[];
  targetJointAngles: Record<string, string>;
  alignmentRequirements: string[];
  safetyInstructions: string;
  cameraPositionInstructions: string;
  setupInstructions: string;
  commonMistakes: string[];
  coachingCues: string[];
  supportedPoseChecks: string[];
  animationKey: string | null;
  poseRuleKey: string | null;
}

export interface GeneratedWorkout {
  title: string;
  estimatedMinutes: number;
  intensity: string;
  whySelected: string;
  exercises: Exercise[];
  safetyNote: string;
  source?: string;
}

export interface CompletedWorkout {
  id: string;
  date: string;
  title: string;
  durationMinutes: number;
  intensity: string;
  xpEarned: number;
}

export interface DayPlan {
  date: string;
  type: 'workout' | 'rest';
  label: string;
  workoutTitle?: string;
  completed: boolean;
}

export interface HealthData {
  steps: number;
  sleepHours: number;
  heartRate: number;
  weeklyActiveMinutes: number;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  unlockedAt?: string;
}

export interface Progress {
  xp: number;
  streak: number;
  lastWorkoutDate: string | null;
  lastRestDayDate: string | null;
  completedWorkouts: CompletedWorkout[];
  achievements: Achievement[];
  weeklyCheckIns: string[];
}

export type Level = 'Rookie' | 'Consistent Human' | 'Main Character' | 'Beast Mode';

export type Tab =
  | 'home'
  | 'plan'
  | 'workouts'
  | 'yoga'
  | 'progress'
  | 'profile';

export interface AppState {
  profile: UserProfile | null;
  onboarding: OnboardingData | null;
  progress: Progress;
}
