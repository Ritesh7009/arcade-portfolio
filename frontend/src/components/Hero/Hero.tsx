import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { GAME_META } from '../../games/arcade';
import type { ArcadeGame } from '../../types';
import { DecoSquare } from '../Deco';
import GameCanvas from './GameCanvas';
import GameControls from './GameControls';
import GameOverlay from './GameOverlay';
import GameSelector from './GameSelector';
import HeroIntroduction from './HeroIntroduction';
import { useGameAudio } from './hooks/useGameAudio';
import { useGameInput } from './hooks/useGameInput';
import { useGameLoop } from './hooks/useGameLoop';
import { useGameSession } from './hooks/useGameSession';

const GameInstructions = lazy(() => import('./GameInstructions'));

const TECH_WORDS = ['JAVA', 'SPRING BOOT', 'POSTGRESQL', 'REDIS', 'REACT', 'PYTHON'];

/**
 * Recruiter-first hero header paired with the interactive 4-game arcade cabinet.
 */
export default function Hero() {
  const reduce = useReducedMotion() ?? false;
  const courtRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tagRef = useRef<HTMLDivElement>(null);
  const helpBtnRef = useRef<HTMLButtonElement>(null);
  const tagIndexRef = useRef(0);
  const lastTagAtRef = useRef(0);

  const [helpOpen, setHelpOpen] = useState(false);
  const [helpGame, setHelpGame] = useState<ArcadeGame>('pong');

  const closeHelp = useCallback(() => setHelpOpen(false), []);

  const cycleTag = useCallback(() => {
    lastTagAtRef.current = performance.now();
    tagIndexRef.current = (tagIndexRef.current + 1) % TECH_WORDS.length;
    if (tagRef.current) {
      tagRef.current.textContent = TECH_WORDS[tagIndexRef.current];
    }
  }, []);

  const { soundOn, toggleSound, beep, suspendAudio } = useGameAudio();

  const {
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
  } = useGameSession({ beep, reduceMotion: reduce, onCycleTag: cycleTag });

  useGameLoop({
    courtRef,
    canvasRef,
    tagRef,
    sessionRef,
    inputRef,
    paused: paused || helpOpen,
    mode,
    suspendAudio,
    lastTagAtRef,
    onCycleTag: cycleTag,
  });

  const {
    onPointerMove,
    onPongTouchStrip,
    onCourtTouchStart,
    onCourtTouchMove,
    onCourtTouchEnd,
    pushSnakeDir,
  } = useGameInput({
    courtRef,
    sessionRef,
    inputRef,
    pausedRef,
    modalOpen: helpOpen,
    onRegisterInput: registerInput,
    onTogglePause: togglePause,
  });

  // The Play button can be visible before the entire court fits on screen.
  useEffect(() => {
    const court = courtRef.current;
    if (!court || mode !== 'match') return;
    const bounds = court.getBoundingClientRect();
    if (bounds.top < 0 || bounds.bottom > window.innerHeight) {
      court.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
  }, [mode]);

  const meta = GAME_META[activeGame];

  return (
    <section
      aria-label="Introduction and playable arcade showcase"
      className="relative overflow-x-clip px-4 pb-10 pt-20 sm:px-8 sm:pt-[4.5rem] lg:px-16"
    >
      <DecoSquare className="right-[3%] top-0 hidden w-56 lg:block" />

      <div className="relative mx-auto max-w-[1280px]">
        <HeroIntroduction />

        <div data-interactive="" data-nosnippet="" className="hard-shadow border-2 border-ink bg-panel px-3 pb-6 pt-4 sm:px-5 sm:pb-6">
          <GameSelector
            activeGame={activeGame}
            playerName={playerName}
            onSelectGame={(g) => startGame(g, 'demo')}
            onPlayerNameChange={updatePlayerName}
            onOpenHelp={() => {
              setHelpGame(activeGame);
              setHelpOpen(true);
            }}
            helpBtnRef={helpBtnRef}
          />

          <GameCanvas
            activeGame={activeGame}
            mode={mode}
            paused={paused}
            hud={hud}
            playerName={playerName}
            personalBest={personalBests[activeGame] ?? 0}
            courtRef={courtRef}
            canvasRef={canvasRef}
            tagRef={tagRef}
            onPointerMove={onPointerMove}
            onPongTouchStrip={onPongTouchStrip}
            onCourtTouchStart={onCourtTouchStart}
            onCourtTouchMove={onCourtTouchMove}
            onCourtTouchEnd={onCourtTouchEnd}
            onPushSnakeDir={pushSnakeDir}
            controls={
              <GameControls
                controlsText={meta.controls}
                mode={mode}
                paused={paused}
                soundOn={soundOn}
                onTogglePause={togglePause}
                onToggleMode={() => startGame(activeGame, mode === 'match' ? 'demo' : 'match')}
                onToggleSound={toggleSound}
              />
            }
            overlay={
              <GameOverlay
                activeGame={activeGame}
                gameLabel={meta.label}
                mode={mode}
                paused={paused}
                hud={hud}
                gameOver={gameOver}
                playerName={playerName}
                submittedName={submittedName}
                submitState={submitState}
                submitError={submitError}
                onResume={togglePause}
                onRematch={() => startGame(activeGame, 'match')}
                onWatchDemo={() => startGame(activeGame, 'demo')}
                onPlayerNameChange={updatePlayerName}
                onSubmitScore={handleSubmitScore}
              />
            }
          />
        </div>

        <Suspense fallback={null}>
          {helpOpen && (
            <GameInstructions
              open={helpOpen}
              helpGame={helpGame}
              onSelectHelpGame={setHelpGame}
              onClose={closeHelp}
              onPlayGame={(game) => {
                setHelpOpen(false);
                startGame(game, 'match');
              }}
              returnFocusTo={helpBtnRef}
            />
          )}
        </Suspense>
      </div>
    </section>
  );
}

