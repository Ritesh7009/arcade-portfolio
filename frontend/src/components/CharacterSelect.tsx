import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { loadStack } from '../api/client';
import { fallbackStack } from '../data/fallback';
import type { Skill, SkillCategory } from '../types';
import { DecoCircle, DecoSquare } from './Deco';
import SectionHeader from './SectionHeader';

const CATEGORIES: Array<'All' | SkillCategory> = [
  'All',
  'Languages',
  'Backend',
  'Frontend',
  'Databases',
  'Tools & Infrastructure',
];

/**
 * Level 3 — Choose Your Character. Category-filterable skills selector without
 * arbitrary percentages; displays practical usage across shipped projects.
 */
export default function CharacterSelect() {
  const reduce = useReducedMotion();
  const details = useRef<HTMLDivElement>(null);
  const [skills, setSkills] = useState<Skill[]>(fallbackStack);
  const [category, setCategory] = useState<'All' | SkillCategory>('All');
  const [selectedId, setSelectedId] = useState<string | null>('spring-boot');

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

  const visibleSkills =
    category === 'All' ? skills : skills.filter((skill) => skill.category === category);

  const activeSkill =
    visibleSkills.find((s) => s.id === selectedId) ?? visibleSkills[0] ?? skills[0];
  const selectedIndex = Math.max(
    0,
    skills.findIndex((s) => s.id === activeSkill?.id),
  );

  const onSelectCategory = (nextCat: 'All' | SkillCategory) => {
    setCategory(nextCat);
    const matching = nextCat === 'All' ? skills : skills.filter((s) => s.category === nextCat);
    if (!matching.some((s) => s.id === selectedId) && matching[0]) {
      setSelectedId(matching[0].id);
    }
  };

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

        {/* Category filter tabs */}
        <div
          className="mt-8 flex flex-wrap gap-2"
          role="group"
          aria-label="Filter skills by category"
        >
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectCategory(cat)}
                className={`min-h-[38px] cursor-pointer border-2 border-ink px-3 py-1.5 font-mono text-[11px] font-bold tracking-[0.12em] transition-colors ${
                  active ? 'hard-shadow-sm bg-sun' : 'bg-panel hover:bg-cream'
                }`}
              >
                {cat.toUpperCase()}
              </button>
            );
          })}
        </div>

        <div className="mt-6 grid items-start gap-8 lg:grid-cols-[1fr_1.15fr] lg:gap-10">
          {/* Skill selector grid */}
          <div
            className="hard-shadow order-last grid grid-cols-2 gap-[2px] self-start border-2 border-ink bg-ink lg:order-first"
            role="group" aria-label="Technologies"
          >
            {visibleSkills.map((skill) => {
              const isSelected = activeSkill?.id === skill.id;
              return (
                <button
                  key={skill.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    setSelectedId(skill.id);
                    if (window.innerWidth < 1024 && details.current) {
                      details.current.scrollIntoView({ block: 'nearest', behavior: reduce ? 'instant' : 'smooth' });
                    }
                  }}
                  className={`flex flex-wrap last:odd:col-span-2 min-h-[48px] cursor-pointer items-center justify-between gap-2 px-3.5 py-3 text-left font-mono text-xs font-semibold transition-colors sm:px-4 sm:py-3.5 sm:text-[13px] ${
                    isSelected ? 'bg-sun font-bold' : 'bg-panel hover:bg-cream'
                  }`}
                >
                  <span className="[overflow-wrap:anywhere]">{isSelected && <span aria-hidden="true">&gt; </span>}{skill.name}</span>
                  {skill.status === 'learning' && (
                    <span className="shrink-0 border border-ink bg-royal px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-white">
                      LEARNING
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Character details panel */}
          <div ref={details} aria-live="polite" className="blue-grid [container-type:inline-size] hard-shadow relative order-first flex flex-col overflow-hidden border-2 border-ink bg-royal p-6 sm:p-8 lg:order-last lg:sticky lg:top-24">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] font-bold tabular-nums tracking-[0.2em] text-white">
              <span>PLAYER SELECT / {String(selectedIndex + 1).padStart(2, '0')}</span>
              {activeSkill && (
                <span className="border border-white/60 bg-ink/25 px-2 py-0.5 text-[10px]">
                  {activeSkill.category.toUpperCase()}
                </span>
              )}
            </div>

            {activeSkill && (
              <motion.div
                key={activeSkill.id}
                initial={reduce ? false : { x: 12 }}
                animate={{ x: 0 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="flex flex-col gap-8"
              >
                <h3 className="mt-8 font-display text-[min(11.5cqw,5rem)] [overflow-wrap:anywhere] uppercase leading-[0.95] tracking-tight text-white [text-shadow:6px_6px_0_#191511]">
                  {activeSkill.name}
                </h3>

                <div className="hard-shadow-md border-2 border-ink bg-panel p-5">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span
                      className={`border border-ink px-2 py-0.5 font-mono text-[10px] font-bold tracking-[0.14em] ${
                        activeSkill.status === 'learning' ? 'bg-royal text-white' : 'bg-sun text-ink'
                      }`}
                    >
                      {activeSkill.status === 'learning' ? 'CURRENTLY EXPLORING' : 'PROJECT EXPERIENCE'}
                    </span>
                  </div>

                  <p className="font-mono text-sm leading-relaxed text-ink sm:text-base">
                    {activeSkill.description}
                  </p>

                  {activeSkill.status !== 'learning' && activeSkill.projects.length > 0 && (
                    <div className="mt-3 border-t border-ink/20 pt-3">
                      <p className="font-mono text-[10px] font-bold tracking-[0.16em] text-faded">
                        APPLIED IN
                      </p>
                      <ul className="mt-1.5 flex flex-wrap gap-1.5">
                        {activeSkill.projects.map((proj) => (
                          <li
                            key={proj}
                            className="border border-ink bg-cream px-2 py-0.5 font-mono text-[11px] font-bold"
                          >
                            {proj}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

