import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const LINKS = [
  { href: '#top', label: 'Home' },
  { href: '#work', label: 'Projects' },
  { href: '#about', label: 'About' },
  { href: '#stack', label: 'Skills' },
  { href: '#achievements', label: 'Achievements' },
  { href: '#contact', label: 'Contact' },
];

/**
 * Primary sticky navigation bar plus Resume shortcut and accessible mobile drawer.
 */
export default function Nav() {
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [activeHref, setActiveHref] = useState('#top');
  const mobileRef = useRef<HTMLDivElement>(null);
  const toggleBtnRef = useRef<HTMLButtonElement>(null);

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
      { rootMargin: '-30% 0px -55% 0px' },
    );
    for (const s of sections) io.observe(s);

    const onScroll = () => {
      if (window.scrollY < 160) {
        setActiveHref('#top');
      } else if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24) {
        setActiveHref('#contact');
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
    const prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const firstItem = mobileRef.current?.querySelector<HTMLElement>('a[href]');
    firstItem?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        (toggleBtnRef.current ?? prevFocus)?.focus();
      }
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
        Skip to projects
      </a>

      {/* Desktop: centered bar */}
      <nav
        aria-label="Primary"
        className="pointer-events-none fixed inset-x-0 top-4 z-50 hidden justify-center px-4 md:flex"
      >
        <div className="hard-shadow-red pointer-events-auto flex items-center gap-4 border-2 border-ink bg-panel px-5 py-2.5 lg:gap-6 lg:px-6">
          <a
            href="#top"
            className="flex items-center gap-2 pr-1 font-mono text-xs font-bold tracking-[0.16em] text-ink"
            aria-label="Ritesh Choubey — Home"
          >
            <span aria-hidden="true" className="arcade-blink size-2.5 shrink-0 bg-flame" />
            <span>RITESH.DEV</span>
          </a>

          {LINKS.map((link) => {
            const isActive = activeHref === link.href;
            return (
              <a
                key={link.href}
                href={link.href}
                aria-current={isActive ? 'location' : undefined}
                className="relative px-1.5 py-1 font-mono text-[13px] font-bold tracking-wide hover:bg-sun/60"
              >
                {isActive && (
                  <motion.span
                    layoutId="nav-active"
                    transition={
                      reduce ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 32 }
                    }
                    className="absolute inset-0 bg-sun"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{link.label}</span>
              </a>
            );
          })}

          <a
            href="/Ritesh_Choubey_Resume.pdf"
            download="Ritesh_Choubey_Resume.pdf"
            className="hard-shadow-sm btn-press btn-press-sm border-2 border-ink bg-royal px-3 py-1 font-mono text-xs font-bold tracking-wide text-white"
          >
            Resume ↓
          </a>
        </div>
      </nav>

      {/* Mobile: hamburger toggle + dropdown */}
      <div ref={mobileRef} className="fixed right-4 top-4 z-50 md:hidden">
        <button
          ref={toggleBtnRef}
          type="button"
          aria-expanded={open}
          aria-controls="mobile-nav-menu"
          aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setOpen((v) => !v)}
          className="hard-shadow-sm btn-press btn-press-sm flex size-12 flex-col items-center justify-center gap-[5px] border-2 border-ink bg-sun"
        >
          <span aria-hidden="true" className="block h-[3px] w-5 bg-ink" />
          <span aria-hidden="true" className="block h-[3px] w-5 bg-ink" />
          <span aria-hidden="true" className="block h-[3px] w-5 bg-ink" />
        </button>

        {open && (
          <nav
            id="mobile-nav-menu"
            aria-label="Mobile navigation"
            className="hard-shadow-md absolute right-0 top-[3.75rem] w-56 border-2 border-ink bg-panel"
          >
            {LINKS.map((link) => {
              const isActive = activeHref === link.href;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? 'location' : undefined}
                  onClick={() => setOpen(false)}
                  className={`block border-b-2 border-ink px-5 py-3 font-mono text-sm font-bold ${
                    isActive ? 'bg-sun' : 'hover:bg-sun'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
            <a
              href="/Ritesh_Choubey_Resume.pdf"
              download="Ritesh_Choubey_Resume.pdf"
              onClick={() => setOpen(false)}
              className="block bg-royal px-5 py-3 font-mono text-sm font-bold text-white"
            >
              Resume PDF ↓
            </a>
          </nav>
        )}
      </div>
    </>
  );
}

