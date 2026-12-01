import type { CoachPersonality, NormalizedExercise } from '@/types';
import type { IssueSeverity, PoseRule } from '@/lib/poseRules';
import type { TempoStatus, TrackingStatus } from '@/hooks/usePoseAnalysis';
import type { CuePriority } from '@/lib/voiceCoach';

export interface CoachCue {
  text: string;
  priority: CuePriority;
}

export function buildPreExerciseBriefing(
  exercise: NormalizedExercise,
  cameraOn: boolean,
  hasPoseSupport: boolean
): string {
  const parts: string[] = [];
  parts.push(`Next up: ${exercise.name}, ${exercise.sets} sets of ${exercise.reps}.`);

  if (exercise.setupInstructions) {
    parts.push(exercise.setupInstructions);
  } else {
    parts.push(exercise.startingPosition);
  }

  if (cameraOn && hasPoseSupport && exercise.cameraPositionInstructions) {
    parts.push(exercise.cameraPositionInstructions);
  }

  parts.push('Begin when ready.');
  return parts.join(' ');
}

export function buildRestCue(
  restSeconds: number,
  nextExercise: NormalizedExercise | undefined,
  nextSetNumber: number,
  isSameExerciseNextSet: boolean
): string {
  if (isSameExerciseNextSet && nextExercise) {
    return `Rest for ${restSeconds} seconds before set ${nextSetNumber} of ${nextExercise.name}.`;
  }
  if (nextExercise) {
    return `Rest for ${restSeconds} seconds. Up next: ${nextExercise.name}.`;
  }
  return `Rest for ${restSeconds} seconds.`;
}

export function pickPersonalityEncouragement(
  personality: CoachPersonality,
  seed: number
): string {
  const pools: Record<CoachPersonality, string[]> = {
    'Supportive bestie': [
      "You're doing amazing, keep that rhythm!",
      'Love that control — stay with it!',
      'Strong form, you have got this!',
    ],
    'Savage motivator': [
      'Clean reps only. Keep pushing!',
      'Lock in and own this set!',
      'No shortcuts — finish strong!',
    ],
    'Calm coach': [
      'Smooth breath, smooth movement.',
      'Stay present and move with control.',
      'Steady pace. Quality over speed.',
    ],
    'Strict accountability partner': [
      'Stay disciplined on every rep.',
      'Hold your form to the very end.',
      'Consistent effort, no rushing.',
    ],
  };

  const list = pools[personality] ?? pools['Supportive bestie'];
  return list[Math.abs(seed) % list.length];
}

export function evaluateLiveCoachingCue(params: {
  exercise: NormalizedExercise;
  poseRule: PoseRule | null;
  trackingStatus: TrackingStatus;
  liveFeedback: string;
  issueSeverity: IssueSeverity | null;
  reps: number;
  holdSeconds: number;
  tempoStatus: TempoStatus;
  personality: CoachPersonality;
  cameraOn: boolean;
}): CoachCue | null {
  const {
    exercise,
    poseRule,
    trackingStatus,
    liveFeedback,
    issueSeverity,
    reps,
    holdSeconds,
    tempoStatus,
    personality,
    cameraOn,
  } = params;

  // 1 & 2. Safety & Form errors from actual pose observations
  if (cameraOn && poseRule && trackingStatus === 'tracking' && liveFeedback && liveFeedback !== 'Good rep!') {
    const priority: CuePriority =
      issueSeverity === 'safety'
        ? 'safety'
        : issueSeverity === 'setup'
        ? 'setup'
        : 'form';
    return { text: liveFeedback, priority };
  }

  // 3. Setup / framing correction when landmarks aren't visible
  if (cameraOn && poseRule && (trackingStatus === 'framing' || trackingStatus === 'no-pose')) {
    return {
      text: poseRule.framingHint,
      priority: 'setup',
    };
  }

  // 4. Tempo warning if moving too fast
  if (cameraOn && poseRule && tempoStatus === 'too-fast') {
    return {
      text: 'Slow down. Control the next repetition.',
      priority: 'movement',
    };
  }

  // 5. Rep & Hold progress updates
  if (poseRule?.mode === 'hold' && holdSeconds > 0 && holdSeconds % 10 === 0) {
    return {
      text: `${holdSeconds} seconds held. Keep breathing steadily.`,
      priority: 'progress',
    };
  }

  if (reps > 0) {
    const target = exercise.targetRepsCount;
    if (target && reps === target) {
      return {
        text: `Target ${target} reps complete! Great set.`,
        priority: 'progress',
      };
    }
    if (target && target >= 6 && reps === Math.floor(target / 2)) {
      return {
        text: `Halfway there — ${reps} reps done.`,
        priority: 'progress',
      };
    }
    if (reps === 1) {
      return {
        text: "Great, that's one rep.",
        priority: 'progress',
      };
    }
    if (reps % 5 === 0) {
      return {
        text: `${reps} reps. ${pickPersonalityEncouragement(personality, reps)}`,
        priority: 'encouragement',
      };
    }
  }

  return null;
}
