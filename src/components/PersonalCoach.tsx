import { useEffect, useRef } from 'react';
import type { MutableRefObject } from 'react';

export type Live = {
  metric: number;
  pts: { x: number; y: number; visibility?: number }[] | null;
};

type Kind = 'squat' | 'pushup' | 'necktilt';
type Pt = [number, number];

const rad = (d: number) => (d * Math.PI) / 180;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);

// Converts the live joint angle (from poseRules) into animation progress 0..1
const progressOf: Record<Kind, (m: number) => number> = {
  squat: (m) => clamp((170 - m) / 80),
  pushup: (m) => clamp((155 - m) / 65),
  necktilt: (m) => clamp(m / 22),
};

const ACCENT = '#a3e635';
const U = 64; // pixels per body unit (1 unit = the user's shin length)

export function PersonalCoach({
  kind,
  liveRef,
  name,
}: {
  kind: Kind;
  liveRef: MutableRefObject<Live>;
  name: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Learned body proportions in shin-length units. Defaults until we see you.
  const limbs = useRef({ thigh: 1.05, torso: 1.3, arm: 1.6 });
  const maxLen = useRef({ shank: 0, thigh: 0, torso: 0, arm: 0 });
  const progress = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;

    // Measure the user's real limb lengths from the camera
    const learnBody = () => {
      const pts = liveRef.current.pts;
      if (!pts || kind === 'necktilt') return;

      const s = (pts[25].visibility ?? 1) >= (pts[26].visibility ?? 1) ? 0 : 1;
      const shoulder = pts[11 + s];
      const elbow = pts[13 + s];
      const wrist = pts[15 + s];
      const hip = pts[23 + s];
      const knee = pts[25 + s];
      const ankle = pts[27 + s];

      const m = maxLen.current;
      m.shank = Math.max(m.shank, dist(knee, ankle));
      m.thigh = Math.max(m.thigh, dist(hip, knee));
      m.torso = Math.max(m.torso, dist(shoulder, hip));
      m.arm = Math.max(m.arm, dist(shoulder, elbow) + dist(elbow, wrist));

      if (m.shank > 0.03) {
        limbs.current = {
          thigh: clamp(m.thigh / m.shank, 0.6, 1.8),
          torso: clamp(m.torso / m.shank, 0.8, 2.2),
          arm: clamp(m.arm / m.shank, 0.8, 2.4),
        };
      }
    };

    const line = (points: Pt[]) => {
      ctx.beginPath();
      ctx.moveTo(points[0][0], points[0][1]);
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i][0], points[i][1]);
      }
      ctx.stroke();
    };

    const drawHead = (x: number, y: number, r: number) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = ACCENT;
      ctx.fill();
    };

    const drawSquat = (t: number) => {
      const { thigh, torso, arm } = limbs.current;
      const A: Pt = [150, 285];
      const phi = rad(lerp(5, 30, t)); // shin lean
      const psi = rad(lerp(3, 78, t)); // thigh angle
      const lam = rad(lerp(3, 42, t)); // torso lean
      const alpha = rad(lerp(5, 85, t)); // arm raise

      const K: Pt = [A[0] + U * Math.sin(phi), A[1] - U * Math.cos(phi)];
      const H: Pt = [
        K[0] - U * thigh * Math.sin(psi),
        K[1] - U * thigh * Math.cos(psi),
      ];
      const S: Pt = [
        H[0] + U * torso * Math.sin(lam),
        H[1] - U * torso * Math.cos(lam),
      ];
      const W: Pt = [
        S[0] + U * arm * 0.9 * Math.sin(alpha),
        S[1] + U * arm * 0.9 * Math.cos(alpha),
      ];

      line([A, K, H, S]);
      line([S, W]);
      line([A, [A[0] + 0.5 * U, A[1]]]);
      drawHead(
        S[0] + 0.5 * U * Math.sin(lam),
        S[1] - 0.5 * U * Math.cos(lam),
        0.38 * U
      );
    };

    const drawPushup = (t: number) => {
      const { thigh, torso, arm } = limbs.current;
      const B = U * (1 + thigh + torso); // body length
      const armLen = U * arm;
      const F: Pt = [30, 275]; // feet

      const betaTop = Math.asin(Math.min(0.95, armLen / B));
      const hTop = B * Math.sin(betaTop);
      const hBottom = armLen * 0.3;
      const h = lerp(hTop, hBottom, t);
      const beta = Math.asin(clamp(h / B, 0, 0.99));

      const S: Pt = [F[0] + B * Math.cos(beta), F[1] - B * Math.sin(beta)];
      const H: Pt = [
        F[0] + 0.55 * B * Math.cos(beta),
        F[1] - 0.55 * B * Math.sin(beta),
      ];

      // two-link arm: wrist on the ground under the shoulder, elbow bends back
      const d = F[1] - S[1];
      const half = armLen / 2;
      const off = Math.sqrt(Math.max(0, half * half - (d / 2) * (d / 2)));
      const E: Pt = [S[0] - off, S[1] + d / 2];
      const W: Pt = [S[0], F[1]];

      line([F, H, S]);
      line([S, E, W]);
      drawHead(
        S[0] + 0.5 * U * Math.cos(beta),
        S[1] - 0.5 * U * Math.sin(beta),
        0.38 * U
      );
    };

    const drawNeck = (t: number) => {
      const theta = rad(lerp(0, 25, t));
      const N: Pt = [160, 215];
      const hx = N[0] + 62 * Math.sin(theta);
      const hy = N[1] - 62 * Math.cos(theta);

      line([[75, 235], N, [245, 235]]);
      line([N, [160, 320]]);
      line([N, [hx, hy]]);
      drawHead(hx, hy, 36);

      // ear line shows the tilt
      ctx.strokeStyle = '#0b0b0f';
      ctx.lineWidth = 3;
      line([
        [hx - 36 * Math.cos(theta), hy + 36 * Math.sin(theta)],
        [hx + 36 * Math.cos(theta), hy - 36 * Math.sin(theta)],
      ]);
      ctx.strokeStyle = ACCENT;
      ctx.lineWidth = 9;
    };

    const frame = (now: number) => {
      const live = liveRef.current;
      learnBody();

      // Follow the user when tracked, otherwise run an automatic demo loop
      const target = live.pts
        ? progressOf[kind](live.metric)
        : (Math.sin(now / 900) + 1) / 2;
      progress.current += (target - progress.current) * 0.25;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // ground line
      if (kind !== 'necktilt') {
        const gy = kind === 'squat' ? 285 : 275;
        ctx.strokeStyle = 'rgba(255,255,255,0.15)';
        ctx.lineWidth = 2;
        line([[10, gy], [310, gy]]);
      }

      ctx.strokeStyle = ACCENT;
      ctx.lineWidth = 9;

      if (kind === 'squat') drawSquat(progress.current);
      if (kind === 'pushup') drawPushup(progress.current);
      if (kind === 'necktilt') drawNeck(progress.current);

      // personal label
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fillText(`${name ? name + "'s" : 'Your'} coach`, 12, 20);
      ctx.fillStyle = live.pts ? ACCENT : 'rgba(255,255,255,0.4)';
      ctx.fillText(live.pts ? 'synced with you' : 'demo mode', 12, 36);

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [kind, liveRef, name]);

  return (
    <canvas
      ref={canvasRef}
      width={320}
      height={320}
      className="h-full w-full object-contain"
    />
  );
}