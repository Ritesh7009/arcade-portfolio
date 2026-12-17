import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { loadScores } from '../api/client';
import type { ArcadeGame, ScoreRow } from '../types';

const GAME_FILTERS: Array<{ id: ArcadeGame | 'all'; label: string }> = [
  { id: 'all', label: 'OVERALL' },
  { id: 'pong', label: 'PONG' },
  { id: 'snake', label: 'SNAKE' },
  { id: 'breakout', label: 'BREAKOUT' },
  { id: 'dodge', label: 'DODGE' },
];

/**
 * Secondary optional Arcade Leaderboard fed by GET /api/scores.
 * Explicitly labels scores as unverified visitor submissions and
 * handles loading, error, and empty states cleanly.
 */
export default function HighScores() {
  const reduce = useReducedMotion();
  const [gameFilter, setGameFilter] = useState<ArcadeGame | 'all'>('pong');
  const [boards, setBoards] = useState<Record<string, ScoreRow[]>>({});
  const scores = boards[gameFilter] ?? [];
  const [retry, setRetry] = useState(0);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState<'offline' | 'temporary'>();

  useEffect(() => {
    let active = true;
    let reqId = 0;

    const refresh = () => {
      const id = ++reqId;
      setLoading(true);
      loadScores(gameFilter === 'all' ? undefined : gameFilter).then(({ data, failure }) => {
        if (!active || id !== reqId) return;
        if (!failure) setBoards(prev => ({ ...prev, [gameFilter]: data }));
        setFailure(failure);
        setLoading(false);
      });
    };

    refresh();
    window.addEventListener('arcade:scores-updated', refresh);
    return () => {
      active = false;
      window.removeEventListener('arcade:scores-updated', refresh);
    };
  }, [gameFilter, retry]);

  return (
    <section
      id="scores"
      data-nosnippet=""
      aria-label="Optional Arcade Leaderboard"
      className="relative overflow-x-clip border-t-2 border-ink/20 bg-cream/60 px-4 py-12 sm:px-8 sm:py-14 lg:px-16"
    >
      <div className="relative mx-auto max-w-[1280px]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-faded">
              BONUS STAGE · OPTIONAL MINI-GAME SCORES
            </p>
            <h2 className="mt-1 font-cond text-3xl font-bold uppercase tracking-tight sm:text-4xl">
              Arcade Leaderboard
            </h2>
          </div>
          <p className="border-2 border-ink bg-panel px-3 py-1 font-mono text-[10px] font-bold tracking-[0.14em] text-faded">
            {import.meta.env.VITE_STATIC === 'true' ? 'SCORES SAVED IN THIS BROWSER ONLY' : 'CLIENT-SUBMITTED SCORES · UNVERIFIED'}
          </p>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter scores by game">
            {GAME_FILTERS.map((f) => {
              const active = gameFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => { if (!active) { setLoading(true); setGameFilter(f.id); } }}
                  className={`min-h-[38px] cursor-pointer border-2 border-ink px-3 py-1 font-mono text-[11px] font-bold tracking-[0.14em] transition-colors ${
                    active ? 'hard-shadow-sm bg-sun' : 'bg-panel hover:bg-cream'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          <a
            href="#top"
            className="font-mono text-[11px] font-bold tracking-[0.14em] text-royal underline underline-offset-4"
          >
            PLAY UP TOP ↑
          </a>
        </div>

        <div className="hard-shadow mt-4 border-2 border-ink bg-panel" aria-live="polite">
          <div className="grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-3 border-b-2 border-ink bg-[#efe9d8] px-4 py-2.5 font-mono text-[11px] font-bold tracking-[0.18em] sm:grid-cols-[5rem_1fr_10rem] sm:px-6">
            <span>RANK</span>
            <span>PLAYER</span>
            <span className="text-right">{gameFilter === 'all' ? '% OF MAX' : 'SCORE'}</span>
          </div>

          {loading ? (
            <p className="px-6 py-7 font-mono text-xs font-bold tracking-[0.14em] text-faded">
              LOADING LEADERBOARD…
            </p>
          ) : failure ? (
            <p className="px-6 py-7 font-mono text-xs font-bold text-faded">
              {import.meta.env.VITE_STATIC === 'true' ? 'Unable to read scores from browser storage.' :
                failure === 'offline' ? 'Leaderboard API unavailable in offline mode.' : 'Leaderboard temporarily unavailable.'}
              {scores.length > 0 && ' Showing last known scores.'}
              <button type="button" onClick={() => setRetry(n => n + 1)}
                className="ml-2 min-h-10 border-2 border-ink bg-sun px-3 text-ink">Retry</button>
            </p>
          ) : scores.length === 0 ? (
            <p className="px-6 py-7 font-mono text-xs font-bold">
              NO SCORES YET — PLAY A ROUND UP TOP TO CLAIM THE FIRST SPOT.
            </p>
          ) : null}
          {scores.map((row, i) => (
              <motion.div
                key={row.id}
                initial={reduce ? false : { y: 6 }}
                whileInView={{ y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.18, delay: Math.min(i, 9) * 0.025, ease: 'easeOut' }}
                className={`grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 sm:grid-cols-[5rem_1fr_10rem] sm:px-6 ${
                  i > 0 ? 'border-t border-ink/25' : ''
                } ${i === 0 ? 'bg-sun/35' : ''}`}
              >
                <span className="font-cond text-2xl font-bold tabular-nums leading-none sm:text-3xl">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="flex min-w-0 flex-wrap items-center gap-1">
                  <span className="truncate font-mono text-xs font-bold uppercase tracking-wide sm:text-sm">
                    {row.name}
                  </span>
                  <span className="shrink-0 border border-ink bg-cream px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider">
                    {row.game}
                  </span>
                </span>
                <span className="text-right font-cond text-2xl font-bold tabular-nums leading-none sm:text-3xl">
                  {gameFilter === 'all' ? (
                    <>{row.normalizedScore?.toFixed(2)}% <small className="block font-mono text-xs">{row.score} pts</small></>
                  ) : row.score}
                </span>
              </motion.div>
            ))}
        </div>
      </div>
    </section>
  );
}

