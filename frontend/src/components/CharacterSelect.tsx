import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { loadStack } from '../api/client';
import { fallbackStack } from '../data/fallback';
import type { Skill } from '../types';
import { DecoCircle, DecoSquare } from './Deco';
import SectionHeader from './SectionHeader';

/**
 * Level 3 — Choose Your Character. Two-column skill table on the left;
 * the big blue player-select panel on the right follows the selection.
 */
export default function CharacterSelect() {
  const reduce = useReducedMotion();
  const [skills, setSkills] = useState<Skill[]>(fallbackStack);
  const [selectedId, setSelectedId] = useState<string | null>(fallbackStack[0]?.id ?? null);

  useEffect(() => {
    let alive = true;
    loadStack().then(({ data }) => {
      if (!alive) return;
      setSkills(data);
      setSelectedId((prev) => prev ?? data[0]?.id ?? null);
    });
    return () => {
      alive = false;
    };
  }, []);

  const selectedIndex = Math.max(
    0,
    skills.findIndex((s) => s.id === selectedId),
  );
  const selected = skills[selectedIndex];

  return (
    <section id="stack" className="relative overflow-x-clip px-4 py-16 sm:px-8 sm:py-20 lg:px-16">
      <DecoSquare className="right-[2%] top-10 hidden w-64 lg:block" />
      <DecoCircle className="-left-28 top-[52%] hidden w-72 lg:block" />
      <div className="relative mx-auto max-w-[1280px]">
        <SectionHeader
          level={3}
          title={
            <>
              Choose
              <br />
              Your
              <br />
              Character
            </>
          }
        />

        <div className="mt-12 grid items-stretch gap-8 lg:grid-cols-[1fr_1.15fr] lg:gap-10">
          {/* Skill table */}
          <div
            className="hard-shadow order-last grid grid-cols-2 gap-[2px] self-start border-2 border-ink bg-ink lg:order-first"
            aria-label="Skills"
          >
            {skills.map((skill) => {
              const isSelected = selected?.id === skill.id;
              return (
                <button
                  key={skill.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedId(skill.id)}
                  className={`min-h-[44px] cursor-pointer px-4 py-3 text-left font-mono text-[13px] font-semibold transition-colors sm:px-5 sm:py-[1.15rem] sm:text-sm ${
                    isSelected ? 'bg-sun font-bold' : 'bg-panel hover:bg-cream'
                  }`}
                >
                  {isSelected ? `> ${skill.name}` : skill.name}
                </button>
              );
            })}
          </div>

          {/* Player select panel (on top on mobile so taps update in view) */}
          <div className="blue-grid hard-shadow relative order-first flex min-h-[300px] flex-col overflow-hidden border-2 border-ink bg-royal p-6 sm:p-8 lg:order-last lg:min-h-[420px]">
            <p className="font-mono text-[11px] font-bold tabular-nums tracking-[0.22em] text-white">
              PLAYER SELECT / {String(selectedIndex + 1).padStart(2, '0')}
            </p>
            {selected && (
              <AnimatePresence mode="wait">
                <motion.div
                  key={selected.id}
                  initial={reduce ? false : { opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reduce ? undefined : { opacity: 0, x: -16 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  className="flex flex-1 flex-col"
                >
                  <h3 className="mt-10 font-display text-[clamp(3.2rem,8vw,7rem)] uppercase leading-[0.95] tracking-tight text-white [text-shadow:7px_7px_0_#191511]">
                    {selected.name}
                  </h3>
                  <div className="hard-shadow-md mt-auto max-w-[520px] border-2 border-ink bg-panel p-5">
                    <p className="font-mono text-sm leading-relaxed">
                      {selected.description}
                    </p>
                    <p className="mt-3 font-mono text-[11px] font-bold tracking-[0.14em]">
                      LOADOUT READY · SELECT ANOTHER SKILL TO SWITCH
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
