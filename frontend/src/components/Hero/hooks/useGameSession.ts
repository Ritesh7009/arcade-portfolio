import { useCallback, useEffect, useRef, useState } from 'react';
import { submitScore } from '../../../api/client';
import {
  ArcadeSession,
  type HudState,
  type InputState,
  type Mode,
} from '../../../games/arcade';
import type { ArcadeGame } from '../../../types';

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

export interface GameOverState {
  won: boolean;
  score: number;
  newBest: boolean;
}

export type SubmitState = 'idle' | 'sending' | 'done' | 'error';

interface UseGameSessionOptions {
  beep: (freq: number, ms?: number) => void;
  reduceMotion: boolean;
  onCycleTag: () => void;
}

/**
 * Manages ArcadeSession state, personal bests, auto-pause on tab hide,
 * and leaderboard score submission.
 */
export function useGameSession({ beep, reduceMotion, onCycleTag }: UseGameSessionOptions) {
  const [activeGame, setActiveGame] = useState<ArcadeGame>('pong');
  const [mode, setMode] = useState<Mode>('demo');
  const [paused, setPaused] = useState(false);
  const [hud, setHud] = useState<HudState>({ primary: 0, secondary: 0 });
  const [playerName, setPlayerName] = useState('');
  const [personalBests, setPersonalBests] = useState<Partial<Record<ArcadeGame, number>>>({});
  const [gameOver, setGameOver] = useState<GameOverState>({ won: false, score: 0, newBest: false });
  const [submitState, setSubmitState] = useState<SubmitState>('idle');
  const [submitError, setSubmitError] = useState('');
  const [submittedName, setSubmittedName] = useState('');

  const pausedRef = useRef(false);
  const reduceRef = useRef(reduceMotion);
  const pbRef = useRef(personalBests);
  const playerNameRef = useRef(playerName);
  const matchIdRef = useRef(0);
  const lastSubmittedMatchRef = useRef<number | null>(null);
  const lastHudRef = useRef<HudState>({ primary: 0, secondary: 0 });

  pausedRef.current = paused;
  reduceRef.current = reduceMotion;
  playerNameRef.current = playerName;

  const inputRef = useRef<InputState>({
    keys: new Set(),
    pointerX: null,
    pointerY: null,
    snakeQueue: [],
    lastInputAt: 0,
  });

  // Hydrate the shared page before adding this browser's player and best scores.
  useEffect(() => {
    const bests = loadPersonalBests();
    pbRef.current = bests;
    setPersonalBests(bests);
    setPlayerName(loadPlayerName());
  }, []);

  const updatePlayerName = useCallback((nextName: string) => {
    setPlayerName(nextName);
    playerNameRef.current = nextName;
    try {
      localStorage.setItem(PLAYER_KEY, nextName);
    } catch {
      /* storage unavailable */
    }
  }, []);

  const cycleTagRef = useRef(onCycleTag);
  cycleTagRef.current = onCycleTag;

  const sessionRef = useRef<ArcadeSession | null>(null);
  if (!sessionRef.current) {
    sessionRef.current = new ArcadeSession(
      {
        onHud: (nextHud) => {
          const prev = lastHudRef.current;
          if (
            prev.primary !== nextHud.primary ||
            prev.secondary !== nextHud.secondary ||
            prev.lives !== nextHud.lives
          ) {
            lastHudRef.current = nextHud;
            setHud(nextHud);
          }
        },
        onMode: setMode,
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
          const submitMatchId = matchIdRef.current;
          if (won && cleanName.length > 0 && lastSubmittedMatchRef.current !== submitMatchId) {
            lastSubmittedMatchRef.current = submitMatchId;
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
                lastSubmittedMatchRef.current = null;
                setSubmitState('error');
                setSubmitError(
                  err instanceof Error ? err.message : 'Could not reach the API. Score not saved.',
                );
              });
          }
        },
        onCycleTag: () => cycleTagRef.current(),
        beep,
      },
      () => reduceRef.current,
    );
  }

  const startGame = useCallback((game: ArcadeGame, nextMode: Mode) => {
    const session = sessionRef.current;
    if (!session) return;
    matchIdRef.current += 1;
    lastSubmittedMatchRef.current = null;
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
      lastSubmittedMatchRef.current = null;
      setPaused(false);
      setSubmitState('idle');
      setSubmitError('');
      setSubmittedName('');
      session.resetGame(session.game, 'match', inputRef.current);
    }
  }, []);

  const handleSubmitScore = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (submitState === 'sending' || submitState === 'done') return;
      const name = playerNameRef.current.trim();
      if (!name) {
        setSubmitState('error');
        setSubmitError('Enter a name for the leaderboard first.');
        return;
      }
      const submitMatchId = matchIdRef.current;
      if (lastSubmittedMatchRef.current === submitMatchId) return;
      lastSubmittedMatchRef.current = submitMatchId;
      updatePlayerName(name);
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
        lastSubmittedMatchRef.current = null;
        setSubmitState('error');
        setSubmitError(
          err instanceof Error ? err.message : 'Could not reach the API. Score not saved.',
        );
      }
    },
    [activeGame, gameOver.score, submitState, updatePlayerName],
  );

  // Auto-pause active matches when the browser tab becomes hidden.
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden && sessionRef.current?.mode === 'match' && !pausedRef.current) {
        setPaused(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  return {
    activeGame,
    mode,
    paused,
    pausedRef,
    hud,
    playerName,
    updatePlayerName,
    personalBests,
    gameOver,
    submitState,
    submitError,
    submittedName,
    sessionRef,
    inputRef,
    startGame,
    togglePause,
    registerInput,
    handleSubmitScore,
  };
}

