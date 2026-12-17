import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { loadAchievements, loadScores } from '../api/client';
import { fallbackAchievements, fallbackScores } from '../data/fallback';
import type { Achievement, ArcadeGame, ScoreRow } from '../types';
import { DecoSquare } from './Deco';
import SectionHeader from './SectionHeader';

const TONE_CLASSES: Record<Achievement['tone'], string> = {
  red: 'bg-flame text-white',
  blue: 'bg-royal text-white',
  yellow: 'bg-sun text-ink',
};

const GAME_FILTERS: Array<{ id: ArcadeGame | 'all'; label: string }> = [
  { id: 'all', label: 'ALL' },
  { id: 'pong', label: 'PONG' },
  { id: 'snake', label: 'SNAKE' },
  { id: 'breakout', label: 'BREAKOUT' },
  { id: 'dodge', label: 'DODGE' },
];

/**
 * Level 4 — High Scores. Achievements table + filterable multi-game
 * arcade leaderboard fed by GET /api/scores.
 */
export default function HighScores() {
  const reduce = useReducedMotion();
  const [achievements, setAchievements] = useState<Achievement[]>(fallbackAchievements);
  const [gameFilter, setGameFilter] = useState<ArcadeGame | 'all'>('all');
  const [scores, setScores] = useState<ScoreRow[]>(fallbackScores);

  useEffect(() => {
    let alive = true;
    loadAchievements().then(({ data }) => {
      if (alive) setAchievements(data);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    let reqId = 0;
    const refresh = () => {
      const id = ++reqId;
      loadScores(gameFilter === 'all' ? undefined : gameFilter).then(({ data }) => {
        if (active && id === reqId) setScores(data);
      });
    };
    refresh();
    window.addEventListener('arcade:scores-updated', refresh);
    return () => {
      active = false;
      window.removeEventListener('arcade:scores-updated', refresh);
    };
  }, [gameFilter]);

  return (
    <section id="scores" className="relative overflow-x-clip px-4 py-16 sm:px-8 sm:py-20 lg:px-16">
      <DecoSquare className="right-[2%] top-10 hidden w-64 lg:block" />
      <div className="relative mx-auto max-w-[1280px]">
        <SectionHeader
          level={4}
          title={
            <>
              High
              <br />
              Scores
            </>
          }
        />

        {/* Achievements */}
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="hard-shadow mt-12 border-2 border-ink bg-panel"
        >
          <div className="grid grid-cols-[3.5rem_1fr_auto] items-center gap-3 border-b-2 border-ink bg-[#efe9d8] px-4 py-2.5 font-mono text-[11px] font-bold tracking-[0.18em] sm:grid-cols-[5rem_1fr_15rem] sm:px-6">
            <span>RANK</span>
            <span>ENTRY</span>
            <span className="hidden text-right sm:block">STATUS</span>
          </div>
          {achievements.map((entry, i) => (
            <motion.div
              key={entry.id}
              initial={reduce ? false : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.28, delay: i * 0.045, ease: 'easeOut' }}
              className={`relative grid grid-cols-[3.5rem_1fr] items-center gap-3 px-4 py-5 sm:grid-cols-[5rem_1fr_15rem] sm:px-6 ${
                i > 0 ? 'border-t-2 border-ink' : ''
              }`}
            >
              <span className="title-echo font-cond text-5xl font-bold tabular-nums leading-none sm:-ml-9 sm:text-6xl">
                {entry.rank}
              </span>
              <div className="min-w-0 sm:contents">
                <div className="min-w-0">
                  <h3 className="flex flex-wrap items-center gap-3 font-cond text-3xl font-bold uppercase leading-none tracking-tight sm:text-[2.6rem]">
                    {entry.title}
                    {entry.isNew && (
                      <span className="bg-flame px-2 py-0.5 font-mono text-[10px] font-bold tracking-[0.14em] text-white">
                        NEW ENTRY
                      </span>
                    )}
                  </h3>
                  <p className="mt-1.5 max-w-[62ch] font-mono text-xs leading-relaxed text-faded">
                    {entry.detail}
                  </p>
                </div>
                <div
                  className={`hard-shadow-sm mt-4 flex items-center justify-between border-2 border-ink px-4 py-2.5 font-mono text-xs font-bold tracking-[0.14em] sm:mt-0 sm:py-3 sm:text-sm ${TONE_CLASSES[entry.tone]}`}
                >
                  <span className="text-[10px] tracking-[0.2em]">STATUS</span>
                  <span className="uppercase">{entry.status}</span>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Live Arcade leaderboard */}
        <div className="mt-14 flex flex-wrap items-baseline justify-between gap-3">
          <h3 className="font-cond text-3xl font-bold uppercase tracking-tight sm:text-4xl">
            Arcade Leaderboard
          </h3>
          <p className="font-mono text-[11px] font-bold tracking-[0.18em] text-faded">
            PLAY UP TOP TO CLAIM A SPOT
          </p>
        </div>
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter scores by game">
          {GAME_FILTERS.map((f) => {
            const active = gameFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={active}
                onClick={() => setGameFilter(f.id)}
                className={`cursor-pointer border-2 border-ink px-3 py-1 font-mono text-[11px] font-bold tracking-[0.14em] transition-colors ${
                  active ? 'hard-shadow-sm bg-sun' : 'bg-panel hover:bg-cream'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
        <div className="hard-shadow mt-4 border-2 border-ink bg-panel">
          <div className="grid grid-cols-[3.5rem_1fr_auto] items-center gap-3 border-b-2 border-ink bg-[#efe9d8] px-4 py-2.5 font-mono text-[11px] font-bold tracking-[0.18em] sm:grid-cols-[5rem_1fr_10rem] sm:px-6">
            <span>RANK</span>
            <span>PLAYER</span>
            <span className="text-right">SCORE</span>
          </div>
          {scores.length === 0 ? (
            <p className="px-6 py-8 font-mono text-sm font-bold">
              NO SCORES YET — ENTER YOUR NAME UP TOP AND PLAY.
            </p>
          ) : (
            scores.map((row, i) => (
              <motion.div
                key={row.id}
                initial={reduce ? false : { opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-30px' }}
                transition={{ duration: 0.22, delay: Math.min(i, 9) * 0.035, ease: 'easeOut' }}
                className={`grid grid-cols-[3.5rem_1fr_auto] items-center gap-3 px-4 py-3.5 sm:grid-cols-[5rem_1fr_10rem] sm:px-6 ${
                  i > 0 ? 'border-t border-ink/25' : ''
                } ${i === 0 ? 'bg-sun/40' : ''}`}
              >
                <span className="font-cond text-3xl font-bold tabular-nums leading-none">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="truncate font-mono text-sm font-bold uppercase tracking-wide">
                    {row.name}
                  </span>
                  <span className="shrink-0 border border-ink bg-cream px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider">
                    {row.game}
                  </span>
                </span>
                <span className="text-right font-cond text-3xl font-bold tabular-nums leading-none">
                  {row.score}
                </span>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
