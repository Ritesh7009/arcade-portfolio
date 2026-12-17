import type { ArcadeGame } from '../types';

export const WIN_SCORE_PONG = 11;

export const COLORS = {
  ink: '#191511',
  royal: '#2b4bff',
  flame: '#d63224',
  sun: '#ffc531',
  panel: '#fef9ef',
} as const;

export const GAME_META: Record<
  ArcadeGame,
  {
    num: string;
    label: string;
    controls: string;
    goalLabel: string;
    maxScore: number;
    objective: string;
    scoring: string;
  }
> = {
  pong: {
    num: '01',
    label: 'PONG',
    controls: 'MOUSE / LEFT-EDGE TOUCH / ARROWS / W·S',
    goalLabel: `FIRST TO ${WIN_SCORE_PONG}`,
    maxScore: WIN_SCORE_PONG,
    objective: 'Defeat Ritesh (right paddle) in a first-to-11 rally.',
    scoring: 'Beat Ritesh to 11 to unlock the Level 04 leaderboard.',
  },
  snake: {
    num: '02',
    label: 'SNAKE',
    controls: 'ARROWS / WASD / SWIPE OR D-PAD',
    goalLabel: '+10 PER TOKEN',
    maxScore: 500,
    objective: 'Eat yellow tokens without hitting the walls or your tail.',
    scoring: '+10 points per token eaten (up to 500).',
  },
  breakout: {
    num: '03',
    label: 'BREAKOUT',
    controls: 'MOUSE / TOUCH DRAG / ←→ / A·D',
    goalLabel: '3 LIVES',
    maxScore: 500,
    objective: 'Bounce the ball off your paddle to clear all brick waves.',
    scoring: '+10 per brick, +50 wave clear bonus (3 lives, up to 500).',
  },
  dodge: {
    num: '04',
    label: 'DODGE',
    controls: 'MOUSE / TOUCH DRAG / ←→ / A·D',
    goalLabel: 'SURVIVE + ★',
    maxScore: 5000,
    objective: 'Steer left and right to dodge falling red/black blocks.',
    scoring: '+10 points per second survived, +25 per yellow bonus block.',
  },
};

export type Mode = 'demo' | 'match' | 'over';
export type Dir = 'up' | 'down' | 'left' | 'right';

export interface HudState {
  primary: number;
  secondary?: number;
  lives?: number;
}

export interface EngineCallbacks {
  onHud: (hud: HudState) => void;
  onMode: (mode: Mode) => void;
  onOver: (won: boolean, finalScore: number) => void;
  onCycleTag: () => void;
  beep: (freq: number, ms?: number) => void;
}

export interface InputState {
  keys: Set<Dir>;
  pointerX: number | null;
  pointerY: number | null;
  snakeQueue: Dir[];
  lastInputAt: number;
}

interface Brick {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  alive: boolean;
}

interface FallingBlock {
  x: number;
  y: number;
  size: number;
  vy: number;
  kind: 'hazard' | 'star';
  color: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

const OPPOSITE: Record<Dir, Dir> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
};

export class ArcadeSession {
  game: ArcadeGame = 'pong';
  mode: Mode = 'demo';
  w = 0;
  h = 0;

  // Pong state
  ball = { x: 0, y: 0, vx: 0, vy: 0, r: 9 };
  playerY = 0;
  cpuY = 0;
  you = 0;
  cpu = 0;
  serveAt = 0;
  serveDir: 1 | -1 = 1;
  cpuError = 0;

  // Snake state
  snake: Array<{ x: number; y: number }> = [];
  snakeDir: Dir = 'right';
  food = { x: 5, y: 5 };
  snakeTick = 0;
  snakeCols = 20;
  snakeRows = 14;
  snakeCell = 22;

  // Breakout state
  paddleX = 0;
  bricks: Brick[] = [];
  lives = 3;
  score = 0;
  wave = 1;

  // Dodge state
  shipX = 0;
  blocks: FallingBlock[] = [];
  spawnTimer = 0;
  elapsed = 0;
  scoreFrac = 0;

  // Shared tag coordinate & visual FX
  tagPos = { x: 40, y: 40 };
  particles: Particle[] = [];
  trail: Array<{ x: number; y: number }> = [];
  shakeTime = 0;

  constructor(
    private cb: EngineCallbacks,
    private reduceMotion: () => boolean,
  ) {}

