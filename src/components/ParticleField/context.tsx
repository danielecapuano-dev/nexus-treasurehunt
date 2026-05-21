"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
} from "react";
import type { ReactNode } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Particle {
  x: number;
  y: number;
  vy: number;
  vx: number;
  r: number;
  a: number;      // current alpha
  aBase: number;  // target alpha for this particle
}

type Phase =
  | "idle"
  | "condensing"
  | "column"
  | "dispersing"
  | "decelerating"
  | "fadeout";

interface FieldState {
  particles: Particle[];
  targetLevel: number;
  speedBoost: number;
  phase: Phase;
  phaseStart: number;
  resolve: (() => void) | null;
  W: number;
  H: number;
  dpr: number;
  reduceMotion: boolean;
}

interface ParticleFieldCtx {
  setIntensity: (level: number) => void;
  setSpeedBoost: (boost: number) => void;
  triggerSandTransition: () => Promise<void>;
  triggerRevealFadeOut: () => Promise<void>;
}

// ─── Intensity table (DESIGN.md §4) ──────────────────────────────────────────

const LEVELS = [
  { count: 30, speed: 0.6, aBase: 0.50 },
  { count: 45, speed: 1.0, aBase: 0.60 },
  { count: 60, speed: 1.4, aBase: 0.72 },
  { count: 75, speed: 1.7, aBase: 0.82 },
  { count: 90, speed: 2.0, aBase: 0.90 },
] as const;

const SAND = "#4F8EF7";

// ─── Context ──────────────────────────────────────────────────────────────────

const Ctx = createContext<ParticleFieldCtx>({
  setIntensity: () => {},
  setSpeedBoost: () => {},
  triggerSandTransition: () => Promise.resolve(),
  triggerRevealFadeOut: () => Promise.resolve(),
});

