import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/**
 * Section header: yellow "LEVEL 0N / 04" chip, giant display title
 * with print-echo shadow, and a crisp structural rule.
 */
export default function SectionHeader({
  level,
  title,
}: {
  level: number;
  title: ReactNode;
}) {
  const reduce = useReducedMotion();

  return (
    <div className="border-b-2 border-ink pb-6 sm:pb-8">
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:gap-10">
        <span className="hard-shadow-sm shrink-0 border-2 border-ink bg-sun px-3 py-1.5 font-mono text-[11px] font-bold tracking-[0.14em] sm:mt-5">
          LEVEL 0{level} / 04
        </span>
        <motion.h2
          initial={reduce ? false : { y: 12 }}
          whileInView={{ y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className="title-echo font-display text-[clamp(min(9.8vw,2.25rem),7.6vw,6.5rem)] uppercase leading-[0.92] tracking-tight"
        >
          {title}
        </motion.h2>
      </div>
    </div>
  );
}
