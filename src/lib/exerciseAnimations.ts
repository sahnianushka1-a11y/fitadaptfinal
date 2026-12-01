import type { BodyOrientation } from '@/types';

export interface Point2D {
  x: number;
  y: number;
}

export interface TrainerPose {
  head: Point2D;
  neck: Point2D;
  shoulderL: Point2D;
  shoulderR: Point2D;
  elbowL: Point2D;
  elbowR: Point2D;
  wristL: Point2D;
  wristR: Point2D;
  handL: Point2D;
  handR: Point2D;
  hipL: Point2D;
  hipR: Point2D;
  kneeL: Point2D;
  kneeR: Point2D;
  ankleL: Point2D;
  ankleR: Point2D;
  footL: Point2D;
  footR: Point2D;
}

export interface AnimationKeyframe {
  /** Normalized time 0..1 within the cycle */
  t: number;
  phaseName: string;
  phaseCue: string;
  pose: TrainerPose;
}

export interface ExerciseAnimationSpec {
  key: string;
  title: string;
  orientation: BodyOrientation;
  cycleDurationMs: number;
  hasMat?: boolean;
  hasWall?: boolean;
  keyframes: AnimationKeyframe[];
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpPt = (a: Point2D, b: Point2D, t: number): Point2D => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
});

const smoothstep = (t: number) => t * t * (3 - 2 * t);

function sidePose(p: {
  head: [number, number];
  neck: [number, number];
  sh: [number, number];
  el: [number, number];
  wr: [number, number];
  ha: [number, number];
  hip: [number, number];
  kn: [number, number];
  an: [number, number];
  ft: [number, number];
  elFar?: [number, number];
  wrFar?: [number, number];
  haFar?: [number, number];
  knFar?: [number, number];
  anFar?: [number, number];
  ftFar?: [number, number];
  shOffset?: [number, number];
  hipOffset?: [number, number];
}): TrainerPose {
  const so = p.shOffset ?? [-0.015, -0.008];
  const ho = p.hipOffset ?? [-0.015, -0.005];
  const pt = (v: [number, number]): Point2D => ({ x: v[0], y: v[1] });
  const off = (v: [number, number], d: [number, number]): Point2D => ({
    x: v[0] + d[0],
    y: v[1] + d[1],
  });

  return {
    head: pt(p.head),
    neck: pt(p.neck),
    shoulderR: pt(p.sh),
    shoulderL: off(p.sh, so),
    elbowR: pt(p.el),
    elbowL: p.elFar ? pt(p.elFar) : off(p.el, so),
    wristR: pt(p.wr),
    wristL: p.wrFar ? pt(p.wrFar) : off(p.wr, so),
    handR: pt(p.ha),
    handL: p.haFar ? pt(p.haFar) : off(p.ha, so),
    hipR: pt(p.hip),
    hipL: off(p.hip, ho),
    kneeR: pt(p.kn),
    kneeL: p.knFar ? pt(p.knFar) : off(p.kn, ho),
    ankleR: pt(p.an),
    ankleL: p.anFar ? pt(p.anFar) : off(p.an, ho),
    footR: pt(p.ft),
    footL: p.ftFar ? pt(p.ftFar) : off(p.ft, ho),
  };
}

function frontPose(p: {
  head: [number, number];
  neck: [number, number];
  shL: [number, number];
  shR: [number, number];
  elL: [number, number];
  elR: [number, number];
  wrL: [number, number];
  wrR: [number, number];
  haL?: [number, number];
  haR?: [number, number];
  hipL: [number, number];
  hipR: [number, number];
  knL: [number, number];
  knR: [number, number];
  anL: [number, number];
  anR: [number, number];
  ftL?: [number, number];
  ftR?: [number, number];
}): TrainerPose {
  const pt = (v: [number, number]): Point2D => ({ x: v[0], y: v[1] });
  const hand = (wr: [number, number], el: [number, number]): Point2D => ({
    x: wr[0] + (wr[0] - el[0]) * 0.16,
    y: wr[1] + (wr[1] - el[1]) * 0.16,
  });
  const foot = (an: [number, number], dir: number): Point2D => ({
    x: an[0] + dir * 0.035,
    y: an[1] + 0.015,
  });

  return {
    head: pt(p.head),
    neck: pt(p.neck),
    shoulderL: pt(p.shL),
    shoulderR: pt(p.shR),
    elbowL: pt(p.elL),
    elbowR: pt(p.elR),
    wristL: pt(p.wrL),
    wristR: pt(p.wrR),
    handL: p.haL ? pt(p.haL) : hand(p.wrL, p.elL),
    handR: p.haR ? pt(p.haR) : hand(p.wrR, p.elR),
    hipL: pt(p.hipL),
    hipR: pt(p.hipR),
    kneeL: pt(p.knL),
    kneeR: pt(p.knR),
    ankleL: pt(p.anL),
    ankleR: pt(p.anR),
    footL: p.ftL ? pt(p.ftL) : foot(p.anL, -1),
    footR: p.ftR ? pt(p.ftR) : foot(p.anR, 1),
  };
}

// ------------------------------------------------------------
// PROCEDURAL EXERCISE ANIMATION REGISTRY
// ------------------------------------------------------------