  setSize(w: number, h: number): void {
    const firstInit = this.w === 0 && w > 0;
    this.w = w;
    this.h = h;
    if (w <= 0 || h <= 0) return;

    if (firstInit) {
      this.resetGame(this.game, 'demo');
      return;
    }

    this.playerY = Math.min(Math.max(this.playerY, 40), h - 40);
    this.cpuY = Math.min(Math.max(this.cpuY, 40), h - 40);
    this.ball.x = Math.min(Math.max(this.ball.x, 12), w - 12);
    this.ball.y = Math.min(Math.max(this.ball.y, 12), h - 12);
    this.paddleX = Math.min(Math.max(this.paddleX, 50), w - 50);
    this.shipX = Math.min(Math.max(this.shipX, 24), w - 24);
    if (this.game === 'snake') {
      this.computeSnakeGrid();
      if (
        this.snake.some((s) => s.x >= this.snakeCols || s.y >= this.snakeRows) ||
        this.food.x >= this.snakeCols ||
        this.food.y >= this.snakeRows
      ) {
        this.initSnake();
      }
    } else if (this.game === 'breakout') {
      this.initBricks(false);
    }
  }

  resetGame(nextGame: ArcadeGame, nextMode: Mode, input?: InputState): void {
    this.game = nextGame;
    this.mode = nextMode;
    this.score = 0;
    this.you = 0;
    this.cpu = 0;
    this.lives = 3;
    this.wave = 1;
    this.serveAt = 0;
    this.particles = [];
    this.trail = [];
    this.shakeTime = 0;
    if (input) {
      input.keys.clear();
      input.pointerX = null;
      input.pointerY = null;
      input.snakeQueue = [];
      input.lastInputAt = performance.now();
    }

    const { w, h } = this;
    if (w > 0 && h > 0) {
      if (nextGame === 'pong') this.initPong(nextMode === 'match');
      else if (nextGame === 'snake') this.initSnake();
      else if (nextGame === 'breakout') this.initBreakout(nextMode === 'match');
      else if (nextGame === 'dodge') this.initDodge();
    }

    this.cb.onMode(nextMode);
    this.emitHud();
  }

  private emitHud(): void {
    if (this.game === 'pong') {
      this.cb.onHud({ primary: this.you, secondary: this.cpu });
    } else if (this.game === 'breakout') {
      this.cb.onHud({ primary: this.score, lives: this.lives });
    } else {
      this.cb.onHud({ primary: this.score });
    }
  }

  private paddleH(): number {
    return Math.min(124, Math.max(76, this.h * 0.24));
  }

  private baseSpeed(): number {
    return Math.max(300, this.w * 0.4) * (this.reduceMotion() ? 0.55 : 1);
  }

  private initPong(withServeDelay: boolean): void {
    const { w, h } = this;
    this.playerY = h / 2;
    this.cpuY = h / 2;
    this.serveDir = 1;
    if (withServeDelay) {
      this.ball.x = w / 2;
      this.ball.y = h / 2;
      this.ball.vx = 0;
      this.ball.vy = 0;
      this.serveAt = performance.now() + 350;
    } else {
      this.ball.x = w * 0.32;
      this.ball.y = h * 0.42;
      const speed = Math.max(280, w * 0.34) * (this.reduceMotion() ? 0.55 : 1);
      this.ball.vx = speed * 0.82;
      this.ball.vy = speed * 0.38;
    }
    this.tagPos = { x: this.ball.x, y: this.ball.y };
  }

  private servePong(): void {
    const speed = this.baseSpeed() * (this.mode === 'demo' ? 0.8 : 0.92);
    const angle = (Math.random() * 0.5 - 0.25) * Math.PI * 0.5;
    this.ball.x = this.w / 2;
    this.ball.y = this.h / 2;
    this.ball.vx = Math.cos(angle) * speed * this.serveDir;
    this.ball.vy = Math.sin(angle) * speed;
    this.cpuError = (Math.random() * 2 - 1) * (this.paddleH() / 2) * 1.15;
    this.serveAt = 0;
  }

  private computeSnakeGrid(): void {
    this.snakeCell = this.w < 500 ? 18 : 22;
    this.snakeCols = Math.max(12, Math.floor((this.w - 24) / this.snakeCell));
    this.snakeRows = Math.max(10, Math.floor((this.h - 24) / this.snakeCell));
  }

  private initSnake(): void {
    this.computeSnakeGrid();
    const cx = Math.floor(this.snakeCols / 2);
    const cy = Math.floor(this.snakeRows / 2);
    this.snake = [
      { x: cx, y: cy },
      { x: cx - 1, y: cy },
      { x: cx - 2, y: cy },
      { x: cx - 3, y: cy },
    ];
    this.snakeDir = 'right';
    this.snakeTick = 0;
    this.spawnFood();
  }

