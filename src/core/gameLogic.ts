/**
 * منطق خالص بازی خروجی HTML.
 * این توابع بدون وابستگی به DOM هستند و با toString در اسکریپت HTML خروجی جاسازی می‌شوند.
 */

export interface GameSolid {
  x: number;
  y: number;
  w: number;
  h: number;
  color?: string;
}

export interface GameInputState {
  left: boolean;
  right: boolean;
  run: boolean;
  jumpPressed: boolean;
}

export interface GameTuning {
  gravity: number;
  jumpVelocity: number;
  maxFallSpeed: number;
  walkSpeed: number;
  runSpeed: number;
  coyoteFrames: number;
  jumpBufferFrames: number;
  invulnFrames: number;
  hurtBounce: number;
  stompBounce: number;
  coinScore: number;
  stompScore: number;
  fallY: number;
}

export interface GamePlayerBody {
  x: number;
  y: number;
  w: number;
  h: number;
  dx: number;
  dy: number;
  ground: boolean;
}

export interface GamePlayer extends GamePlayerBody {
  dir: number;
  clipTime: number;
  activeClip: string;
  scale: number;
  coyote: number;
  jumpBuffer: number;
  invuln: number;
}

export interface GameCoinTemplate {
  x: number;
  y: number;
  r: number;
}

export interface GameCoin extends GameCoinTemplate {
  collected: boolean;
}

export interface GameEnemyTemplate {
  x: number;
  y: number;
  w: number;
  h: number;
  dx: number;
  minX: number;
  maxX: number;
  alive: boolean;
}

export type GameSfx = 'jump' | 'coin' | 'hurt' | 'stomp' | 'win' | 'over';

export interface GameState {
  status: 'playing' | 'won' | 'over';
  score: number;
  lives: number;
  time: number;
  player: GamePlayer;
  spawn: { x: number; y: number };
  coins: GameCoin[];
  enemies: GameEnemyTemplate[];
  /** افکت‌های صوتی که در این فریم باید پخش شوند (توسط HTML خروجی مصرف می‌شود). */
  sfx: GameSfx[];
}

export interface GameLevelObjectInput {
  kind: 'enemy' | 'coin' | 'spawn';
  x: number;
  y: number;
}

/**
 * از آبجکت‌های سطح (دشمن/سکه/نقطهٔ شروع) که در ادیتور صحنه گذاشته شده‌اند
 * موجودیت‌های بازی را می‌سازد. x,y دشمن پایین-وسط (روی زمین) و سکه مرکز آن است.
 */
export function buildLevelEntities(
  objects: GameLevelObjectInput[],
  solids: GameSolid[]
): { coins: GameCoinTemplate[]; enemies: GameEnemyTemplate[]; spawn?: { x: number; y: number } } {
  const coins: GameCoinTemplate[] = [];
  const enemies: GameEnemyTemplate[] = [];
  let spawn: { x: number; y: number } | undefined;

  for (const obj of objects) {
    if (obj.kind === 'spawn') {
      // نقطهٔ شروع = بالا-چپ جعبهٔ بازیکن (32×48) که پایین آن روی y قرار می‌گیرد
      spawn = { x: obj.x - 16, y: obj.y - 48 };
    } else if (obj.kind === 'coin') {
      coins.push({ x: obj.x, y: obj.y, r: 9 });
    } else if (obj.kind === 'enemy') {
      const w = 28;
      const h = 28;
      const x = obj.x - w / 2;
      const y = obj.y - h;
      // سکوی زیر دشمن را پیدا کن (کاشی‌های هم‌ردیف مجاور را یکی کن)
      const below = solids.filter((s) => x + w > s.x && x < s.x + s.w && s.y >= obj.y - 4 && s.y <= obj.y + 96);
      let minX = x - 48;
      let maxX = x + 48;
      if (below.length > 0) {
        const topY = Math.min(...below.map((s) => s.y));
        const row = solids
          .filter((s) => Math.abs(s.y - topY) < 2)
          .sort((a, b) => a.x - b.x);
        const startIdx = row.findIndex((s) => x + w > s.x && x < s.x + s.w);
        if (startIdx >= 0) {
          let runStart = row[startIdx].x;
          let runEnd = row[startIdx].x + row[startIdx].w;
          for (let i = startIdx - 1; i >= 0 && row[i].x + row[i].w >= runStart - 1; i--) {
            runStart = Math.min(runStart, row[i].x);
          }
          for (let i = startIdx + 1; i < row.length && row[i].x <= runEnd + 1; i++) {
            runEnd = Math.max(runEnd, row[i].x + row[i].w);
          }
          minX = runStart;
          maxX = Math.max(runStart, runEnd - w);
        }
      }
      enemies.push({
        x: Math.min(Math.max(x, minX), maxX),
        y,
        w,
        h,
        dx: 1.1,
        minX,
        maxX,
        alive: true,
      });
    }
  }

  return { coins, enemies, spawn };
}

