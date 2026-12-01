import {
  YOGA_POSES,
  type BodyArea,
  type YogaCondition,
  type YogaGoal,
  type YogaPose,
  type YogaAvoidCondition,
} from '@/lib/yogaLibrary';

export type PainSeverity = 'mild' | 'moderate' | 'severe';

export interface PainDetail {
  severity: PainSeverity;
  surgeryOrImplant: boolean;
  recentSurgery: boolean;
  implant: boolean;
}

export interface YogaAnswers {
  feeling: 'energetic' | 'okay' | 'tired' | 'stressed' | null;
  flexibility: 'stiff' | 'moderate' | 'flexible' | null;
  painAreas: BodyArea[];
  painDetails: Partial<Record<BodyArea, PainDetail>>;
  conditions: YogaCondition[];
  minutes: 5 | 10 | 15 | 20;
  goal: YogaGoal | null;
  chestPainOrNumbness: boolean | null;
}

export interface YogaSession {
  poses: YogaPose[];
  totalSeconds: number;
  requestedMinutes: number;
  goal: YogaGoal;
}

export interface ExcludedPose {
  pose: string;
  reason: string;
}

export interface YogaBuildResult {
  session: YogaSession | null;
  excluded: ExcludedPose[];
  warnings: string[];
  reasons: string[];
}

const implantCondition: Record<BodyArea, YogaAvoidCondition> = {
  knee: 'kneeImplant',
  lowerBack: 'lowerBackImplant',
  neck: 'neckImplant',
  shoulder: 'shoulderImplant',
  wrist: 'wristImplant',
  hip: 'hipImplant',
  ankle: 'ankleImplant',
};

function redFlags(answers: YogaAnswers): string[] {
  const flags: string[] = [];

  if (answers.chestPainOrNumbness) {
    flags.push(
      'You reported chest pain or numbness. Please seek medical advice before exercising.'
    );
  }

  if (answers.conditions.includes('dizziness')) {
    flags.push(
      'You reported dizziness. Please check with a healthcare professional before starting a session.'
    );
  }

  if (answers.painAreas.some(
    (area) => answers.painDetails[area]?.severity === 'severe'
  )) {
    flags.push(
      'You reported severe pain. Please speak with a doctor or physiotherapist before exercising.'
    );
  }

  if (answers.painAreas.some(
    (area) => answers.painDetails[area]?.recentSurgery
  )) {
    flags.push(
      'You reported recent surgery. Please get clearance from your treating professional before exercising.'
    );
  }

  return flags;
}

function exclusionReason(
  pose: YogaPose,
  answers: YogaAnswers
): string | null {
  for (const area of answers.painAreas) {
    const detail = answers.painDetails[area];

    if (!detail) continue;

    if (
      (detail.severity === 'moderate' || detail.severity === 'severe') &&
      pose.stressesJoints.includes(area)
    ) {
      return `Skipped ${pose.name} because it places stress on your ${area === 'lowerBack' ? 'lower back' : area}.`;
    }

    if (detail.implant && pose.stressesJoints.includes(area)) {
      return `Skipped ${pose.name} because it loads the area where you reported an implant.`;
    }
  }

  if (
    pose.needsFloorKneeling &&
    answers.painAreas.includes('knee') &&
    answers.painDetails.knee?.implant
  ) {
    return `Skipped ${pose.name} because it requires kneeling and you reported a knee implant.`;
  }

  for (const condition of pose.avoidIf) {
    if (answers.conditions.includes(condition as YogaCondition)) {
      return `Skipped ${pose.name} because it is not included for the condition you selected.`;
    }

    const implantArea = answers.painAreas.find(
      (area) => implantCondition[area] === condition
    );

    if (implantArea && answers.painDetails[implantArea]?.implant) {
      return `Skipped ${pose.name} because it may load your ${implantArea}.`;
    }
  }

  return null;
}

function goalScore(pose: YogaPose, goal: YogaGoal): number {
  return pose.goalTags.includes(goal) ? 10 : 0;
}

