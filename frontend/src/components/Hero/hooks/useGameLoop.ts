import { useEffect, type RefObject } from 'react';
import type { ArcadeSession, InputState } from '../../../games/arcade';

interface UseGameLoopOptions {
  courtRef: RefObject<HTMLDivElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  tagRef: RefObject<HTMLDivElement | null>;
  sessionRef: RefObject<ArcadeSession | null>;
  inputRef: RefObject<InputState>;
  pausedRef: RefObject<boolean>;
  lastTagAtRef: RefObject<number>;
  onCycleTag: () => void;
}

/**
 * Drives the canvas game loop, DPI-aware resizing, and offscreen suspension
 * so scrolled-away animations consume zero CPU.
 */
export function useGameLoop({
  courtRef,
  canvasRef,
  tagRef,
  sessionRef,
  inputRef,
  pausedRef,
  lastTagAtRef,
  onCycleTag,
}: UseGameLoopOptions) {
  useEffect(() => {
    const court = courtRef.current;
    const canvas = canvasRef.current;
    const session = sessionRef.current;
    if (!court || !canvas || !session) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const rect = court.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      session.setSize(rect.width, rect.height);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(court);

    let raf = 0;
    let inView = true;
    let last = performance.now();

    const drawSingleFrame = (now: number) => {
      const dt = Math.min(0.033, Math.max(0, (now - last) / 1000));
      last = now;
      if (!pausedRef.current) {
        session.step(dt, now, inputRef.current);
        if (now - lastTagAtRef.current > 2600) onCycleTag();
      }
      session.draw(ctx);

      if (tagRef.current && session.w > 0 && session.h > 0) {
        const tx = Math.min(Math.max(session.tagPos.x + 16, 8), Math.max(8, session.w - 132));
        const ty = Math.min(Math.max(session.tagPos.y + 16, 8), Math.max(8, session.h - 40));
        tagRef.current.style.transform = `translate(${tx}px, ${ty}px)`;
      }
    };

    const tick = (now: number) => {
      if (!inView) {
        raf = 0;
        return;
      }
      drawSingleFrame(now);
      raf = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (raf !== 0) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (raf !== 0) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        inView = visible;
        if (visible) {
          startLoop();
        } else {
          stopLoop();
        }
      },
      { threshold: 0.02 },
    );
    io.observe(court);
    startLoop();

    return () => {
      stopLoop();
      io.disconnect();
      ro.disconnect();
    };
  }, [canvasRef, courtRef, inputRef, lastTagAtRef, onCycleTag, pausedRef, sessionRef, tagRef]);
}

