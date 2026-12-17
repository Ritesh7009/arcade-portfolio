import { motion, useReducedMotion } from 'framer-motion';
import { CONTACT } from '../config';
import { DecoCircle, DecoSquare } from './Deco';
import SectionHeader from './SectionHeader';

const CARD_ROWS: Array<[string, string]> = [
  ['Role', 'Backend Developer'],
  ['Degree', 'B.Tech CSE (IoT)'],
  ['Institute', 'SATI Vidisha'],
  ['Graduation', '2028 (CGPA 7.3)'],
  ['Internship', '3skill · Full Stack'],
  ['Location', 'India'],
  ['Exploring', 'Python & FastAPI'],
];

const INTERNSHIP_STACK = ['React', 'Node.js', 'Express.js', 'MongoDB', 'JWT'];

/** Level 2 — Player Profile: developer biography + verified credentials card. */
export default function PlayerProfile() {
  const reduce = useReducedMotion();
  return (
    <section id="about" className="relative overflow-x-clip px-4 py-16 sm:px-8 sm:py-20 lg:px-16">
      <DecoSquare className="right-[2%] top-10 hidden w-64 lg:block" />
      <DecoCircle className="-left-28 bottom-6 hidden w-72 lg:block" />
      <div className="relative mx-auto max-w-[1280px]">
        <SectionHeader
          level={2}
          title={
            <>
              Player
              <br />
              Profile
            </>
          }
        />

        <div className="mt-12 grid items-start gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-12">
          <motion.div
            initial={reduce ? false : { y: 12 }}
            whileInView={{ y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="space-y-5"
          >
            <p className="font-cond text-[clamp(2.1rem,4.5vw,3.5rem)] font-semibold leading-[1.06] tracking-tight">
              I’m a third-year{' '}
              <span className="bg-flame px-2 text-white [box-decoration-break:clone]">
                Computer Science (IoT)
              </span>{' '}
              student focused on{' '}
              <span className="bg-sun px-2 text-ink [box-decoration-break:clone]">
                backend engineering.
              </span>
            </p>

            <div className="max-w-[64ch] space-y-4 font-mono text-[13px] leading-relaxed text-ink/90 sm:text-sm">
              <p>
                I’m Ritesh Choubey, a backend developer based in India. I study at Samrat Ashok
                Technological Institute, Vidisha (2024–2028). I build APIs with Java and Spring Boot,
                use PostgreSQL and Redis for storage and caching, and build interfaces with React
                and TypeScript. You can find my public code on{' '}
                <a className="font-bold underline underline-offset-4" href={CONTACT.github}>GitHub as Ritesh7009</a>.
              </p>
              <p>
                My projects focus on practical coordination problems—from Gnani AI voice pipelines
                and offline-ready agricultural workflows in MandiSaathi to WebSocket + Redis queues in
                KisanSarthi and D3/Express civic tooling in NetaWatch. Currently, I am learning
                Python and FastAPI to expand my backend service and AI-integration toolkit, while
                continuing to build through hackathons and open software projects.
              </p>
            </div>

            <div className="hard-shadow-sm max-w-[600px] border-2 border-ink bg-panel">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-ink bg-[#efe9d8] px-4 py-2 font-mono text-[11px] font-bold tracking-[0.16em]">
                <span>EXPERIENCE · REMOTE INTERNSHIP</span>
                <span>NOV 2025 – JAN 2026</span>
              </div>
              <div className="px-4 py-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="font-cond text-2xl font-bold uppercase leading-none tracking-tight sm:text-3xl">
                    Full Stack Developer Intern
                  </h3>
                  <span className="border-2 border-ink bg-sun px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider">
                    3skill
                  </span>
                </div>
                <p className="mt-2 font-mono text-xs leading-relaxed text-faded">
                  Built and integrated frontend UI views and backend REST APIs during a two-month
                  remote internship. Open to backend &amp; full-stack engineering internships.
                </p>
                <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Internship technologies">
                  {INTERNSHIP_STACK.map((tech) => (
                    <li
                      key={tech}
                      className="border-2 border-ink bg-cream px-2 py-0.5 font-mono text-[11px] font-bold"
                    >
                      {tech}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={reduce ? false : { rotate: 1.5, x: 14 }}
            whileInView={{ rotate: 0, x: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ type: 'spring', stiffness: 250, damping: 25 }}
            className="hard-shadow border-2 border-ink bg-panel"
          >
            <div className="flex items-center justify-between bg-royal px-5 py-2.5 font-mono text-[11px] font-bold tracking-[0.18em] text-white">
              <span>PLAYER CARD</span>
              <span>AVAILABLE FOR INTERNSHIPS</span>
            </div>
            <dl>
              {CARD_ROWS.map(([label, value]) => (
                <div
                  key={label}
                  className="flex items-baseline justify-between gap-6 border-b border-ink/25 px-5 py-3.5"
                >
                  <dt className="font-mono text-xs text-faded">{label}</dt>
                  <dd className="text-right font-mono text-sm font-bold">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="px-5 py-4">
              <a
                href="/Ritesh_Choubey_Resume.pdf"
                download="Ritesh_Choubey_Resume.pdf"
                className="hard-shadow-sm btn-press btn-press-sm flex min-h-[44px] items-center justify-between border-2 border-ink bg-sun px-4 py-2.5 font-mono text-xs font-bold tracking-[0.12em]"
              >
                <span>DOWNLOAD RESUME (PDF)</span>
                <span aria-hidden="true">↓</span>
              </a>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

