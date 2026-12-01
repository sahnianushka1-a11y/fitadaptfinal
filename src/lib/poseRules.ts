export type PoseLandmark = {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
};

export function calcAngle(a: PoseLandmark, b: PoseLandmark, c: PoseLandmark): number {
  const r = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
  const d = Math.abs((r * 180) / Math.PI);
  return d > 180 ? 360 - d : d;
}

export const LM = {
  ear: [7, 8],
  sh: [11, 12],
  el: [13, 14],
  wr: [15, 16],
  hip: [23, 24],
  kn: [25, 26],
  an: [27, 28],
  heel: [29, 30],
  foot: [31, 32],
} as const;

export type MovementPhaseState = 'start' | 'peak' | 'hold' | 'neutral';

export type IssueSeverity = 'safety' | 'form' | 'setup';

export interface PoseAnalysisResult {
  metric: number;
  phase: MovementPhaseState;
  phaseLabel: string;
  issue?: string;
  issueSeverity?: IssueSeverity;
  isGoodForm: boolean;
}

export interface PoseRule {
  id: string;
  displayName: string;
  mode: 'rep' | 'hold';
  cameraOrientation: 'side' | 'front' | 'any';
  minVisibility: number;
  /** Either all listed landmarks must be visible, or at least one of the two side sets */
  requiredAll?: number[];
  requiredEitherSide?: [number[], number[]];
  framingHint: string;
  analyze: (lm: PoseLandmark[]) => PoseAnalysisResult;
}

const bestSide = (lm: PoseLandmark[], pair: readonly [number, number]): 0 | 1 =>
  (lm[pair[0]]?.visibility ?? 0) >= (lm[pair[1]]?.visibility ?? 0) ? 0 : 1;

export function checkLandmarksVisible(lm: PoseLandmark[], rule: PoseRule): boolean {
  const minV = rule.minVisibility;

  if (rule.requiredAll) {
    const allOk = rule.requiredAll.every((idx) => {
      const p = lm[idx];
      return p && (p.visibility ?? 0) >= minV && p.x >= -0.05 && p.x <= 1.05 && p.y >= -0.05 && p.y <= 1.05;
    });
    if (!allOk) return false;
  }

  if (rule.requiredEitherSide) {
    const [leftSet, rightSet] = rule.requiredEitherSide;
    const leftOk = leftSet.every((idx) => (lm[idx]?.visibility ?? 0) >= minV);
    const rightOk = rightSet.every((idx) => (lm[idx]?.visibility ?? 0) >= minV);
    if (!leftOk && !rightOk) return false;
  }

  return true;
}

const squat: PoseRule = {
  id: 'squat',
  displayName: 'Squat',
  mode: 'rep',
  cameraOrientation: 'side',
  minVisibility: 0.5,
  requiredEitherSide: [
    [11, 23, 25, 27],
    [12, 24, 26, 28],
  ],
  framingHint: 'Step back and turn 45° or sideways so your shoulders, hips, knees, and ankles are visible.',
  analyze: (lm) => {
    const s = bestSide(lm, LM.kn);
    const knee = calcAngle(lm[LM.hip[s]], lm[LM.kn[s]], lm[LM.an[s]]);
    const sh = lm[LM.sh[s]];
    const hp = lm[LM.hip[s]];
    const lean = Math.abs((Math.atan2(sh.x - hp.x, hp.y - sh.y) * 180) / Math.PI);

    let issue: string | undefined;
    let issueSeverity: IssueSeverity | undefined;

    if (lean > 55) {
      issue = 'Keep your chest up and avoid leaning too far forward.';
      issueSeverity = 'safety';
    } else if (knee > 108 && knee < 128) {
      issue = 'Lower a little deeper if comfortable.';
      issueSeverity = 'form';
    }

    const phase: MovementPhaseState = knee < 102 ? 'peak' : knee > 158 ? 'start' : 'neutral';
    const phaseLabel =
      phase === 'peak' ? 'Bottom Depth' : phase === 'start' ? 'Standing' : 'Moving';

    return {
      metric: knee,
      phase,
      phaseLabel,
      issue,
      issueSeverity,
      isGoodForm: !issue,
    };
  },
};

