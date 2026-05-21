"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { createPortal } from "react-dom";
import styles from "./BootSequence.module.css";

const BOOT_LINES = [
  "Il tempo che hai davanti è limitato.",
  "Non puoi comprarlo, venderlo o recuperarlo.",
  "Puoi solo scegliere di dedicarlo alle cose importanti.",
];

const LINE_DELAY_MS = 2400;
const FIRST_LINE_DELAY_MS = 420;
const FINAL_HOLD_MS = 7200;
const PARTICLE_GAP = 3;
const MAX_PARTICLES = 2600;
const FORMATION_DURATION_MS = 1350;
const READABLE_DELAY_MS = 980;
const CANVAS_DISMANTLE_DELAY_MS = 760;
const DPR_LIMIT = 2;

interface Props {
  onComplete: () => void;
}

interface Particle {
  targetX: number;
  targetY: number;
  startX: number;
  startY: number;
  driftX: number;
  size: number;
  delay: number;
  alpha: number;
}

interface ParticleLineProps {
  line: string;
  index: number;
}

const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);

const ParticleLine = memo(function ParticleLine({ line, index }: ParticleLineProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const textRef = useRef<HTMLSpanElement | null>(null);
  const [resolved, setResolved] = useState(false);
  const [canvasMounted, setCanvasMounted] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    const textEl = textRef.current;
    if (!canvas || !textEl) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      setResolved(true);
      setCanvasMounted(false);
      return;
    }

    let animationFrame = 0;
    let resizeObserver: ResizeObserver | null = null;
    let particles: Particle[] = [];
    let startTime = 0;
    let cancelled = false;
    let resolveTimer: ReturnType<typeof setTimeout> | null = null;
    let dismantleTimer: ReturnType<typeof setTimeout> | null = null;

    const buildParticles = () => {
      const rect = textEl.getBoundingClientRect();
      const computed = window.getComputedStyle(textEl);
      const width = Math.max(1, Math.ceil(rect.width));
      const height = Math.max(1, Math.ceil(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, DPR_LIMIT);

      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      canvas.width = Math.ceil(width * dpr);
      canvas.height = Math.ceil(height * dpr);

      const mask = document.createElement("canvas");
      mask.width = canvas.width;
      mask.height = canvas.height;
      const maskCtx = mask.getContext("2d", { willReadFrequently: true });
      if (!maskCtx) return;

      maskCtx.scale(dpr, dpr);
      maskCtx.font = computed.font;
      maskCtx.letterSpacing = computed.letterSpacing;
      maskCtx.textBaseline = "top";
      maskCtx.fillStyle = "#fff";

      const lineHeight = parseFloat(computed.lineHeight);
      const words = line.split(" ");
      const wrappedLines = words.reduce<string[]>((rows, word) => {
        const current = rows[rows.length - 1] || "";
        const candidate = current ? `${current} ${word}` : word;
        if (maskCtx.measureText(candidate).width <= width || !current) {
          rows[rows.length - 1] = candidate;
        } else {
          rows.push(word);
        }
        return rows;
      }, [""]);

      wrappedLines.forEach((textRun, row) => {
        maskCtx.fillText(textRun, 0, row * lineHeight);
      });

      const image = maskCtx.getImageData(0, 0, canvas.width, canvas.height);
      const candidates: Particle[] = [];
      const step = Math.max(3, Math.round(PARTICLE_GAP * dpr));

      for (let y = 0; y < image.height; y += step) {
        for (let x = 0; x < image.width; x += step) {
          const alpha = image.data[(y * image.width + x) * 4 + 3];
          if (alpha < 96) continue;

          const normalizedX = x / dpr;
          const normalizedY = y / dpr;
          const seed = Math.sin((normalizedX + 11) * 12.9898 + (normalizedY + 7) * 78.233) * 43758.5453;
          const random = seed - Math.floor(seed);

          candidates.push({
            targetX: normalizedX,
            targetY: normalizedY,
            startX: normalizedX + (random - 0.5) * 160,
            startY: -120 - random * 230,
            driftX: (random - 0.5) * 24,
            size: 0.85 + random * 1.35,
            delay: random * 420 + (normalizedX / Math.max(width, 1)) * 180,
            alpha: 0.52 + random * 0.44,
          });
        }
      }

      const stride = Math.max(1, Math.ceil(candidates.length / MAX_PARTICLES));
      particles = candidates.filter((_, particleIndex) => particleIndex % stride === 0);
      startTime = performance.now();
      setCanvasMounted(true);
      setResolved(false);
      if (resolveTimer) clearTimeout(resolveTimer);
      if (dismantleTimer) clearTimeout(dismantleTimer);
      resolveTimer = setTimeout(() => {
        setResolved(true);
        dismantleTimer = setTimeout(() => {
          cancelAnimationFrame(animationFrame);
          resizeObserver?.disconnect();
          setCanvasMounted(false);
          canvas.width = 1;
          canvas.height = 1;
        }, CANVAS_DISMANTLE_DELAY_MS);
      }, READABLE_DELAY_MS);
    };

    const render = (time: number) => {
      if (cancelled) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, DPR_LIMIT);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.globalCompositeOperation = "lighter";

      const elapsed = time - startTime;
      particles.forEach((particle) => {
        const rawProgress = Math.min(1, Math.max(0, (elapsed - particle.delay) / FORMATION_DURATION_MS));
        if (rawProgress <= 0) return;

        const eased = easeOutQuart(rawProgress);
        const fall = Math.sin(rawProgress * Math.PI) * 10;
        const x = particle.startX + (particle.targetX - particle.startX) * eased + particle.driftX * Math.sin(rawProgress * Math.PI);
        const y = particle.startY + (particle.targetY - particle.startY) * eased + fall;
        const hold = rawProgress > 0.9 ? (rawProgress - 0.9) / 0.1 : 0;
        const alpha = particle.alpha * (1 - hold * 0.42);

        ctx.globalAlpha = alpha;
        ctx.fillStyle = "#4F8EF7";
        ctx.shadowColor = "rgba(79, 142, 247, 0.32)";
        ctx.shadowBlur = 5;
        ctx.beginPath();
        ctx.ellipse(x, y, particle.size * 0.82, particle.size * 1.16, 0, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.restore();

      if (elapsed < FORMATION_DURATION_MS + 900) {
        animationFrame = requestAnimationFrame(render);
      }
    };

    const start = () => {
      buildParticles();
      animationFrame = requestAnimationFrame(render);
    };

    resizeObserver = new ResizeObserver(() => {
      cancelAnimationFrame(animationFrame);
      start();
    });
    resizeObserver.observe(textEl);
    start();

    return () => {
      cancelled = true;
      cancelAnimationFrame(animationFrame);
      resizeObserver?.disconnect();
      if (resolveTimer) clearTimeout(resolveTimer);
      if (dismantleTimer) clearTimeout(dismantleTimer);
    };
  }, [line]);

  return (
    <div className={styles.lineStage} style={{ "--line-index": index } as CSSProperties}>
      <p className={`${styles.line} ${resolved ? styles.resolved : ""}`}>
        <span ref={textRef} className={styles.readableText}>
          {line}
        </span>
        {canvasMounted && <canvas className={styles.sandCanvas} ref={canvasRef} aria-hidden="true" />}
      </p>
    </div>
  );
});

