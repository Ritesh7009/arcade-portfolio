import { useEffect, useRef } from 'react';
import type { Project } from '../types';

interface ProjectModalProps {
  project: Project | null;
  onClose: () => void;
  returnFocusTo: HTMLElement | null;
}

/**
 * Accessible full case-study modal with focus trapping, Escape closing,
 * and automatic focus restoration to the invoking control.
 */
export default function ProjectModal({ project, onClose, returnFocusTo }: ProjectModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!project) return;
    const dialog = dialogRef.current;
    const focusables = dialog?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    focusables?.[0]?.focus();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && focusables && focusables.length > 0) {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      returnFocusTo?.focus();
    };
  }, [onClose, project, returnFocusTo]);

  if (!project) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-ink/60 p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="hard-shadow [overflow-wrap:anywhere] max-h-[90dvh] w-full max-w-[780px] overflow-y-auto border-2 border-ink bg-panel p-5 sm:p-8"
      >
        <div className="flex items-start justify-between gap-4 border-b-2 border-ink pb-4">
          <div>
            <p className="font-mono text-[11px] font-bold tracking-[0.18em] text-royal">
              {project.meta}
            </p>
            <h2
              id="project-modal-title"
              className="mt-1 font-cond text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl"
            >
              {project.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close case study"
            className="hard-shadow-sm btn-press btn-press-sm flex size-11 shrink-0 items-center justify-center border-2 border-ink bg-sun font-mono text-base font-bold"
          >
            ✕
          </button>
        </div>

        {/* Screenshot or honest terminal spec */}
        {project.screenshotUrl ? (
          <figure className="mt-5 border-2 border-ink bg-cream">
            <img
              src={project.screenshotUrl}
              alt={project.screenshotAlt ?? `${project.name} screenshot`}
              width={1280}
              height={800}
              className="aspect-[16/10] w-full object-cover object-top"
            />
          </figure>
        ) : (
          <div className="term-lines mt-5 border-2 border-ink bg-[#efe9d8] px-4 py-4">
            {project.panelLines.map((line) => (
              <p key={line} className="font-mono text-xs font-bold leading-relaxed text-royal">
                {line}
              </p>
            ))}
            <p className="mt-3 font-mono text-[11px] font-bold tracking-[0.14em] text-ink">
              {project.panelFooter}
            </p>
          </div>
        )}

        <p className="mt-5 font-cond text-2xl font-semibold leading-snug text-ink">
          {project.shortDescription}
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="border-2 border-ink bg-cream p-4">
            <h3 className="font-mono text-[11px] font-bold tracking-[0.18em] text-faded">
              PROBLEM SOLVED
            </h3>
            <p className="mt-2 font-mono text-xs leading-relaxed text-ink">
              {project.problem}
            </p>
          </div>
          <div className="border-2 border-ink bg-cream p-4">
            <h3 className="font-mono text-[11px] font-bold tracking-[0.18em] text-faded">
              MY CONTRIBUTION
            </h3>
            <p className="mt-2 font-mono text-xs leading-relaxed text-ink">
              {project.contribution}
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <h3 className="font-mono text-[11px] font-bold tracking-[0.18em] text-ink">
              KEY TECHNICAL CHALLENGES
            </h3>
            <ul className="mt-2.5 space-y-2 border-l-2 border-flame pl-3 font-mono text-xs leading-relaxed text-ink/90">
              {project.challenges.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-mono text-[11px] font-bold tracking-[0.18em] text-ink">
              IMPLEMENTATION HIGHLIGHTS
            </h3>
            <ul className="mt-2.5 space-y-2 border-l-2 border-royal pl-3 font-mono text-xs leading-relaxed text-ink/90">
              {project.highlights.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>

        {project.outcomes.length > 0 && (
          <div className="mt-5 border-2 border-ink bg-sun/35 p-4">
            <h3 className="font-mono text-[11px] font-bold tracking-[0.18em] text-ink">
              VERIFIED OUTCOMES
            </h3>
            <ul className="mt-2 space-y-1.5 font-mono text-xs font-semibold leading-relaxed text-ink">
              {project.outcomes.map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-5">
          <h3 className="font-mono text-[11px] font-bold tracking-[0.18em] text-faded">
            TECHNOLOGY STACK
          </h3>
          <ul className="mt-2 flex flex-wrap gap-2">
            {project.tech.map((t) => (
              <li
                key={t}
                className="border-2 border-ink bg-panel px-2.5 py-1 font-mono text-[11px] font-bold"
              >
                {t}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t-2 border-ink pt-4">
          <div className="flex flex-wrap gap-3">
            {project.liveUrl && (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noreferrer"
                className="hard-shadow-sm btn-press btn-press-sm inline-flex min-h-[42px] items-center border-2 border-ink bg-royal px-4 py-2 font-mono text-xs font-bold text-white"
              >
                OPEN LIVE SITE ↗
              </a>
            )}
            {project.repoUrl && (
              <a
                href={project.repoUrl}
                target="_blank"
                rel="noreferrer"
                className="hard-shadow-sm btn-press btn-press-sm inline-flex min-h-[42px] items-center border-2 border-ink bg-sun px-4 py-2 font-mono text-xs font-bold"
              >
                GITHUB REPOSITORY ↗
              </a>
            )}
            {!project.liveUrl && !project.repoUrl && (
              <span className="inline-flex min-h-[42px] items-center border-2 border-ink bg-cream px-3 py-2 font-mono text-[11px] font-bold text-faded">
                PRIVATE / UNLISTED REPOSITORY
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="hard-shadow-sm btn-press btn-press-sm min-h-[42px] border-2 border-ink bg-panel px-4 py-2 font-mono text-xs font-bold"
          >
            CLOSE CASE STUDY
          </button>
        </div>
      </div>
    </div>
  );
}

