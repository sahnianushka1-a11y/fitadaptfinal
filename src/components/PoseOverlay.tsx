import { useEffect, useRef } from 'react';
import type { MutableRefObject, RefObject } from 'react';
import type { Live } from '@/components/PersonalCoach';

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
  hasIssue,
}: {
  videoRef: RefObject<HTMLVideoElement | null>;
  liveRef: MutableRefObject<Live>;
  hasIssue: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const issueRef = useRef(hasIssue);
  issueRef.current = hasIssue;

  useEffect(() => {
    let raf = 0;

    const draw = () => {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      const ctx = canvas?.getContext('2d');

      if (canvas && video && ctx && video.videoWidth) {
        const cw = canvas.clientWidth;
        const ch = canvas.clientHeight;
        if (canvas.width !== cw) canvas.width = cw;
        if (canvas.height !== ch) canvas.height = ch;

        ctx.clearRect(0, 0, cw, ch);
        const pts = liveRef.current.pts;

        if (pts) {
          // match the object-cover scaling of the <video>
          const scale = Math.max(cw / video.videoWidth, ch / video.videoHeight);
          const offX = (cw - video.videoWidth * scale) / 2;
          const offY = (ch - video.videoHeight * scale) / 2;
          const px = (p: { x: number; y: number }): [number, number] => [
            p.x * video.videoWidth * scale + offX,
            p.y * video.videoHeight * scale + offY,
          ];

          const color = issueRef.current ? '#fbbf24' : '#a3e635';
          ctx.strokeStyle = color;
          ctx.fillStyle = color;
          ctx.lineWidth = 4;
          ctx.lineCap = 'round';

          BONES.forEach(([a, b]) => {
            const pa = px(pts[a]);
            const pb = px(pts[b]);
            ctx.beginPath();
            ctx.moveTo(pa[0], pa[1]);
            ctx.lineTo(pb[0], pb[1]);
            ctx.stroke();
          });

          JOINTS.forEach((i) => {
            const p = px(pts[i]);
            ctx.beginPath();
            ctx.arc(p[0], p[1], 5, 0, Math.PI * 2);
            ctx.fill();
          });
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