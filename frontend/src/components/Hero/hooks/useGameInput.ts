import { useEffect, useRef, type RefObject } from 'react';
import type { ArcadeSession, Dir, InputState } from '../../../games/arcade';

const KEY_MAP: Record<string, Dir> = {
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

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

interface UseGameInputOptions {
  courtRef: RefObject<HTMLDivElement | null>;
  sessionRef: RefObject<ArcadeSession | null>;
  inputRef: RefObject<InputState>;
  pausedRef: RefObject<boolean>;
  modalOpen: boolean;
  onRegisterInput: () => void;
  onTogglePause: () => void;
}

/**
 * Handles keyboard, mouse/stylus pointer, and mobile touch/swipe input
 * without intercepting typing inside forms or blocking normal page scroll.
 */
export function useGameInput({
  courtRef,
  sessionRef,
  inputRef,
  pausedRef,
  modalOpen,
  onRegisterInput,
  onTogglePause,
}: UseGameInputOptions) {
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const isCourtVisible = () => {
      const el = courtRef.current;
      if (!el) return false;
      const rect = el.getBoundingClientRect();
      return rect.bottom > 60 && rect.top < window.innerHeight - 60;
    };

    const down = (e: KeyboardEvent) => {
      const session = sessionRef.current;
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('[aria-modal="true"]')) return;
      if (!session || modalOpen || isTypingTarget(e.target) || !isCourtVisible()) return;
      if ((e.key === 'p' || e.key === 'P') && session.mode === 'match') {
        if (!e.repeat) onTogglePause();
        return;
      }
      const dir = KEY_MAP[e.key];
      if (!dir || pausedRef.current || session.mode === 'over') return;

      if (e.key.startsWith('Arrow')) {
        const focused = document.activeElement === courtRef.current;
        if (!focused && session.mode !== 'match') return;
        e.preventDefault();
      }

      const relevant =
        session.game === 'snake'
          ? true
          : session.game === 'pong'
            ? dir === 'up' || dir === 'down'
            : dir === 'left' || dir === 'right';
      if (!relevant) return;

      onRegisterInput();
      inputRef.current.keys.add(dir);
      if (session.game === 'snake' && inputRef.current.snakeQueue.length < 3) {
        inputRef.current.snakeQueue.push(dir);
      }
    };

    const up = (e: KeyboardEvent) => {
      const dir = KEY_MAP[e.key];
      if (dir) inputRef.current.keys.delete(dir);
    };

    const clearKeys = () => {
      inputRef.current.keys.clear();
    };

    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clearKeys);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clearKeys);
    };
  }, [courtRef, inputRef, modalOpen, onRegisterInput, onTogglePause, pausedRef, sessionRef]);

  const toCourtCoords = (clientX: number, clientY: number) => {
    const rect = courtRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const session = sessionRef.current;
    if (!session || pausedRef.current || session.mode === 'over' || session.game === 'snake') return;
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    if (session.mode === 'demo' && (e.type !== 'pointerdown' || e.button !== 0)) return;
    onRegisterInput();
    const { x, y } = toCourtCoords(e.clientX, e.clientY);
    inputRef.current.pointerX = x;
    inputRef.current.pointerY = y;
  };

  const onPongTouchStrip = (e: React.TouchEvent) => {
    const session = sessionRef.current;
    if (!session || pausedRef.current || session.mode !== 'match' || session.game !== 'pong') return;
    const touch = e.touches[0];
    if (!touch) return;
    onRegisterInput();
    inputRef.current.pointerY = toCourtCoords(touch.clientX, touch.clientY).y;
  };

  const onCourtTouchStart = (e: React.TouchEvent) => {
    const session = sessionRef.current;
    const touch = e.touches[0];
    if (!session || !touch || pausedRef.current || session.mode !== 'match') return;
    if (session.game === 'snake') {
      swipeStartRef.current = { x: touch.clientX, y: touch.clientY };
    } else if (session.game === 'breakout' || session.game === 'dodge') {
      onRegisterInput();
      inputRef.current.pointerX = toCourtCoords(touch.clientX, touch.clientY).x;
    }
  };

  const onCourtTouchMove = (e: React.TouchEvent) => {
    const session = sessionRef.current;
    const touch = e.touches[0];
    if (!session || !touch || pausedRef.current || session.mode !== 'match') return;
    if (session.game === 'breakout' || session.game === 'dodge') {
      onRegisterInput();
      inputRef.current.pointerX = toCourtCoords(touch.clientX, touch.clientY).x;
    }
  };

  const onCourtTouchEnd = (e: React.TouchEvent) => {
    const session = sessionRef.current;
    const start = swipeStartRef.current;
    const touch = e.changedTouches[0];
    swipeStartRef.current = null;
    if (!session || !start || !touch || pausedRef.current || session.game !== 'snake' || session.mode === 'over') {
      return;
    }
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.hypot(dx, dy) < 22) return;
    const dir: Dir =
      Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    onRegisterInput();
    if (inputRef.current.snakeQueue.length < 3) {
      inputRef.current.snakeQueue.push(dir);
    }
  };

  const pushSnakeDir = (dir: Dir) => {
    const session = sessionRef.current;
    if (!session || pausedRef.current || session.game !== 'snake' || session.mode === 'over') return;
    onRegisterInput();
    if (inputRef.current.snakeQueue.length < 3) {
      inputRef.current.snakeQueue.push(dir);
    }
  };

  return {
    onPointerMove,
    onPongTouchStrip,
    onCourtTouchStart,
    onCourtTouchMove,
    onCourtTouchEnd,
    pushSnakeDir,
  };
}