const SQUAT_UP = sidePose({
  head: [0.50, 0.16],
  neck: [0.50, 0.23],
  sh: [0.49, 0.27],
  el: [0.51, 0.40],
  wr: [0.53, 0.51],
  ha: [0.54, 0.54],
  hip: [0.48, 0.49],
  kn: [0.50, 0.67],
  an: [0.49, 0.84],
  ft: [0.55, 0.85],
});

const SQUAT_DOWN = sidePose({
  head: [0.51, 0.34],
  neck: [0.49, 0.41],
  sh: [0.47, 0.44],
  el: [0.60, 0.43],
  wr: [0.71, 0.42],
  ha: [0.74, 0.42],
  hip: [0.35, 0.63],
  kn: [0.54, 0.64],
  an: [0.49, 0.84],
  ft: [0.55, 0.85],
});

const PUSHUP_UP = sidePose({
  head: [0.78, 0.48],
  neck: [0.73, 0.52],
  sh: [0.70, 0.55],
  el: [0.70, 0.69],
  wr: [0.70, 0.84],
  ha: [0.74, 0.85],
  hip: [0.46, 0.66],
  kn: [0.31, 0.74],
  an: [0.16, 0.82],
  ft: [0.14, 0.85],
  shOffset: [0.015, -0.012],
  hipOffset: [0.012, -0.01],
});

const PUSHUP_DOWN = sidePose({
  head: [0.79, 0.67],
  neck: [0.74, 0.71],
  sh: [0.70, 0.73],
  el: [0.60, 0.72],
  wr: [0.70, 0.84],
  ha: [0.74, 0.85],
  hip: [0.44, 0.77],
  kn: [0.30, 0.80],
  an: [0.16, 0.83],
  ft: [0.14, 0.85],
  shOffset: [0.015, -0.012],
  hipOffset: [0.012, -0.01],
});

const LUNGE_UP = sidePose({
  head: [0.50, 0.16],
  neck: [0.50, 0.23],
  sh: [0.49, 0.27],
  el: [0.48, 0.39],
  wr: [0.50, 0.48],
  ha: [0.50, 0.51],
  hip: [0.49, 0.49],
  kn: [0.50, 0.67],
  an: [0.49, 0.84],
  ft: [0.55, 0.85],
});

const LUNGE_DOWN = sidePose({
  head: [0.50, 0.29],
  neck: [0.50, 0.36],
  sh: [0.49, 0.40],
  el: [0.47, 0.52],
  wr: [0.51, 0.57],
  ha: [0.52, 0.59],
  hip: [0.49, 0.60],
  kn: [0.65, 0.63],
  an: [0.65, 0.84],
  ft: [0.71, 0.85],
  knFar: [0.44, 0.80],
  anFar: [0.29, 0.82],
  ftFar: [0.27, 0.85],
});

const PLANK_HOLD_A = sidePose({
  head: [0.78, 0.60],
  neck: [0.73, 0.63],
  sh: [0.69, 0.66],
  el: [0.69, 0.82],
  wr: [0.77, 0.84],
  ha: [0.80, 0.84],
  hip: [0.45, 0.71],
  kn: [0.30, 0.76],
  an: [0.16, 0.81],
  ft: [0.14, 0.85],
});

const PLANK_HOLD_B = sidePose({
  head: [0.78, 0.595],
  neck: [0.73, 0.625],
  sh: [0.69, 0.655],
  el: [0.69, 0.82],
  wr: [0.77, 0.84],
  ha: [0.80, 0.84],
  hip: [0.45, 0.705],
  kn: [0.30, 0.758],
  an: [0.16, 0.81],
  ft: [0.14, 0.85],
});

const SIDE_PLANK_A = frontPose({
  head: [0.25, 0.54],
  neck: [0.31, 0.57],
  shL: [0.34, 0.60],
  shR: [0.35, 0.54],
  elL: [0.34, 0.83],
  elR: [0.42, 0.45],
  wrL: [0.43, 0.84],
  wrR: [0.51, 0.55],
  hipL: [0.54, 0.70],
  hipR: [0.54, 0.64],
  knL: [0.68, 0.76],
  knR: [0.68, 0.72],
  anL: [0.82, 0.83],
  anR: [0.82, 0.80],
  ftL: [0.84, 0.85],
  ftR: [0.84, 0.81],
});

const SIDE_PLANK_B = frontPose({
  head: [0.25, 0.525],
  neck: [0.31, 0.555],
  shL: [0.34, 0.585],
  shR: [0.35, 0.525],
  elL: [0.34, 0.83],
  elR: [0.42, 0.42],
  wrL: [0.43, 0.84],
  wrR: [0.51, 0.52],
  hipL: [0.54, 0.685],
  hipR: [0.54, 0.625],
  knL: [0.68, 0.75],
  knR: [0.68, 0.71],
  anL: [0.82, 0.83],
  anR: [0.82, 0.80],
  ftL: [0.84, 0.85],
  ftR: [0.84, 0.81],
});

const JACK_CLOSED = frontPose({
  head: [0.50, 0.16],
  neck: [0.50, 0.23],
  shL: [0.43, 0.27],
  shR: [0.57, 0.27],
  elL: [0.41, 0.39],
  elR: [0.59, 0.39],
  wrL: [0.40, 0.50],
  wrR: [0.60, 0.50],
  hipL: [0.46, 0.49],
  hipR: [0.54, 0.49],
  knL: [0.47, 0.67],
  knR: [0.53, 0.67],
  anL: [0.47, 0.84],
  anR: [0.53, 0.84],
});

