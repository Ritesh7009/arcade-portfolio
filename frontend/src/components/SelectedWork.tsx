import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { loadProjects } from '../api/client';
import { fallbackProjects } from '../data/fallback';
import type { Project } from '../types';
import { DecoCircle } from './Deco';
import SectionHeader from './SectionHeader';

/**
 * Level 1 — Selected Work. List rows on the left (selected row yellow),
 * detail panel on the right that follows the selection. PRESS START
 * opens the live site; ShopAura is case-study only, no invented link.
 */
export default function SelectedWork() {
  const reduce = useReducedMotion();
  const [projects, setProjects] = useState<Project[]>(fallbackProjects);
  const [selectedId, setSelectedId] = useState<string | null>(fallbackProjects[0]?.id ?? null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    loadProjects().then(({ data }) => {
      if (!alive) return;
      setProjects(data);
      setSelectedId((prev) => prev ?? data[0]?.id ?? null);
    });
    return () => {
      alive = false;
    };
  }, []);

  const selected = projects.find((p) => p.id === selectedId) ?? projects[0];

  const select = (project: Project, scrollToPanel: boolean) => {
    setSelectedId(project.id);
    if (scrollToPanel && window.innerWidth < 1024) {
      panelRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
    }
  };

  return (
    <section id="work" className="relative overflow-x-clip px-4 py-16 sm:px-8 sm:py-20 lg:px-16">
      <DecoCircle className="-left-24 top-[46%] hidden w-72 lg:block" />
      <div className="relative mx-auto max-w-[1280px]">
        <SectionHeader
          level={1}
          title={
            <>
              Selected
              <br />
              Work
            </>
          }
        />

        <div className="mt-12 grid items-start gap-10 lg:grid-cols-[1.55fr_1fr]">
          {/* Project list */}
          <div className="hard-shadow border-2 border-ink bg-panel">
            {projects.map((project, i) => {
              const isSelected = selected?.id === project.id;
              return (
                <motion.article
                  key={project.id}
                  initial={reduce ? false : { opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{ duration: 0.28, delay: i * 0.045, ease: 'easeOut' }}
                  className={`flex flex-col gap-4 border-ink px-4 py-5 sm:flex-row sm:items-center sm:gap-6 sm:px-6 ${
                    i > 0 ? 'border-t-2' : ''
                  } ${isSelected ? 'bg-sun' : 'bg-panel hover:bg-cream'}`}
                >
                  <button
                    type="button"
                    onClick={() => select(project, false)}
                    aria-pressed={isSelected}
                    className="flex min-w-0 flex-1 cursor-pointer items-start gap-4 text-left sm:items-center sm:gap-6"
                  >
                    <span className="pt-2 font-mono text-xs font-bold tabular-nums sm:pt-0">
                      0{i + 1}
                    </span>
                    <div className="min-w-0 flex-1 sm:flex sm:items-center sm:justify-between sm:gap-6">
                      <h3 className="font-cond text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl">
                        {isSelected ? `> ${project.name}` : project.name}
                      </h3>
                      <p className="mt-1.5 font-mono text-[11px] font-semibold leading-relaxed tracking-wide sm:mt-0 sm:max-w-[190px] sm:text-right">
                        {project.meta}
                      </p>
                    </div>
                  </button>
                  {project.cta === 'press-start' && project.liveUrl ? (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="hard-shadow-sm btn-press btn-press-sm block shrink-0 border-2 border-ink bg-royal px-4 py-3 text-center font-mono text-xs font-bold text-white sm:py-2.5"
                    >
                      PRESS START →
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => select(project, true)}
                      className="hard-shadow-sm btn-press btn-press-sm block w-full shrink-0 border-2 border-ink bg-panel px-4 py-3 font-mono text-xs font-bold sm:w-auto sm:py-2.5"
                    >
                      CASE STUDY →
                    </button>
                  )}
                </motion.article>
              );
            })}
          </div>

          {/* Detail panel */}
          <div
            ref={panelRef}
            className="hard-shadow relative overflow-hidden border-2 border-ink bg-panel p-6 sm:p-7 lg:sticky lg:top-24"
            aria-live="polite"
          >
            {selected && (
              <AnimatePresence mode="wait">
                <motion.div
                  key={selected.id}
                  initial={reduce ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduce ? undefined : { opacity: 0, y: -8 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  className="relative z-10"
                >
                  <div className="term-lines border-2 border-ink bg-[#efe9d8] px-4 py-4">
                    {selected.panelLines.map((line, i) => (
                      <p
                        key={`${i}-${line}`}
                        className="font-mono text-xs font-bold leading-relaxed tracking-wide text-royal"
                      >
                        {line}
                      </p>
                    ))}
                    <p className="mt-5 font-mono text-[11px] font-bold tracking-[0.14em]">
                      {selected.panelFooter}
                    </p>
                    <div aria-hidden="true" className="mt-3 h-[3px] w-2/3 bg-ink" />
                  </div>

                  <h3 className="mt-6 font-cond text-4xl font-bold uppercase leading-none tracking-tight">
                    {selected.name}
                  </h3>
                  <p className="mt-3 max-w-[42ch] font-mono text-[13px] leading-relaxed">
                    {selected.description}
                  </p>
                  {selected.highlights && selected.highlights.length > 0 && (
                    <ul className="mt-4 space-y-1.5 border-l-2 border-royal pl-3 font-mono text-xs leading-relaxed text-ink/90">
                      {selected.highlights.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  )}
                  <ul className="mt-5 flex flex-wrap gap-2" aria-label="Technologies">
                    {selected.tech.map((tech) => (
                      <li
                        key={tech}
                        className="border-2 border-ink bg-panel px-2.5 py-1 font-mono text-[11px] font-bold"
                      >
                        {tech}
                      </li>
                    ))}
                  </ul>
                  {selected.repoUrl && (
                    <a
                      href={selected.repoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="hard-shadow-sm btn-press btn-press-sm mt-5 inline-block border-2 border-ink bg-sun px-4 py-2 font-mono text-xs font-bold"
                    >
                      GITHUB REPO ↗
                    </a>
                  )}
                </motion.div>
              </AnimatePresence>
            )}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-20 -right-20 size-52 rounded-full bg-royal"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
