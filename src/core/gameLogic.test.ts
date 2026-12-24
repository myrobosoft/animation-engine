import { describe, expect, it } from 'vitest';
import {
  DEFAULT_GAME_TUNING,
  buildGameEntities,
  createGameState,
  moveBody,
  overlaps,
  updateGame,
  type GameInputState,
} from './gameLogic';
import { exportToGameHTML } from './gameExporter';
import { buildSampleProject } from './sampleLoader';
import { createProject } from './serialization';
import { makePixelHero } from './sampleCharacters';

const noInput: GameInputState = { left: false, right: false, run: false, jumpPressed: false };

function flatWorld() {
  const solids = [{ x: 0, y: 100, w: 400, h: 40 }];
  const state = createGameState({ x: 50, y: 0 }, [], []);
  for (let i = 0; i < 60; i++) updateGame(state, noInput, solids, DEFAULT_GAME_TUNING);
  return { solids, state };
}

describe('game physics', () => {
  it('detects AABB overlaps', () => {
    const a = { x: 0, y: 0, w: 10, h: 10 };
    expect(overlaps(a, { x: 5, y: 5, w: 10, h: 10 })).toBe(true);
    expect(overlaps(a, { x: 10, y: 0, w: 10, h: 10 })).toBe(false);
  });

  it('resolves horizontal and vertical collisions and marks ground', () => {
    const wall = { x: 30, y: 0, w: 10, h: 200 };
    const body = { x: 0, y: 0, w: 20, h: 20, dx: 15, dy: 0, ground: false };
    moveBody(body, [wall]);
    expect(body.x).toBe(10);
    expect(body.dx).toBe(0);

    const floor = { x: 0, y: 100, w: 200, h: 20 };
    const faller = { x: 20, y: 60, w: 20, h: 20, dx: 0, dy: 30, ground: false };
    moveBody(faller, [floor]);
    expect(faller.y).toBe(80);
    expect(faller.dy).toBe(0);
    expect(faller.ground).toBe(true);
  });

  it('lands on the floor, walks and runs with the right speeds', () => {
    const { solids, state } = flatWorld();
    expect(state.player.ground).toBe(true);
    expect(state.player.y).toBe(52);
    expect(state.player.activeClip).toBe('idle');

    const startX = state.player.x;
    updateGame(state, { ...noInput, right: true }, solids, DEFAULT_GAME_TUNING);
    expect(state.player.x).toBe(startX + DEFAULT_GAME_TUNING.walkSpeed);
    expect(state.player.activeClip).toBe('walk');
    expect(state.player.dir).toBe(1);

    const beforeRun = state.player.x;
    updateGame(state, { ...noInput, right: true, run: true }, solids, DEFAULT_GAME_TUNING);
    expect(state.player.x).toBe(beforeRun + DEFAULT_GAME_TUNING.runSpeed);
    expect(state.player.activeClip).toBe('run');
  });

  it('jumps only from the ground or within coyote time', () => {
    const { solids, state } = flatWorld();
    updateGame(state, { ...noInput, jumpPressed: true }, solids, DEFAULT_GAME_TUNING);
    expect(state.player.ground).toBe(false);
    expect(state.player.dy).toBeLessThan(0);
    expect(state.player.activeClip).toBe('jump');

    // در هوا با ورودی پرش دوباره نباید پرش دوم انجام شود
    const dyAfterJump = state.player.dy;
    updateGame(state, { ...noInput, jumpPressed: true }, solids, DEFAULT_GAME_TUNING);
    expect(state.player.dy).toBeGreaterThan(dyAfterJump);
  });

  it('collects coins, scores points and wins when all coins are collected', () => {
    const solids = [{ x: 0, y: 100, w: 400, h: 40 }];
    const state = createGameState({ x: 50, y: 0 }, [{ x: 60, y: 60, r: 10 }], []);
    for (let i = 0; i < 60; i++) updateGame(state, noInput, solids, DEFAULT_GAME_TUNING);
    expect(state.coins[0].collected).toBe(true);
    expect(state.score).toBe(DEFAULT_GAME_TUNING.coinScore);
    expect(state.status).toBe('won');
  });

  it('hurts the player on enemy contact with invulnerability frames', () => {
    const solids = [{ x: 0, y: 100, w: 400, h: 40 }];
    const enemy = { x: 50, y: 60, w: 28, h: 28, dx: 0, minX: 0, maxX: 300, alive: true };
    const state = createGameState({ x: 50, y: 60 }, [], [enemy]);
    state.player.ground = true;

    updateGame(state, noInput, solids, DEFAULT_GAME_TUNING);
    expect(state.lives).toBe(2);
    expect(state.player.invuln).toBe(DEFAULT_GAME_TUNING.invulnFrames);
    expect(state.player.dy).toBe(DEFAULT_GAME_TUNING.hurtBounce);

    // در زمان مصونیت نباید جان دوباره کم شود
    updateGame(state, noInput, solids, DEFAULT_GAME_TUNING);
    expect(state.lives).toBe(2);

    state.lives = 1;
    state.player.invuln = 0;
    state.player.x = 50;
    state.player.y = 52;
    updateGame(state, noInput, solids, DEFAULT_GAME_TUNING);
    expect(state.status).toBe('over');
  });

  it('loses a life and respawns after falling below the map', () => {
    const state = createGameState({ x: 10, y: 0 }, [], []);
    state.player.y = 300;
    state.player.dy = 10;
    updateGame(state, noInput, [], { ...DEFAULT_GAME_TUNING, fallY: 250 });
    expect(state.lives).toBe(2);
    expect(state.player.x).toBe(10);
    expect(state.player.y).toBe(0);
    expect(state.player.invuln).toBe(DEFAULT_GAME_TUNING.invulnFrames);
  });

  it('does not change the state after game over or win', () => {
    const state = createGameState({ x: 0, y: 0 }, [], []);
    state.status = 'over';
    updateGame(state, { ...noInput, right: true }, [], DEFAULT_GAME_TUNING);
    expect(state.player.x).toBe(0);
  });
});

