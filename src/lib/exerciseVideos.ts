import type { NormalizedExercise } from '@/types';

const VIDEO_MAP: { match: RegExp; src: string }[] = [
  { match: /squat/i, src: '/exercises/squat.gif.mp4' },
  { match: /push[\s-]?up/i, src: '/exercises/push-up.mp4' },
  { match: /neck[\s-]?tilt/i, src: '/exercises/necktilt.mp4' },
  { match: /march|high[\s-]?knee|step/i, src: '/exercises/standing-march.mp4' },
  { match: /mobility|arm[\s-]?circle|shoulder/i, src: '/exercises/standing-mobility.mp4' },
  { match: /stretch/i, src: '/exercises/standing-stretch.mp4' },
];

export function getExerciseVideoUrl(
  exercise?: Pick<NormalizedExercise, 'name' | 'animationKey' | 'poseRuleKey'> | string | null
): string | null {
  if (!exercise) return null;
  const hay =
    typeof exercise === 'string'
      ? exercise
      : `${exercise.name} ${exercise.animationKey ?? ''} ${exercise.poseRuleKey ?? ''}`;
  for (const entry of VIDEO_MAP) {
    if (entry.match.test(hay)) return entry.src;
  }
  return null;
}
