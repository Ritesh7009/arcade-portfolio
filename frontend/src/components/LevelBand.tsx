import { useReducedMotion } from 'framer-motion';

const REPEAT = [0, 1, 2, 3, 4, 5];

/** Full-width electric-blue "LEVEL N UNLOCKED" ticker band between sections. */
export default function LevelBand({ level }: { level: number }) {
  const reduce = useReducedMotion();
  const label = `Level ${level} Unlocked`;

  return (
    <div className="overflow-hidden border-y-2 border-ink bg-royal py-4 sm:py-5" aria-hidden="true">
      {reduce ? (
        <p className="text-center font-cond text-3xl font-bold uppercase tracking-[0.08em] text-white sm:text-4xl">
          {label}
        </p>
      ) : (
        <div className="level-marquee" style={{ animationDirection: level % 2 ? 'normal' : 'reverse' }}>
          {[0, 1].map((track) => (
            <div key={track} className="flex shrink-0 items-center">
              {REPEAT.map((item) => (
                <span
                  key={item}
                  className="mx-6 font-cond text-3xl font-bold uppercase tracking-[0.08em] text-white sm:text-4xl"
                >
                  {label} <span className="ml-6 text-sun">★</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
