import ProjectPreview from './ProjectPreview';
import ProjectModal from './ProjectModal';
import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { loadProjects } from '../api/client';
import { fallbackProjects } from '../data/fallback';
import type { Project } from '../types';
import { DecoCircle } from './Deco';
import SectionHeader from './SectionHeader';

function ProjectLink({ project }: { project: Project }) {
  if (!fallbackProjects.some(p => p.id === project.id)) return null;
  return (
    <a href={`/projects/${project.id}/`} className="mt-2 inline-block font-mono text-xs font-bold underline underline-offset-4">
      {project.name} project page →
    </a>
  );
}

/**
 * Level 1 — Selected Work. Featured backend/full-stack products first,
 * ShopAura in Additional Projects below, real optimized screenshots, and an
 * accessible Case Study modal with full engineering details.
 */
export default function SelectedWork() {
  const reduce = useReducedMotion();
  const [projects, setProjects] = useState<Project[]>(fallbackProjects);
  const [selectedId, setSelectedId] = useState<string | null>(fallbackProjects[0]?.id ?? null);
  const [modalProject, setModalProject] = useState<Project | null>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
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

  const featuredProjects = projects.filter((p) => p.featured);
  const additionalProjects = projects.filter((p) => !p.featured);
  const selected = projects.find((p) => p.id === selectedId) ?? featuredProjects[0] ?? projects[0];

  const select = (project: Project, scrollToPanel: boolean) => {
    setSelectedId(project.id);
    if (scrollToPanel && window.innerWidth < 1024) {
      panelRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
    }
  };

  const openModal = (project: Project, trigger: HTMLElement) => {
    returnFocusRef.current = trigger;
    setSelectedId(project.id);
    setModalProject(project);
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

        <div className="mt-10 grid items-start gap-8 lg:grid-cols-[1.08fr_1fr] lg:gap-10">
          {/* Featured & additional project rows */}
          <div className="space-y-8">
            <div className="hard-shadow border-2 border-ink bg-panel">
              {featuredProjects.map((project, i) => {
                const isSelected = selected?.id === project.id;
                return (
                  <motion.article
                    key={project.id}
                    initial={reduce ? false : { y: 8 }}
                    whileInView={{ y: 0 }}
                    viewport={{ once: true, amount: 0.1 }}
                    transition={{ duration: 0.22, delay: i * 0.03, ease: 'easeOut' }}
                    className={`flex flex-col gap-4 border-ink px-4 py-5 sm:flex-row sm:items-center sm:gap-4 sm:px-5 lg:flex-col lg:items-stretch xl:flex-row xl:items-center ${
                      i > 0 ? 'border-t-2' : ''
                    } ${isSelected ? 'bg-sun' : 'bg-panel hover:bg-cream'}`}
                  >
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => select(project, true)}
                        aria-pressed={isSelected}
                        className="flex w-full min-w-0 cursor-pointer items-start gap-4 text-left sm:items-center sm:gap-5"
                      >
                        <span className="pt-1.5 font-mono text-xs font-bold tabular-nums sm:pt-0">
                          0{i + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-cond text-3xl font-bold uppercase leading-none tracking-tight sm:text-4xl">
                            {isSelected ? `> ${project.name}` : project.name}
                          </h3>
                          <p className="mt-1.5 font-mono text-[11px] font-semibold leading-relaxed tracking-wide text-ink/80">
                            {project.meta}
                          </p>
                        </div>
                      </button>
                      <div className="pl-8"><ProjectLink project={project} /></div>
                    </div>

                    <noscript>
                      <div className="font-mono text-sm leading-relaxed">
                        <p>{project.shortDescription}</p>
                        <p className="mt-2">{project.contribution}</p>
                        {project.repoUrl && <a className="underline" href={project.repoUrl}>{project.name} repository</a>}
                      </div>
                    </noscript>
                    <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                      <button
                        type="button"
                        onClick={(e) => openModal(project, e.currentTarget)}
                        className="hard-shadow-sm btn-press btn-press-sm min-h-[40px] border-2 border-ink bg-panel px-3.5 py-2 font-mono text-xs font-bold"
                      >
                        CASE STUDY
                      </button>
                      {project.liveUrl && (
                        <a
                          href={project.liveUrl}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Open ${project.name} live demo`}
                          className="hard-shadow-sm btn-press btn-press-sm inline-flex min-h-[40px] items-center border-2 border-ink bg-royal px-3.5 py-2 font-mono text-xs font-bold text-white"
                        >
                          LIVE ↗
                        </a>
                      )}
                    </div>
                  </motion.article>
                );
              })}
            </div>

            {/* Additional Projects */}
            {additionalProjects.length > 0 && (
              <div>
                <p className="mb-3 font-mono text-[11px] font-bold tracking-[0.2em] text-faded">
                  ADDITIONAL PROJECTS
                </p>
                <div className="grid gap-4">
                  {additionalProjects.map((project) => {
                    const isSelected = selected?.id === project.id;
                    return (
                      <article
                        key={project.id}
                        className={`hard-shadow-sm flex flex-col justify-between gap-4 border-2 border-ink p-4 ${
                          isSelected ? 'bg-sun' : 'bg-panel'
                        }`}
                      >
                        <div>
                          <p className="font-mono text-[10px] font-bold tracking-[0.16em] text-faded">
                            {project.meta}
                          </p>
                          <h3 className="mt-1 font-cond text-3xl font-bold uppercase leading-none">
                            {project.name}
                          </h3>
                          <p className="mt-2 font-mono text-xs leading-relaxed text-ink/90">
                            {project.shortDescription}
                          </p>
                          <ProjectLink project={project} />
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={(e) => openModal(project, e.currentTarget)}
                            className="hard-shadow-sm btn-press btn-press-sm min-h-[38px] border-2 border-ink bg-panel px-3 py-1.5 font-mono text-[11px] font-bold"
                          >
                            READ CASE STUDY →
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Sticky detail panel */}
          <div
            ref={panelRef}
            className="hard-shadow relative overflow-hidden border-2 border-ink bg-panel p-4 sm:p-5 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto"
            aria-live="polite"
          >
            {selected && (
              <>
                <ProjectPreview project={selected} projects={projects} />
                <motion.div
                  key={selected.id}
                  initial={reduce ? false : { x: 8 }}
                  animate={{ x: 0 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  className="relative z-10"
                >
                  <h3 className="mt-3.5 font-cond text-3xl font-bold uppercase leading-none tracking-tight sm:text-4xl">
                    {selected.name}
                  </h3>
                  <p className="mt-2 font-mono text-xs leading-relaxed text-ink sm:text-[13px]">
                    {selected.shortDescription}
                  </p>

                  <div className="mt-3 space-y-1.5 border-l-2 border-royal pl-3 font-mono text-xs leading-relaxed">
                    <p>
                      <span className="font-bold text-ink">MY ROLE: </span>
                      {selected.contribution}
                    </p>
                  </div>

                  <ul className="mt-3.5 flex flex-wrap gap-1.5" aria-label="Technologies">
                    {selected.tech.slice(0, 4).map((tech) => (
                      <li
                        key={tech}
                        className="border-2 border-ink bg-cream px-2 py-0.5 font-mono text-[11px] font-bold"
                      >
                        {tech}
                      </li>
                    ))}
                  </ul>

                  <div className="mt-4 flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={(e) => openModal(selected, e.currentTarget)}
                      className="hard-shadow-sm btn-press btn-press-sm min-h-[40px] border-2 border-ink bg-sun px-4 py-2 font-mono text-xs font-bold"
                    >
                      FULL CASE STUDY →
                    </button>
                    {selected.liveUrl && (
                      <a
                        href={selected.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="hard-shadow-sm btn-press btn-press-sm inline-flex min-h-[40px] items-center border-2 border-ink bg-royal px-4 py-2 font-mono text-xs font-bold text-white"
                      >
                        LIVE DEMO ↗
                      </a>
                    )}
                    {selected.repoUrl && (
                      <a
                        href={selected.repoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="hard-shadow-sm btn-press btn-press-sm inline-flex min-h-[40px] items-center border-2 border-ink bg-panel px-4 py-2 font-mono text-xs font-bold"
                      >
                        GITHUB ↗
                      </a>
                    )}
                  </div>
                </motion.div>
              </>
            )}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-20 -right-20 size-40 rounded-full bg-royal"
            />
          </div>
        </div>
      </div>

      {modalProject && (
        <ProjectModal
          project={modalProject}
          onClose={() => setModalProject(null)}
          returnFocusTo={returnFocusRef.current}
        />
      )}
    </section>
  );
}

