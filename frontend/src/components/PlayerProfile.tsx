import { motion, useReducedMotion } from 'framer-motion';
import { DecoCircle, DecoSquare } from './Deco';
import SectionHeader from './SectionHeader';

const CARD_ROWS: Array<[string, string]> = [
  ['Class', 'B.Tech IoT'],
  ['Institute', 'SATI Vidisha'],
  ['Session', '2024–2028'],
  ['CGPA', '7.3 / 10'],
  ['Prev. Exp', '3skill · Intern'],
  ['Location', 'Bhopal, MP'],
  ['Focus', 'Java Full-Stack'],
];

const INTERNSHIP_STACK = ['React', 'Node.js', 'MongoDB', 'JWT'];

/** Level 2 — Player Profile: giant statement type + player card. */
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

        <div className="mt-14 grid items-start gap-12 lg:grid-cols-[1.25fr_1fr]">
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          >
            <p className="font-cond text-[clamp(2.5rem,5.4vw,4.4rem)] font-semibold leading-[1.04] tracking-tight">
              Third-year{' '}
              <span className="bg-flame px-2 text-white [box-decoration-break:clone]">
                B.Tech
              </span>{' '}
              <span className="bg-flame px-2 text-white [box-decoration-break:clone]">
                IoT
              </span>{' '}
              student building full-stack products with Java, Spring Boot and
              React.
            </p>
            <p className="mt-6 max-w-[52ch] font-mono text-[13px] leading-relaxed text-faded">
              Samrat Ashok Technological Institute, Vidisha (2024–2028) · Bhopal,
              Madhya Pradesh.
            </p>
            <div className="hard-shadow-sm mt-7 max-w-[580px] border-2 border-ink bg-panel">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-ink bg-[#efe9d8] px-4 py-2 font-mono text-[11px] font-bold tracking-[0.16em]">
                <span>EXPERIENCE · REMOTE</span>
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
                  Contributed across frontend and backend features during a
                  2-month remote internship.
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
            initial={reduce ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.5, delay: 0.08, ease: 'easeOut' }}
            className="hard-shadow border-2 border-ink bg-panel"
          >
            <div className="flex items-center justify-between bg-royal px-5 py-2.5 font-mono text-[11px] font-bold tracking-[0.18em] text-white">
              <span>PLAYER CARD</span>
              <span>ACTIVE</span>
            </div>
            <dl>
              {CARD_ROWS.map(([label, value]) => (
                <div
                  key={label}
                  className="flex items-baseline justify-between gap-6 border-b border-ink/25 px-5 py-3.5"
                >
                  <dt className="font-mono text-xs text-faded">{label}</dt>
                  <dd className="font-mono text-sm font-bold">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="px-5 py-4" aria-hidden="true">
              <div className="border-2 border-ink p-[3px]">
                <motion.div
                  initial={reduce ? false : { scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{ duration: 0.65, ease: 'easeOut' }}
                  style={{ transformOrigin: 'left' }}
                  className="h-3 w-[73%] bg-sun"
                />
              </div>
            </div>
            <div className="border-t-2 border-ink px-5 py-3.5">
              <a
                href="/Ritesh_Choubey_Resume.pdf"
                download="Ritesh_Choubey_Resume.pdf"
                className="hard-shadow-sm btn-press btn-press-sm flex items-center justify-between border-2 border-ink bg-sun px-4 py-2.5 font-mono text-xs font-bold tracking-[0.12em]"
              >
                <span>RESUME (PDF)</span>
                <span aria-hidden="true">↓</span>
              </a>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