export const DEFAULT_GAME_TUNING: GameTuning = {
  gravity: 0.7,
  jumpVelocity: -14,
  maxFallSpeed: 16,
  walkSpeed: 4,
  runSpeed: 6.5,
  coyoteFrames: 6,
  jumpBufferFrames: 6,
  invulnFrames: 60,
  hurtBounce: -6,
  stompBounce: -9,
  coinScore: 10,
  stompScore: 25,
  fallY: 1200,
};

export function overlaps(
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number }
): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** جابه‌جایی body با برخورد AABB جدا روی محور x و y. */
export function moveBody(
  body: GamePlayerBody,
  solids: { x: number; y: number; w: number; h: number }[]
): void {
  body.x += body.dx;
  for (const s of solids) {
    if (overlaps(body, s)) {
      if (body.dx > 0) body.x = s.x - body.w;
      else if (body.dx < 0) body.x = s.x + s.w;
      body.dx = 0;
    }
  }
  body.y += body.dy;
  body.ground = false;
  for (const s of solids) {
    if (overlaps(body, s)) {
      if (body.dy > 0) {
        body.y = s.y - body.h;
        body.dy = 0;
        body.ground = true;
      } else if (body.dy < 0) {
        body.y = s.y + s.h;
        body.dy = 0;
      }
    }
  }
}

export function createGameState(
  spawn: { x: number; y: number },
  coins: GameCoinTemplate[],
  enemies: GameEnemyTemplate[]
): GameState {
  return {
    status: 'playing',
    score: 0,
    lives: 3,
    time: 0,
    player: {
      x: spawn.x,
      y: spawn.y,
      w: 32,
      h: 48,
      dx: 0,
      dy: 0,
      ground: false,
      dir: 1,
      clipTime: 0,
      activeClip: 'idle',
      scale: 1,
      coyote: 0,
      jumpBuffer: 0,
      invuln: 0,
    },
    spawn: { x: spawn.x, y: spawn.y },
    coins: coins.map((c) => ({ ...c, collected: false })),
    enemies: enemies.map((e) => ({ ...e })),
    sfx: [],
  };
}