const pushup: PoseRule = {
  id: 'pushup',
  displayName: 'Push-Up',
  mode: 'rep',
  cameraOrientation: 'side',
  minVisibility: 0.45,
  requiredEitherSide: [
    [11, 13, 15, 23, 27],
    [12, 14, 16, 24, 28],
  ],
  framingHint: 'Place the camera low to your side so your head, shoulders, hips, and ankles are visible.',
  analyze: (lm) => {
    const s = bestSide(lm, LM.el);
    const elbow = calcAngle(lm[LM.sh[s]], lm[LM.el[s]], lm[LM.wr[s]]);
    const body = calcAngle(lm[LM.sh[s]], lm[LM.hip[s]], lm[LM.an[s]]);

    let issue: string | undefined;
    let issueSeverity: IssueSeverity | undefined;

    if (body < 156) {
      issue = 'Keep your hips in line with your body.';
      issueSeverity = 'safety';
    }

    const phase: MovementPhaseState = elbow < 94 ? 'peak' : elbow > 152 ? 'start' : 'neutral';
    const phaseLabel =
      phase === 'peak' ? 'Bottom Position' : phase === 'start' ? 'High Plank' : 'Moving';

    return { metric: elbow, phase, phaseLabel, issue, issueSeverity, isGoodForm: !issue };
  },
};

const lunge: PoseRule = {
  id: 'lunge',
  displayName: 'Lunge',
  mode: 'rep',
  cameraOrientation: 'side',
  minVisibility: 0.5,
  requiredEitherSide: [
    [11, 23, 25, 27],
    [12, 24, 26, 28],
  ],
  framingHint: 'Turn sideways to the camera and step back so your full body is in frame.',
  analyze: (lm) => {
    const kneeL = calcAngle(lm[23], lm[25], lm[27]);
    const kneeR = calcAngle(lm[24], lm[26], lm[28]);
    const minKnee = Math.min(kneeL, kneeR);

    const s = bestSide(lm, LM.sh);
    const lean = Math.abs(
      (Math.atan2(lm[LM.sh[s]].x - lm[LM.hip[s]].x, lm[LM.hip[s]].y - lm[LM.sh[s]].y) * 180) /
        Math.PI
    );

    let issue: string | undefined;
    let issueSeverity: IssueSeverity | undefined;
    if (lean > 32) {
      issue = 'Keep your torso tall and upright.';
      issueSeverity = 'form';
    }

    const phase: MovementPhaseState = minKnee < 105 ? 'peak' : minKnee > 158 ? 'start' : 'neutral';
    const phaseLabel =
      phase === 'peak' ? 'Bottom Lunge' : phase === 'start' ? 'Standing' : 'Stepping';

    return { metric: minKnee, phase, phaseLabel, issue, issueSeverity, isGoodForm: !issue };
  },
};

const plank: PoseRule = {
  id: 'plank',
  displayName: 'Plank',
  mode: 'hold',
  cameraOrientation: 'side',
  minVisibility: 0.45,
  requiredEitherSide: [
    [11, 23, 27],
    [12, 24, 28],
  ],
  framingHint: 'Place the camera low to your side so your shoulders, hips, and ankles are visible.',
  analyze: (lm) => {
    const s = bestSide(lm, LM.hip);
    const body = calcAngle(lm[LM.sh[s]], lm[LM.hip[s]], lm[LM.an[s]]);
    const isHorizontal = Math.abs(lm[LM.sh[s]].x - lm[LM.an[s]].x) > Math.abs(lm[LM.sh[s]].y - lm[LM.an[s]].y);

    let issue: string | undefined;
    let issueSeverity: IssueSeverity | undefined;

    if (!isHorizontal) {
      issue = 'Get into plank position on the floor.';
      issueSeverity = 'setup';
    } else if (body < 158) {
      issue = 'Keep your hips level — avoid sagging or piking.';
      issueSeverity = 'safety';
    }

    return {
      metric: body,
      phase: isHorizontal ? 'hold' : 'neutral',
      phaseLabel: isHorizontal ? 'Holding Plank' : 'Setup',
      issue,
      issueSeverity,
      isGoodForm: isHorizontal && body >= 158,
    };
  },
};

