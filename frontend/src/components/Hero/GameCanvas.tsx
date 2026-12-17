import type { ReactNode } from 'react';
import { GAME_META, type Dir, type HudState, type Mode } from '../../games/arcade';
import type { ArcadeGame } from '../../types';

interface GameCanvasProps {
  activeGame: ArcadeGame;
  mode: Mode;
  paused: boolean;
  hud: HudState;
  playerName: string;
  personalBest: number;
  courtRef: React.RefObject<HTMLDivElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  tagRef: React.RefObject<HTMLDivElement | null>;
  onPointerMove: (e: React.PointerEvent) => void;
  onPongTouchStrip: (e: React.TouchEvent) => void;
  onCourtTouchStart: (e: React.TouchEvent) => void;
  onCourtTouchMove: (e: React.TouchEvent) => void;
  onCourtTouchEnd: (e: React.TouchEvent) => void;
  onPushSnakeDir: (dir: Dir) => void;
  controls: ReactNode;
  overlay: ReactNode;
}

/**
 * Scoreboard header, responsive high-DPI playable canvas, and mobile D-pad.
 */
export default function GameCanvas({
  activeGame,
  mode,
  paused,
  hud,
  playerName,
  personalBest,
  courtRef,
  canvasRef,
  tagRef,
  onPointerMove,
  onPongTouchStrip,
  onCourtTouchStart,
  onCourtTouchMove,
  onCourtTouchEnd,
  onPushSnakeDir,
  controls,
  overlay,
}: GameCanvasProps) {
  const meta = GAME_META[activeGame];
  const statusText =
    mode === 'demo' ? 'Demo active' : mode === 'match' ? 'Match live' : 'Game over';

  return (
    <>
      {/* Scoreboard */}
      <div className="flex flex-wrap items-center justify-between gap-3 lg:flex-nowrap">
        <div className="min-w-0 flex-1 [overflow-wrap:anywhere] lg:flex-initial">
          {activeGame === 'pong' ? (
            <>
              <p className="flex items-center gap-1.5 font-mono text-[11px] font-bold tracking-wider sm:gap-2 sm:text-xs sm:tracking-[0.2em]">
                <span aria-hidden="true" className="inline-block size-2.5 border border-ink bg-ink" />
                {playerName.trim().toUpperCase() || 'YOU'} vs RITESH
                <span aria-hidden="true" className="inline-block size-2.5 border border-ink bg-flame" />
              </p>
              <div className="mt-1 flex items-center gap-3 sm:gap-4">
                <span className="score-echo font-cond text-5xl font-bold tabular-nums leading-none sm:text-6xl">
                  {hud.primary}
                </span>
                <span className="font-mono text-[10px] font-bold leading-tight tracking-[0.18em]">
                  FIRST
                  <br />
                  TO 11
                </span>
                <span className="score-echo font-cond text-5xl font-bold tabular-nums leading-none sm:text-6xl">
                  {hud.secondary ?? 0}
                </span>
              </div>
            </>
          ) : (
            <>
              <p className="font-mono text-[11px] font-bold tracking-[0.2em] sm:text-xs">
                {meta.label} · {playerName.trim().toUpperCase() || 'HIGH SCORE RUN'}
              </p>
              <div className="mt-1 flex items-center gap-4">
                <span className="score-echo font-cond text-5xl font-bold tabular-nums leading-none sm:text-6xl">
                  {hud.primary}
                </span>
                <span className="font-mono text-[10px] font-bold leading-tight tracking-[0.18em]">
                  {activeGame === 'breakout' ? (
                    <>
                      LIVES
                      <br />
                      <span className="text-sm">{hud.lives ?? 3}</span>
                    </>
                  ) : (
                    meta.goalLabel
                  )}
                </span>
              </div>
            </>
          )}
        </div>

        {controls}
        <div className="shrink-0 pt-1 text-right font-mono text-[11px] font-semibold tracking-[0.14em] text-faded sm:text-xs">
          <p className="flex items-center justify-end gap-2">
            {mode === 'match' && !paused && (
              <span aria-hidden="true" className="arcade-blink inline-block size-2 bg-flame" />
            )}
            <span>{paused && mode === 'match' ? 'Paused' : statusText}</span>
          </p>
          {personalBest > 0 && (
            <p className="mt-1 font-bold tabular-nums tracking-[0.16em] text-ink">
              BEST · {personalBest}
            </p>
          )}
        </div>
      </div>

      {/* Court container */}
      <div
        ref={courtRef}
        tabIndex={0}
        onPointerDown={onPointerMove}
        onPointerMove={onPointerMove}
        onTouchStart={onCourtTouchStart}
        onTouchMove={onCourtTouchMove}
        onTouchEnd={onCourtTouchEnd}
        style={{ touchAction: activeGame === 'snake' && mode === 'match' && !paused ? 'none' : 'pan-y' }}
        className="relative mt-2 h-[250px] overflow-hidden border-2 border-ink bg-panel focus:outline-none focus:ring-2 focus:ring-royal focus:ring-offset-2 sm:h-[280px] lg:h-[242px] xl:h-[260px]"
        role="application"
        aria-label={`Playable ${meta.label} arcade court. ${meta.controls}.`}
      >
        {/* Court markings */}
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-1/2 border-l-2 border-dashed border-ink/25"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-1/2 border-t border-dashed border-ink/15"
        />

        {/* Subtle non-colliding cabinet watermark */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 flex select-none flex-col justify-center px-[6%] transition-opacity duration-200 ${
            mode === 'demo' ? 'opacity-[0.09]' : 'opacity-[0.05]'
          }`}
        >
          <span className="self-start font-display text-[clamp(2.25rem,12vw,8.5rem)] uppercase leading-[0.9] tracking-tight text-ink">
            RITESH
          </span>
          <span className="self-end font-display text-[clamp(2.25rem,12vw,8.5rem)] uppercase leading-[0.9] tracking-tight text-ink">
            CHOUBEY
          </span>
        </div>

        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

        {activeGame === 'pong' && (
          <>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-8 top-1/2 hidden -translate-y-1/2 font-mono text-[10px] font-bold tracking-[0.28em] text-faded [writing-mode:vertical-rl] sm:inline-block"
            >
              YOU
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-8 top-1/2 hidden -translate-y-1/2 font-mono text-[10px] font-bold tracking-[0.28em] text-faded [writing-mode:vertical-rl] sm:inline-block"
            >
              CPU
            </span>
            <div
              aria-hidden="true"
              className={`absolute inset-y-0 left-0 z-10 w-[72px] sm:w-[96px] ${mode === 'match' && !paused ? 'touch-none' : 'pointer-events-none'}`}
              onTouchStart={onPongTouchStrip}
              onTouchMove={onPongTouchStrip}
            />
          </>
        )}

        {/* Floating tech puck tag */}
        <div
          ref={tagRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 border-2 border-ink bg-sun px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider will-change-transform"
        >
          JAVA
        </div>

        {overlay}
      </div>

      {/* Mobile touch D-pad for Snake */}
      {activeGame === 'snake' && (
        <div role="group" className="mt-4 flex items-center justify-center gap-2 md:hidden" aria-label="Snake controls">
          {(
            [
              ['left', '←'],
              ['up', '↑'],
              ['down', '↓'],
              ['right', '→'],
            ] as const
          ).map(([dir, glyph]) => (
            <button
              key={dir}
              type="button"
              aria-label={`Move ${dir}`}
              onClick={() => onPushSnakeDir(dir)}
              className="hard-shadow-sm btn-press btn-press-sm flex size-12 items-center justify-center border-2 border-ink bg-cream font-mono text-lg font-bold"
            >
              {glyph}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

