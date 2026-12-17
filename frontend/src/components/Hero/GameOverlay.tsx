import type { HudState, Mode } from '../../games/arcade';
import type { ArcadeGame } from '../../types';
import ScoreSubmission from './ScoreSubmission';
import type { GameOverState, SubmitState } from './hooks/useGameSession';

interface GameOverlayProps {
  activeGame: ArcadeGame;
  gameLabel: string;
  mode: Mode;
  paused: boolean;
  hud: HudState;
  gameOver: GameOverState;
  playerName: string;
  submittedName: string;
  submitState: SubmitState;
  submitError: string;
  onResume: () => void;
  onRematch: () => void;
  onWatchDemo: () => void;
  onPlayerNameChange: (name: string) => void;
  onSubmitScore: (e: React.FormEvent) => void;
}

/**
 * Pause and game-over modal overlays inside the arcade court.
 */
export default function GameOverlay({
  activeGame,
  gameLabel,
  mode,
  paused,
  hud,
  gameOver,
  playerName,
  submittedName,
  submitState,
  submitError,
  onResume,
  onRematch,
  onWatchDemo,
  onPlayerNameChange,
  onSubmitScore,
}: GameOverlayProps) {
  if (paused && mode === 'match') {
    return (
      <div className="absolute inset-0 z-20 flex items-center justify-center bg-cream/75 p-4">
        <div className="hard-shadow-md border-2 border-ink bg-panel px-3 py-6 sm:px-7 text-center">
          <p className="font-display text-4xl uppercase leading-none">Paused</p>
          <p className="mt-2 font-mono text-xs text-faded">Press P or Resume to continue</p>
          <button
            type="button"
            onClick={onResume}
            className="hard-shadow-sm btn-press btn-press-sm mt-4 min-h-[40px] border-2 border-ink bg-sun px-5 py-2 font-mono text-xs font-bold"
          >
            RESUME →
          </button>
        </div>
      </div>
    );
  }

  if (mode !== 'over') return null;

  const isPong = activeGame === 'pong';

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-cream/70 p-4">
      <div className="hard-shadow-md max-h-full w-full max-w-[430px] overflow-y-auto border-2 border-ink bg-panel p-3 text-center [overflow-wrap:anywhere] sm:p-6">
        <p className="font-mono text-[11px] font-bold tracking-[0.22em]">
          {isPong
            ? gameOver.won
              ? 'YOU WIN THE RALLY'
              : 'RITESH TAKES IT'
            : `${gameLabel} · RUN COMPLETE`}
        </p>
        <p className="mt-2 font-display text-4xl uppercase leading-none sm:text-5xl">
          {gameOver.won ? 'Game Clear' : 'Game Over'}
        </p>
        <p className="mt-3 font-mono text-sm font-bold">
          {isPong
            ? `${playerName.trim().toUpperCase() || 'YOU'} ${hud.primary} — ${hud.secondary ?? 0} RITESH`
            : `FINAL SCORE: ${gameOver.score}`}
        </p>
        {gameOver.newBest && (
          <p className="mt-2 inline-block border border-ink bg-sun px-2 py-0.5 font-mono text-[10px] font-bold tracking-[0.16em]">
            NEW PERSONAL BEST
          </p>
        )}

        <ScoreSubmission
          gameLabel={gameLabel}
          won={gameOver.won}
          isPong={isPong}
          playerName={playerName}
          submittedName={submittedName}
          submitState={submitState}
          submitError={submitError}
          onPlayerNameChange={onPlayerNameChange}
          onSubmit={onSubmitScore}
        />

        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onRematch}
            className="hard-shadow-sm btn-press btn-press-sm min-h-[40px] border-2 border-ink bg-sun px-4 py-2 font-mono text-sm font-bold"
          >
            REMATCH
          </button>
          <button
            type="button"
            onClick={onWatchDemo}
            className="hard-shadow-sm btn-press btn-press-sm min-h-[40px] border-2 border-ink bg-panel px-4 py-2 font-mono text-sm font-bold"
          >
            WATCH DEMO
          </button>
        </div>
      </div>
    </div>
  );
}

