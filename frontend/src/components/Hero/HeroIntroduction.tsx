/**
 * Above-the-fold professional identity banner so recruiters understand who
 * Ritesh is and access key actions without playing the arcade cabinet first.
 */
export default function HeroIntroduction() {
  return (
    <header className="mb-4 border-2 border-ink bg-panel p-4 hard-shadow-sm sm:px-6 sm:py-4">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-bold tracking-[0.16em]">
            <span className="border-2 border-ink bg-sun px-2.5 py-0.5 text-ink">
              BACKEND DEVELOPER
            </span>
            <span className="text-faded">
              INDIA · B.TECH CSE (IOT) ’28
            </span>
          </div>

          <h1 className="mt-2 font-display text-[clamp(2.25rem,4.3vw,3.75rem)] uppercase leading-[0.95] tracking-tight text-ink">
            Ritesh Choubey
          </h1>

          <p className="mt-2 max-w-[66ch] font-cond text-[20px] font-semibold leading-[1.24] text-ink sm:text-[22px]">
            I build backend systems, real-time applications and AI-powered products. Currently exploring Python and FastAPI.
          </p>
        </div>

        <div className="grid grid-cols-[1.3fr_1fr] gap-2 sm:flex sm:gap-3 xl:shrink-0">
          <a
            href="#work"
            className="col-span-2 hard-shadow-sm btn-press btn-press-sm inline-flex min-h-[44px] items-center justify-center border-2 border-ink bg-sun px-1 py-2.5 font-mono text-[11px] sm:px-5 sm:text-xs font-bold tracking-wide text-ink"
          >
            View Projects ↓
          </a>
          <a
            href="/Ritesh_Choubey_Resume.pdf"
            download="Ritesh_Choubey_Resume.pdf"
            className="hard-shadow-sm btn-press btn-press-sm inline-flex min-h-[44px] items-center justify-center border-2 border-ink bg-royal px-1 py-2.5 font-mono text-[11px] sm:px-5 sm:text-xs font-bold tracking-wide text-white"
          >
            Download Resume ↓
          </a>
          <a
            href="#contact"
            className="hard-shadow-sm btn-press btn-press-sm inline-flex min-h-[44px] items-center justify-center border-2 border-ink bg-panel px-1 py-2.5 font-mono text-[11px] sm:px-5 sm:text-xs font-bold tracking-wide text-ink"
          >
            Contact Me
          </a>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t-2 border-ink/20 pt-2 font-mono text-[11px] text-faded">
        <span>Java · Spring Boot · PostgreSQL · Redis · React · TypeScript · Docker</span>
        <a
          href="#work"
          className="font-bold text-ink underline decoration-2 underline-offset-4 hover:text-royal"
        >
          Skip arcade &amp; go straight to projects →
        </a>
      </div>
    </header>
  );
}

