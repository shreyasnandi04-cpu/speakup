import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

type ConfettiProps = {
  active: boolean;
  onComplete?: () => void;
};

type Particle = {
  x: number;
  y: number;
  size: number;
  color: string;
  speedX: number;
  speedY: number;
  rotation: number;
  rotationSpeed: number;
  opacity: number;
};

const COLOR_TOKENS = ['primary', 'mastery', 'info', 'warn', 'danger'] as const;

export function Confetti({ active, onComplete }: ConfettiProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!active) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Resolve the current theme at launch so celebrations stay inside the
    // walnut, gold and moss palette in both light and dark modes.
    const styles = getComputedStyle(document.documentElement);
    const colors = COLOR_TOKENS.map((token) => {
      const value = styles.getPropertyValue(`--${token}`).trim();
      return value ? `rgb(${value})` : 'rgb(169 124 58)';
    });

    let animationFrameId: number;
    let particles: Particle[] = [];

    // Resize canvas
    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Create particles from center bottom
    const createParticles = () => {
      const pCount = 120;
      for (let i = 0; i < pCount; i++) {
        // Explode from bottom center or randomly
        particles.push({
          x: canvas.width / 2,
          y: canvas.height + 20,
          size: Math.random() * 8 + 6,
          color: colors[Math.floor(Math.random() * colors.length)],
          speedX: (Math.random() - 0.5) * 20,
          speedY: -Math.random() * 15 - 10,
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.2,
          opacity: 1,
        });
      }
    };
    createParticles();

    // Loop
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      let alive = false;

      particles.forEach((p) => {
        if (p.opacity <= 0) return;

        alive = true;

        // Apply physics
        p.x += p.speedX;
        p.y += p.speedY;
        p.speedY += 0.35; // gravity
        p.speedX *= 0.98; // air resistance
        p.rotation += p.rotationSpeed;

        // Fade out as it falls
        if (p.speedY > 0) {
          p.opacity -= 0.015;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = Math.max(0, p.opacity);
        ctx.fillStyle = p.color;

        // Draw rectangle
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      });

      if (alive) {
        animationFrameId = requestAnimationFrame(draw);
      } else {
        onCompleteRef.current?.();
      }
    };

    draw();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      cancelAnimationFrame(animationFrameId);
    };
  }, [active]);

  if (!active) return null;

  // Portal to <body> so the burst covers the whole screen even when the
  // caller sits inside a transformed (animating) page wrapper. Normal blending:
  // 'screen' washed the confetti out to near-white on the light theme.
  return createPortal(
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-[110] h-full w-full"
      aria-hidden="true"
    />,
    document.body,
  );
}
