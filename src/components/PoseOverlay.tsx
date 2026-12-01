
import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import type { LivePoseData } from '@/hooks/usePoseAnalysis';

const BONES: [number, number][] = [
  // Shoulders and arms
  [11, 12],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],

  // Torso
  [11, 23],
  [12, 24],
  [23, 24],

  // Legs
  [23, 25],
  [25, 27],
  [24, 26],
  [26, 28],
];

const JOINTS = [
  11, 12, 13, 14, 15, 16,
  23, 24, 25, 26, 27, 28,
];

interface PoseOverlayProps {
  videoRef: RefObject<HTMLVideoElement | null>;
  liveRef: RefObject<LivePoseData>;
  mirrored?: boolean;
}

export function PoseOverlay({
  videoRef,
  liveRef,
}: PoseOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let animationFrame = 0;

    const draw = () => {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      const context = canvas?.getContext('2d');

      if (!canvas || !video || !context) {
        animationFrame = requestAnimationFrame(draw);
        return;
      }

      const width = canvas.clientWidth;
      const height = canvas.clientHeight;

      if (
        width <= 0 ||
        height <= 0 ||
        video.videoWidth <= 0 ||
        video.videoHeight <= 0
      ) {
        animationFrame = requestAnimationFrame(draw);
        return;
      }

      const pixelRatio = window.devicePixelRatio || 1;

      const canvasWidth = Math.round(width * pixelRatio);
      const canvasHeight = Math.round(height * pixelRatio);

      if (
        canvas.width !== canvasWidth ||
        canvas.height !== canvasHeight
      ) {
        canvas.width = canvasWidth;
        canvas.height = canvasHeight;
      }

      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      context.clearRect(0, 0, width, height);

      const points = liveRef.current?.pts;

      if (points) {
        // Match the video element's object-fit: cover behaviour.
        const scale = Math.max(
          width / video.videoWidth,
          height / video.videoHeight
        );

        const renderedWidth = video.videoWidth * scale;
        const renderedHeight = video.videoHeight * scale;

        const offsetX = (width - renderedWidth) / 2;
        const offsetY = (height - renderedHeight) / 2;

        // Do not mirror the landmarks here.
        // The camera preview and overlay must use the same orientation.
        const getPoint = (
          landmarkIndex: number
        ): [number, number] | null => {
          const landmark = points[landmarkIndex];

          if (!landmark) return null;

          const visibility = landmark.visibility ?? 0;

          if (
            visibility < 0.5 ||
            !Number.isFinite(landmark.x) ||
            !Number.isFinite(landmark.y) ||
            landmark.x < 0 ||
            landmark.x > 1 ||
            landmark.y < 0 ||
            landmark.y > 1
          ) {
            return null;
          }

          return [
            landmark.x * renderedWidth + offsetX,
            landmark.y * renderedHeight + offsetY,
          ];
        };

        const live = liveRef.current;

        const color =
          live?.severity === 'safety'
            ? '#fb7185'
            : live?.goodForm
              ? '#a3e635'
              : '#fbbf24';

        context.strokeStyle = color;
        context.fillStyle = color;
        context.lineWidth = 3;
        context.lineCap = 'round';
        context.lineJoin = 'round';

        // Draw only connections whose two landmarks are visible.
        for (const [startIndex, endIndex] of BONES) {
          const start = getPoint(startIndex);
          const end = getPoint(endIndex);

          if (!start || !end) continue;

          context.beginPath();
          context.moveTo(start[0], start[1]);
          context.lineTo(end[0], end[1]);
          context.stroke();
        }

        // Draw visible joints.
        for (const jointIndex of JOINTS) {
          const point = getPoint(jointIndex);

          if (!point) continue;

          context.beginPath();
          context.arc(point[0], point[1], 4, 0, Math.PI * 2);
          context.fill();
        }
      }

      animationFrame = requestAnimationFrame(draw);
    };

    animationFrame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animationFrame);
    };
  }, [videoRef, liveRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[5] h-full w-full"
    />
  );
}