const sideplank: PoseRule = {
  id: 'sideplank',
  displayName: 'Side Plank',
  mode: 'hold',
  cameraOrientation: 'front',
  minVisibility: 0.45,
  requiredEitherSide: [
    [11, 23, 27],
    [12, 24, 28],
  ],
  framingHint: 'Face the camera from floor level so your full body line is visible.',
  analyze: (lm) => {
    const s = bestSide(lm, LM.hip);
    const body = calcAngle(lm[LM.sh[s]], lm[LM.hip[s]], lm[LM.an[s]]);

    let issue: string | undefined;
    let issueSeverity: IssueSeverity | undefined;

    if (body < 156) {
      issue = 'Lift your hips to form a straight line.';
      issueSeverity = 'form';
    }

    return {
      metric: body,
      phase: body >= 140 ? 'hold' : 'neutral',
      phaseLabel: 'Side Plank Hold',
      issue,
      issueSeverity,
      isGoodForm: body >= 156,
    };
  },
};

const wallsit: PoseRule = {
  id: 'wallsit',
  displayName: 'Wall Sit',
  mode: 'hold',
  cameraOrientation: 'side',
  minVisibility: 0.5,
  requiredEitherSide: [
    [11, 23, 25, 27],
    [12, 24, 26, 28],
  ],
  framingHint: 'Turn sideways to the camera so your back, hips, and knees are visible.',
  analyze: (lm) => {
    const s = bestSide(lm, LM.kn);
    const knee = calcAngle(lm[LM.hip[s]], lm[LM.kn[s]], lm[LM.an[s]]);
    const lean = Math.abs(
      (Math.atan2(lm[LM.sh[s]].x - lm[LM.hip[s]].x, lm[LM.hip[s]].y - lm[LM.sh[s]].y) * 180) /
        Math.PI
    );

    let issue: string | undefined;
    let issueSeverity: IssueSeverity | undefined;

    if (lean > 22) {
      issue = 'Keep your back flat against the wall.';
      issueSeverity = 'form';
    } else if (knee > 118) {
      issue = 'Slide lower until your knees are near 90 degrees.';
      issueSeverity = 'form';
    }

    const inHold = knee >= 70 && knee <= 120;
    return {
      metric: knee,
      phase: inHold ? 'hold' : 'neutral',
      phaseLabel: inHold ? 'Holding 90°' : 'Adjust Depth',
      issue,
      issueSeverity,
      isGoodForm: inHold && !issue,
    };
  },
};

const glutebridge: PoseRule = {
  id: 'glutebridge',
  displayName: 'Glute Bridge',
  mode: 'rep',
  cameraOrientation: 'side',
  minVisibility: 0.45,
  requiredEitherSide: [
    [11, 23, 25],
    [12, 24, 26],
  ],
  framingHint: 'Place the camera low to your side so your shoulders, hips, and knees are visible.',
  analyze: (lm) => {
    const s = bestSide(lm, LM.hip);
    const hipAngle = calcAngle(lm[LM.sh[s]], lm[LM.hip[s]], lm[LM.kn[s]]);

    const phase: MovementPhaseState = hipAngle > 160 ? 'peak' : hipAngle < 132 ? 'start' : 'neutral';
    const phaseLabel =
      phase === 'peak' ? 'Top Bridge' : phase === 'start' ? 'Lowered' : 'Lifting';

    return { metric: hipAngle, phase, phaseLabel, isGoodForm: true };
  },
};