export function useParticleField(): ParticleFieldCtx {
  return useContext(Ctx);
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function mkParticle(W: number, H: number, speed: number, aBase: number, fromTop = false): Particle {
  const a = aBase * (0.7 + Math.random() * 0.3);
  return {
    x: Math.random() * W,
    y: fromTop ? -(Math.random() * 50) : Math.random() * H,
    vy: (0.4 + Math.random() * 0.6) * speed,
    vx: (Math.random() - 0.5) * 0.6,
    r: 1 + Math.random() * 2,
    a,
    aBase: a,
  };
}

// ─── Provider ─────────────────────────────────────────────────────────────────

export function ParticleFieldProvider({ children }: { children: ReactNode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const stateRef = useRef<FieldState>({
    particles: [],
    targetLevel: 0,
    speedBoost: 0,
    phase: "idle",
    phaseStart: 0,
    resolve: null,
    W: 0,
    H: 0,
    dpr: 1,
    reduceMotion: false,
  });

  // Detect reduced motion preference once
  useEffect(() => {
    stateRef.current.reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  // Canvas resize
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const s = stateRef.current;
      const dpr = window.devicePixelRatio || 1;
      const W = window.innerWidth;
      const H = window.innerHeight;
      s.W = W; s.H = H; s.dpr = dpr;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      canvas.style.width = W + "px";
      canvas.style.height = H + "px";
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  // Animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const s = stateRef.current;

    // Seed initial particles
    const W0 = window.innerWidth;
    const H0 = window.innerHeight;
    const lvl0 = LEVELS[0];
    s.particles = Array.from({ length: lvl0.count }, () =>
      mkParticle(W0, H0, lvl0.speed, lvl0.aBase)
    );

    const draw = () => {
      if (document.hidden) {
        rafRef.current = requestAnimationFrame(draw);
        return;
      }

      const { W, H, dpr, particles, phase, reduceMotion } = s;
      if (!W || !H) { rafRef.current = requestAnimationFrame(draw); return; }

      const targetLevel = Math.max(0, Math.min(4, Math.round(s.targetLevel)));
      const lvl = LEVELS[targetLevel];
      const speed = lvl.speed + s.speedBoost;
      const targetCount = reduceMotion ? Math.ceil(lvl.count / 2) : lvl.count;

      // Adjust particle count gradually
      while (particles.length < targetCount) {
        particles.push(mkParticle(W, H, speed, lvl.aBase, true));
      }
      while (particles.length > targetCount) {
        particles.pop();
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      const now = performance.now();
      const elapsed = now - s.phaseStart;
      const cx = W / 2;

      if (phase === "idle") {
        for (const p of particles) {
          // Gradually drift aBase toward current level target
          p.aBase += (lvl.aBase * 0.8 - p.aBase) * 0.005;
          p.a = p.aBase;

          p.y += p.vy * speed;
          p.x += p.vx;
          if (p.y > H + 3) { p.y = -3; p.x = Math.random() * W; p.vx = (Math.random() - 0.5) * 0.6; p.vy = (0.4 + Math.random() * 0.6) * speed; }
          if (p.x < -3) p.x = W + 3;
          if (p.x > W + 3) p.x = -3;

          ctx.globalAlpha = Math.min(p.a, 0.95);
          ctx.fillStyle = SAND;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (phase === "condensing") {
        const t = Math.min(elapsed / 300, 1);
        const eased = t * t; // ease-in
        if (t >= 1) { s.phase = "column"; s.phaseStart = now; }

        for (const p of particles) {
          p.vx += (cx - p.x) * eased * 0.05;
          p.vx *= 0.87;
          p.vy = Math.min(p.vy + 0.08, speed * 5);
          p.y += p.vy;
          p.x += p.vx;
          if (p.y > H + 3) { p.y = -3; p.x = cx + (Math.random() - 0.5) * 30; }
          p.a = p.aBase * (1 + eased * 0.6);

          ctx.globalAlpha = Math.min(p.a, 0.95);
          ctx.fillStyle = SAND;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (phase === "column") {
        if (elapsed >= 32) { s.phase = "dispersing"; s.phaseStart = now; }
        for (const p of particles) {
          p.x += (cx - p.x) * 0.2;
          p.y += p.vy;
          ctx.globalAlpha = Math.min(p.aBase * 1.5, 0.95);
          ctx.fillStyle = SAND;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (phase === "dispersing") {
        const t = Math.min(elapsed / 400, 1);
        const eased = 1 - Math.pow(1 - t, 2); // ease-out
        if (t >= 1) {
          s.phase = "idle";
          // Reset velocities to natural state
          for (const p of particles) {
            p.vx = (Math.random() - 0.5) * 0.6;
            p.vy = (0.4 + Math.random() * 0.6) * speed;
            p.a = p.aBase;
          }
          if (s.resolve) { s.resolve(); s.resolve = null; }
        }

        for (const p of particles) {
          p.vx += (p.x - cx) * eased * 0.04;
          p.vx *= 0.91;
          p.y += (0.5 + Math.random() * 0.3) * speed;
          p.x += p.vx;
          p.a = p.aBase * Math.max(1 - eased * 0.5, 0.3);
          if (p.y > H + 3) { p.y = -3; p.x = Math.random() * W; }

          ctx.globalAlpha = Math.max(p.a, 0);
          ctx.fillStyle = SAND;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (phase === "decelerating") {
        const t = Math.min(elapsed / 400, 1);
        const eased = 1 - Math.pow(1 - t, 2);
        if (t >= 1) {
          s.phase = "fadeout";
          s.phaseStart = now;
          canvas.style.transition = "opacity 800ms ease-out, transform 800ms ease-out";
          canvas.style.opacity = "0";
          canvas.style.transform = "translateY(-20px)";
        }

        for (const p of particles) {
          p.vy = Math.max(p.vy * (1 - eased * 0.03), 0);
          p.y += p.vy;
          p.x += p.vx * (1 - eased * 0.5);
          ctx.globalAlpha = p.a;
          ctx.fillStyle = SAND;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // "fadeout": CSS handles it, canvas content stops

      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  // ─── API ──────────────────────────────────────────────────────────────────

  const setIntensity = useCallback((level: number) => {
    stateRef.current.targetLevel = level;
  }, []);

  const setSpeedBoost = useCallback((boost: number) => {
    stateRef.current.speedBoost = boost;
  }, []);

  const triggerSandTransition = useCallback((): Promise<void> => {
    const s = stateRef.current;
    if (s.reduceMotion) {
      return new Promise<void>((resolve) => setTimeout(resolve, 150));
    }
    return new Promise<void>((resolve) => {
      s.phase = "condensing";
      s.phaseStart = performance.now();
      s.resolve = resolve;
    });
  }, []);

  const triggerRevealFadeOut = useCallback((): Promise<void> => {
    const s = stateRef.current;
    const canvas = canvasRef.current;
    if (s.reduceMotion) {
      if (canvas) {
        canvas.style.transition = "opacity 300ms ease-out";
        canvas.style.opacity = "0";
      }
      return new Promise<void>((resolve) => setTimeout(resolve, 300));
    }
    s.phase = "decelerating";
    s.phaseStart = performance.now();
    return new Promise<void>((resolve) => setTimeout(resolve, 1200));
  }, []);

  return (
    <Ctx.Provider value={{ setIntensity, setSpeedBoost, triggerSandTransition, triggerRevealFadeOut }}>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none" }}
      />
      {children}
    </Ctx.Provider>
  );
}