const JACK_OPEN = frontPose({
  head: [0.50, 0.14],
  neck: [0.50, 0.21],
  shL: [0.43, 0.25],
  shR: [0.57, 0.25],
  elL: [0.34, 0.15],
  elR: [0.66, 0.15],
  wrL: [0.45, 0.07],
  wrR: [0.55, 0.07],
  hipL: [0.46, 0.47],
  hipR: [0.54, 0.47],
  knL: [0.40, 0.65],
  knR: [0.60, 0.65],
  anL: [0.35, 0.83],
  anR: [0.65, 0.83],
});

const HIGH_KNEES_LEFT = frontPose({
  head: [0.50, 0.16],
  neck: [0.50, 0.23],
  shL: [0.43, 0.27],
  shR: [0.57, 0.27],
  elL: [0.39, 0.38],
  elR: [0.60, 0.36],
  wrL: [0.41, 0.46],
  wrR: [0.61, 0.28],
  hipL: [0.46, 0.49],
  hipR: [0.54, 0.49],
  knL: [0.44, 0.48],
  knR: [0.54, 0.67],
  anL: [0.44, 0.64],
  anR: [0.54, 0.84],
});

const HIGH_KNEES_RIGHT = frontPose({
  head: [0.50, 0.16],
  neck: [0.50, 0.23],
  shL: [0.43, 0.27],
  shR: [0.57, 0.27],
  elL: [0.40, 0.36],
  elR: [0.61, 0.38],
  wrL: [0.39, 0.28],
  wrR: [0.59, 0.46],
  hipL: [0.46, 0.49],
  hipR: [0.54, 0.49],
  knL: [0.46, 0.67],
  knR: [0.56, 0.48],
  anL: [0.46, 0.84],
  anR: [0.56, 0.64],
});

const BRIDGE_DOWN = sidePose({
  head: [0.22, 0.79],
  neck: [0.28, 0.81],
  sh: [0.32, 0.82],
  el: [0.41, 0.84],
  wr: [0.50, 0.84],
  ha: [0.53, 0.84],
  hip: [0.53, 0.82],
  kn: [0.65, 0.64],
  an: [0.73, 0.84],
  ft: [0.79, 0.85],
});

const BRIDGE_UP = sidePose({
  head: [0.22, 0.79],
  neck: [0.28, 0.81],
  sh: [0.32, 0.81],
  el: [0.41, 0.84],
  wr: [0.50, 0.84],
  ha: [0.53, 0.84],
  hip: [0.51, 0.68],
  kn: [0.65, 0.62],
  an: [0.73, 0.84],
  ft: [0.79, 0.85],
});

const PRESS_DOWN = frontPose({
  head: [0.50, 0.18],
  neck: [0.50, 0.25],
  shL: [0.42, 0.29],
  shR: [0.58, 0.29],
  elL: [0.32, 0.31],
  elR: [0.68, 0.31],
  wrL: [0.34, 0.19],
  wrR: [0.66, 0.19],
  hipL: [0.46, 0.51],
  hipR: [0.54, 0.51],
  knL: [0.46, 0.68],
  knR: [0.54, 0.68],
  anL: [0.46, 0.84],
  anR: [0.54, 0.84],
});

const PRESS_UP = frontPose({
  head: [0.50, 0.18],
  neck: [0.50, 0.25],
  shL: [0.42, 0.29],
  shR: [0.58, 0.29],
  elL: [0.40, 0.17],
  elR: [0.60, 0.17],
  wrL: [0.42, 0.06],
  wrR: [0.58, 0.06],
  hipL: [0.46, 0.51],
  hipR: [0.54, 0.51],
  knL: [0.46, 0.68],
  knR: [0.54, 0.68],
  anL: [0.46, 0.84],
  anR: [0.54, 0.84],
});

const CURL_DOWN = sidePose({
  head: [0.50, 0.16],
  neck: [0.50, 0.23],
  sh: [0.49, 0.27],
  el: [0.50, 0.40],
  wr: [0.52, 0.52],
  ha: [0.53, 0.55],
  hip: [0.49, 0.49],
  kn: [0.50, 0.67],
  an: [0.49, 0.84],
  ft: [0.55, 0.85],
});

const CURL_UP = sidePose({
  head: [0.50, 0.16],
  neck: [0.50, 0.23],
  sh: [0.49, 0.27],
  el: [0.51, 0.40],
  wr: [0.56, 0.28],
  ha: [0.55, 0.26],
  hip: [0.49, 0.49],
  kn: [0.50, 0.67],
  an: [0.49, 0.84],
  ft: [0.55, 0.85],
});

const CLIMBER_LEFT = sidePose({
  head: [0.76, 0.50],
  neck: [0.71, 0.54],
  sh: [0.68, 0.57],
  el: [0.69, 0.70],
  wr: [0.70, 0.84],
  ha: [0.74, 0.85],
  hip: [0.45, 0.66],
  kn: [0.56, 0.68],
  an: [0.50, 0.82],
  ft: [0.54, 0.85],
  knFar: [0.30, 0.74],
  anFar: [0.16, 0.82],
  ftFar: [0.14, 0.85],
});