const shoulderpress: PoseRule = {
  id: 'shoulderpress',
  displayName: 'Shoulder Press',
  mode: 'rep',
  cameraOrientation: 'front',
  minVisibility: 0.5,
  requiredAll: [11, 12, 13, 14, 15, 16],
  framingHint: 'Face the camera so your head, shoulders, and raised hands stay in frame.',
  analyze: (lm) => {
    const elbowL = calcAngle(lm[11], lm[13], lm[15]);
    const elbowR = calcAngle(lm[12], lm[14], lm[16]);
    const avgElbow = (elbowL + elbowR) / 2;
    const wristsUp = lm[15].y < lm[11].y - 0.05 && lm[16].y < lm[12].y - 0.05;

    let issue: string | undefined;
    let issueSeverity: IssueSeverity | undefined;
    if (Math.abs(lm[15].y - lm[16].y) > 0.09) {
      issue = 'Press both arms evenly.';
      issueSeverity = 'form';
    }

    const phase: MovementPhaseState =
      avgElbow > 152 && wristsUp ? 'peak' : avgElbow < 105 ? 'start' : 'neutral';
    const phaseLabel =
      phase === 'peak' ? 'Overhead Lockout' : phase === 'start' ? 'Rack Position' : 'Pressing';

    return { metric: avgElbow, phase, phaseLabel, issue, issueSeverity, isGoodForm: !issue };
  },
};

const bicepcurl: PoseRule = {
  id: 'bicepcurl',
  displayName: 'Bicep Curl',
  mode: 'rep',
  cameraOrientation: 'any',
  minVisibility: 0.5,
  requiredEitherSide: [
    [11, 13, 15, 23],
    [12, 14, 16, 24],
  ],
  framingHint: 'Stand 5-7 feet back so your shoulders, elbows, wrists, and hips are visible.',
  analyze: (lm) => {
    const s = bestSide(lm, LM.el);
    const elbow = calcAngle(lm[LM.sh[s]], lm[LM.el[s]], lm[LM.wr[s]]);
    const upperArmDrift = Math.abs(lm[LM.el[s]].x - lm[LM.sh[s]].x);

    let issue: string | undefined;
    let issueSeverity: IssueSeverity | undefined;
    if (upperArmDrift > 0.14) {
      issue = 'Keep your elbows tucked close to your sides.';
      issueSeverity = 'form';
    }

    const phase: MovementPhaseState = elbow < 62 ? 'peak' : elbow > 146 ? 'start' : 'neutral';
    const phaseLabel =
      phase === 'peak' ? 'Top Curl' : phase === 'start' ? 'Arms Extended' : 'Curling';

    return { metric: elbow, phase, phaseLabel, issue, issueSeverity, isGoodForm: !issue };
  },
};

const jumpingjack: PoseRule = {
  id: 'jumpingjack',
  displayName: 'Jumping Jacks',
  mode: 'rep',
  cameraOrientation: 'front',
  minVisibility: 0.5,
  requiredAll: [11, 12, 15, 16, 27, 28],
  framingHint: 'Face the camera 7-9 feet back so your raised hands and feet stay inside the frame.',
  analyze: (lm) => {
    const wristsUp = lm[15].y < lm[11].y - 0.08 && lm[16].y < lm[12].y - 0.08;
    const wristsDown = lm[15].y > lm[23].y - 0.04 && lm[16].y > lm[24].y - 0.04;
    const shWidth = Math.abs(lm[11].x - lm[12].x);
    const ankleWidth = Math.abs(lm[27].x - lm[28].x);
    const feetWide = ankleWidth > shWidth * 1.15;

    const phase: MovementPhaseState =
      wristsUp && feetWide ? 'peak' : wristsDown && !feetWide ? 'start' : 'neutral';
    const phaseLabel =
      phase === 'peak' ? 'Open Star' : phase === 'start' ? 'Closed Stance' : 'Moving';

    return { metric: ankleWidth / Math.max(0.05, shWidth), phase, phaseLabel, isGoodForm: true };
  },
};