describe('game entities and export', () => {
  it('places coins and patrolling enemies on top of platforms', () => {
    const solids = [];
    for (let row = 10; row <= 13; row++) {
      for (let col = 0; col < 32; col++) {
        solids.push({ x: col * 32, y: row * 32, w: 32, h: 32 });
      }
    }
    const { coins, enemies } = buildGameEntities(solids);
    expect(coins.length).toBe(11);
    expect(coins[0]).toEqual({ x: 24, y: 296, r: 9 });
    expect(coins.every((c) => c.y === 320 - 24)).toBe(true);
    expect(enemies).toHaveLength(3);
    expect(enemies.every((e) => e.y === 320 - 28 && e.minX === 0 && e.maxX === 1024 - 28)).toBe(true);
    expect(enemies[0].dx).toBeGreaterThan(0);
    expect(enemies[1].dx).toBeLessThan(0);
  });

  it('exports game data with physics functions and entities', () => {
    const project = buildSampleProject();
    const html = exportToGameHTML(project);
    const data = JSON.parse(html.match(/^const GAME_DATA = (.+);$/m)![1]);
    expect(data.coins.length).toBeGreaterThan(0);
    expect(data.enemies.length).toBeGreaterThan(0);
    expect(data.tileMapHeight).toBe(576);
    expect(html).toContain('function updateGame');
    expect(html).toContain('function moveBody');
    expect(html).toContain('const GAME_TUNING');
    expect(html).toContain('Shift');
    expect(html).toContain('hud-stats');
  });

  it('exports fallback platforms and entities when a project has no tile map', () => {
    const project = createProject('No Map', makePixelHero());
    project.scenes[0].camera.keyframes = [];
    const html = exportToGameHTML(project);
    const data = JSON.parse(html.match(/^const GAME_DATA = (.+);$/m)![1]);
    expect(data.playerStart).toEqual({ x: 100, y: 232 });
    expect(data.solids.length).toBeGreaterThan(1);
    expect(data.coins.length).toBeGreaterThan(0);
    expect(data.enemies.length).toBeGreaterThan(0);
  });
});