export function buildYogaSession(
  answers: YogaAnswers
): YogaBuildResult {
  const flags = redFlags(answers);

  if (flags.length > 0) {
    return {
      session: null,
      excluded: [],
      warnings: flags,
      reasons: [],
    };
  }

  const excluded: ExcludedPose[] = [];

  const available = YOGA_POSES.filter((pose) => {
    const reason = exclusionReason(pose, answers);

    if (reason) {
      excluded.push({
        pose: pose.name,
        reason,
      });
      return false;
    }

    return true;
  });

  const goal = answers.goal ?? 'relax';
  const budget = answers.minutes * 60;
  const selected: YogaPose[] = [];
  let totalSeconds = 0;

  const addPose = (pose: YogaPose | undefined) => {
    if (!pose || selected.some((p) => p.id === pose.id)) return false;
    if (totalSeconds + pose.durationSeconds > budget) return false;

    selected.push(pose);
    totalSeconds += pose.durationSeconds;
    return true;
  };

  const byCategory = (category: YogaPose['category']) =>
    available
      .filter((pose) => pose.category === category)
      .sort((a, b) => goalScore(b, goal) - goalScore(a, goal));

  addPose(byCategory('warm-up')[0]);

  const mainPoses = byCategory('main');
  const mainBudget = Math.max(60, budget * 0.55);

  for (const pose of mainPoses) {
    if (totalSeconds >= mainBudget) break;
    addPose(pose);
  }

  addPose(byCategory('cool-down')[0]);
  addPose(byCategory('relaxation')[0]);

  const remaining = available
    .filter((pose) => !selected.some((p) => p.id === pose.id))
    .sort((a, b) => goalScore(b, goal) - goalScore(a, goal));

  for (const pose of remaining) {
    if (totalSeconds >= budget) break;
    addPose(pose);
  }

  const ordered = [
    ...selected.filter((p) => p.category === 'warm-up'),
    ...selected.filter((p) => p.category === 'main'),
    ...selected.filter((p) => p.category === 'cool-down'),
    ...selected.filter((p) => p.category === 'relaxation'),
  ];

  const warnings: string[] = [
    'This is a general wellness prototype, not a medical assessment.',
    'Move only within a comfortable range. Stop if anything hurts.',
  ];

  if (answers.feeling === 'tired' || answers.feeling === 'stressed') {
    warnings.push('Your check-in suggests keeping the pace especially gentle.');
  }

  if (answers.conditions.includes('pregnancy')) {
    warnings.push('Pregnancy can require individual modifications. Follow professional guidance.');
  }

  if (answers.conditions.includes('highBP')) {
    warnings.push('Avoid breath holding and stop if you feel unwell.');
  }

  if (answers.conditions.includes('osteoporosis')) {
    warnings.push('Avoid forceful bending or twisting. Follow your clinician’s guidance.');
  }

  if (answers.conditions.includes('balanceIssues')) {
    warnings.push('Use a stable chair or wall for support.');
  }

  for (const area of answers.painAreas) {
    if (answers.painDetails[area]?.severity === 'mild') {
      warnings.push(
        `Use the modification shown for your ${area === 'lowerBack' ? 'lower back' : area} and skip anything uncomfortable.`
      );
    }
  }

  const reasons = [
    'Poses that stress areas with moderate or severe reported pain were excluded.',
    'Poses associated with your selected conditions were filtered out.',
    'The session uses beginner-level movements and includes rest.',
    ...excluded.slice(0, 5).map((item) => item.reason),
  ];

  if (ordered.length === 0) {
    return {
      session: null,
      excluded,
      warnings: [
        'There are not enough suitable poses for a session based on these answers. Please consult a healthcare professional for guidance.',
      ],
      reasons,
    };
  }

  return {
    session: {
      poses: ordered,
      totalSeconds,
      requestedMinutes: answers.minutes,
      goal,
    },
    excluded,
    warnings,
    reasons,
  };
}