const CLIMBER_RIGHT = sidePose({
  head: [0.76, 0.50],
  neck: [0.71, 0.54],
  sh: [0.68, 0.57],
  el: [0.69, 0.70],
  wr: [0.70, 0.84],
  ha: [0.74, 0.85],
  hip: [0.45, 0.66],
  kn: [0.30, 0.74],
  an: [0.16, 0.82],
  ft: [0.14, 0.85],
  knFar: [0.56, 0.68],
  anFar: [0.50, 0.82],
  ftFar: [0.54, 0.85],
});

const CRUNCH_DOWN = sidePose({
  head: [0.22, 0.78],
  neck: [0.28, 0.81],
  sh: [0.33, 0.82],
  el: [0.27, 0.75],
  wr: [0.23, 0.78],
  ha: [0.22, 0.78],
  hip: [0.53, 0.82],
  kn: [0.65, 0.64],
  an: [0.74, 0.84],
  ft: [0.80, 0.85],
});

const CRUNCH_UP = sidePose({
  head: [0.36, 0.56],
  neck: [0.39, 0.62],
  sh: [0.41, 0.66],
  el: [0.46, 0.58],
  wr: [0.38, 0.56],
  ha: [0.37, 0.56],
  hip: [0.53, 0.82],
  kn: [0.65, 0.64],
  an: [0.74, 0.84],
  ft: [0.80, 0.85],
});

const WALLSIT_HOLD_A = sidePose({
  head: [0.32, 0.34],
  neck: [0.32, 0.41],
  sh: [0.32, 0.45],
  el: [0.35, 0.56],
  wr: [0.43, 0.61],
  ha: [0.46, 0.61],
  hip: [0.32, 0.65],
  kn: [0.52, 0.65],
  an: [0.52, 0.84],
  ft: [0.58, 0.85],
});

const WALLSIT_HOLD_B = sidePose({
  head: [0.32, 0.345],
  neck: [0.32, 0.415],
  sh: [0.32, 0.455],
  el: [0.35, 0.565],
  wr: [0.43, 0.615],
  ha: [0.46, 0.615],
  hip: [0.32, 0.655],
  kn: [0.52, 0.655],
  an: [0.52, 0.84],
  ft: [0.58, 0.85],
});

const CALF_DOWN = sidePose({
  head: [0.50, 0.17],
  neck: [0.50, 0.24],
  sh: [0.49, 0.28],
  el: [0.49, 0.40],
  wr: [0.50, 0.50],
  ha: [0.50, 0.53],
  hip: [0.49, 0.50],
  kn: [0.50, 0.67],
  an: [0.49, 0.84],
  ft: [0.55, 0.85],
});

const CALF_UP = sidePose({
  head: [0.50, 0.12],
  neck: [0.50, 0.19],
  sh: [0.49, 0.23],
  el: [0.49, 0.35],
  wr: [0.50, 0.45],
  ha: [0.50, 0.48],
  hip: [0.49, 0.45],
  kn: [0.50, 0.62],
  an: [0.49, 0.78],
  ft: [0.54, 0.85],
});

const BURPEE_STAND = sidePose({
  head: [0.50, 0.15],
  neck: [0.50, 0.22],
  sh: [0.49, 0.26],
  el: [0.50, 0.15],
  wr: [0.50, 0.06],
  ha: [0.50, 0.04],
  hip: [0.49, 0.48],
  kn: [0.50, 0.66],
  an: [0.49, 0.84],
  ft: [0.55, 0.85],
});

const BURPEE_SQUAT = sidePose({
  head: [0.54, 0.47],
  neck: [0.51, 0.52],
  sh: [0.49, 0.56],
  el: [0.53, 0.70],
  wr: [0.56, 0.84],
  ha: [0.60, 0.85],
  hip: [0.37, 0.70],
  kn: [0.49, 0.71],
  an: [0.45, 0.84],
  ft: [0.51, 0.85],
});

const BURPEE_PLANK = sidePose({
  head: [0.78, 0.52],
  neck: [0.73, 0.55],
  sh: [0.69, 0.58],
  el: [0.70, 0.71],
  wr: [0.70, 0.84],
  ha: [0.74, 0.85],
  hip: [0.45, 0.67],
  kn: [0.30, 0.74],
  an: [0.16, 0.82],
  ft: [0.14, 0.85],
});

const TRICEP_BENT = sidePose({
  head: [0.50, 0.17],
  neck: [0.50, 0.24],
  sh: [0.49, 0.28],
  el: [0.50, 0.14],
  wr: [0.42, 0.22],
  ha: [0.41, 0.24],
  hip: [0.49, 0.50],
  kn: [0.50, 0.67],
  an: [0.49, 0.84],
  ft: [0.55, 0.85],
});

const TRICEP_EXTENDED = sidePose({
  head: [0.50, 0.17],
  neck: [0.50, 0.24],
  sh: [0.49, 0.28],
  el: [0.50, 0.14],
  wr: [0.50, 0.05],
  ha: [0.50, 0.03],
  hip: [0.49, 0.50],
  kn: [0.50, 0.67],
  an: [0.49, 0.84],
  ft: [0.55, 0.85],
});

