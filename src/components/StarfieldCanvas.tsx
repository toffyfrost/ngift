import { useEffect, useRef } from 'react';

interface StarfieldCanvasProps {
  burstKey: number;
}

export function StarfieldCanvas({ burstKey }: StarfieldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const burstRef = useRef(0);

  useEffect(() => {
    if (burstKey > 0) {
      burstRef.current = 1;
    }
  }, [burstKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = 600;
    canvas.height = 1100;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const stars = Array.from({ length: 130 }, () => [
      Math.random() * 600,
      Math.random() * 1100,
      Math.random() * 2 + 0.4,
      Math.random() * 6,
    ]);

    let rafId = 0;

    const renderFrame = (t: number) => {
      ctx.clearRect(0, 0, 600, 1100);
      const burst = burstRef.current;

      for (const p of stars) {
        p[1] -= p[2] * 0.21;
        if (p[1] < 0) p[1] = 1100;

        ctx.fillStyle = `rgba(255, 210, 130, ${0.44 + 0.4 * Math.sin(t / 710 + p[3])})`;
        ctx.beginPath();
        ctx.arc(p[0], p[1], p[2], 0, Math.PI * 2);
        ctx.fill();

        if (burst > 0) {
          ctx.fillStyle = `rgba(255, 223, 154, ${burst})`;
          ctx.fillRect(
            300 + Math.cos(p[3]) * (1 - burst) * p[2] * 300,
            550 + Math.sin(p[3]) * (1 - burst) * p[2] * 370,
            3,
            6,
          );
        }
      }

      burstRef.current = Math.max(0, burst - 0.012);
      if (!reduced) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderFrame(0);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 h-full w-full"
    />
  );
}
