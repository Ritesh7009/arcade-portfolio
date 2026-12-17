import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const SEGMENTS = 14;

/**
 * Section header in the artifact's pattern: yellow "LEVEL 0N / 04" chip,
 * giant display title with a print-echo shadow, then a segmented
 * loading bar that counts up when the section first scrolls into view,
 * with a mono percentage readout.
 */
export default function SectionHeader({
  level,
  title,
}: {
  level: number;
  title: ReactNode;
}) {
  const reduce = useReducedMotion();
  const barRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = barRef.current;
    if (!el) return;
    if (reduce) {
      setProgress(1);
      return;
    }
    let raf = 0;
    let started = false;
    const io = new IntersectionObserver(
      (entries) => {
        if (started || !entries.some((e) => e.isIntersecting)) return;
        started = true;
        const start = performance.now();
        const duration = 850;
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / duration);
          // ease-out so the last segments land gently
          setProgress(1 - Math.pow(1 - t, 3));
          if (t < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        io.disconnect();
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [reduce]);

  const filled = Math.round(progress * SEGMENTS);
  const pct = String(Math.round(progress * 100)).padStart(2, '0');

  return (
    <div>
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:gap-10">
        <span className="hard-shadow-sm shrink-0 border-2 border-ink bg-sun px-3 py-1.5 font-mono text-[11px] font-bold tracking-[0.14em] sm:mt-5">
          LEVEL 0{level} / 04
        </span>
        <motion.h2
          initial={reduce ? false : { opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="title-echo font-display text-[clamp(2.7rem,8.5vw,6.8rem)] uppercase leading-[0.92] tracking-tight"
        >
          {title}
        </motion.h2>
      </div>

      <div ref={barRef} className="relative mt-8 sm:mt-10" aria-hidden="true">
        <span className="absolute -top-6 right-0 font-mono text-[11px] font-bold tabular-nums tracking-widest">
          {pct}%
        </span>
        <div className="hard-shadow-sm flex gap-[3px] border-2 border-ink bg-panel p-[3px]">
          {Array.from({ length: SEGMENTS }, (_, i) => (
            <span
              key={i}
              className={`h-3.5 flex-1 ${i < filled ? 'bg-royal' : 'bg-cream'}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