const highknees: PoseRule = {
  id: 'highknees',
  displayName: 'High Knees',
  mode: 'rep',
  cameraOrientation: 'front',
  minVisibility: 0.5,
  requiredAll: [23, 24, 25, 26],
  framingHint: 'Stand facing the camera 6-8 feet back with your hips and knees clearly visible.',
  analyze: (lm) => {
    const leftLift = lm[23].y - lm[25].y;
    const rightLift = lm[24].y - lm[26].y;
    const maxLift = Math.max(leftLift, rightLift);

    const phase: MovementPhaseState = maxLift > -0.02 ? 'peak' : maxLift < -0.14 ? 'start' : 'neutral';
    const phaseLabel = phase === 'peak' ? 'Knee Drive' : 'Marching';

    return { metric: maxLift, phase, phaseLabel, isGoodForm: true };
  },
};

const crunch: PoseRule = {
  id: 'crunch',
  displayName: 'Crunch',
  mode: 'rep',
  cameraOrientation: 'side',
  minVisibility: 0.45,
  requiredEitherSide: [
    [11, 23, 25],
    [12, 24, 26],
  ],
  framingHint: 'Place the camera to your side at floor level.',
  analyze: (lm) => {
    const s = bestSide(lm, LM.hip);
    const trunkAngle = calcAngle(lm[LM.sh[s]], lm[LM.hip[s]], lm[LM.kn[s]]);

    const phase: MovementPhaseState = trunkAngle < 96 ? 'peak' : trunkAngle > 122 ? 'start' : 'neutral';
    const phaseLabel =
      phase === 'peak' ? 'Crunched Up' : phase === 'start' ? 'Floor Setup' : 'Curling';

    return { metric: trunkAngle, phase, phaseLabel, isGoodForm: true };
  },
};

const legraise: PoseRule = {
  id: 'legraise',
  displayName: 'Lying Leg Raises',
  mode: 'rep',
  cameraOrientation: 'side',
  minVisibility: 0.45,
  requiredEitherSide: [
    [11, 23, 27],
    [12, 24, 28],
  ],
  framingHint: 'Place the camera low to your side so your torso and legs are visible.',
  analyze: (lm) => {
    const s = bestSide(lm, LM.hip);
    const hipAngle = calcAngle(lm[LM.sh[s]], lm[LM.hip[s]], lm[LM.an[s]]);

    const phase: MovementPhaseState = hipAngle < 112 ? 'peak' : hipAngle > 152 ? 'start' : 'neutral';
    const phaseLabel =
      phase === 'peak' ? 'Legs Raised' : phase === 'start' ? 'Lowered' : 'Moving';

    return { metric: hipAngle, phase, phaseLabel, isGoodForm: true };
  },
};

const calfraise: PoseRule = {
  id: 'calfraise',
  displayName: 'Calf Raises',
  mode: 'rep',
  cameraOrientation: 'side',
  minVisibility: 0.5,
  requiredEitherSide: [
    [27, 29, 31],
    [28, 30, 32],
  ],
  framingHint: 'Place the camera so your ankles and feet are clearly visible.',
  analyze: (lm) => {
    const s = bestSide(lm, LM.an);
    const heelLift = lm[LM.foot[s]].y - lm[LM.heel[s]].y;

    const phase: MovementPhaseState = heelLift > 0.022 ? 'peak' : heelLift < 0.008 ? 'start' : 'neutral';
    const phaseLabel = phase === 'peak' ? 'Heels Raised' : 'Flat Foot';

    return { metric: heelLift, phase, phaseLabel, isGoodForm: true };
  },
};