/** یک فریم (۱/۶۰ ثانیه) از بازی را پیش می‌برد. */
export function updateGame(
  state: GameState,
  input: GameInputState,
  solids: GameSolid[],
  tuning: GameTuning,
  dt = 1
): GameState {
  if (state.status !== 'playing') return state;
  const p = state.player;
  state.sfx = [];

  const speed = input.run ? tuning.runSpeed : tuning.walkSpeed;
  p.dx = 0;
  if (input.left) {
    p.dx = -speed;
    p.dir = -1;
  }
  if (input.right) {
    p.dx = speed;
    p.dir = 1;
  }

  if (p.ground) p.coyote = tuning.coyoteFrames;
  else p.coyote = Math.max(0, p.coyote - dt);
  if (input.jumpPressed) p.jumpBuffer = tuning.jumpBufferFrames;
  else p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
  if (p.jumpBuffer > 0 && p.coyote > 0) {
    p.dy = tuning.jumpVelocity;
    p.ground = false;
    p.jumpBuffer = 0;
    p.coyote = 0;
    state.sfx.push('jump');
  }

  p.dy = Math.min(tuning.maxFallSpeed, p.dy + tuning.gravity * dt);
  moveBody(p, solids);
  p.clipTime += dt / 60;
  if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
  state.time += dt / 60;

  if (p.ground && Math.abs(p.dx) > 0.1) p.activeClip = input.run ? 'run' : 'walk';
  else if (!p.ground) p.activeClip = 'jump';
  else p.activeClip = 'idle';

  for (const e of state.enemies) {
    if (!e.alive) continue;
    e.x += e.dx * dt;
    if (e.x <= e.minX) {
      e.x = e.minX;
      e.dx = Math.abs(e.dx);
    } else if (e.x >= e.maxX) {
      e.x = e.maxX;
      e.dx = -Math.abs(e.dx);
    }
    if (overlaps(p, e)) {
      const stomping = p.dy > 0 && p.y + p.h - e.y <= Math.min(e.h, Math.abs(p.dy) + 8);
      if (stomping) {
        e.alive = false;
        p.dy = tuning.stompBounce;
        p.ground = false;
        p.invuln = Math.max(p.invuln, 12);
        state.score += tuning.stompScore;
        state.sfx.push('stomp');
      } else if (p.invuln <= 0) {
        state.lives -= 1;
        p.invuln = tuning.invulnFrames;
        p.dy = tuning.hurtBounce;
        p.ground = false;
        state.sfx.push('hurt');
        if (state.lives <= 0) {
          state.status = 'over';
          state.sfx.push('over');
          return state;
        }
      }
    }
  }

  for (const c of state.coins) {
    if (c.collected) continue;
    if (overlaps(p, { x: c.x - c.r, y: c.y - c.r, w: c.r * 2, h: c.r * 2 })) {
      c.collected = true;
      state.score += tuning.coinScore;
      state.sfx.push('coin');
    }
  }

  if (state.coins.length > 0 && state.coins.every((c) => c.collected)) {
    state.status = 'won';
    state.sfx.push('win');
    return state;
  }

  if (tuning.fallY > 0 && p.y > tuning.fallY) {
    state.lives -= 1;
    state.sfx.push('hurt');
    if (state.lives <= 0) {
      state.status = 'over';
      state.sfx.push('over');
      return state;
    }
    p.x = state.spawn.x;
    p.y = state.spawn.y;
    p.dx = 0;
    p.dy = 0;
    p.invuln = tuning.invulnFrames;
  }

  return state;
}

const SOUND_ALIASES: Record<GameSfx, string[]> = {
  jump: ['jump'],
  coin: ['coin', 'pickup'],
  hurt: ['hurt', 'hit', 'damage'],
  stomp: ['stomp'],
  win: ['win', 'victory'],
  over: ['over', 'game over', 'lose'],
};

function mapSoundEventsInternal(
  events: { id?: string; type: string; name: string; assetId?: string }[],
  assets: Record<string, string>
): { sounds: Partial<Record<GameSfx, string>>; usedEventIds: Set<string> } {
  const sounds: Partial<Record<GameSfx, string>> = {};
  const usedEventIds = new Set<string>();
  for (const event of events) {
    if (event.type !== 'sound' || !event.assetId) continue;
    const src = assets[event.assetId];
    if (!src) continue;
    const haystack = `${event.name} ${event.assetId}`.toLowerCase().replace(/[_-]/g, ' ');
    for (const action of Object.keys(SOUND_ALIASES) as GameSfx[]) {
      if (sounds[action]) continue;
      if (SOUND_ALIASES[action].some((alias) => haystack.includes(alias))) {
        sounds[action] = src;
        if (event.id) usedEventIds.add(event.id);
        break;
      }
    }
  }
  return { sounds, usedEventIds };
}

/**
 * Eventهای صوتی صحنه (فاز ۱) را بر اساس نام/شناسه به اکشن‌های بازی نگاشت می‌کند
 * تا صدای واقعی asset پروژه (data URL) در خروجی HTML پخش شود.
 */
export function mapSoundEvents(
  events: { id?: string; type: string; name: string; assetId?: string }[],
  assets: Record<string, string>
): Partial<Record<GameSfx, string>> {
  return mapSoundEventsInternal(events, assets).sounds;
}

