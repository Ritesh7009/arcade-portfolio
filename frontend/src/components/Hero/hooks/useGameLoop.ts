import { useEffect, type RefObject } from 'react';
import type { ArcadeSession, InputState } from '../../../games/arcade';

interface UseGameLoopOptions {
  courtRef: RefObject<HTMLDivElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  tagRef: RefObject<HTMLDivElement | null>;
  sessionRef: RefObject<ArcadeSession | null>;
  inputRef: RefObject<InputState>;
  paused: boolean;
  mode: ArcadeSession['mode'];
  suspendAudio: () => void;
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
  paused,
  mode,
  suspendAudio,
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

    const draw = () => {
      session.draw(ctx);
      if (tagRef.current && session.w > 0 && session.h > 0) {
        const tx = Math.min(Math.max(session.tagPos.x + 16, 8), Math.max(8, session.w - 132));
        const ty = Math.min(Math.max(session.tagPos.y + 16, 8), Math.max(8, session.h - 40));
        tagRef.current.style.transform = `translate(${tx}px, ${ty}px)`;
      }
    };

    const resize = () => {
      const rect = court.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (session.w === rect.width && session.h === rect.height &&
          canvas.width === Math.round(rect.width * dpr) && canvas.height === Math.round(rect.height * dpr)) return;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      session.setSize(rect.width, rect.height);
      if (paused || mode === 'over') draw();
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(court);

    let raf = 0;
    let inView = false;
    let last = performance.now();

    let disposed = false;
    const tick = (now: number) => {
      raf = 0;
      if (disposed || !inView || document.hidden) return;
      const dt = Math.min(0.033, Math.max(0, (now - last) / 1000));
      last = now;
      session.step(dt, now, inputRef.current);
      if (now - lastTagAtRef.current > 2600) onCycleTag();
      draw();
      raf = requestAnimationFrame(tick);
    };

    const sync = () => {
      if (disposed) return;
      if (paused || mode === 'over' || !inView || document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
        suspendAudio();
        if (inView && !document.hidden) draw();
      } else if (!raf) {
        last = performance.now();
        inputRef.current.lastInputAt = last;
        raf = requestAnimationFrame(tick);
      }
    };
    const io = new IntersectionObserver(entries => {
      inView = entries[entries.length - 1].isIntersecting;
      sync();
    });
    io.observe(court);
    document.addEventListener('visibilitychange', sync);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', sync);
      io.disconnect();
      ro.disconnect();
    };
  }, [canvasRef, courtRef, inputRef, lastTagAtRef, onCycleTag, paused, mode, suspendAudio, sessionRef, tagRef]);
}
