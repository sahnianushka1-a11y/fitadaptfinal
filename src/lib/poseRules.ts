export type P = { x: number; y: number; z?: number; visibility?: number };

export const angle = (a: P, b: P, c: P) => {
  const r = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
  const d = Math.abs((r * 180) / Math.PI);
  return d > 180 ? 360 - d : d;
};

// MediaPipe landmark indices (index 0 = left side, 1 = right side)
const L = {
  ear: [7, 8],
  sh: [11, 12],
  el: [13, 14],
  wr: [15, 16],
  hip: [23, 24],
  kn: [25, 26],
  an: [27, 28],
};

export type Analysis = {
  metric: number; // main angle being tracked
  phase: 'up' | 'down' | 'neutral';
  issue?: string; // form problem right now, if any
};

export type Rule = {
  name: string;
  analyze: (lm: P[]) => Analysis;
  repOn?: 'down-to-up'; // omit for hold-style moves like neck tilt
};

// pick the body side that is more visible
const side = (lm: P[], idx: number[]) =>
  (lm[idx[0]].visibility ?? 1) >= (lm[idx[1]].visibility ?? 1) ? 0 : 1;

const squat: Rule = {
  name: 'squat',
  repOn: 'down-to-up',
  analyze: (lm) => {
    const s = side(lm, L.kn);
    const knee = angle(lm[L.hip[s]], lm[L.kn[s]], lm[L.an[s]]);

    // torso lean: shoulder-hip vs vertical
    const sh = lm[L.sh[s]];
    const hp = lm[L.hip[s]];
    const lean = Math.abs((Math.atan2(sh.x - hp.x, hp.y - sh.y) * 180) / Math.PI);

    let issue: string | undefined;
    if (lean > 55) issue = 'Keep your chest up.';

    const phase = knee < 100 ? 'down' : knee > 160 ? 'up' : 'neutral';
    if (phase === 'neutral' && knee > 110 && knee < 130) issue ??= 'Go a little deeper.';

    return { metric: knee, phase, issue };
  },
};

const pushup: Rule = {
  name: 'pushup',
  repOn: 'down-to-up',
  analyze: (lm) => {
    const s = side(lm, L.el);
    const elbow = angle(lm[L.sh[s]], lm[L.el[s]], lm[L.wr[s]]);
    const body = angle(lm[L.sh[s]], lm[L.hip[s]], lm[L.an[s]]);

    let issue: string | undefined;
    if (body < 160) issue = 'Keep your hips in line with your body.';

    const phase = elbow < 90 ? 'down' : elbow > 155 ? 'up' : 'neutral';
    return { metric: elbow, phase, issue };
  },
};

const neckTilt: Rule = {
  name: 'necktilt',
  analyze: (lm) => {
    // head roll = angle of the ear-to-ear line from horizontal (front-facing camera)
    const l = lm[L.ear[0]];
    const r = lm[L.ear[1]];
    const roll = Math.abs((Math.atan2(r.y - l.y, r.x - l.x) * 180) / Math.PI);
    const tilt = Math.min(roll, 180 - roll);
    const shDiff = Math.abs(lm[L.sh[0]].y - lm[L.sh[1]].y);

    let issue: string | undefined;
    if (shDiff > 0.04) issue = "Keep your shoulders level, don't lift them.";

    const phase = tilt > 18 ? 'down' : tilt < 6 ? 'up' : 'neutral';
    return { metric: tilt, phase, issue };
  },
};

const RULES: Record<string, Rule> = { squat, pushup, necktilt: neckTilt };

export const getRule = (key: string) => RULES[key];