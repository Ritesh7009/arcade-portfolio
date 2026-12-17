import type { Mode } from '../../games/arcade';

interface GameControlsProps {
  controlsText: string;
  mode: Mode;
  paused: boolean;
  soundOn: boolean;
  onTogglePause: () => void;
  onToggleMode: () => void;
  onToggleSound: () => void;
}

/**
 * Accessible control bar above the arcade canvas (Pause, Play/Reset, Sound).
 */
export default function GameControls({
  controlsText,
  mode,
  paused,
  soundOn,
  onTogglePause,
  onToggleMode,
  onToggleSound,
}: GameControlsProps) {
  return (
    <div className="order-first flex w-full flex-col-reverse items-start gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between lg:order-none lg:w-auto lg:flex-col lg:justify-center">
      <p className="flex items-center gap-2.5 font-mono text-[11px] font-bold tracking-[0.12em] sm:text-xs">
        <span className="hidden bg-royal px-2 py-0.5 text-white sm:inline-block">CTRL</span>
        <span>{controlsText}</span>
      </p>

      <div className="flex flex-wrap items-center gap-2 self-stretch sm:self-auto">
        {mode === 'match' && (
          <button
            type="button"
            aria-pressed={paused}
            onClick={onTogglePause}
            className="hard-shadow-sm btn-press btn-press-sm min-h-[40px] grow sm:grow-0 border-2 border-ink bg-cream px-1.5 py-2 font-mono text-[10px] font-bold sm:px-4 sm:text-xs sm:tracking-wider"
          >
            {paused ? 'RESUME (P)' : 'PAUSE (P)'}
          </button>
        )}
        <button
          type="button"
          onClick={onToggleMode}
          className="hard-shadow-sm btn-press btn-press-sm min-h-[40px] grow sm:grow-0 border-2 border-ink bg-sun px-1.5 py-2 font-mono text-[10px] font-bold sm:px-4 sm:text-xs sm:tracking-wider"
        >
          {mode === 'match' ? 'RESET DEMO' : 'PLAY MATCH'}
        </button>
        <button
          type="button"
          onClick={onToggleSound}
          aria-pressed={soundOn}
          className="hard-shadow-sm btn-press btn-press-sm min-h-[40px] grow sm:grow-0 border-2 border-ink bg-panel px-1.5 py-2 font-mono text-[10px] font-bold sm:px-4 sm:text-xs sm:tracking-wider"
        >
          SOUND · {soundOn ? 'ON' : 'OFF'}
        </button>
      </div>
    </div>
  );
}