const necktilt: PoseRule = {
  id: 'necktilt',
  displayName: 'Neck Tilt',
  mode: 'hold',
  cameraOrientation: 'front',
  minVisibility: 0.5,
  requiredAll: [7, 8, 11, 12],

  framingHint:
    'Face the camera straight on with your head and shoulders visible.',

  analyze: (lm) => {
    const l = lm[7];
    const r = lm[8];

    const roll =
      Math.abs((Math.atan2(r.y - l.y, r.x - l.x) * 180) / Math.PI);

    const tilt = Math.min(roll, 180 - roll);
    const shDiff = Math.abs(lm[11].y - lm[12].y);

    let issue: string | undefined;
    let issueSeverity: IssueSeverity | undefined;

    if (shDiff > 0.045) {
      issue = "Keep your shoulders level, don't lift them.";
      issueSeverity = 'form';
    }

    const isTilted = tilt > 8;

    const phase: MovementPhaseState = isTilted
      ? 'hold'
      : 'neutral';

    const phaseLabel = isTilted
      ? 'Gentle Neck Tilt'
      : 'Neutral Position';

    return {
      metric: tilt,
      phase,
      phaseLabel,
      issue,
      issueSeverity,
      isGoodForm: !issue,
    };
  },
};
const standingstretch: PoseRule = {
  id: 'standingstretch',
  displayName: 'Standing Mobility & Stretch',
  mode: 'rep',
  cameraOrientation: 'front',
  minVisibility: 0.45,
  requiredAll: [11, 12, 13, 14, 15, 16],

  framingHint:
    'Face the camera with your full upper body visible. Keep your shoulders, elbows, and wrists in frame.',

  analyze: (lm) => {
    const leftRaised = lm[15].y < lm[11].y - 0.08;
    const rightRaised = lm[16].y < lm[12].y - 0.08;

    const bothRaised = leftRaised && rightRaised;

    const bothLowered =
      lm[15].y > lm[11].y + 0.02 &&
      lm[16].y > lm[12].y + 0.02;

    const armDifference = Math.abs(lm[15].y - lm[16].y);

    let issue: string | undefined;
    let issueSeverity: IssueSeverity | undefined;

    if (armDifference > 0.18) {
      issue = 'Try to raise both arms evenly.';
      issueSeverity = 'form';
    }

    const phase: MovementPhaseState = bothRaised
      ? 'peak'
      : bothLowered
      ? 'start'
      : 'neutral';

    const phaseLabel = bothRaised
      ? 'Overhead Reach'
      : bothLowered
      ? 'Relaxed Position'
      : 'Raising Arms';

    return {
      metric: armDifference,
      phase,
      phaseLabel,
      issue,
      issueSeverity,
      isGoodForm: !issue,
    };
  },
};
const catcow: PoseRule = {
  id: 'catcow',
  displayName: 'Cat-Cow',
  mode: 'rep',
  cameraOrientation: 'side',
  minVisibility: 0.45,
  requiredEitherSide: [
    [11, 15, 23, 25],
    [12, 16, 24, 26],
  ],
  framingHint: 'Place the camera low to your side so your shoulders, wrists, hips, and knees are visible.',
  analyze: (lm) => {
    const s = bestSide(lm, LM.hip);
    const torsoCurve = lm[LM.sh[s]].y - lm[LM.hip[s]].y;
    const earDrop = lm[LM.ear[s]].y - lm[LM.sh[s]].y;
    const isCat = earDrop > 0.015 || torsoCurve < -0.02;
    const isCow = earDrop < -0.035;

    const phase: MovementPhaseState = isCat ? 'peak' : isCow ? 'start' : 'neutral';
    const phaseLabel = isCat ? 'Cat (Flexion)' : isCow ? 'Cow (Extension)' : 'Tabletop';

    return {
      metric: Math.round(earDrop * 1000) / 10,
      phase,
      phaseLabel,
      isGoodForm: true,
    };
  },
};