const LEGRAISE_DOWN = sidePose({
  head: [0.20, 0.79],
  neck: [0.26, 0.81],
  sh: [0.30, 0.82],
  el: [0.39, 0.84],
  wr: [0.48, 0.84],
  ha: [0.51, 0.84],
  hip: [0.50, 0.82],
  kn: [0.66, 0.80],
  an: [0.82, 0.78],
  ft: [0.84, 0.74],
});

const LEGRAISE_UP = sidePose({
  head: [0.20, 0.79],
  neck: [0.26, 0.81],
  sh: [0.30, 0.82],
  el: [0.39, 0.84],
  wr: [0.48, 0.84],
  ha: [0.51, 0.84],
  hip: [0.50, 0.82],
  kn: [0.51, 0.64],
  an: [0.52, 0.46],
  ft: [0.56, 0.45],
});

const NECK_CENTER = frontPose({
  head: [0.50, 0.20],
  neck: [0.50, 0.29],
  shL: [0.39, 0.34],
  shR: [0.61, 0.34],
  elL: [0.36, 0.48],
  elR: [0.64, 0.48],
  wrL: [0.36, 0.60],
  wrR: [0.64, 0.60],
  hipL: [0.44, 0.56],
  hipR: [0.56, 0.56],
  knL: [0.45, 0.71],
  knR: [0.55, 0.71],
  anL: [0.45, 0.84],
  anR: [0.55, 0.84],
});

const NECK_LEFT = frontPose({
  head: [0.44, 0.22],
  neck: [0.50, 0.29],
  shL: [0.39, 0.34],
  shR: [0.61, 0.34],
  elL: [0.36, 0.48],
  elR: [0.64, 0.48],
  wrL: [0.36, 0.60],
  wrR: [0.64, 0.60],
  hipL: [0.44, 0.56],
  hipR: [0.56, 0.56],
  knL: [0.45, 0.71],
  knR: [0.55, 0.71],
  anL: [0.45, 0.84],
  anR: [0.55, 0.84],
});

const NECK_RIGHT = frontPose({
  head: [0.56, 0.22],
  neck: [0.50, 0.29],
  shL: [0.39, 0.34],
  shR: [0.61, 0.34],
  elL: [0.36, 0.48],
  elR: [0.64, 0.48],
  wrL: [0.36, 0.60],
  wrR: [0.64, 0.60],
  hipL: [0.44, 0.56],
  hipR: [0.56, 0.56],
  knL: [0.45, 0.71],
  knR: [0.55, 0.71],
  anL: [0.45, 0.84],
  anR: [0.55, 0.84],
});

const STRETCH_REST = frontPose({
  head: [0.50, 0.17],
  neck: [0.50, 0.24],
  shL: [0.42, 0.28],
  shR: [0.58, 0.28],
  elL: [0.39, 0.40],
  elR: [0.61, 0.40],
  wrL: [0.38, 0.51],
  wrR: [0.62, 0.51],
  hipL: [0.46, 0.50],
  hipR: [0.54, 0.50],
  knL: [0.46, 0.67],
  knR: [0.54, 0.67],
  anL: [0.46, 0.84],
  anR: [0.54, 0.84],
});

const STRETCH_REACH = frontPose({
  head: [0.50, 0.16],
  neck: [0.50, 0.23],
  shL: [0.42, 0.27],
  shR: [0.58, 0.27],
  elL: [0.38, 0.15],
  elR: [0.62, 0.15],
  wrL: [0.44, 0.05],
  wrR: [0.56, 0.05],
  hipL: [0.46, 0.49],
  hipR: [0.54, 0.49],
  knL: [0.46, 0.67],
  knR: [0.54, 0.67],
  anL: [0.46, 0.84],
  anR: [0.54, 0.84],
});