export default function BootSequence({ onComplete }: Props) {
  const [visibleCount, setVisibleCount] = useState(0);
  const [done, setDone] = useState(false);
  const [mounted, setMounted] = useState(false);
  const onCompleteRef = useRef(onComplete);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const completedRef = useRef(false);
  onCompleteRef.current = onComplete;

  const complete = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    setDone(true);
    onCompleteRef.current();
  }, []);

  useEffect(() => {
    let i = 0;
    const show = () => {
      i++;
      setVisibleCount(i);
      if (i < BOOT_LINES.length) {
        timerRef.current = setTimeout(show, LINE_DELAY_MS);
      } else {
        timerRef.current = setTimeout(complete, FINAL_HOLD_MS);
      }
    };

    timerRef.current = setTimeout(show, FIRST_LINE_DELAY_MS);
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [complete]);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || done) return null;

  return createPortal(
    <div className={styles.container}>
      <div className={styles.lines} aria-live="polite">
        <span className={styles.kicker}>inizializzazione</span>
        {BOOT_LINES.slice(0, visibleCount).map((line, i) => (
          <ParticleLine key={i} line={line} index={i} />
        ))}
        {visibleCount < BOOT_LINES.length && (
          <div className={styles.line} style={{ opacity: 1 }}>
            <span className={styles.cursor} />
          </div>
        )}
      </div>
      <button type="button" className={styles.continueBtn} onClick={complete}>
        {visibleCount >= BOOT_LINES.length ? "[ tocca per continuare ]" : "[ salta introduzione ]"}
      </button>
    </div>,
    document.body
  );
}
