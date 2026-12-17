import { useEffect, useRef } from 'react';
import { GAME_META } from '../../games/arcade';
import type { ArcadeGame } from '../../types';

const GAMES: ArcadeGame[] = ['pong', 'snake', 'breakout', 'dodge'];

interface GameInstructionsProps {
  open: boolean;
  helpGame: ArcadeGame;
  onSelectHelpGame: (game: ArcadeGame) => void;
  onClose: () => void;
  onPlayGame: (game: ArcadeGame) => void;
  returnFocusTo: React.RefObject<HTMLButtonElement | null>;
}

/**
 * Accessible How To Play dialog with Escape support, Tab focus trapping,
 * and automatic focus restoration to the trigger button.
 */
export default function GameInstructions({
  open,
  helpGame,
  onSelectHelpGame,
  onClose,
  onPlayGame,
  returnFocusTo,
}: GameInstructionsProps) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const dialog = dialogRef.current;
    const focusables = dialog?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    focusables?.[0]?.focus();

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
      document.body.style.overflow = previous;
      returnFocusTo.current?.focus();
    };
  }, [onClose, open, returnFocusTo]);

  if (!open) return null;

  const meta = GAME_META[helpGame];

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center bg-ink/50 p-4"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="how-to-play-title"
        onClick={(e) => e.stopPropagation()}
        className="hard-shadow max-h-[90dvh] overflow-y-auto w-full max-w-[520px] border-2 border-ink bg-panel p-6 sm:p-7"
      >
        <div className="flex items-start justify-between gap-4 border-b-2 border-ink pb-4">
          <div>
            <p className="font-mono text-[10px] font-bold tracking-[0.22em] text-faded">
              ARCADE MANUAL
            </p>
            <h2 id="how-to-play-title" className="mt-1 font-display text-3xl uppercase leading-none">
              How To Play
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close instructions"
            className="hard-shadow-sm btn-press btn-press-sm flex shrink-0 size-10 items-center justify-center border-2 border-ink bg-sun font-mono text-sm font-bold"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Game rules">
          {GAMES.map((g) => {
            const item = GAME_META[g];
            const active = helpGame === g;
            return (
              <button
                key={g}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectHelpGame(g)}
                className={`border-2 border-ink px-3 py-1.5 font-mono text-[11px] font-bold tracking-[0.14em] ${
                  active ? 'bg-sun' : 'bg-cream hover:bg-white'
                }`}
              >
                {item.num} {item.label}
              </button>
            );
          })}
        </div>

        <dl className="mt-5 space-y-3 border-2 border-ink bg-cream p-4 font-mono text-xs">
          <div>
            <dt className="text-[10px] font-bold tracking-[0.18em] text-faded">OBJECTIVE</dt>
            <dd className="mt-1 font-semibold leading-relaxed">{meta.objective}</dd>
          </div>
          <div>
            <dt className="text-[10px] font-bold tracking-[0.18em] text-faded">CONTROLS</dt>
            <dd className="mt-1 font-bold leading-relaxed">{meta.controls}</dd>
          </div>
          <div>
            <dt className="text-[10px] font-bold tracking-[0.18em] text-faded">SCORING</dt>
            <dd className="mt-1 font-semibold leading-relaxed">{meta.scoring}</dd>
          </div>
        </dl>

        <div className="mt-5 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="hard-shadow-sm btn-press btn-press-sm min-h-[40px] border-2 border-ink bg-panel px-4 py-2 font-mono text-xs font-bold"
          >
            CLOSE
          </button>
          <button
            type="button"
            onClick={() => onPlayGame(helpGame)}
            className="hard-shadow-sm btn-press btn-press-sm min-h-[40px] border-2 border-ink bg-sun px-5 py-2 font-mono text-xs font-bold"
          >
            PLAY {meta.label} →
          </button>
        </div>
      </div>
    </div>
  );
}

