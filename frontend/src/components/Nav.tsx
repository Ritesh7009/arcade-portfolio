import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const LINKS = [
  { href: '#work', label: 'L1 Work' },
  { href: '#about', label: 'L2 About' },
  { href: '#stack', label: 'L3 Stack' },
  { href: '#scores', label: 'L4 Scores' },
  { href: '#boss', label: 'Boss' },
];

/**
 * Floating nav: a centered bordered box with a red offset shadow on
 * desktop; a yellow hamburger square with a dropdown panel on mobile.
 */
export default function Nav() {
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [activeHref, setActiveHref] = useState('');
  const mobileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sections = LINKS.map((l) => document.querySelector(l.href)).filter(
      (el): el is Element => el !== null,
    );
    if (sections.length === 0) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActiveHref(`#${entry.target.id}`);
        }
      },
      { rootMargin: '-35% 0px -55% 0px' },
    );
    for (const s of sections) io.observe(s);
    const onScroll = () => {
      if (window.scrollY < 260) {
        setActiveHref('');
      } else if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 20) {
        setActiveHref('#boss');
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (mobileRef.current && !mobileRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  return (
    <>
      <a
        href="#work"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:border-2 focus:border-ink focus:bg-sun focus:px-4 focus:py-2 focus:font-mono focus:text-sm focus:font-bold"
      >
        Skip to work
      </a>

      {/* Desktop: centered box */}
      <nav
        aria-label="Primary"
        className="pointer-events-none fixed inset-x-0 top-4 z-50 hidden justify-center md:flex"
      >
        <div className="hard-shadow-red pointer-events-auto flex items-center gap-7 border-2 border-ink bg-panel px-7 py-3">
          <span aria-hidden="true" className="arcade-blink size-2.5 shrink-0 bg-flame" />
          {LINKS.map((link) => {
            const isActive = activeHref === link.href;
            return (
              <a
                key={link.href}
                href={link.href}
                aria-current={isActive ? 'location' : undefined}
                className="relative px-1.5 py-0.5 font-mono text-[13px] font-bold tracking-wide hover:bg-sun/60"
              >
                {isActive && (
                  <motion.span
                    layoutId="nav-active"
                    transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 bg-sun"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{link.label}</span>
              </a>
            );
          })}
        </div>
      </nav>

      {/* Mobile: hamburger square + dropdown */}
      <div ref={mobileRef} className="fixed right-4 top-4 z-50 md:hidden">
        <button
          type="button"
          aria-expanded={open}
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((v) => !v)}
          className="hard-shadow-sm btn-press btn-press-sm flex size-14 flex-col items-center justify-center gap-[5px] border-2 border-ink bg-sun"
        >
          <span aria-hidden="true" className="block h-[3px] w-6 bg-ink" />
          <span aria-hidden="true" className="block h-[3px] w-6 bg-ink" />
          <span aria-hidden="true" className="block h-[3px] w-6 bg-ink" />
        </button>
        {open && (
          <nav
            aria-label="Primary"
            className="hard-shadow-md absolute right-0 top-[4.25rem] w-52 border-2 border-ink bg-panel"
          >
            {LINKS.map((link) => {
              const isActive = activeHref === link.href;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? 'location' : undefined}
                  onClick={() => setOpen(false)}
                  className={`block border-b-2 border-ink px-5 py-3.5 font-mono text-sm font-bold last:border-b-0 ${
                    isActive ? 'bg-sun' : 'hover:bg-sun'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>
        )}
      </div>
    </>
  );
}
