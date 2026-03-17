import * as React from 'react';

interface Particle {
  x: number; y: number; vx: number; vy: number;
  color: string; w: number; h: number; rot: number; rs: number;
}

export const Confetti: React.FC<{ active: boolean }> = ({ active }) => {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const animRef = React.useRef(0);

  React.useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width = document.documentElement.clientWidth;
    canvas.height = document.documentElement.clientHeight;

    const colors = ['#538d4e','#f1c40f','#e74c3c','#2980b9','#9b59b6','#e67e22','#1abc9c','#e91e63'];
    const ps: Particle[] = Array.from({ length: 160 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height * -0.5,
      vx: (Math.random() - 0.5) * 6,
      vy: Math.random() * 4 + 2,
      color: colors[Math.floor(Math.random() * colors.length)],
      w: Math.random() * 14 + 5,
      h: Math.random() * 6 + 3,
      rot: Math.random() * 360,
      rs: (Math.random() - 0.5) * 12,
    }));

    const draw = (): void => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      for (const p of ps) {
        if (p.y > canvas.height + 20) continue;
        alive = true;
        p.x += p.vx; p.y += p.vy; p.vy += 0.07; p.rot += p.rs;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rot * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      if (alive) animRef.current = requestAnimationFrame(draw);
    };
    animRef.current = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(animRef.current); };
  }, [active]);

  if (!active) return null;
  return (
    <canvas
      ref={canvasRef}
      style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 9999 }}
    />
  );
};
