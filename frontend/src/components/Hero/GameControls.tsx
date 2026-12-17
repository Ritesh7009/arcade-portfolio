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
 * Accessible control bar beneath the arcade canvas (Pause, Play/Reset, Sound).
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
    <div className="mt-5 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
      <p className="flex items-center gap-2.5 font-mono text-[11px] font-bold tracking-[0.12em] sm:text-xs">
        <span className="hidden bg-royal px-2 py-0.5 text-white sm:inline-block">CTRL</span>
        <span>{controlsText}</span>
      </p>

      <div className="flex flex-wrap items-center gap-2.5 self-stretch sm:self-auto">
        {mode === 'match' && (
          <button
            type="button"
            aria-pressed={paused}
            onClick={onTogglePause}
            className="hard-shadow-sm btn-press btn-press-sm min-h-[40px] border-2 border-ink bg-cream px-4 py-2 font-mono text-xs font-bold tracking-[0.12em]"
          >
            {paused ? 'RESUME (P)' : 'PAUSE (P)'}
          </button>
        )}
        <button
          type="button"
          onClick={onToggleMode}
          className="hard-shadow-sm btn-press btn-press-sm min-h-[40px] border-2 border-ink bg-sun px-4 py-2 font-mono text-xs font-bold tracking-[0.12em]"
        >
          {mode === 'match' ? 'RESET DEMO' : 'PLAY MATCH'}
        </button>
        <button
          type="button"
          onClick={onToggleSound}
          aria-pressed={soundOn}
          className="hard-shadow-sm btn-press btn-press-sm min-h-[40px] border-2 border-ink bg-panel px-4 py-2 font-mono text-xs font-bold tracking-[0.12em]"
        >
          SOUND · {soundOn ? 'ON' : 'OFF'}
        </button>
      </div>
    </div>
  );
}

