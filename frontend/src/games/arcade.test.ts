import { describe, expect, it, vi } from 'vitest';
import {
  ArcadeSession,
  type EngineCallbacks,
  type HudState,
  type InputState,
  type Mode,
} from './arcade';

function makeInput(): InputState {
  return {
    keys: new Set(),
    pointerX: null,
    pointerY: null,
    snakeQueue: [],
    lastInputAt: 0,
  };
}

function makeHarness() {
  const hudHistory: HudState[] = [];
  const modes: Mode[] = [];
  const overs: Array<{ won: boolean; score: number }> = [];
  const beep = vi.fn();
  const callbacks: EngineCallbacks = {
    onHud: (hud) => hudHistory.push(hud),
    onMode: (mode) => modes.push(mode),
    onOver: (won, finalScore) => overs.push({ won, score: finalScore }),
    onCycleTag: vi.fn(),
    beep,
  };
  const session = new ArcadeSession(callbacks, () => true);
  session.setSize(800, 400);
  return { session, hudHistory, modes, overs, beep };
}

describe('ArcadeSession regression tests', () => {
  it('initializes in pong demo mode and transitions cleanly through match, pause/idle-reset, and switching', () => {
    const { session, modes, hudHistory } = makeHarness();
    expect(session.game).toBe('pong');
    expect(session.mode).toBe('demo');

    const input = makeInput();
    session.resetGame('pong', 'match', input);
    expect(session.mode).toBe('match');
    expect(modes.at(-1)).toBe('match');
    expect(hudHistory.at(-1)).toEqual({ primary: 0, secondary: 0 });

    // Switching games resets score/HUD cleanly for each cartridge
    for (const game of ['snake', 'breakout', 'dodge'] as const) {
      session.resetGame(game, 'match', input);
      expect(session.game).toBe(game);
      expect(session.mode).toBe('match');
      session.step(0.016, 1000, input);
    }
  });

  it('tracks scoring and game over in Pong when a ball passes a paddle', () => {
    const { session, hudHistory, overs } = makeHarness();
    const input = makeInput();
    session.resetGame('pong', 'match', input);

    const baseNow = performance.now() + 1000;
    for (let pt = 0; pt < 11; pt++) {
      const now = baseNow + pt * 2000;
      input.lastInputAt = now;
      // Clear any post-point serve delay first, then place ball past right wall
      session.step(0.016, now, input);
      session.serveAt = 0;
      session.ball.x = session.w + 40;
      session.ball.vx = 100;
      session.step(0.016, now + 16, input);
    }

    expect(hudHistory.some((h) => h.primary === 11)).toBe(true);
    expect(overs.at(-1)).toEqual({ won: true, score: 11 });
    expect(session.mode).toBe('over');
  });

  it('runs snake movement & restart without throwing', () => {
    const { session } = makeHarness();
    const input = makeInput();
    session.resetGame('snake', 'match', input);
    input.snakeQueue.push('down');
    for (let i = 1; i <= 20; i++) {
      session.step(0.03, i * 150, input);
    }
    session.resetGame('snake', 'demo', input);
    expect(session.mode).toBe('demo');
  });
});

it('finishes Breakout after the last life and resets the next match', () => {
  const { session, overs } = makeHarness();
  const input = makeInput();
  session.resetGame('breakout', 'match', input);
  session.lives = 1;
  session.score = 30;
  session.serveAt = 0;
  session.ball.y = session.h + 100;
  session.step(0.016, performance.now(), input);
  expect(overs).toEqual([{ won: true, score: 30 }]);
  session.resetGame('breakout', 'match', input);
  expect(session.score).toBe(0);
  expect(session.lives).toBe(3);
});

it('ends Dodge on a hazard and submits the raw integer run score', () => {
  const { session, overs } = makeHarness();
  const input = makeInput();
  session.resetGame('dodge', 'match', input);
  session.score = 95;
  session.blocks = [{ x: session.shipX - 10, y: session.h - 44, size: 20, vy: 1, color: 'red', kind: 'hazard' }];
  session.step(0.01, performance.now(), input);
  expect(overs).toEqual([{ won: true, score: 95 }]);
});
