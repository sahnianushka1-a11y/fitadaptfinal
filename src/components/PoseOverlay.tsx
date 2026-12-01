import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import type { LivePoseData } from '@/hooks/usePoseAnalysis';

const BONES: [number, number][] = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
  [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [24, 26], [26, 28],
  [7, 8],
];

const JOINTS = [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];

export function PoseOverlay({
  videoRef,
  liveRef,
  mirrored = false,
}: {
  videoRef: RefObject<HTMLVideoElement | null>;
  liveRef: RefObject<LivePoseData>;
  mirrored?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mirroredRef = useRef(mirrored);
  mirroredRef.current = mirrored;

  useEffect(() => {
    let raf = 0;

    const draw = () => {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      const ctx = canvas?.getContext('2d');

      if (canvas && video && ctx && video.videoWidth) {
        const cw = canvas.clientWidth;
        const ch = canvas.clientHeight;
        if (cw > 0 && ch > 0) {
          if (canvas.width !== cw) canvas.width = cw;
          if (canvas.height !== ch) canvas.height = ch;

          ctx.clearRect(0, 0, cw, ch);
          const live = liveRef.current;
          const pts = live?.pts;

          if (pts) {
            const scale = Math.max(cw / video.videoWidth, ch / video.videoHeight);
            const offX = (cw - video.videoWidth * scale) / 2;
            const offY = (ch - video.videoHeight * scale) / 2;

            const px = (p: { x: number; y: number }): [number, number] => {
              const nx = mirroredRef.current ? 1 - p.x : p.x;
              return [
                nx * video.videoWidth * scale + offX,
                p.y * video.videoHeight * scale + offY,
              ];
            };

            const color =
              live.severity === 'safety'
                ? '#fb7185'
                : !live.goodForm
                ? '#fbbf24'
                : '#a3e635';

            ctx.strokeStyle = color;
            ctx.fillStyle = color;
            ctx.lineWidth = 3.5;
            ctx.lineCap = 'round';

            for (const [a, b] of BONES) {
              const la = pts[a];
              const lb = pts[b];
              if (!la || !lb) continue;
              if ((la.visibility ?? 0) < 0.35 || (lb.visibility ?? 0) < 0.35) continue;
              const pa = px(la);
              const pb = px(lb);
              ctx.beginPath();
              ctx.moveTo(pa[0], pa[1]);
              ctx.lineTo(pb[0], pb[1]);
              ctx.stroke();
            }

            for (const i of JOINTS) {
              const lj = pts[i];
              if (!lj || (lj.visibility ?? 0) < 0.35) continue;
              const p = px(lj);
              ctx.beginPath();
              ctx.arc(p[0], p[1], 4.5, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [videoRef, liveRef]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 z-[5] h-full w-full"
    />
  );
}
