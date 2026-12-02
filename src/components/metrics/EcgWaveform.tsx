import { useEffect, useRef } from 'react';

interface EcgWaveformProps {
  bpm: number | null;
  paused?: boolean;
}

export function EcgWaveform({ bpm, paused = false }: EcgWaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let phase = 0;
    let lastTime = performance.now();

    const render = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const w = canvas.width;
      const h = canvas.height;
      const mid = h * 0.55;

      ctx.clearRect(0, 0, w, h);

      if (!bpm || paused || prefersReduced) {
        // Calm flat baseline
        ctx.beginPath();
        ctx.moveTo(0, mid);
        ctx.lineTo(w, mid);
        ctx.strokeStyle = bpm ? 'rgba(178, 255, 18, 0.55)' : 'rgba(255, 255, 255, 0.22)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        if (!paused && !prefersReduced && bpm) {
          rafId = requestAnimationFrame(render);
        }
        return;
      }

      const beatsPerSec = bpm / 60;
      phase = (phase + dt * beatsPerSec * 1.4) % 1;

      ctx.beginPath();
      for (let x = 0; x < w; x++) {
        const t = ((x / w) * 2.2 + phase) % 1;
        let y = mid;
        // Simple P-QRS-T spike
        if (t > 0.12 && t < 0.20) {
          y -= Math.sin(((t - 0.12) / 0.08) * Math.PI) * 3;
        } else if (t >= 0.24 && t < 0.28) {
          y += 4;
        } else if (t >= 0.28 && t < 0.34) {
          y -= Math.sin(((t - 0.28) / 0.06) * Math.PI) * (h * 0.42);
        } else if (t >= 0.34 && t < 0.38) {
          y += 5;
        } else if (t >= 0.48 && t < 0.60) {
          y -= Math.sin(((t - 0.48) / 0.12) * Math.PI) * 4.5;
        }
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      ctx.strokeStyle = '#F15A24';
      ctx.lineWidth = 1.8;
      ctx.shadowColor = 'rgba(241, 90, 36, 0.55)';
      ctx.shadowBlur = 6;
      ctx.stroke();
      ctx.shadowBlur = 0;

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [bpm, paused]);

  return (
    <canvas
      ref={canvasRef}
      width={120}
      height={28}
      className="h-7 w-full"
      aria-hidden="true"
    />
  );
}
