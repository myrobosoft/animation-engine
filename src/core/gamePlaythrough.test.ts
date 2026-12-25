import { describe, expect, it } from 'vitest';
import {
  DEFAULT_GAME_TUNING,
  createGameState,
  updateGame,
  type GameInputState,
  type GameSfx,
  type GameSolid,
  type GameState,
  type GameTuning,
} from './gameLogic';

function run(
  state: GameState,
  solids: GameSolid[],
  input: GameInputState,
  maxFrames: number,
  tuning: GameTuning = DEFAULT_GAME_TUNING
): { state: GameState; sfx: GameSfx[]; frames: number } {
  const sfx: GameSfx[] = [];
  let frames = 0;
  while (state.status === 'playing' && frames < maxFrames) {
    updateGame(state, input, solids, tuning);
    frames++;
    for (const name of state.sfx) sfx.push(name);
  }
  return { state, sfx, frames };
}

const walkRight: GameInputState = { left: false, right: true, run: false, jumpPressed: false };

describe('complete game playthroughs', () => {
  it('plays a level from spawn to victory by collecting every coin', () => {
    const solids: GameSolid[] = [{ x: 0, y: 100, w: 1200, h: 40 }];
    const coinXs = [150, 270, 390, 510, 630, 750];
    const state = createGameState(
      { x: 40, y: 52 },
      coinXs.map((x) => ({ x, y: 80, r: 9 })),
      []
    );
    const result = run(state, solids, walkRight, 600);
    expect(result.state.status).toBe('won');
    expect(result.state.lives).toBe(3);
    expect(result.state.score).toBe(coinXs.length * DEFAULT_GAME_TUNING.coinScore);
    expect(result.state.coins.every((c) => c.collected)).toBe(true);
    expect(result.state.time).toBeGreaterThan(1);
    expect(result.sfx.filter((s) => s === 'coin').length).toBe(coinXs.length);
    expect(result.sfx).toContain('win');
    expect(result.frames).toBeLessThan(600);
  });

  it('loses all lives and reaches game over after repeated pit falls', () => {
    const solids: GameSolid[] = [{ x: 0, y: 100, w: 160, h: 40 }];
    const tuning: GameTuning = { ...DEFAULT_GAME_TUNING, fallY: 500 };
    const state = createGameState({ x: 40, y: 52 }, [], []);
    const result = run(state, solids, walkRight, 1200, tuning);
    expect(result.state.status).toBe('over');
    expect(result.state.lives).toBe(0);
    expect(result.sfx.filter((s) => s === 'hurt').length).toBe(3);
    expect(result.sfx).toContain('over');
  });
});
