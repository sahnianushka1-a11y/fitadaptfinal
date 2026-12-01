import { useEffect, useRef } from 'react';
import type { YogaKind } from '@/lib/yogaLibrary';

interface YogaFigureProps {
  kind: YogaKind;
  poseName: string;
}

type Point = { x: number; y: number };

const line = (
  ctx: CanvasRenderingContext2D,
  points: Point[],
  width = 8
) => {
  if (points.length < 2) return;

  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);

  for (const point of points.slice(1)) {
    ctx.lineTo(point.x, point.y);
  }

  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
};

export function YogaFigure({ kind, poseName }: YogaFigureProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');

    if (!canvas || !ctx) return;

    let frame = 0;
    let raf = 0;

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const draw = (time: number) => {
      const width = canvas.width;
      const height = canvas.height;
      const breath = reducedMotion ? 0 : Math.sin(time / 1500) * 3;

      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.translate(0, breath);

      ctx.strokeStyle = '#a3e635';
      ctx.fillStyle = '#a3e635';

      const head = (x: number, y: number) => {
        ctx.beginPath();
        ctx.arc(x, y, 19, 0, Math.PI * 2);
        ctx.fill();
      };

      const stick = (
        headPoint: Point,
        shoulder: Point,
        hip: Point,
        arms: Point[][],
        legs: Point[][]
      ) => {
        head(headPoint.x, headPoint.y);
        line(ctx, [headPoint, shoulder], 7);
        line(ctx, [shoulder, hip], 9);
        arms.forEach((arm) => line(ctx, [shoulder, ...arm], 7));
        legs.forEach((leg) => line(ctx, [hip, ...leg], 8));
      };

      const standingLegs = [
        [{ x: 130, y: 235 }, { x: 125, y: 300 }],
        [{ x: 190, y: 235 }, { x: 195, y: 300 }],
      ];

      switch (kind) {
        case 'seated':
        case 'butterfly':
          stick(
            { x: 160, y: 60 },
            { x: 160, y: 105 },
            { x: 160, y: 185 },
            [
              [{ x: 110, y: 145 }],
              [{ x: 210, y: 145 }],
            ],
            [
              [{ x: 100, y: 225 }, { x: 65, y: 225 }],
              [{ x: 220, y: 225 }, { x: 255, y: 225 }],
            ]
          );
          break;

        case 'sideStretch':
          stick(
            { x: 160, y: 60 },
            { x: 160, y: 105 },
            { x: 160, y: 185 },
            [
              [{ x: 105, y: 135 }, { x: 80, y: 85 }],
              [{ x: 210, y: 155 }],
            ],
            standingLegs
          );
          break;

        case 'forwardFold':
          stick(
            { x: 160, y: 120 },
            { x: 160, y: 155 },
            { x: 160, y: 190 },
            [
              [{ x: 115, y: 205 }],
              [{ x: 205, y: 205 }],
            ],
            standingLegs
          );
          break;

        case 'supine':
        case 'rest':
          head(65, 180);
          line(ctx, [
            { x: 85, y: 180 },
            { x: 145, y: 180 },
            { x: 205, y: 180 },
          ]);
          line(ctx, [
            { x: 205, y: 180 },
            { x: 240, y: 150 },
            { x: 275, y: 150 },
          ]);
          line(ctx, [
            { x: 205, y: 180 },
            { x: 240, y: 210 },
            { x: 275, y: 210 },
          ]);
          break;

        case 'bridge':
          head(65, 205);
          line(ctx, [
            { x: 85, y: 205 },
            { x: 145, y: 190 },
            { x: 205, y: 145 },
          ]);
          line(ctx, [
            { x: 205, y: 145 },
            { x: 245, y: 190 },
            { x: 275, y: 190 },
          ]);
          break;

        case 'tabletop':
        case 'birdDog':
        case 'child':
          stick(
            { x: 95, y: 145 },
            { x: 130, y: 155 },
            { x: 200, y: 190 },
            [
              [{ x: 100, y: 215 }],
              [{ x: 165, y: 215 }],
            ],
            [
              [{ x: 235, y: 220 }],
              [{ x: 260, y: 220 }],
            ]
          );
          break;

        case 'lunge':
        case 'warrior':
          stick(
            { x: 160, y: 55 },
            { x: 160, y: 105 },
            { x: 160, y: 185 },
            [
              [{ x: 85, y: 130 }],
              [{ x: 235, y: 130 }],
            ],
            [
              [{ x: 110, y: 230 }, { x: 75, y: 275 }],
              [{ x: 220, y: 230 }, { x: 270, y: 275 }],
            ]
          );
          break;

        case 'tree':
          stick(
            { x: 160, y: 55 },
            { x: 160, y: 105 },
            { x: 160, y: 185 },
            [
              [{ x: 110, y: 135 }],
              [{ x: 210, y: 135 }],
            ],
            [
              [{ x: 130, y: 235 }, { x: 125, y: 300 }],
              [{ x: 200, y: 205 }, { x: 155, y: 185 }],
            ]
          );
          break;

        case 'chair':
          stick(
            { x: 160, y: 55 },
            { x: 160, y: 105 },
            { x: 160, y: 185 },
            [
              [{ x: 105, y: 130 }],
              [{ x: 215, y: 130 }],
            ],
            [
              [{ x: 110, y: 235 }, { x: 100, y: 275 }],
              [{ x: 210, y: 235 }, { x: 220, y: 275 }],
            ]
          );
          break;

        case 'cobra':
        case 'sphinx':
          head(160, 100);
          line(ctx, [
            { x: 160, y: 120 },
            { x: 160, y: 185 },
            { x: 220, y: 220 },
          ]);
          line(ctx, [
            { x: 160, y: 185 },
            { x: 100, y: 220 },
          ]);
          line(ctx, [
            { x: 160, y: 135 },
            { x: 115, y: 175 },
          ]);
          line(ctx, [
            { x: 160, y: 135 },
            { x: 205, y: 175 },
          ]);
          break;

        default:
          stick(
            { x: 160, y: 55 },
            { x: 160, y: 105 },
            { x: 160, y: 185 },
            [
              [{ x: 110, y: 145 }],
              [{ x: 210, y: 145 }],
            ],
            standingLegs
          );
      }

      ctx.restore();

      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.font = '14px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(poseName, width / 2, height - 15);

      if (!reducedMotion) {
        raf = requestAnimationFrame(draw);
      }
    };

    draw(0);

    if (!reducedMotion) {
      raf = requestAnimationFrame(draw);
    }

    return () => {
      cancelAnimationFrame(raf);
      frame++;
    };
  }, [kind, poseName]);

  return (
    <canvas
      ref={canvasRef}
      width={320}
      height={320}
      role="img"
      aria-label={`Animated demonstration of ${poseName}`}
      className="h-full w-full object-contain"
    />
  );
}