const downwarddog: PoseRule = {
  id: 'downwarddog',
  displayName: 'Downward Dog',
  mode: 'hold',
  cameraOrientation: 'side',
  minVisibility: 0.45,
  requiredEitherSide: [
    [11, 15, 23, 27],
    [12, 16, 24, 28],
  ],
  framingHint: 'Place the camera low to your side so your wrists, shoulders, hips, and ankles are visible.',
  analyze: (lm) => {
    const s = bestSide(lm, LM.hip);
    const hipAboveShoulder = lm[LM.hip[s]].y < lm[LM.sh[s]].y - 0.06;
    const hipAboveAnkle = lm[LM.hip[s]].y < lm[LM.an[s]].y - 0.12;
    const hipAngle = calcAngle(lm[LM.sh[s]], lm[LM.hip[s]], lm[LM.an[s]]);

    let issue: string | undefined;
    let issueSeverity: IssueSeverity | undefined;
    if (!hipAboveShoulder || !hipAboveAnkle) {
      issue = 'Press your hips up and back into an inverted V.';
      issueSeverity = 'setup';
    } else if (hipAngle > 125) {
      issue = 'Lift your hips higher to lengthen your spine.';
      issueSeverity = 'form';
    }

    const inHold = hipAboveShoulder && hipAboveAnkle && hipAngle <= 125;
    return {
      metric: hipAngle,
      phase: inHold ? 'hold' : 'neutral',
      phaseLabel: inHold ? 'Inverted V Hold' : 'Adjusting',
      issue,
      issueSeverity,
      isGoodForm: inHold,
    };
  },
};

const childspose: PoseRule = {
  id: 'childspose',
  displayName: "Child's Pose",
  mode: 'hold',
  cameraOrientation: 'side',
  minVisibility: 0.45,
  requiredEitherSide: [
    [11, 23, 25, 27],
    [12, 24, 26, 28],
  ],
  framingHint: 'Place the camera low to your side at floor level.',
  analyze: (lm) => {
    const s = bestSide(lm, LM.hip);
    const hipToAnkleDist = Math.hypot(
      lm[LM.hip[s]].x - lm[LM.an[s]].x,
      lm[LM.hip[s]].y - lm[LM.an[s]].y
    );
    const torsoLow = lm[LM.sh[s]].y > lm[LM.hip[s]].y - 0.08;

    let issue: string | undefined;
    let issueSeverity: IssueSeverity | undefined;
    if (!torsoLow || hipToAnkleDist > 0.35) {
      issue = 'Sink your hips gently back toward your heels.';
      issueSeverity = 'form';
    }

    const inHold = torsoLow && hipToAnkleDist <= 0.35;
    return {
      metric: Math.round(hipToAnkleDist * 100),
      phase: inHold ? 'hold' : 'neutral',
      phaseLabel: inHold ? 'Restorative Hold' : 'Settling In',
      issue,
      issueSeverity,
      isGoodForm: inHold,
    };
  },
};

const birddog: PoseRule = {
  id: 'birddog',
  displayName: 'Bird Dog',
  mode: 'rep',
  cameraOrientation: 'side',
  minVisibility: 0.45,
  requiredEitherSide: [
    [11, 15, 23, 27],
    [12, 16, 24, 28],
  ],
  framingHint: 'Place the camera low to your side so your extended arm and leg stay in frame.',
  analyze: (lm) => {
    const s = bestSide(lm, LM.hip);
    const wristExtended = Math.abs(lm[LM.wr[s]].y - lm[LM.sh[s]].y) < 0.14;
    const ankleExtended = Math.abs(lm[LM.an[s]].y - lm[LM.hip[s]].y) < 0.14;

    const phase: MovementPhaseState =
      wristExtended && ankleExtended ? 'peak' : !wristExtended && !ankleExtended ? 'start' : 'neutral';
    const phaseLabel =
      phase === 'peak' ? 'Extended Balance' : phase === 'start' ? 'Tabletop' : 'Moving';

    return {
      metric: Math.round(Math.abs(lm[LM.an[s]].y - lm[LM.hip[s]].y) * 100),
      phase,
      phaseLabel,
      isGoodForm: true,
    };
  },
};

const RULES: Record<string, PoseRule> = {
  squat,
  pushup,
  lunge,
  plank,
  sideplank,
  wallsit,
  glutebridge,
  shoulderpress,
  bicepcurl,
  jumpingjack,
  highknees,
  crunch,
  legraise,
  calfraise,
  necktilt,
  standingstretch,
  catcow,
  downwarddog,
  childspose,
  birddog,
};

export const getPoseRule = (key: string | null | undefined): PoseRule | null => {
  if (!key) return null;
  return RULES[key] ?? null;
};