  private spawnFood(): void {
    const occupied = new Set(this.snake.map((s) => `${s.x},${s.y}`));
    const free: Array<{ x: number; y: number }> = [];
    for (let y = 0; y < this.snakeRows; y++) {
      for (let x = 0; x < this.snakeCols; x++) {
        if (!occupied.has(`${x},${y}`)) free.push({ x, y });
      }
    }
    if (free.length === 0) {
      this.finishMatch(true, this.score);
      return;
    }
    this.food = free[Math.floor(Math.random() * free.length)];
    const ox = (this.w - this.snakeCols * this.snakeCell) / 2;
    const oy = (this.h - this.snakeRows * this.snakeCell) / 2;
    this.tagPos = {
      x: ox + this.food.x * this.snakeCell,
      y: oy + this.food.y * this.snakeCell,
    };
  }

  private initBreakout(withServeDelay: boolean): void {
    const { w } = this;
    this.paddleX = w / 2;
    this.initBricks(true);
    this.serveBreakout(withServeDelay);
  }

  private initBricks(resetAll: boolean): void {
    const { w } = this;
    const cols = Math.max(6, Math.min(10, Math.floor((w - 60) / 86)));
    const rows = 4;
    const gap = 8;
    const padX = 28;
    const bw = (w - padX * 2 - gap * (cols - 1)) / cols;
    const bh = 18;
    const palette = [COLORS.flame, COLORS.royal, COLORS.sun, COLORS.ink];
    const prev = this.bricks;
    const oldCols = prev.length > 0 ? Math.max(1, Math.round(prev.length / rows)) : 0;
    this.bricks = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let alive = true;
        if (!resetAll && oldCols > 0) {
          const oldC = Math.min(oldCols - 1, Math.floor((c * oldCols) / cols));
          alive = prev[r * oldCols + oldC]?.alive ?? true;
        }
        this.bricks.push({
          x: padX + c * (bw + gap),
          y: 22 + r * (bh + gap),
          w: bw,
          h: bh,
          color: palette[r % palette.length],
          alive,
        });
      }
    }
  }

  private serveBreakout(withDelay: boolean): void {
    const { w, h } = this;
    this.ball.x = this.paddleX;
    this.ball.y = h - 46;
    if (withDelay) {
      this.ball.vx = 0;
      this.ball.vy = 0;
      this.serveAt = performance.now() + 450;
    } else {
      const speed = Math.max(300, w * 0.34) * (1 + (this.wave - 1) * 0.08) * (this.reduceMotion() ? 0.6 : 1);
      const angle = -Math.PI / 2 + (Math.random() * 0.7 - 0.35);
      this.ball.vx = Math.cos(angle) * speed;
      this.ball.vy = Math.sin(angle) * speed;
      this.serveAt = 0;
    }
    this.tagPos = { x: this.ball.x, y: this.ball.y };
  }

  private initDodge(): void {
    this.shipX = this.w / 2;
    this.blocks = [];
    this.spawnTimer = 0.2;
    this.elapsed = 0;
    this.scoreFrac = 0;
    this.tagPos = { x: this.shipX, y: this.h - 60 };
  }

  private finishMatch(won: boolean, finalScore: number): void {
    this.mode = 'over';
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.cb.onMode('over');
    this.cb.onOver(won, finalScore);
  }

  step(dt: number, now: number, input: InputState): void {
    const { w, h } = this;
    if (w <= 0 || h <= 0) return;

    // Return idle 0-point matches back to demo after 15s of inactivity.
    if (
      this.mode === 'match' &&
      this.you === 0 &&
      this.cpu === 0 &&
      this.score === 0 &&
      input.keys.size === 0 &&
      now - input.lastInputAt > 15000
    ) {
      this.resetGame(this.game, 'demo', input);
      return;
    }

    if (this.mode === 'over') {
      this.stepFx(dt);
      return;
    }

    this.stepFx(dt);
    if (this.game === 'pong') this.stepPong(dt, now, input);
    else if (this.game === 'snake') this.stepSnake(dt, input);
    else if (this.game === 'breakout') this.stepBreakout(dt, now, input);
    else this.stepDodge(dt, input);
  }

  private spawnBurst(x: number, y: number, color: string, count = 8): void {
    if (this.reduceMotion()) return;
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 70 + Math.random() * 160;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 4 + Math.floor(Math.random() * 4),
        life: 0.35 + Math.random() * 0.18,
        maxLife: 0.5,
        color,
      });
    }
    if (this.particles.length > 80) {
      this.particles.splice(0, this.particles.length - 80);
    }
  }

  private stepFx(dt: number): void {
    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
    }
    if (!this.reduceMotion() && (this.game === 'pong' || this.game === 'breakout') && this.serveAt === 0 && this.mode !== 'over') {
      this.trail.push({ x: this.ball.x, y: this.ball.y });
      if (this.trail.length > 6) this.trail.shift();
    } else if (this.trail.length > 0) {
      this.trail.length = 0;
    }
  }

  private stepPong(dt: number, now: number, input: InputState): void {
    const { w, h } = this;
    const ph = this.paddleH();
    const half = ph / 2;
    const ball = this.ball;

    if (this.serveAt > 0 && now >= this.serveAt) this.servePong();

    const demoSpeed = h * 1.5;
    if (this.mode === 'demo') {
      const wobble = Math.sin(now / 700) * 14;
      this.playerY += Math.max(-demoSpeed * dt, Math.min(demoSpeed * dt, ball.y + wobble - this.playerY));
      this.cpuY += Math.max(-demoSpeed * dt, Math.min(demoSpeed * dt, ball.y - wobble - this.cpuY));
    } else {
      const keySpeed = h * 1.15;
      if (input.keys.has('up')) {
        this.playerY -= keySpeed * dt;
        input.pointerY = null;
      }
      if (input.keys.has('down')) {
        this.playerY += keySpeed * dt;
        input.pointerY = null;
      }
      if (input.pointerY !== null) {
        this.playerY += (input.pointerY - this.playerY) * Math.min(1, dt * 18);
      }
      const tracking = ball.vx > 0 && ball.x > w * 0.62;
      const cpuSpeed =
        h * (0.46 + Math.min(0.14, (this.you + this.cpu) * 0.007)) * (tracking ? 1 : 0.35);
      const cpuTarget = tracking ? ball.y + this.cpuError : h / 2;
      this.cpuY += Math.max(-cpuSpeed * dt, Math.min(cpuSpeed * dt, cpuTarget - this.cpuY));
    }
    this.playerY = Math.min(Math.max(this.playerY, half), h - half);
    this.cpuY = Math.min(Math.max(this.cpuY, half), h - half);

    if (this.serveAt === 0) {
      const prevX = ball.x;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;

      if (ball.y < ball.r) {
        ball.y = ball.r;
        ball.vy = Math.abs(ball.vy);
        this.cb.beep(220, 45);
      } else if (ball.y > h - ball.r) {
        ball.y = h - ball.r;
        ball.vy = -Math.abs(ball.vy);
        this.cb.beep(220, 45);
      }

      const leftPlane = 22;
      const rightPlane = w - 22;
      const hit = (paddleY: number, dir: 1 | -1) => {
        const offset = Math.max(-1, Math.min(1, (ball.y - paddleY) / half));
        const speed = Math.min(Math.hypot(ball.vx, ball.vy) * 1.045, this.baseSpeed() * 1.85);
        const angle = offset * 1.05;
        ball.vx = Math.cos(angle) * speed * dir;
        ball.vy = Math.sin(angle) * speed;
        this.cb.onCycleTag();
        this.cb.beep(dir === 1 ? 440 : 392, 55);
      };

      if (ball.vx < 0 && prevX - ball.r >= 10 && ball.x - ball.r <= leftPlane) {
        if (Math.abs(ball.y - this.playerY) <= half + ball.r) {
          ball.x = leftPlane + ball.r;
          hit(this.playerY, 1);
          this.spawnBurst(ball.x, ball.y, COLORS.ink, 7);
          this.cpuError = (Math.random() * 2 - 1) * half * 1.25;
        } else if (this.mode === 'demo') {
          ball.x = leftPlane + ball.r;
          hit(this.playerY, 1);
        }
      }
      if (ball.vx > 0 && prevX + ball.r <= w - 10 && ball.x + ball.r >= rightPlane) {
        if (Math.abs(ball.y - this.cpuY) <= half + ball.r) {
          ball.x = rightPlane - ball.r;
          hit(this.cpuY, -1);
          this.spawnBurst(ball.x, ball.y, COLORS.flame, 7);
        } else if (this.mode === 'demo') {
          ball.x = rightPlane - ball.r;
          hit(this.cpuY, -1);
        }
      }

      if (this.mode === 'match') {
        if (ball.x < -ball.r * 2) this.goalPong('cpu', now);
        else if (ball.x > w + ball.r * 2) this.goalPong('you', now);
      }
    }
    this.tagPos = { x: ball.x, y: ball.y };
  }

  private goalPong(scorer: 'you' | 'cpu', now: number): void {
    if (scorer === 'you') this.you += 1;
    else this.cpu += 1;
    this.emitHud();
    if (!this.reduceMotion()) this.shakeTime = 0.16;
    this.spawnBurst(scorer === 'you' ? this.w - 18 : 18, this.ball.y, scorer === 'you' ? COLORS.sun : COLORS.flame, 12);
    this.cb.beep(scorer === 'you' ? 880 : 180, 140);
    if (this.you >= WIN_SCORE_PONG || this.cpu >= WIN_SCORE_PONG) {
      this.finishMatch(this.you > this.cpu, this.you);
      return;
    }
    this.serveDir = scorer === 'you' ? 1 : -1;
    this.serveAt = now + 650;
    this.ball.x = this.w / 2;
    this.ball.y = this.h / 2;
    this.ball.vx = 0;
    this.ball.vy = 0;
  }

  private stepSnake(dt: number, input: InputState): void {
    const stepTime =
      (this.reduceMotion() ? 0.17 : 0.115) * Math.max(0.62, 1 - this.score / 800);
    this.snakeTick += dt;
    if (this.snakeTick < stepTime) return;
    this.snakeTick -= stepTime;

    if (this.mode === 'demo') {
      this.snakeDir = this.pickDemoSnakeDir();
    } else {
      while (input.snakeQueue.length > 0) {
        const next = input.snakeQueue.shift()!;
        if (next !== OPPOSITE[this.snakeDir]) {
          this.snakeDir = next;
          break;
        }
      }
    }

    const head = this.snake[0];
    const delta =
      this.snakeDir === 'up'
        ? { x: 0, y: -1 }
        : this.snakeDir === 'down'
          ? { x: 0, y: 1 }
          : this.snakeDir === 'left'
            ? { x: -1, y: 0 }
            : { x: 1, y: 0 };
    const next = { x: head.x + delta.x, y: head.y + delta.y };

    const willEat = next.x === this.food.x && next.y === this.food.y;
    const bodyToCheck = willEat ? this.snake : this.snake.slice(0, -1);
    const outOfBounds =
      next.x < 0 || next.y < 0 || next.x >= this.snakeCols || next.y >= this.snakeRows;
    const hitSelf = bodyToCheck.some((s) => s.x === next.x && s.y === next.y);

    if (outOfBounds || hitSelf) {
      if (this.mode === 'demo') {
        this.initSnake();
      } else {
        if (!this.reduceMotion()) this.shakeTime = 0.18;
        const ox = (this.w - this.snakeCols * this.snakeCell) / 2;
        const oy = (this.h - this.snakeRows * this.snakeCell) / 2;
        this.spawnBurst(ox + head.x * this.snakeCell, oy + head.y * this.snakeCell, COLORS.flame, 12);
        this.cb.beep(160, 180);
        this.finishMatch(this.score > 0, this.score);
      }
      return;
    }

    this.snake.unshift(next);
    if (willEat) {
      const ox = (this.w - this.snakeCols * this.snakeCell) / 2;
      const oy = (this.h - this.snakeRows * this.snakeCell) / 2;
      this.spawnBurst(
        ox + (this.food.x + 0.5) * this.snakeCell,
        oy + (this.food.y + 0.5) * this.snakeCell,
        COLORS.sun,
        8,
      );
      if (this.mode === 'match') {
        this.score = Math.min(GAME_META.snake.maxScore, this.score + 10);
        this.emitHud();
      }
      this.cb.beep(520, 60);
      this.cb.onCycleTag();
      if (this.mode === 'match' && this.score >= GAME_META.snake.maxScore) {
        this.finishMatch(true, this.score);
        return;
      }
      this.spawnFood();
    } else {
      this.snake.pop();
    }
  }

  private pickDemoSnakeDir(): Dir {
    const head = this.snake[0];
    const dirs: Dir[] = ['up', 'down', 'left', 'right'];
    const occupied = new Set(this.snake.slice(0, -1).map((s) => `${s.x},${s.y}`));
    const safe = dirs.filter((d) => {
      if (d === OPPOSITE[this.snakeDir]) return false;
      const nx = head.x + (d === 'left' ? -1 : d === 'right' ? 1 : 0);
      const ny = head.y + (d === 'up' ? -1 : d === 'down' ? 1 : 0);
      return nx >= 0 && ny >= 0 && nx < this.snakeCols && ny < this.snakeRows && !occupied.has(`${nx},${ny}`);
    });
    if (safe.length === 0) return this.snakeDir;
    safe.sort((a, b) => {
      const da =
        Math.abs(head.x + (a === 'left' ? -1 : a === 'right' ? 1 : 0) - this.food.x) +
        Math.abs(head.y + (a === 'up' ? -1 : a === 'down' ? 1 : 0) - this.food.y);
      const db =
        Math.abs(head.x + (b === 'left' ? -1 : b === 'right' ? 1 : 0) - this.food.x) +
        Math.abs(head.y + (b === 'up' ? -1 : b === 'down' ? 1 : 0) - this.food.y);
      return da - db;
    });
    return safe[0];
  }

  private stepBreakout(dt: number, now: number, input: InputState): void {
    const { w, h } = this;
    const pw = Math.min(130, Math.max(84, w * 0.15));
    const halfW = pw / 2;
    const paddleY = h - 28;
    const ball = this.ball;

    if (this.serveAt > 0 && now >= this.serveAt) this.serveBreakout(false);

    if (this.mode === 'demo') {
      const target = ball.x + Math.sin(now / 500) * 16;
      const speed = w * 1.1;
      this.paddleX += Math.max(-speed * dt, Math.min(speed * dt, target - this.paddleX));
    } else {
      const keySpeed = w * 0.85;
      if (input.keys.has('left')) {
        this.paddleX -= keySpeed * dt;
        input.pointerX = null;
      }
      if (input.keys.has('right')) {
        this.paddleX += keySpeed * dt;
        input.pointerX = null;
      }
      if (input.pointerX !== null) {
        this.paddleX += (input.pointerX - this.paddleX) * Math.min(1, dt * 20);
      }
    }
    this.paddleX = Math.min(Math.max(this.paddleX, halfW + 8), w - halfW - 8);

    if (this.serveAt > 0) {
      ball.x = this.paddleX;
      ball.y = paddleY - 12;
      this.tagPos = { x: ball.x, y: ball.y };
      return;
    }

    const prevY = ball.y;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    if (ball.x < ball.r + 4) {
      ball.x = ball.r + 4;
      ball.vx = Math.abs(ball.vx);
      this.cb.beep(240, 40);
    } else if (ball.x > w - ball.r - 4) {
      ball.x = w - ball.r - 4;
      ball.vx = -Math.abs(ball.vx);
      this.cb.beep(240, 40);
    }
    if (ball.y < ball.r + 4) {
      ball.y = ball.r + 4;
      ball.vy = Math.abs(ball.vy);
      this.cb.beep(240, 40);
    }

    // Paddle bounce
    if (
      ball.vy > 0 &&
      prevY + ball.r <= paddleY + 6 &&
      ball.y + ball.r >= paddleY &&
      Math.abs(ball.x - this.paddleX) <= halfW + ball.r
    ) {
      const offset = Math.max(-1, Math.min(1, (ball.x - this.paddleX) / halfW));
      const speed = Math.min(Math.hypot(ball.vx, ball.vy) * 1.02, this.baseSpeed() * 1.65);
      const angle = -Math.PI / 2 + offset * 1.05;
      ball.vx = Math.cos(angle) * speed;
      ball.vy = Math.sin(angle) * speed;
      ball.y = paddleY - ball.r;
      this.cb.beep(440, 50);
    }

    // Brick collision
    for (const b of this.bricks) {
      if (!b.alive) continue;
      const cx = Math.max(b.x, Math.min(ball.x, b.x + b.w));
      const cy = Math.max(b.y, Math.min(ball.y, b.y + b.h));
      const dx = ball.x - cx;
      const dy = ball.y - cy;
      if (dx * dx + dy * dy <= ball.r * ball.r) {
        b.alive = false;
        if (Math.abs(dx) > Math.abs(dy)) ball.vx = -ball.vx;
        else ball.vy = -ball.vy;
        this.spawnBurst(b.x + b.w / 2, b.y + b.h / 2, b.color, 8);
        this.cb.beep(580, 45);
        this.cb.onCycleTag();
        if (this.mode === 'match') {
          this.score = Math.min(GAME_META.breakout.maxScore, this.score + 10);
          this.emitHud();
        }
        break;
      }
    }

    if (this.bricks.every((b) => !b.alive)) {
      if (this.mode === 'match') {
        this.score = Math.min(GAME_META.breakout.maxScore, this.score + 50);
        this.emitHud();
        if (this.score >= GAME_META.breakout.maxScore) {
          this.finishMatch(true, this.score);
          return;
        }
      }
      this.wave += 1;
      this.initBricks(true);
      this.serveBreakout(this.mode === 'match');
      this.cb.beep(760, 120);
      return;
    }

    if (ball.y > h + ball.r * 2) {
      if (this.mode === 'demo') {
        this.serveBreakout(false);
      } else {
        this.lives -= 1;
        this.emitHud();
        this.cb.beep(180, 140);
        if (this.lives <= 0) {
          this.finishMatch(this.score > 0, this.score);
        } else {
          this.serveBreakout(true);
        }
      }
    }

    this.tagPos = { x: ball.x, y: ball.y };
  }

  private stepDodge(dt: number, input: InputState): void {
    const { w, h } = this;
    const shipY = h - 34;
    const shipHalf = 16;

    if (this.mode === 'demo') {
      const target = this.pickDemoDodgeX(shipY);
      const speed = w * 0.9;
      this.shipX += Math.max(-speed * dt, Math.min(speed * dt, target - this.shipX));
    } else {
      const keySpeed = w * 0.85;
      if (input.keys.has('left')) {
        this.shipX -= keySpeed * dt;
        input.pointerX = null;
      }
      if (input.keys.has('right')) {
        this.shipX += keySpeed * dt;
        input.pointerX = null;
      }
      if (input.pointerX !== null) {
        this.shipX += (input.pointerX - this.shipX) * Math.min(1, dt * 20);
      }
    }
    this.shipX = Math.min(Math.max(this.shipX, 24), w - 24);

    this.elapsed += dt;
    if (this.mode === 'match') {
      this.scoreFrac += dt * 10;
      if (this.scoreFrac >= 1) {
        const pts = Math.floor(this.scoreFrac);
        this.scoreFrac -= pts;
        this.score = Math.min(GAME_META.dodge.maxScore, this.score + pts);
        this.emitHud();
        if (this.score >= GAME_META.dodge.maxScore) {
          this.finishMatch(true, this.score);
          return;
        }
      }
    }

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      const difficulty = Math.min(1, this.elapsed / 35);
      const isStar = Math.random() < 0.16;
      const size = isStar ? 22 : 24 + Math.random() * 14;
      const baseVy = (h * (0.48 + difficulty * 0.45)) * (this.reduceMotion() ? 0.6 : 1);
      this.blocks.push({
        x: 20 + Math.random() * Math.max(40, w - 40 - size),
        y: -size - 6,
        size,
        vy: baseVy * (0.88 + Math.random() * 0.3),
        kind: isStar ? 'star' : 'hazard',
        color: isStar ? COLORS.sun : Math.random() < 0.65 ? COLORS.flame : COLORS.ink,
      });
      this.spawnTimer = (0.52 - difficulty * 0.26) * (0.8 + Math.random() * 0.4);
    }

    for (let i = this.blocks.length - 1; i >= 0; i--) {
      const b = this.blocks[i];
      b.y += b.vy * dt;
      if (b.y > h + 40) {
        this.blocks.splice(i, 1);
        continue;
      }
      const hitX = this.shipX + shipHalf > b.x + 3 && this.shipX - shipHalf < b.x + b.size - 3;
      const hitY = shipY + 11 > b.y + 3 && shipY - 11 < b.y + b.size - 3;
      if (hitX && hitY) {
        if (b.kind === 'star') {
          this.blocks.splice(i, 1);
          this.spawnBurst(b.x + b.size / 2, b.y + b.size / 2, COLORS.sun, 10);
          this.cb.beep(660, 60);
          this.cb.onCycleTag();
          if (this.mode === 'match') {
            this.score = Math.min(GAME_META.dodge.maxScore, this.score + 25);
            this.emitHud();
          }
        } else if (this.mode === 'demo') {
          this.blocks.splice(i, 1);
        } else {
          if (!this.reduceMotion()) this.shakeTime = 0.2;
          this.spawnBurst(this.shipX, shipY, COLORS.flame, 14);
          this.cb.beep(150, 200);
          this.finishMatch(this.score > 0, this.score);
          return;
        }
      }
    }

    this.tagPos = { x: this.shipX + 12, y: shipY - 46 };
  }

  private pickDemoDodgeX(shipY: number): number {
    const hazards = this.blocks.filter((b) => b.kind === 'hazard' && b.y < shipY + 10);
    let bestX = this.shipX;
    let bestScore = -Infinity;
    for (let cand = 40; cand <= this.w - 40; cand += 32) {
      let minClear = 9999;
      for (const b of hazards) {
        const cx = b.x + b.size / 2;
        const dist = Math.hypot(cand - cx, (shipY - (b.y + b.size / 2)) * 0.65);
        if (dist < minClear) minClear = dist;
      }
      const centerBias = -Math.abs(cand - this.w / 2) * 0.08;
      const s = minClear + centerBias;
      if (s > bestScore) {
        bestScore = s;
        bestX = cand;
      }
    }
    return bestX;
  }

  draw(ctx: CanvasRenderingContext2D): void {
    const { w, h } = this;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    if (this.shakeTime > 0 && !this.reduceMotion()) {
      const mag = Math.min(4, this.shakeTime * 22);
      ctx.translate((Math.random() * 2 - 1) * mag, (Math.random() * 2 - 1) * mag);
    }

    if (this.game === 'pong') {
      const ph = this.paddleH();
      const half = ph / 2;
      ctx.fillStyle = COLORS.ink;
      ctx.fillRect(10, this.playerY - half, 12, ph);
      ctx.fillStyle = COLORS.flame;
      ctx.fillRect(w - 22, this.cpuY - half, 12, ph);
      this.drawBall(ctx);
      this.drawParticles(ctx);
      ctx.restore();
      return;
    }

    if (this.game === 'snake') {
      const ox = (w - this.snakeCols * this.snakeCell) / 2;
      const oy = (h - this.snakeRows * this.snakeCell) / 2;
      const c = this.snakeCell;
      ctx.strokeStyle = 'rgba(25,21,17,0.12)';
      ctx.lineWidth = 1;
      ctx.strokeRect(ox, oy, this.snakeCols * c, this.snakeRows * c);

      // Food token
      const fx = ox + this.food.x * c + 2;
      const fy = oy + this.food.y * c + 2;
      ctx.fillStyle = COLORS.sun;
      ctx.fillRect(fx, fy, c - 4, c - 4);
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 2;
      ctx.strokeRect(fx, fy, c - 4, c - 4);

      // Snake segments
      for (let i = this.snake.length - 1; i >= 0; i--) {
        const s = this.snake[i];
        const sx = ox + s.x * c + 2;
        const sy = oy + s.y * c + 2;
        ctx.fillStyle = i === 0 ? COLORS.royal : COLORS.ink;
        ctx.fillRect(sx, sy, c - 4, c - 4);
      }
      this.drawParticles(ctx);
      ctx.restore();
      return;
    }

    if (this.game === 'breakout') {
      for (const b of this.bricks) {
        if (!b.alive) continue;
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeStyle = COLORS.ink;
        ctx.lineWidth = 2;
        ctx.strokeRect(b.x, b.y, b.w, b.h);
      }
      const pw = Math.min(130, Math.max(84, w * 0.15));
      const py = h - 28;
      ctx.fillStyle = COLORS.ink;
      ctx.fillRect(this.paddleX - pw / 2, py, pw, 12);
      this.drawBall(ctx);
      this.drawParticles(ctx);
      ctx.restore();
      return;
    }

    // Dodge
    for (const b of this.blocks) {
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x, b.y, b.size, b.size);
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 2;
      ctx.strokeRect(b.x, b.y, b.size, b.size);
    }
    const sy = h - 34;
    ctx.beginPath();
    ctx.moveTo(this.shipX, sy - 14);
    ctx.lineTo(this.shipX + 16, sy + 12);
    ctx.lineTo(this.shipX - 16, sy + 12);
    ctx.closePath();
    ctx.fillStyle = COLORS.royal;
    ctx.fill();
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 2;
    ctx.stroke();
    this.drawParticles(ctx);
    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  private drawBall(ctx: CanvasRenderingContext2D): void {
    for (let i = 0; i < this.trail.length; i++) {
      const t = this.trail[i];
      const ratio = (i + 1) / (this.trail.length + 1);
      ctx.beginPath();
      ctx.arc(t.x, t.y, this.ball.r * (0.45 + ratio * 0.35), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(43, 75, 255, ${(ratio * 0.22).toFixed(2)})`;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(this.ball.x + 3, this.ball.y + 3, this.ball.r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(25,21,17,0.25)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(this.ball.x, this.ball.y, this.ball.r, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.royal;
    ctx.fill();
  }
}
