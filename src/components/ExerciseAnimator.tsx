import { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Gauge,
  Eye,
  Info,
} from 'lucide-react';
import type { NormalizedExercise } from '@/types';
import {
  getAnimationSpec,
  interpolatePose,
  type Point2D,
  type TrainerPose,
} from '@/lib/exerciseAnimations';

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5] as const;

interface ExerciseAnimatorProps {
  exercise: NormalizedExercise;
  autoPlay?: boolean;
  externalPaused?: boolean;
  compact?: boolean;
  trainerName?: string;
}

function orientationLabel(orientation: string): string {
  switch (orientation) {
    case 'side':
      return 'Side View';
    case 'floor-side':
      return 'Floor · Side';
    case 'floor-front':
      return 'Floor · Front';
    case 'three-quarter':
      return '3/4 View';
    default:
      return 'Front View';
  }
}

export function ExerciseAnimator({
  exercise,
  autoPlay = true,
  externalPaused = false,
  compact = false,
  trainerName,
}: ExerciseAnimatorProps) {
  const spec = getAnimationSpec(exercise.animationKey);

  const [playing, setPlaying] = useState(autoPlay);
  const [speed, setSpeed] = useState<number>(1);
  const [phaseName, setPhaseName] = useState<string>(
    spec?.keyframes[0]?.phaseName ?? 'Ready'
  );
  const [phaseCue, setPhaseCue] = useState<string>(
    spec?.keyframes[0]?.phaseCue ?? exercise.instructions
  );
  const [cyclePct, setCyclePct] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressRef = useRef(0);
  const lastTimeRef = useRef<number | null>(null);
  const playingRef = useRef(playing && !externalPaused);
  const speedRef = useRef(speed);
  const lastPhaseRef = useRef('');

  playingRef.current = playing && !externalPaused;
  speedRef.current = speed;

  // Reset animation state whenever the exercise changes
  useEffect(() => {
    progressRef.current = 0;
    lastTimeRef.current = null;
    lastPhaseRef.current = '';
    setPlaying(autoPlay);
    setCyclePct(0);
    if (spec) {
      setPhaseName(spec.keyframes[0]?.phaseName ?? 'Ready');
      setPhaseCue(spec.keyframes[0]?.phaseCue ?? exercise.instructions);
    }
  }, [exercise.name, exercise.animationKey, autoPlay, spec, exercise.instructions]);

  useEffect(() => {
    if (!spec) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;

    const drawTaperedLimb = (
      a: Point2D,
      b: Point2D,
      rStart: number,
      rEnd: number,
      fill: string,
      outline?: string
    ) => {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy);
      if (len < 1) return;
      const nx = -dy / len;
      const ny = dx / len;
      const angle = Math.atan2(dy, dx);

      ctx.beginPath();
      ctx.arc(a.x, a.y, rStart, angle + Math.PI / 2, angle - Math.PI / 2, false);
      ctx.lineTo(b.x + nx * rEnd, b.y + ny * rEnd);
      ctx.arc(b.x, b.y, rEnd, angle - Math.PI / 2, angle + Math.PI / 2, false);
      ctx.closePath();

      ctx.fillStyle = fill;
      ctx.fill();
      if (outline) {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }
    };

    const drawJoint = (p: Point2D, r: number, color: string) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    };

    const drawTorso = (
      shL: Point2D,
      shR: Point2D,
      hipL: Point2D,
      hipR: Point2D,
      isSideView: boolean,
      w: number
    ) => {
      if (isSideView) {
        const sh = { x: (shL.x + shR.x) / 2, y: (shL.y + shR.y) / 2 };
        const hip = { x: (hipL.x + hipR.x) / 2, y: (hipL.y + hipR.y) / 2 };
        drawTaperedLimb(sh, hip, w * 0.044, w * 0.036, '#1e293b', 'rgba(163,230,53,0.45)');
        return;
      }

      const padSh = w * 0.018;
      const padHip = w * 0.014;
      ctx.beginPath();
      ctx.moveTo(shL.x - padSh, shL.y);
      ctx.lineTo(shR.x + padSh, shR.y);
      ctx.lineTo(hipR.x + padHip, hipR.y);
      ctx.lineTo(hipL.x - padHip, hipL.y);
      ctx.closePath();

      const grad = ctx.createLinearGradient(shL.x, shL.y, hipR.x, hipR.y);
      grad.addColorStop(0, '#334155');
      grad.addColorStop(1, '#1e293b');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(163, 230, 53, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    };

    const drawTrainer = (pose: TrainerPose, w: number, h: number) => {
      const s = Math.min(w, h);
      const toPx = (p: Point2D): Point2D => ({
        x: (w - s) / 2 + p.x * s,
        y: (h - s) / 2 + p.y * s,
      });

      const P = {
        head: toPx(pose.head),
        neck: toPx(pose.neck),
        shL: toPx(pose.shoulderL),
        shR: toPx(pose.shoulderR),
        elL: toPx(pose.elbowL),
        elR: toPx(pose.elbowR),
        wrL: toPx(pose.wristL),
        wrR: toPx(pose.wristR),
        haL: toPx(pose.handL),
        haR: toPx(pose.handR),
        hipL: toPx(pose.hipL),
        hipR: toPx(pose.hipR),
        knL: toPx(pose.kneeL),
        knR: toPx(pose.kneeR),
        anL: toPx(pose.ankleL),
        anR: toPx(pose.ankleR),
        ftL: toPx(pose.footL),
        ftR: toPx(pose.footR),
      };

      const isSideView = spec.orientation === 'side' || spec.orientation === 'floor-side';
      const floorY = (h - s) / 2 + 0.855 * s;

      // Ground / stage shadow
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(w * 0.08, floorY);
      ctx.lineTo(w * 0.92, floorY);
      ctx.stroke();

      if (spec.hasMat) {
        ctx.fillStyle = 'rgba(139, 92, 246, 0.22)';
        ctx.strokeStyle = 'rgba(167, 139, 250, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(w * 0.1, floorY - 5, w * 0.8, 7, 3);
        ctx.fill();
        ctx.stroke();
      }

      if (spec.hasWall) {
        const wallX = (w - s) / 2 + 0.25 * s;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.fillRect(wallX - 10, h * 0.14, 10, floorY - h * 0.14);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(wallX, h * 0.14);
        ctx.lineTo(wallX, floorY);
        ctx.stroke();
      }

      const farLegColor = '#3f6212';
      const farArmColor = '#365314';
      const nearLegColor = '#84cc16';
      const nearArmColor = '#a3e635';
      const shoeColor = '#e2e8f0';
      const farShoeColor = '#64748b';

      // Far-side limbs (drawn behind torso in side views; symmetric in front views)
      const leftColorLeg = isSideView ? farLegColor : nearLegColor;
      const leftColorArm = isSideView ? farArmColor : nearArmColor;
      const leftShoe = isSideView ? farShoeColor : shoeColor;

      drawTaperedLimb(P.hipL, P.knL, s * 0.028, s * 0.022, leftColorLeg);
      drawTaperedLimb(P.knL, P.anL, s * 0.021, s * 0.014, leftColorLeg);
      drawTaperedLimb(P.anL, P.ftL, s * 0.015, s * 0.011, leftShoe);

      drawTaperedLimb(P.shL, P.elL, s * 0.020, s * 0.016, leftColorArm);
      drawTaperedLimb(P.elL, P.wrL, s * 0.015, s * 0.012, leftColorArm);
      drawJoint(P.haL, s * 0.014, leftColorArm);

      // Neck & Torso
      drawTaperedLimb(P.head, P.neck, s * 0.016, s * 0.018, '#94a3b8');
      drawTorso(P.shL, P.shR, P.hipL, P.hipR, isSideView, s);

      // Head
      const headR = s * 0.044;
      ctx.beginPath();
      ctx.arc(P.head.x, P.head.y, headR, 0, Math.PI * 2);
      const headGrad = ctx.createRadialGradient(
        P.head.x - headR * 0.3,
        P.head.y - headR * 0.3,
        headR * 0.1,
        P.head.x,
        P.head.y,
        headR
      );
      headGrad.addColorStop(0, '#bef264');
      headGrad.addColorStop(1, '#65a30d');
      ctx.fillStyle = headGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Near-side legs
      drawTaperedLimb(P.hipR, P.knR, s * 0.029, s * 0.023, nearLegColor);
      drawTaperedLimb(P.knR, P.anR, s * 0.022, s * 0.015, nearLegColor);
      drawTaperedLimb(P.anR, P.ftR, s * 0.016, s * 0.012, shoeColor);

      // Near-side arms
      drawTaperedLimb(P.shR, P.elR, s * 0.021, s * 0.017, nearArmColor);
      drawTaperedLimb(P.elR, P.wrR, s * 0.016, s * 0.012, nearArmColor);
      drawJoint(P.haR, s * 0.015, '#e2e8f0');

      // Articulated joint highlights
      const joints = isSideView
        ? [P.shR, P.elR, P.wrR, P.hipR, P.knR, P.anR]
        : [P.shL, P.shR, P.elL, P.elR, P.hipL, P.hipR, P.knL, P.knR];

      for (const j of joints) {
        drawJoint(j, s * 0.009, '#0f172a');
        drawJoint(j, s * 0.005, '#ecfccb');
      }
    };

    const render = (now: number) => {
      if (lastTimeRef.current !== null && playingRef.current) {
        const dt = now - lastTimeRef.current;
        progressRef.current =
          (progressRef.current + (dt * speedRef.current) / spec.cycleDurationMs) % 1;
      }
      lastTimeRef.current = now;

      const dpr = window.devicePixelRatio || 1;
      const cw = canvas.clientWidth;
      const ch = canvas.clientHeight;
      if (cw > 0 && ch > 0) {
        if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
          canvas.width = Math.round(cw * dpr);
          canvas.height = Math.round(ch * dpr);
        }

        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, cw, ch);

        // Subtle radial spotlight background
        const bg = ctx.createRadialGradient(cw / 2, ch * 0.45, 10, cw / 2, ch * 0.5, cw * 0.65);
        bg.addColorStop(0, 'rgba(163, 230, 53, 0.09)');
        bg.addColorStop(0.55, 'rgba(34, 211, 238, 0.03)');
        bg.addColorStop(1, 'rgba(7, 11, 22, 0)');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, cw, ch);

        const state = interpolatePose(spec, progressRef.current);
        drawTrainer(state.pose, cw, ch);

        if (state.phaseName !== lastPhaseRef.current) {
          lastPhaseRef.current = state.phaseName;
          setPhaseName(state.phaseName);
          setPhaseCue(state.phaseCue);
        }
        setCyclePct(Math.round(progressRef.current * 100));

        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [spec]);

  // Fallback for unsupported exercises
  if (!spec) {
    return (
      <div className="flex h-full min-h-[260px] flex-col items-center justify-center bg-gradient-to-br from-ink-900 to-ink-950 p-6 text-center">
        <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-lime-300">
          <Info className="h-7 w-7" />
        </div>
        <h3 className="font-display text-base font-semibold text-white">
          {exercise.name}
        </h3>
        <p className="mt-1 text-xs font-medium text-amber-300/90">
          Animated demonstration unavailable for this movement
        </p>
        <p className="mt-2 max-w-md text-xs leading-relaxed text-white/60">
          {exercise.instructions}
        </p>
        {exercise.setupInstructions && (
          <p className="mt-2 max-w-md text-[11px] text-white/40">
            Setup: {exercise.setupInstructions}
          </p>
        )}
      </div>
    );
  }

  const cycleSpeed = () => {
    const idx = SPEEDS.indexOf(speed as (typeof SPEEDS)[number]);
    setSpeed(SPEEDS[(idx + 1) % SPEEDS.length]);
  };

  const handleReplay = () => {
    progressRef.current = 0;
    lastTimeRef.current = null;
    setPlaying(true);
  };

  return (
    <div className="relative flex h-full w-full flex-col bg-gradient-to-b from-ink-900/90 to-ink-950">
      {/* Top overlay badges */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 rounded-full border border-white/10 bg-black/50 px-3 py-1 backdrop-blur-md">
          <span
            className={`h-2 w-2 rounded-full ${
              playing && !externalPaused
                ? 'animate-pulse bg-lime-400'
                : 'bg-white/40'
            }`}
          />
          <span className="text-[11px] font-medium text-white/90">
            {trainerName ? `${trainerName}'s AI Trainer` : 'AI Trainer'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 rounded-full border border-white/10 bg-black/50 px-2.5 py-1 text-[11px] text-cyan-300 backdrop-blur-md">
          <Eye className="h-3 w-3" />
          {orientationLabel(spec.orientation)}
        </div>
      </div>

      {/* Canvas stage */}
      <div className={`relative w-full flex-1 ${compact ? 'h-56' : 'min-h-[260px] lg:min-h-[340px]'}`}>
        <canvas ref={canvasRef} className="h-full w-full block" />
      </div>

      {/* Phase bar & controls */}
      <div className="border-t border-white/10 bg-black/40 px-3 py-2.5 backdrop-blur-md">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="inline-block rounded-md bg-lime-400/15 px-2 py-0.5 text-[11px] font-semibold text-lime-300">
              {phaseName}
            </span>
            {!compact && (
              <p className="mt-1 truncate text-xs text-white/65">{phaseCue}</p>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? 'Pause demonstration' : 'Play demonstration'}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-white/80 transition hover:bg-white/15 hover:text-white"
            >
              {playing && !externalPaused ? (
                <Pause className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={handleReplay}
              aria-label="Replay demonstration"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-white/80 transition hover:bg-white/15 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={cycleSpeed}
              aria-label="Change animation speed"
              className="flex h-8 items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 text-xs font-medium text-white/80 transition hover:bg-white/15 hover:text-white"
            >
              <Gauge className="h-3.5 w-3.5 text-cyan-300" />
              {speed}x
            </button>
          </div>
        </div>

        {/* Cycle progress indicator */}
        <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-lime-400 to-cyan-400 transition-[width] duration-75"
            style={{ width: `${cyclePct}%` }}
          />
        </div>
      </div>
    </div>
  );
}