export const ANIMATION_REGISTRY: Record<string, ExerciseAnimationSpec> = {
  squat: {
    key: 'squat',
    title: 'Bodyweight Squat',
    orientation: 'side',
    cycleDurationMs: 3000,
    keyframes: [
      { t: 0.0, phaseName: 'Starting Position', phaseCue: 'Stand tall, feet shoulder-width apart.', pose: SQUAT_UP },
      { t: 0.42, phaseName: 'Lowering', phaseCue: 'Push hips back, keep chest lifted.', pose: SQUAT_DOWN },
      { t: 0.58, phaseName: 'Bottom Hold', phaseCue: 'Thighs parallel, heels planted.', pose: SQUAT_DOWN },
      { t: 0.92, phaseName: 'Drive Up', phaseCue: 'Press through heels to stand tall.', pose: SQUAT_UP },
      { t: 1.0, phaseName: 'Starting Position', phaseCue: 'Stand tall, brace core.', pose: SQUAT_UP },
    ],
  },
  pushup: {
    key: 'pushup',
    title: 'Push-Up',
    orientation: 'floor-side',
    cycleDurationMs: 2800,
    hasMat: true,
    keyframes: [
      { t: 0.0, phaseName: 'High Plank', phaseCue: 'Hands under shoulders, body straight.', pose: PUSHUP_UP },
      { t: 0.42, phaseName: 'Lowering', phaseCue: 'Lower chest with elbows at 45°.', pose: PUSHUP_DOWN },
      { t: 0.58, phaseName: 'Bottom Hold', phaseCue: 'Keep hips level, core braced.', pose: PUSHUP_DOWN },
      { t: 0.92, phaseName: 'Press Up', phaseCue: 'Drive through palms to extend arms.', pose: PUSHUP_UP },
      { t: 1.0, phaseName: 'High Plank', phaseCue: 'Reset straight body line.', pose: PUSHUP_UP },
    ],
  },
  lunge: {
    key: 'lunge',
    title: 'Lunge',
    orientation: 'side',
    cycleDurationMs: 3000,
    keyframes: [
      { t: 0.0, phaseName: 'Starting Stance', phaseCue: 'Stand tall, core engaged.', pose: LUNGE_UP },
      { t: 0.42, phaseName: 'Step & Lower', phaseCue: 'Lower both knees toward 90°.', pose: LUNGE_DOWN },
      { t: 0.58, phaseName: 'Bottom Hold', phaseCue: 'Front shin vertical, torso upright.', pose: LUNGE_DOWN },
      { t: 0.92, phaseName: 'Return', phaseCue: 'Push through front heel to stand.', pose: LUNGE_UP },
      { t: 1.0, phaseName: 'Starting Stance', phaseCue: 'Stand tall.', pose: LUNGE_UP },
    ],
  },
  plank: {
    key: 'plank',
    title: 'Forearm Plank',
    orientation: 'floor-side',
    cycleDurationMs: 3200,
    hasMat: true,
    keyframes: [
      { t: 0.0, phaseName: 'Isometric Hold', phaseCue: 'Keep shoulders, hips, and ankles aligned.', pose: PLANK_HOLD_A },
      { t: 0.5, phaseName: 'Steady Breathing', phaseCue: 'Brace core and glutes, breathe smoothly.', pose: PLANK_HOLD_B },
      { t: 1.0, phaseName: 'Isometric Hold', phaseCue: 'Maintain neutral spine.', pose: PLANK_HOLD_A },
    ],
  },
  sideplank: {
    key: 'sideplank',
    title: 'Side Plank',
    orientation: 'floor-front',
    cycleDurationMs: 3200,
    hasMat: true,
    keyframes: [
      { t: 0.0, phaseName: 'Lateral Hold', phaseCue: 'Lift hips high, elbow under shoulder.', pose: SIDE_PLANK_A },
      { t: 0.5, phaseName: 'Steady Hold', phaseCue: 'Keep body in a straight diagonal line.', pose: SIDE_PLANK_B },
      { t: 1.0, phaseName: 'Lateral Hold', phaseCue: 'Hold steady and breathe.', pose: SIDE_PLANK_A },
    ],
  },
  jumpingjack: {
    key: 'jumpingjack',
    title: 'Jumping Jacks',
    orientation: 'front',
    cycleDurationMs: 1400,
    keyframes: [
      { t: 0.0, phaseName: 'Closed Stance', phaseCue: 'Feet together, arms by sides.', pose: JACK_CLOSED },
      { t: 0.45, phaseName: 'Open Star', phaseCue: 'Jump wide and reach arms overhead.', pose: JACK_OPEN },
      { t: 0.55, phaseName: 'Peak Extension', phaseCue: 'Land softly on balls of feet.', pose: JACK_OPEN },
      { t: 1.0, phaseName: 'Closed Stance', phaseCue: 'Return smoothly to center.', pose: JACK_CLOSED },
    ],
  },
  highknees: {
    key: 'highknees',
    title: 'High Knees',
    orientation: 'front',
    cycleDurationMs: 1100,
    keyframes: [
      { t: 0.0, phaseName: 'Left Knee Drive', phaseCue: 'Drive left knee to hip height.', pose: HIGH_KNEES_LEFT },
      { t: 0.5, phaseName: 'Right Knee Drive', phaseCue: 'Switch quickly, keep chest tall.', pose: HIGH_KNEES_RIGHT },
      { t: 1.0, phaseName: 'Left Knee Drive', phaseCue: 'Stay light on your feet.', pose: HIGH_KNEES_LEFT },
    ],
  },
  glutebridge: {
    key: 'glutebridge',
    title: 'Glute Bridge',
    orientation: 'floor-side',
    cycleDurationMs: 2800,
    hasMat: true,
    keyframes: [
      { t: 0.0, phaseName: 'Floor Setup', phaseCue: 'Knees bent, heels planted hip-width.', pose: BRIDGE_DOWN },
      { t: 0.40, phaseName: 'Bridge Up', phaseCue: 'Drive through heels, lift hips.', pose: BRIDGE_UP },
      { t: 0.62, phaseName: 'Top Squeeze', phaseCue: 'Squeeze glutes, avoid overarching.', pose: BRIDGE_UP },
      { t: 1.0, phaseName: 'Lower', phaseCue: 'Lower hips slowly to the mat.', pose: BRIDGE_DOWN },
    ],
  },
  shoulderpress: {
    key: 'shoulderpress',
    title: 'Shoulder Press',
    orientation: 'front',
    cycleDurationMs: 2600,
    keyframes: [
      { t: 0.0, phaseName: 'Rack Position', phaseCue: 'Hands at shoulder height, ribs down.', pose: PRESS_DOWN },
      { t: 0.42, phaseName: 'Press Overhead', phaseCue: 'Press straight up overhead.', pose: PRESS_UP },
      { t: 0.58, phaseName: 'Top Lockout', phaseCue: 'Keep shoulders away from ears.', pose: PRESS_UP },
      { t: 1.0, phaseName: 'Lower', phaseCue: 'Lower elbows with control.', pose: PRESS_DOWN },
    ],
  },
  bicepcurl: {
    key: 'bicepcurl',
    title: 'Bicep Curl',
    orientation: 'side',
    cycleDurationMs: 2500,
    keyframes: [
      { t: 0.0, phaseName: 'Extended', phaseCue: 'Arms long, elbows pinned to sides.', pose: CURL_DOWN },
      { t: 0.42, phaseName: 'Curl Up', phaseCue: 'Curl hands toward shoulders.', pose: CURL_UP },
      { t: 0.56, phaseName: 'Top Squeeze', phaseCue: 'Squeeze biceps without swinging.', pose: CURL_UP },
      { t: 1.0, phaseName: 'Lower', phaseCue: 'Lower slowly to full extension.', pose: CURL_DOWN },
    ],
  },
  mountainclimber: {
    key: 'mountainclimber',
    title: 'Mountain Climbers',
    orientation: 'floor-side',
    cycleDurationMs: 1200,
    hasMat: true,
    keyframes: [
      { t: 0.0, phaseName: 'Left Drive', phaseCue: 'Drive knee toward chest, hips steady.', pose: CLIMBER_LEFT },
      { t: 0.5, phaseName: 'Right Drive', phaseCue: 'Switch legs smoothly, shoulders over wrists.', pose: CLIMBER_RIGHT },
      { t: 1.0, phaseName: 'Left Drive', phaseCue: 'Keep core braced.', pose: CLIMBER_LEFT },
    ],
  },
  crunch: {
    key: 'crunch',
    title: 'Abdominal Crunch',
    orientation: 'floor-side',
    cycleDurationMs: 2600,
    hasMat: true,
    keyframes: [
      { t: 0.0, phaseName: 'Supine Setup', phaseCue: 'Back flat, fingertips behind ears.', pose: CRUNCH_DOWN },
      { t: 0.42, phaseName: 'Curl Up', phaseCue: 'Exhale and lift shoulder blades.', pose: CRUNCH_UP },
      { t: 0.58, phaseName: 'Peak Hold', phaseCue: 'Keep chin off chest, engage abs.', pose: CRUNCH_UP },
      { t: 1.0, phaseName: 'Lower', phaseCue: 'Lower smoothly with control.', pose: CRUNCH_DOWN },
    ],
  },
  wallsit: {
    key: 'wallsit',
    title: 'Wall Sit',
    orientation: 'side',
    cycleDurationMs: 3200,
    hasWall: true,
    keyframes: [
      { t: 0.0, phaseName: 'Isometric Hold', phaseCue: 'Back flat against wall, knees at 90°.', pose: WALLSIT_HOLD_A },
      { t: 0.5, phaseName: 'Steady Breathing', phaseCue: 'Keep weight in heels and breathe.', pose: WALLSIT_HOLD_B },
      { t: 1.0, phaseName: 'Isometric Hold', phaseCue: 'Hold strong posture.', pose: WALLSIT_HOLD_A },
    ],
  },
  calfraise: {
    key: 'calfraise',
    title: 'Calf Raises',
    orientation: 'side',
    cycleDurationMs: 2200,
    keyframes: [
      { t: 0.0, phaseName: 'Flat Foot', phaseCue: 'Stand tall, weight balanced.', pose: CALF_DOWN },
      { t: 0.40, phaseName: 'Heel Lift', phaseCue: 'Rise high onto balls of feet.', pose: CALF_UP },
      { t: 0.60, phaseName: 'Top Pause', phaseCue: 'Pause and squeeze calves.', pose: CALF_UP },
      { t: 1.0, phaseName: 'Lower', phaseCue: 'Lower heels slowly to floor.', pose: CALF_DOWN },
    ],
  },
  burpee: {
    key: 'burpee',
    title: 'Burpee',
    orientation: 'side',
    cycleDurationMs: 3400,
    keyframes: [
      { t: 0.0, phaseName: 'Tall Reach', phaseCue: 'Stand tall, reach overhead.', pose: BURPEE_STAND },
      { t: 0.25, phaseName: 'Squat Down', phaseCue: 'Plant hands firmly on the floor.', pose: BURPEE_SQUAT },
      { t: 0.50, phaseName: 'Plank', phaseCue: 'Step or jump feet back to plank.', pose: BURPEE_PLANK },
      { t: 0.75, phaseName: 'Return Squat', phaseCue: 'Bring feet back under hips.', pose: BURPEE_SQUAT },
      { t: 1.0, phaseName: 'Tall Reach', phaseCue: 'Drive up to standing.', pose: BURPEE_STAND },
    ],
  },
  tricepsextension: {
    key: 'tricepsextension',
    title: 'Overhead Triceps Extension',
    orientation: 'side',
    cycleDurationMs: 2500,
    keyframes: [
      { t: 0.0, phaseName: 'Flexed Behind Head', phaseCue: 'Keep upper arms vertical and still.', pose: TRICEP_BENT },
      { t: 0.42, phaseName: 'Extend Overhead', phaseCue: 'Straighten elbows smoothly upward.', pose: TRICEP_EXTENDED },
      { t: 0.58, phaseName: 'Top Squeeze', phaseCue: 'Lock out gently, ribs down.', pose: TRICEP_EXTENDED },
      { t: 1.0, phaseName: 'Lower', phaseCue: 'Bend elbows slowly behind head.', pose: TRICEP_BENT },
    ],
  },
  legraise: {
    key: 'legraise',
    title: 'Lying Leg Raises',
    orientation: 'floor-side',
    cycleDurationMs: 2800,
    hasMat: true,
    keyframes: [
      { t: 0.0, phaseName: 'Starting Hover', phaseCue: 'Press lower back into the mat.', pose: LEGRAISE_DOWN },
      { t: 0.42, phaseName: 'Lift Legs', phaseCue: 'Raise straight legs toward 90°.', pose: LEGRAISE_UP },
      { t: 0.58, phaseName: 'Top Control', phaseCue: 'Pause briefly without swinging.', pose: LEGRAISE_UP },
      { t: 1.0, phaseName: 'Lower Slowly', phaseCue: 'Lower legs slowly, keep back flat.', pose: LEGRAISE_DOWN },
    ],
  },
  necktilt: {
    key: 'necktilt',
    title: 'Gentle Neck Tilt',
    orientation: 'front',
    cycleDurationMs: 4000,
    keyframes: [
      { t: 0.0, phaseName: 'Neutral Center', phaseCue: 'Relax both shoulders down.', pose: NECK_CENTER },
      { t: 0.25, phaseName: 'Tilt Left', phaseCue: 'Gently tilt left ear toward shoulder.', pose: NECK_LEFT },
      { t: 0.50, phaseName: 'Return Center', phaseCue: 'Pass smoothly through center.', pose: NECK_CENTER },
      { t: 0.75, phaseName: 'Tilt Right', phaseCue: 'Gently tilt right ear toward shoulder.', pose: NECK_RIGHT },
      { t: 1.0, phaseName: 'Neutral Center', phaseCue: 'Breathe slowly.', pose: NECK_CENTER },
    ],
  },
  stretch: {
    key: 'stretch',
    title: 'Gentle Standing Stretch',
    orientation: 'front',
    cycleDurationMs: 4200,
    keyframes: [
      { t: 0.0, phaseName: 'Relaxed Stance', phaseCue: 'Stand tall and breathe in.', pose: STRETCH_REST },
      { t: 0.45, phaseName: 'Overhead Reach', phaseCue: 'Reach arms gently overhead.', pose: STRETCH_REACH },
      { t: 0.60, phaseName: 'Lengthen', phaseCue: 'Hold comfortably without forcing.', pose: STRETCH_REACH },
      { t: 1.0, phaseName: 'Exhale Release', phaseCue: 'Lower arms slowly.', pose: STRETCH_REST },
    ],
  },
};

