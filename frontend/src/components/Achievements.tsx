import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { loadAchievements } from '../api/client';
import { fallbackAchievements } from '../data/fallback';
import type { Achievement } from '../types';
import { DecoSquare } from './Deco';
import SectionHeader from './SectionHeader';

const TONE_CLASSES: Record<Achievement['tone'], string> = {
  red: 'bg-flame text-white',
  blue: 'bg-royal text-white',
  yellow: 'bg-sun text-ink',
};

/**
 * Level 4 — Professional Achievements & Milestones.
 * Separated visually above the optional arcade leaderboard and explicitly
 * distinguishes finalist results, participation, submissions, and personal builds.
 */
export default function Achievements() {
  const reduce = useReducedMotion();
  const [achievements, setAchievements] = useState<Achievement[]>(fallbackAchievements);

  useEffect(() => {
    let alive = true;
    loadAchievements().then(({ data }) => {
      if (alive) setAchievements(data);
    });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <section id="achievements" className="relative overflow-x-clip px-4 py-16 sm:px-8 sm:py-20 lg:px-16">
      <DecoSquare className="right-[2%] top-10 hidden w-64 lg:block" />
      <div className="relative mx-auto max-w-[1280px]">
        <SectionHeader
          level={4}
          title={
            <>
              Verified
              <br />
              Achievements
            </>
          }
        />

        <motion.div
          initial={reduce ? false : { y: 12 }}
          whileInView={{ y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className="hard-shadow mt-10 border-2 border-ink bg-panel"
        >
          <div className="grid grid-cols-[3.5rem_1fr_auto] items-center gap-3 border-b-2 border-ink bg-[#efe9d8] px-4 py-2.5 font-mono text-[11px] font-bold tracking-[0.18em] sm:grid-cols-[5rem_1fr_16rem] sm:px-6">
            <span>NO.</span>
            <span>MILESTONE</span>
            <span className="hidden text-right sm:block">CATEGORY</span>
          </div>
          {achievements.map((entry, i) => (
            <motion.div
              key={entry.id}
              initial={reduce ? false : { y: 8 }}
              whileInView={{ y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.22, delay: i * 0.03, ease: 'easeOut' }}
              className={`relative grid grid-cols-[3.5rem_1fr] items-center gap-3 px-4 py-5 sm:grid-cols-[5rem_1fr_16rem] sm:px-6 ${
                i > 0 ? 'border-t-2 border-ink' : ''
              }`}
            >
              <span className="title-echo font-cond text-5xl font-bold tabular-nums leading-none sm:-ml-8 sm:text-6xl">
                {entry.rank}
              </span>
              <div className="min-w-0 sm:contents">
                <div className="min-w-0">
                  <h3 className="flex flex-wrap items-center gap-2.5 font-cond text-3xl font-bold uppercase leading-none tracking-tight sm:text-4xl">
                    <span>{entry.title}</span>
                    {entry.isNew && (
                      <span className="bg-flame px-2 py-0.5 font-mono text-[10px] font-bold tracking-[0.14em] text-white">
                        RECENT
                      </span>
                    )}
                  </h3>
                  <p className="mt-1.5 max-w-[62ch] font-mono text-xs leading-relaxed text-faded">
                    {entry.detail}
                  </p>
                </div>
                <div
                  className={`hard-shadow-sm mt-3 flex items-center justify-between gap-2 border-2 border-ink px-4 py-2 font-mono text-xs font-bold tracking-[0.14em] sm:mt-0 sm:py-2.5 ${TONE_CLASSES[entry.tone]}`}
                >
                  <span className="text-[10px] tracking-[0.18em]">TYPE</span>
                  <span className="uppercase">{entry.category}</span>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

