import type { SubmitState } from './hooks/useGameSession';

interface ScoreSubmissionProps {
  gameLabel: string;
  won: boolean;
  isPong: boolean;
  playerName: string;
  submittedName: string;
  submitState: SubmitState;
  submitError: string;
  onPlayerNameChange: (name: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

/**
 * Optional post-match leaderboard submission form (client-reported arcade score).
 */
export default function ScoreSubmission({
  gameLabel,
  won,
  isPong,
  playerName,
  submittedName,
  submitState,
  submitError,
  onPlayerNameChange,
  onSubmit,
}: ScoreSubmissionProps) {
  if (!won) {
    return (
      <p className="mt-5 border-2 border-ink bg-cream px-4 py-3 font-mono text-xs font-bold tracking-[0.12em] text-faded">
        {isPong
          ? 'BEAT RITESH (11) TO ENTER THE LEADERBOARD'
          : 'SCORE ABOVE 0 TO ENTER THE LEADERBOARD'}
      </p>
    );
  }

  if (submitState === 'done') {
    return (
      <p className="mt-5 border-2 border-ink bg-sun px-4 py-3 font-mono text-sm font-bold">
        LOGGED AS {(submittedName || playerName.trim() || 'PLAYER').toUpperCase()} —{' '}
        {import.meta.env.VITE_STATIC === 'true' ? 'IN THIS BROWSER ONLY' : 'SEE ARCADE LEADERBOARD'}
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="mt-5">
      <label
        htmlFor="arcade-submit-name"
        className="block text-left font-mono text-[11px] font-bold tracking-[0.18em]"
      >
        NAME FOR THE {gameLabel} LEADERBOARD
        {import.meta.env.VITE_STATIC === 'true' && ' · THIS BROWSER ONLY'}
      </label>
      <div className="mt-2 flex gap-3">
        <input
          id="arcade-submit-name"
          value={playerName}
          onChange={(e) => onPlayerNameChange(e.target.value)}
          maxLength={24}
          placeholder="PLAYER TWO"
          className="min-w-0 flex-1 border-2 border-ink bg-white px-3 py-2.5 font-mono text-sm font-bold uppercase placeholder:text-faded"
        />
        <button
          type="submit"
          disabled={submitState === 'sending'}
          className="hard-shadow-sm btn-press btn-press-sm shrink-0 border-2 border-ink bg-royal px-4 py-2.5 font-mono text-sm font-bold text-white disabled:opacity-60"
        >
          {submitState === 'sending' ? 'SENDING…' : 'SUBMIT'}
        </button>
      </div>
      {submitState === 'error' && (
        <p role="alert" className="mt-3 text-left font-mono text-xs font-bold text-flame">
          {submitError}
        </p>
      )}
    </form>
  );
}