export function getAnimationSpec(animationKey: string | null): ExerciseAnimationSpec | null {
  if (!animationKey) return null;
  return ANIMATION_REGISTRY[animationKey] ?? null;
}

export function interpolatePose(
  spec: ExerciseAnimationSpec,
  cycleProgress: number
): {
  pose: TrainerPose;
  phaseName: string;
  phaseCue: string;
  phaseIndex: number;
} {
  const t = ((cycleProgress % 1) + 1) % 1;
  const frames = spec.keyframes;

  let i = 0;
  while (i < frames.length - 1 && frames[i + 1].t < t) {
    i++;
  }

  const a = frames[i];
  const b = frames[Math.min(i + 1, frames.length - 1)];
  const span = Math.max(0.0001, b.t - a.t);
  const localT = smoothstep(Math.min(1, Math.max(0, (t - a.t) / span)));

  const pa = a.pose;
  const pb = b.pose;

  const pose: TrainerPose = {
    head: lerpPt(pa.head, pb.head, localT),
    neck: lerpPt(pa.neck, pb.neck, localT),
    shoulderL: lerpPt(pa.shoulderL, pb.shoulderL, localT),
    shoulderR: lerpPt(pa.shoulderR, pb.shoulderR, localT),
    elbowL: lerpPt(pa.elbowL, pb.elbowL, localT),
    elbowR: lerpPt(pa.elbowR, pb.elbowR, localT),
    wristL: lerpPt(pa.wristL, pb.wristL, localT),
    wristR: lerpPt(pa.wristR, pb.wristR, localT),
    handL: lerpPt(pa.handL, pb.handL, localT),
    handR: lerpPt(pa.handR, pb.handR, localT),
    hipL: lerpPt(pa.hipL, pb.hipL, localT),
    hipR: lerpPt(pa.hipR, pb.hipR, localT),
    kneeL: lerpPt(pa.kneeL, pb.kneeL, localT),
    kneeR: lerpPt(pa.kneeR, pb.kneeR, localT),
    ankleL: lerpPt(pa.ankleL, pb.ankleL, localT),
    ankleR: lerpPt(pa.ankleR, pb.ankleR, localT),
    footL: lerpPt(pa.footL, pb.footL, localT),
    footR: lerpPt(pa.footR, pb.footR, localT),
  };

  const activeFrame = localT > 0.6 ? b : a;
  return {
    pose,
    phaseName: activeFrame.phaseName,
    phaseCue: activeFrame.phaseCue,
    phaseIndex: i,
  };
}