export interface GameTrigger {
  id: string;
  time: number;
  type: 'sound' | 'effect';
  name: string;
  src?: string;
  effectKind?: string;
  particleStyle?: string;
  duration: number;
  intensity: number;
  color: number;
}

/**
 * Triggerهای زمانی صحنه (Eventهای دارای زمان) را برای بازی می‌سازد:
 * افکت‌ها همیشه و صداهای دارای asset که به اکشن‌های گیم‌پلی نگاشت نشده‌اند.
 * در بازی هر Trigger فقط یک بار هنگام رسیدن به زمانش اجرا می‌شود.
 */
export function buildGameTriggers(
  events: {
    id: string;
    type: string;
    name: string;
    time: number;
    assetId?: string;
    effectKind?: string;
    particleStyle?: string;
    duration?: number;
    intensity?: number;
    color?: number;
  }[],
  assets: Record<string, string>
): GameTrigger[] {
  const { usedEventIds } = mapSoundEventsInternal(events, assets);
  const triggers: GameTrigger[] = [];
  for (const event of events) {
    if (typeof event.time !== 'number' || event.time < 0) continue;
    if (event.type === 'effect') {
      triggers.push({
        id: event.id,
        time: event.time,
        type: 'effect',
        name: event.name,
        effectKind: event.effectKind ?? 'flash',
        particleStyle: event.particleStyle,
        duration: event.duration ?? 0.5,
        intensity: event.intensity ?? 1,
        color: event.color ?? 0xffffff,
        src: undefined,
      });
    } else if (event.type === 'sound') {
      if (!event.assetId || usedEventIds.has(event.id)) continue;
      const src = assets[event.assetId];
      if (!src) continue;
      triggers.push({
        id: event.id,
        time: event.time,
        type: 'sound',
        name: event.name,
        src,
        effectKind: undefined,
        particleStyle: undefined,
        duration: event.duration ?? 0,
        intensity: event.intensity ?? 1,
        color: event.color ?? 0xffffff,
      });
    }
  }
  triggers.sort((a, b) => a.time - b.time);
  return triggers;
}

/** از سطوح بالای مانع‌ها سکه و دشمن‌های قابل‌بازی می‌سازد. */
export function buildGameEntities(
  solids: GameSolid[]
): { coins: GameCoinTemplate[]; enemies: GameEnemyTemplate[] } {
  const isTop = (s: GameSolid) =>
    !solids.some(
      (o) =>
        o !== s &&
        Math.abs(o.y + o.h - s.y) < 2 &&
        o.x < s.x + s.w &&
        o.x + o.w > s.x
    );

  const tops = solids.filter(isTop).sort((a, b) => a.y - b.y || a.x - b.x);
  const runs: { startX: number; endX: number; y: number }[] = [];
  for (const s of tops) {
    const last = runs[runs.length - 1];
    if (last && Math.abs(last.y - s.y) < 2 && s.x <= last.endX + 1) {
      last.endX = Math.max(last.endX, s.x + s.w);
    } else {
      runs.push({ startX: s.x, endX: s.x + s.w, y: s.y });
    }
  }

  const coins: GameCoinTemplate[] = [];
  const enemies: GameEnemyTemplate[] = [];
  for (const run of runs) {
    const width = run.endX - run.startX;
    for (let x = run.startX + 24; x <= run.endX - 24 && coins.length < 24; x += 96) {
      coins.push({ x, y: run.y - 24, r: 9 });
    }
    if (width >= 160 && enemies.length < 6) {
      const count = Math.max(1, Math.floor(width / 320));
      for (let i = 0; i < count && enemies.length < 6; i++) {
        const center = run.startX + ((i + 0.5) * width) / count;
        const x = Math.min(Math.max(center - 14, run.startX), run.endX - 28);
        const maxX = Math.max(run.startX, run.endX - 28);
        enemies.push({
          x,
          y: run.y - 28,
          w: 28,
          h: 28,
          dx: i % 2 === 0 ? 1.1 : -1.1,
          minX: run.startX,
          maxX,
          alive: true,
        });
      }
    }
  }
  return { coins, enemies };
}
