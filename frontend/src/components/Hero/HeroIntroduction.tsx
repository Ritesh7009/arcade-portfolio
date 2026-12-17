/**
 * Above-the-fold professional identity banner so recruiters understand who
 * Ritesh is and access key actions without playing the arcade cabinet first.
 */
export default function HeroIntroduction() {
  return (
    <header className="mb-6 border-2 border-ink bg-panel p-5 hard-shadow-sm sm:p-7">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-bold tracking-[0.16em]">
            <span className="border-2 border-ink bg-sun px-2.5 py-0.5 text-ink">
              BACKEND DEVELOPER
            </span>
            <span className="text-faded">
              INDIA · B.TECH CSE (IOT) ’28
            </span>
          </div>

          <h1 className="mt-3 font-display text-[clamp(2.35rem,6vw,4.25rem)] uppercase leading-[0.95] tracking-tight text-ink">
            Ritesh Choubey
          </h1>

          <p className="mt-3 max-w-[66ch] font-cond text-[21px] font-semibold leading-[1.28] text-ink sm:text-[24px]">
            I build backend systems, real-time applications and AI-powered products. Currently exploring Python and FastAPI.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 lg:shrink-0">
          <a
            href="#work"
            className="hard-shadow-sm btn-press btn-press-sm inline-flex min-h-[44px] items-center border-2 border-ink bg-sun px-5 py-2.5 font-mono text-xs font-bold tracking-wide text-ink"
          >
            View Projects ↓
          </a>
          <a
            href="/Ritesh_Choubey_Resume.pdf"
            download="Ritesh_Choubey_Resume.pdf"
            className="hard-shadow-sm btn-press btn-press-sm inline-flex min-h-[44px] items-center border-2 border-ink bg-royal px-5 py-2.5 font-mono text-xs font-bold tracking-wide text-white"
          >
            Download Resume ↓
          </a>
          <a
            href="#contact"
            className="hard-shadow-sm btn-press btn-press-sm inline-flex min-h-[44px] items-center border-2 border-ink bg-panel px-5 py-2.5 font-mono text-xs font-bold tracking-wide text-ink"
          >
            Contact Me
          </a>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t-2 border-ink/20 pt-3 font-mono text-[11px] text-faded">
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

