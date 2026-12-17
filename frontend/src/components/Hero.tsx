import { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { submitScore } from '../api/client';
import {
  ArcadeSession,
  GAME_META,
  type Dir,
  type HudState,
  type InputState,
  type Mode,
} from '../games/arcade';
import type { ArcadeGame } from '../types';
import { DecoSquare } from './Deco';

const GAMES: ArcadeGame[] = ['pong', 'snake', 'breakout', 'dodge'];
const TECH_WORDS = ['JAVA', 'SPRING BOOT', 'REACT', 'POSTGRESQL', 'TYPESCRIPT', 'DOCKER'];
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&@$';
const PB_KEY = 'arcade:pb:v1';
const PLAYER_KEY = 'arcade:player:v1';

function loadPersonalBests(): Partial<Record<ArcadeGame, number>> {
  try {
    const raw = localStorage.getItem(PB_KEY);
    return raw ? (JSON.parse(raw) as Partial<Record<ArcadeGame, number>>) : {};
  } catch {
    return {};
  }
}

function loadPlayerName(): string {
  try {
    return localStorage.getItem(PLAYER_KEY) ?? '';
  } catch {
    return '';
  }
}

/* ------------------------------------------------------------------ */
/* Scramble-decode name typography                                     */
/* ------------------------------------------------------------------ */

function ScrambleText({ text, className = '' }: { text: string; className?: string }) {
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(text);
  const timer = useRef<number | null>(null);
  const lastRun = useRef(0);

  const run = useCallback(() => {
    if (reduce) return;
    const now = performance.now();
    if (now - lastRun.current < 900) return;
    lastRun.current = now;
    if (timer.current) window.clearInterval(timer.current);
    const start = performance.now();
    const perLetter = 55;
    const settle = 420;
    timer.current = window.setInterval(() => {
      const elapsed = performance.now() - start;
      const next = text
        .split('')
        .map((ch, i) => {
          if (elapsed > i * perLetter + settle) return ch;
          return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        })
        .join('');
      setDisplay(next);
      if (elapsed > text.length * perLetter + settle) {
        if (timer.current) window.clearInterval(timer.current);
        setDisplay(text);
      }
    }, 34);
  }, [reduce, text]);

  useEffect(() => {
    run();
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [run]);

  return (
    <span className={className} onMouseEnter={run} onClick={run} aria-hidden="true">
      {display}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Multi-game Arcade Hero Cabinet                                      */
/* ------------------------------------------------------------------ */

export default function Hero() {
  const reduce = useReducedMotion();
  const courtRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tagRef = useRef<HTMLDivElement>(null);
  const soundRef = useRef(false);
  const audioRef = useRef<AudioContext | null>(null);
  const matchIdRef = useRef(0);
  const tagIndexRef = useRef(0);
  const lastTagAtRef = useRef(0);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  const [activeGame, setActiveGame] = useState<ArcadeGame>('pong');
  const [mode, setMode] = useState<Mode>('demo');
  const [hud, setHud] = useState<HudState>({ primary: 0, secondary: 0 });
  const [gameOver, setGameOver] = useState<{ won: boolean; score: number; newBest: boolean }>({
    won: false,
    score: 0,
    newBest: false,
  });
  const pbRef = useRef<Partial<Record<ArcadeGame, number>>>(loadPersonalBests());
  const [personalBests, setPersonalBests] = useState(pbRef.current);
  const [soundOn, setSoundOn] = useState(false);
  const [submitState, setSubmitState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [submitError, setSubmitError] = useState('');
  const [submittedName, setSubmittedName] = useState('');
  const playerNameRef = useRef(loadPlayerName());
  const [playerName, setPlayerName] = useState(playerNameRef.current);
  const [paused, setPaused] = useState(false);

  const updatePlayerName = useCallback((next: string) => {
    playerNameRef.current = next;
    setPlayerName(next);
    try {
      localStorage.setItem(PLAYER_KEY, next);
    } catch {
      /* storage unavailable */
    }
  }, []);
  const [helpOpen, setHelpOpen] = useState(false);
  const [helpGame, setHelpGame] = useState<ArcadeGame>('pong');

  const pausedRef = useRef(false);
  pausedRef.current = paused;

  const inputRef = useRef<InputState>({
    keys: new Set(),
    pointerX: null,
    pointerY: null,
    snakeQueue: [],
    lastInputAt: 0,
  });

  const reduceRef = useRef(Boolean(reduce));
  reduceRef.current = Boolean(reduce);

  const beep = useCallback((freq: number, ms = 60) => {
    if (!soundRef.current) return;
    try {
      audioRef.current ??= new AudioContext();
      const ctx = audioRef.current;
      if (ctx.state === 'suspended') void ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.035, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + ms / 1000);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + ms / 1000);
    } catch {
      /* audio unavailable — stay silent */
    }
  }, []);

  const cycleTag = useCallback(() => {
    tagIndexRef.current = (tagIndexRef.current + 1) % TECH_WORDS.length;
    lastTagAtRef.current = performance.now();
    if (tagRef.current) tagRef.current.textContent = TECH_WORDS[tagIndexRef.current];
  }, []);

  const sessionRef = useRef<ArcadeSession | null>(null);
  if (!sessionRef.current) {
    sessionRef.current = new ArcadeSession(
      {
        onHud: (next) => setHud(next),
        onMode: (next) => setMode(next),
        onOver: (won, finalScore) => {
          const game = sessionRef.current?.game ?? 'pong';
          const prevBest = pbRef.current[game] ?? 0;
          const newBest = finalScore > 0 && finalScore > prevBest;
          if (newBest) {
            const next = { ...pbRef.current, [game]: finalScore };
            pbRef.current = next;
            setPersonalBests(next);
            try {
              localStorage.setItem(PB_KEY, JSON.stringify(next));
            } catch {
              /* storage unavailable */
            }
          }
          setGameOver({ won, score: finalScore, newBest });
          const cleanName = playerNameRef.current.trim();
          if (won && cleanName.length > 0) {
            const submitMatchId = matchIdRef.current;
            setSubmitState('sending');
            setSubmitError('');
            void submitScore(cleanName, finalScore, game)
              .then(() => {
                if (matchIdRef.current !== submitMatchId) return;
                setSubmittedName(cleanName);
                setSubmitState('done');
              })
              .catch((err: unknown) => {
                if (matchIdRef.current !== submitMatchId) return;
                setSubmitState('error');
                setSubmitError(
                  err instanceof Error ? err.message : 'Could not reach the API. Score not saved.',
                );
              });
          }
        },
        onCycleTag: cycleTag,
        beep,
      },
      () => reduceRef.current,
    );
  }

  const startGame = useCallback((game: ArcadeGame, nextMode: Mode) => {
    const session = sessionRef.current;
    if (!session) return;
    matchIdRef.current += 1;
    setActiveGame(game);
    setPaused(false);
    setSubmitState('idle');
    setSubmitError('');
    setSubmittedName('');
    setGameOver({ won: false, score: 0, newBest: false });
    session.resetGame(game, nextMode, inputRef.current);
  }, []);

  const togglePause = useCallback(() => {
    const session = sessionRef.current;
    if (!session || session.mode !== 'match') return;
    setPaused((prev) => {
      if (prev) inputRef.current.lastInputAt = performance.now();
      return !prev;
    });
  }, []);

  const registerInput = useCallback(() => {
    const session = sessionRef.current;
    if (!session) return;
    inputRef.current.lastInputAt = performance.now();
    if (session.mode === 'demo') {
      matchIdRef.current += 1;
      setPaused(false);
      setSubmitState('idle');
      setSubmitError('');
      setSubmittedName('');
      session.resetGame(session.game, 'match', inputRef.current);
    }
  }, []);

  /* Main game loop + sizing */
  useEffect(() => {
    const court = courtRef.current;
    const canvas = canvasRef.current;
    const session = sessionRef.current;
    if (!court || !canvas || !session) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const rect = court.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      session.setSize(rect.width, rect.height);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(court);

    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      if (!pausedRef.current) {
        session.step(dt, now, inputRef.current);
        if (now - lastTagAtRef.current > 2600) cycleTag();
      }
      session.draw(ctx);

      if (tagRef.current && session.w > 0 && session.h > 0) {
        const tx = Math.min(Math.max(session.tagPos.x + 16, 8), Math.max(8, session.w - 132));
        const ty = Math.min(Math.max(session.tagPos.y + 16, 8), Math.max(8, session.h - 40));
        tagRef.current.style.transform = `translate(${tx}px, ${ty}px)`;
      }
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [cycleTag]);

  /* Keyboard control (ignores form inputs; arrows captured only when court focused or match live) */
  useEffect(() => {
    const keyMap: Record<string, Dir> = {
      ArrowUp: 'up',
      ArrowDown: 'down',
      ArrowLeft: 'left',
      ArrowRight: 'right',
      w: 'up',
      W: 'up',
      s: 'down',
      S: 'down',
      a: 'left',
      A: 'left',
      d: 'right',
      D: 'right',
    };
    const isTyping = (target: EventTarget | null) =>
      target instanceof HTMLElement &&
      (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
    const courtVisible = () => {
      const el = courtRef.current;
      if (!el) return false;
      const rect = el.getBoundingClientRect();
      return rect.bottom > 80 && rect.top < window.innerHeight - 80;
    };

    const down = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && helpOpen) {
        setHelpOpen(false);
        return;
      }
      const session = sessionRef.current;
      if (!session || helpOpen || isTyping(e.target) || !courtVisible()) return;
      if ((e.key === 'p' || e.key === 'P') && session.mode === 'match') {
        togglePause();
        return;
      }
      const dir = keyMap[e.key];
      if (!dir || pausedRef.current || session.mode === 'over') {
        return;
      }
      const isArrow = e.key.startsWith('Arrow');
      if (isArrow) {
        const focused = document.activeElement === courtRef.current;
        if (!focused && session.mode !== 'match') return;
        e.preventDefault();
      }
      // Only activate a match on keys relevant to the current game.
      const relevant =
        session.game === 'snake'
          ? true
          : session.game === 'pong'
            ? dir === 'up' || dir === 'down'
            : dir === 'left' || dir === 'right';
      if (!relevant) return;

      registerInput();
      inputRef.current.keys.add(dir);
      if (session.game === 'snake' && inputRef.current.snakeQueue.length < 3) {
        inputRef.current.snakeQueue.push(dir);
      }
    };
    const up = (e: KeyboardEvent) => {
      const dir = keyMap[e.key];
      if (dir) inputRef.current.keys.delete(dir);
    };
    const clearKeys = () => inputRef.current.keys.clear();

    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clearKeys);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clearKeys);
    };
  }, [helpOpen, registerInput, togglePause]);

  const toCourtCoords = (clientX: number, clientY: number) => {
    const rect = courtRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const session = sessionRef.current;
    if (!session || pausedRef.current || session.mode === 'over' || session.game === 'snake') return;
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    registerInput();
    const { x, y } = toCourtCoords(e.clientX, e.clientY);
    inputRef.current.pointerX = x;
    inputRef.current.pointerY = y;
  };

  const onPongTouchStrip = (e: React.TouchEvent) => {
    const session = sessionRef.current;
    if (!session || pausedRef.current || session.mode === 'over' || session.game !== 'pong') return;
    const touch = e.touches[0];
    if (!touch) return;
    registerInput();
    inputRef.current.pointerY = toCourtCoords(touch.clientX, touch.clientY).y;
  };

  const onCourtTouchStart = (e: React.TouchEvent) => {
    const session = sessionRef.current;
    const touch = e.touches[0];
    if (!session || !touch || pausedRef.current || session.mode === 'over') return;
    if (session.game === 'snake') {
      swipeStartRef.current = { x: touch.clientX, y: touch.clientY };
    } else if (session.game === 'breakout' || session.game === 'dodge') {
      registerInput();
      inputRef.current.pointerX = toCourtCoords(touch.clientX, touch.clientY).x;
    }
  };

  const onCourtTouchMove = (e: React.TouchEvent) => {
    const session = sessionRef.current;
    const touch = e.touches[0];
    if (!session || !touch || pausedRef.current || session.mode === 'over') return;
    if (session.game === 'breakout' || session.game === 'dodge') {
      registerInput();
      inputRef.current.pointerX = toCourtCoords(touch.clientX, touch.clientY).x;
    }
  };

  const onCourtTouchEnd = (e: React.TouchEvent) => {
    const session = sessionRef.current;
    const start = swipeStartRef.current;
    const touch = e.changedTouches[0];
    swipeStartRef.current = null;
    if (!session || !start || !touch || pausedRef.current || session.game !== 'snake' || session.mode === 'over') return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.hypot(dx, dy) < 22) return;
    const dir: Dir =
      Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    registerInput();
    if (inputRef.current.snakeQueue.length < 3) inputRef.current.snakeQueue.push(dir);
  };

  const pushSnakeDir = (dir: Dir) => {
    const session = sessionRef.current;
    if (!session || pausedRef.current || session.game !== 'snake' || session.mode === 'over') return;
    registerInput();
    if (inputRef.current.snakeQueue.length < 3) inputRef.current.snakeQueue.push(dir);
  };

  const toggleSound = () => {
    setSoundOn((v) => {
      soundRef.current = !v;
      return !v;
    });
  };

  const onSubmitScore = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = playerName.trim();
    if (!name) {
      setSubmitState('error');
      setSubmitError('Enter a name for the leaderboard first.');
      return;
    }
    updatePlayerName(name);
    const submitMatchId = matchIdRef.current;
    setSubmitState('sending');
    setSubmitError('');
    try {
      await submitScore(name, gameOver.score, activeGame);
      if (matchIdRef.current === submitMatchId) {
        setSubmittedName(name);
        setSubmitState('done');
      }
    } catch (err) {
      if (matchIdRef.current !== submitMatchId) return;
      setSubmitState('error');
      setSubmitError(
        err instanceof Error ? err.message : 'Could not reach the API. Score not saved.',
      );
    }
  };

  const meta = GAME_META[activeGame];
  const statusText =
    mode === 'demo' ? 'Demo active' : mode === 'match' ? 'Match live' : 'Game over';

  return (
    <section className="relative overflow-x-clip px-4 pb-16 pt-24 sm:px-8 lg:px-16">
      <DecoSquare className="right-[3%] top-0 hidden w-60 lg:block" />
      <div className="relative mx-auto max-w-[1280px]">
        {/* Court panel */}
        <div className="hard-shadow border-2 border-ink bg-panel px-3 pb-6 pt-4 sm:px-8 sm:pb-8 sm:pt-5">
          {/* Cartridge switcher */}
          <div
            className="mb-4 flex flex-wrap items-center gap-2 border-b-2 border-ink pb-4"
            role="group"
            aria-label="Select arcade game"
          >
            <span className="mr-1 font-mono text-[10px] font-bold tracking-[0.2em] text-faded">
              CARTRIDGE
            </span>
            {GAMES.map((g) => {
              const item = GAME_META[g];
              const isSelected = activeGame === g;
              return (
                <button
                  key={g}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => startGame(g, 'demo')}
                  className={`cursor-pointer border-2 border-ink px-3 py-1.5 font-mono text-[11px] font-bold tracking-[0.14em] transition-colors ${
                    isSelected ? 'hard-shadow-sm bg-sun' : 'bg-cream hover:bg-white'
                  }`}
                >
                  {item.num} {item.label}
                </button>
              );
            })}
            <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
              <label
                htmlFor="hero-player"
                className="font-mono text-[10px] font-bold tracking-[0.16em] text-faded"
              >
                PLAYER
              </label>
              <input
                id="hero-player"
                value={playerName}
                onChange={(e) => updatePlayerName(e.target.value)}
                maxLength={24}
                placeholder="YOUR NAME"
                aria-label="Your player name for the leaderboard"
                className="w-32 border-2 border-ink bg-white px-2.5 py-1 font-mono text-[11px] font-bold uppercase placeholder:text-faded sm:w-36"
              />
              <button
                type="button"
                onClick={() => {
                  setHelpGame(activeGame);
                  setHelpOpen(true);
                }}
                className="hard-shadow-sm btn-press btn-press-sm cursor-pointer border-2 border-ink bg-royal px-3 py-1.5 font-mono text-[11px] font-bold tracking-[0.14em] text-white"
              >
                ? HOW TO PLAY
              </button>
            </div>
          </div>

          {/* Score header */}
          <div className="flex items-start justify-between gap-4 px-1 sm:px-2">
            <div>
              {activeGame === 'pong' ? (
                <>
                  <p className="flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.22em] sm:text-xs">
                    <span aria-hidden="true" className="inline-block size-2.5 border border-ink bg-ink" />
                    {playerName.trim().toUpperCase() || 'YOU'} vs RITESH
                    <span aria-hidden="true" className="inline-block size-2.5 border border-ink bg-flame" />
                  </p>
                  <div className="mt-1 flex items-center gap-3 sm:gap-4">
                    <span className="score-echo font-cond text-6xl font-bold tabular-nums leading-none sm:text-7xl">
                      {hud.primary}
                    </span>
                    <span className="font-mono text-[10px] font-bold leading-tight tracking-[0.18em]">
                      FIRST
                      <br />
                      TO 11
                    </span>
                    <span className="score-echo font-cond text-6xl font-bold tabular-nums leading-none sm:text-7xl">
                      {hud.secondary ?? 0}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <p className="font-mono text-[11px] font-bold tracking-[0.22em] sm:text-xs">
                    {meta.label} · {playerName.trim().toUpperCase() || 'HIGH SCORE RUN'}
                  </p>
                  <div className="mt-1 flex items-center gap-4">
                    <span className="score-echo font-cond text-6xl font-bold tabular-nums leading-none sm:text-7xl">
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
            <div className="pt-2 text-right font-mono text-[11px] font-semibold tracking-[0.14em] text-faded sm:text-xs">
              <p className="flex items-center justify-end gap-2">
                {mode === 'match' && !paused && (
                  <span aria-hidden="true" className="arcade-blink inline-block size-2 bg-flame" />
                )}
                {paused && mode === 'match' ? 'Paused' : statusText}
              </p>
              {(personalBests[activeGame] ?? 0) > 0 && (
                <p className="mt-1 tabular-nums text-[10px] font-bold tracking-[0.16em] text-ink">
                  BEST · {personalBests[activeGame]}
                </p>
              )}
            </div>
          </div>

          {/* Court */}
          <div
            ref={courtRef}
            tabIndex={0}
            onPointerMove={onPointerMove}
            onTouchStart={onCourtTouchStart}
            onTouchMove={onCourtTouchMove}
            onTouchEnd={onCourtTouchEnd}
            className="relative mt-4 h-[430px] touch-pan-y overflow-hidden border border-ink/50 bg-panel sm:h-[480px] lg:h-[500px]"
            role="application"
            aria-label={`Playable ${meta.label} arcade court. ${meta.controls}.`}
          >
            {/* court lines */}
            <div
              aria-hidden="true"
              className="absolute inset-y-0 left-1/2 border-l-2 border-dashed border-ink/30"
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-1/2 border-t border-dashed border-ink/15"
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-[78%] border-t border-dashed border-ink/15"
            />

            {/* giant name typography (dims during active play so game objects stay clear) */}
            <h1
              className={`absolute inset-0 flex flex-col justify-center px-[5%] pb-16 transition-opacity duration-200 sm:pb-10 ${
                mode === 'demo' ? 'opacity-100' : 'pointer-events-none select-none opacity-[0.14]'
              }`}
            >
              <span className="sr-only">Ritesh Choubey — Java Full-Stack Developer</span>
              <ScrambleText
                text="RITESH"
                className="cursor-pointer self-start font-display text-[clamp(3.6rem,16vw,11.5rem)] uppercase leading-[0.95] tracking-tight"
              />
              <ScrambleText
                text="CHOUBEY"
                className="cursor-pointer self-end font-display text-[clamp(3.6rem,16vw,11.5rem)] uppercase leading-[0.95] tracking-tight"
              />
            </h1>

            <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

            {/* paddle labels (Pong only) */}
            {activeGame === 'pong' && (
              <>
                <span
                  aria-hidden="true"
                  className="absolute left-1 top-1/2 -translate-y-1/2 font-mono text-[10px] font-bold tracking-[0.3em] [writing-mode:vertical-rl]"
                >
                  PLAYER ONE
                </span>
                <span
                  aria-hidden="true"
                  className="absolute right-1 top-1/2 -translate-y-1/2 font-mono text-[10px] font-bold tracking-[0.3em] [writing-mode:vertical-rl]"
                >
                  PLAYER TWO
                </span>
              </>
            )}

            {/* rotating tech tag */}
            <div
              ref={tagRef}
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-0 border-2 border-ink bg-sun px-2.5 py-1 font-mono text-[11px] font-bold tracking-wider will-change-transform"
            >
              JAVA
            </div>

            {/* left-edge touch strip (Pong only) */}
            {activeGame === 'pong' && (
              <div
                aria-hidden="true"
                className="absolute inset-y-0 left-0 z-10 w-[72px] touch-none sm:w-[96px]"
                onTouchStart={onPongTouchStrip}
                onTouchMove={onPongTouchStrip}
              />
            )}

            {/* role tag */}
            <div className="hard-shadow-yellow pointer-events-none absolute bottom-4 right-4 z-10 border-2 border-ink bg-panel px-3 py-2 text-right sm:bottom-6 sm:right-6 sm:px-4 sm:py-2.5">
              <p className="font-mono text-sm font-bold sm:text-base">
                Java Full-Stack Developer
              </p>
              <p className="font-mono text-[11px] text-faded sm:text-xs">
                Bhopal, Madhya Pradesh · B.Tech IoT
              </p>
            </div>

            {/* paused overlay */}
            {paused && mode === 'match' && (
              <div className="absolute inset-0 z-20 flex items-center justify-center bg-cream/65 p-4">
                <div className="hard-shadow-md border-2 border-ink bg-panel px-7 py-6 text-center">
                  <p className="font-display text-4xl uppercase leading-none">Paused</p>
                  <p className="mt-2 font-mono text-xs text-faded">Press P or Resume to continue</p>
                  <button
                    type="button"
                    onClick={togglePause}
                    className="hard-shadow-sm btn-press btn-press-sm mt-4 border-2 border-ink bg-sun px-5 py-2 font-mono text-xs font-bold"
                  >
                    RESUME →
                  </button>
                </div>
              </div>
            )}

            {/* match over overlay */}
            {mode === 'over' && (
              <div className="absolute inset-0 z-20 flex items-center justify-center bg-cream/60 p-4">
                <div className="hard-shadow-md w-full max-w-[430px] border-2 border-ink bg-panel p-6 text-center">
                  <p className="font-mono text-[11px] font-bold tracking-[0.22em]">
                    {activeGame === 'pong'
                      ? gameOver.won
                        ? 'YOU WIN THE RALLY'
                        : 'RITESH TAKES IT'
                      : `${meta.label} · RUN COMPLETE`}
                  </p>
                  <p className="mt-2 font-display text-5xl uppercase leading-none">
                    {gameOver.won ? 'Game Clear' : 'Game Over'}
                  </p>
                  <p className="mt-3 font-mono text-sm font-bold">
                    {activeGame === 'pong'
                      ? `${playerName.trim().toUpperCase() || 'YOU'} ${hud.primary} — ${hud.secondary ?? 0} RITESH`
                      : `FINAL SCORE: ${gameOver.score}`}
                  </p>
                  {gameOver.newBest && (
                    <p className="mt-2 inline-block border border-ink bg-sun px-2 py-0.5 font-mono text-[10px] font-bold tracking-[0.16em]">
                      NEW PERSONAL BEST
                    </p>
                  )}

                  {gameOver.won ? (
                    submitState === 'done' ? (
                      <p className="mt-5 border-2 border-ink bg-sun px-4 py-3 font-mono text-sm font-bold">
                        LOGGED AS {(submittedName || playerName.trim() || 'PLAYER').toUpperCase()} — SEE LEVEL 04
                      </p>
                    ) : (
                      <form onSubmit={onSubmitScore} className="mt-5">
                        <label
                          htmlFor="pong-name"
                          className="block text-left font-mono text-[11px] font-bold tracking-[0.18em]"
                        >
                          NAME FOR THE {meta.label} LEADERBOARD
                        </label>
                        <div className="mt-2 flex gap-3">
                          <input
                            id="pong-name"
                            value={playerName}
                            onChange={(e) => updatePlayerName(e.target.value)}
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
                    )
                  ) : (
                    <p className="mt-5 border-2 border-ink bg-cream px-4 py-3 font-mono text-xs font-bold tracking-[0.12em] text-faded">
                      {activeGame === 'pong'
                        ? 'BEAT RITESH (11) TO ENTER THE LEADERBOARD'
                        : 'SCORE ABOVE 0 TO ENTER THE LEADERBOARD'}
                    </p>
                  )}

                  <div className="mt-5 flex justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => startGame(activeGame, 'match')}
                      className="hard-shadow-sm btn-press btn-press-sm border-2 border-ink bg-sun px-4 py-2 font-mono text-sm font-bold"
                    >
                      REMATCH
                    </button>
                    <button
                      type="button"
                      onClick={() => startGame(activeGame, 'demo')}
                      className="hard-shadow-sm btn-press btn-press-sm border-2 border-ink bg-panel px-4 py-2 font-mono text-sm font-bold"
                    >
                      WATCH DEMO
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Touch D-pad for Snake */}
          {activeGame === 'snake' && (
            <div className="mt-4 flex items-center justify-center gap-2 md:hidden" aria-label="Snake controls">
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
                  onClick={() => pushSnakeDir(dir)}
                  className="hard-shadow-sm btn-press btn-press-sm flex size-12 items-center justify-center border-2 border-ink bg-cream font-mono text-lg font-bold"
                >
                  {glyph}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* How to Play modal */}
        {helpOpen && (
          <div
            className="fixed inset-0 z-[65] flex items-center justify-center bg-ink/50 p-4"
            onClick={() => setHelpOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="how-to-play-title"
              onClick={(e) => e.stopPropagation()}
              className="hard-shadow w-full max-w-[520px] border-2 border-ink bg-panel p-6 sm:p-7"
            >
              <div className="flex items-center justify-between gap-4 border-b-2 border-ink pb-3">
                <h2
                  id="how-to-play-title"
                  className="font-cond text-3xl font-bold uppercase tracking-tight"
                >
                  How To Play
                </h2>
                <button
                  type="button"
                  onClick={() => setHelpOpen(false)}
                  aria-label="Close instructions"
                  className="hard-shadow-sm btn-press btn-press-sm border-2 border-ink bg-cream px-3 py-1 font-mono text-xs font-bold"
                >
                  ESC ✕
                </button>
              </div>

              <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Choose game instructions">
                {GAMES.map((g) => {
                  const item = GAME_META[g];
                  const active = helpGame === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setHelpGame(g)}
                      className={`cursor-pointer border-2 border-ink px-2.5 py-1 font-mono text-[11px] font-bold tracking-[0.12em] ${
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
                  <dd className="mt-1 font-semibold leading-relaxed">
                    {GAME_META[helpGame].objective}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-bold tracking-[0.18em] text-faded">CONTROLS</dt>
                  <dd className="mt-1 font-bold leading-relaxed">
                    {GAME_META[helpGame].controls}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-bold tracking-[0.18em] text-faded">SCORING</dt>
                  <dd className="mt-1 font-semibold leading-relaxed">
                    {GAME_META[helpGame].scoring}
                  </dd>
                </div>
              </dl>

              <div className="mt-5 flex flex-wrap justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setHelpOpen(false)}
                  className="hard-shadow-sm btn-press btn-press-sm border-2 border-ink bg-panel px-4 py-2 font-mono text-xs font-bold"
                >
                  CLOSE
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHelpOpen(false);
                    startGame(helpGame, 'match');
                  }}
                  className="hard-shadow-sm btn-press btn-press-sm border-2 border-ink bg-sun px-5 py-2 font-mono text-xs font-bold"
                >
                  PLAY {GAME_META[helpGame].label} →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Controls row */}
        <div className="mt-6 flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
          <p className="flex items-center gap-3 font-mono text-[11px] font-bold tracking-[0.14em] sm:text-xs">
            <span className="hidden bg-royal px-2 py-1 text-white sm:inline-block">
              CTRL
            </span>
            {meta.controls}
          </p>
          <div className="flex flex-wrap items-center gap-3 self-end sm:self-auto">
            {mode === 'match' && (
              <button
                type="button"
                onClick={togglePause}
                className="hard-shadow-sm btn-press btn-press-sm border-2 border-ink bg-cream px-4 py-2.5 font-mono text-xs font-bold tracking-[0.14em]"
              >
                {paused ? 'RESUME (P)' : 'PAUSE (P)'}
              </button>
            )}
            <button
              type="button"
              onClick={() => startGame(activeGame, mode === 'match' ? 'demo' : 'match')}
              className="hard-shadow-sm btn-press btn-press-sm border-2 border-ink bg-sun px-4 py-2.5 font-mono text-xs font-bold tracking-[0.14em]"
            >
              {mode === 'match' ? 'RESET DEMO' : 'PLAY MATCH'}
            </button>
            <button
              type="button"
              onClick={toggleSound}
              aria-pressed={soundOn}
              className="hard-shadow-sm btn-press btn-press-sm border-2 border-ink bg-panel px-5 py-2.5 font-mono text-xs font-bold tracking-[0.14em]"
            >
              SOUND · {soundOn ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        {/* Tagline + CTAs */}
        <div className="mt-8 flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
          <p className="max-w-[720px] font-cond text-[28px] font-semibold leading-[1.15] sm:text-[34px]">
            I build complete web products where clean interfaces meet
            dependable Java backends.
          </p>
          <div className="flex flex-wrap gap-4">
            <a
              href="#work"
              className="hard-shadow-md btn-press border-2 border-ink bg-sun px-7 py-3.5 font-mono text-sm font-bold"
            >
              Enter arcade ↓
            </a>
            <a
              href="#stack"
              className="hard-shadow-md btn-press border-2 border-ink bg-panel px-7 py-3.5 font-mono text-sm font-bold"
            >
              View stack
            </a>
            <a
              href="/Ritesh_Choubey_Resume.pdf"
              download="Ritesh_Choubey_Resume.pdf"
              className="hard-shadow-md btn-press border-2 border-ink bg-royal px-7 py-3.5 font-mono text-sm font-bold text-white"
            >
              Resume PDF ↓
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
