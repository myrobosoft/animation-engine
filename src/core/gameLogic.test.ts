import { describe, expect, it } from 'vitest';
import {
  DEFAULT_GAME_TUNING,
  buildGameEntities,
  buildGameTriggers,
  buildLevelEntities,
  createGameState,
  mapSoundEvents,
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
    expect(state.sfx).toContain('jump');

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
    expect(state.sfx).toContain('coin');
    expect(state.sfx).toContain('win');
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
    expect(state.sfx).toContain('hurt');

    // مصرف صداها توسط بازی: فریم بعد نباید دوباره صدای ضربه پخش شود
    state.sfx = [];

    // در زمان مصونیت نباید جان دوباره کم شود
    updateGame(state, noInput, solids, DEFAULT_GAME_TUNING);
    expect(state.lives).toBe(2);
    expect(state.sfx).not.toContain('hurt');

    state.lives = 1;
    state.player.invuln = 0;
    state.player.x = 50;
    state.player.y = 52;
    updateGame(state, noInput, solids, DEFAULT_GAME_TUNING);
    expect(state.status).toBe('over');
    expect(state.sfx).toContain('over');
  });

  it('stomps an enemy from above, defeats it and bounces with bonus score', () => {
    const enemy = { x: 50, y: 60, w: 28, h: 28, dx: 0, minX: 0, maxX: 300, alive: true };
    const state = createGameState({ x: 50, y: 0 }, [], [enemy]);
    let stomped = false;
    for (let i = 0; i < 60; i++) {
      updateGame(state, noInput, [], DEFAULT_GAME_TUNING);
      if (!state.enemies[0].alive) {
        stomped = true;
        expect(state.sfx).toContain('stomp');
        expect(state.player.dy).toBe(DEFAULT_GAME_TUNING.stompBounce);
        break;
      }
      if (state.lives < 3) break;
    }
    expect(stomped).toBe(true);
    expect(state.lives).toBe(3);
    expect(state.score).toBe(DEFAULT_GAME_TUNING.stompScore);
  });

  it('invulnerability does not prevent stomping but prevents side damage', () => {
    const enemy = { x: 50, y: 60, w: 28, h: 28, dx: 0, minX: 0, maxX: 300, alive: true };
    const state = createGameState({ x: 50, y: 0 }, [], [enemy]);
    state.player.invuln = 30;
    for (let i = 0; i < 60; i++) {
      updateGame(state, noInput, [], DEFAULT_GAME_TUNING);
      if (!state.enemies[0].alive) break;
    }
    expect(state.enemies[0].alive).toBe(false);
    expect(state.lives).toBe(3);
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
    expect(state.sfx).toContain('hurt');
  });

  it('does not change the state after game over or win', () => {
    const state = createGameState({ x: 0, y: 0 }, [], []);
    state.status = 'over';
    updateGame(state, { ...noInput, right: true }, [], DEFAULT_GAME_TUNING);
    expect(state.player.x).toBe(0);
  });
});

describe('scene sound events mapping', () => {
  it('maps scene sound events to gameplay actions by name or asset id', () => {
    const assets = { a: 'data:audio/wav;jump', b: 'data:audio/wav;coin', c: 'data:audio/wav;over' };
    const sounds = mapSoundEvents(
      [
        { type: 'sound', name: 'Jump Sound', assetId: 'a' },
        { type: 'sound', name: 'Pickup', assetId: 'b' },
        { type: 'effect', name: 'coin flash', assetId: 'b' },
        { type: 'sound', name: 'Game Over', assetId: 'c' },
        { type: 'sound', name: 'Missing', assetId: 'missing' },
      ],
      assets
    );
    expect(sounds.jump).toBe(assets.a);
    expect(sounds.coin).toBe(assets.b);
    expect(sounds.over).toBe(assets.c);
    expect(sounds.hurt).toBeUndefined();
  });

  it('builds time-sorted triggers from effect events and unmapped sound events', () => {
    const assets = { snd_jump: 'data:audio/wav;jump', snd_extra: 'data:audio/wav;extra' };
    const triggers = buildGameTriggers(
      [
        { id: 'e2', type: 'effect', name: 'Shake', time: 2, effectKind: 'shake', duration: 0.4, intensity: 0.8 },
        { id: 's1', type: 'sound', name: 'Jump Sound', time: 1, assetId: 'snd_jump' },
        { id: 'e1', type: 'effect', name: 'Flash', time: 0.5, effectKind: 'flash', color: 0xff0000 },
        { id: 's2', type: 'sound', name: 'Custom Sparkle', time: 3, assetId: 'snd_extra' },
        { id: 's3', type: 'sound', name: 'Missing', time: 4, assetId: 'missing' },
      ],
      assets
    );
    expect(triggers.map((t) => t.id)).toEqual(['e1', 'e2', 's2']);
    expect(triggers[0]).toMatchObject({ type: 'effect', effectKind: 'flash', duration: 0.5, intensity: 1, color: 0xff0000 });
    expect(triggers[1]).toMatchObject({ effectKind: 'shake', duration: 0.4, intensity: 0.8 });
    expect(triggers[2]).toMatchObject({ type: 'sound', src: assets.snd_extra });
  });

  it('maps underscore-separated asset ids like game_over', () => {
    const sounds = mapSoundEvents(
      [{ type: 'sound', name: 'end', assetId: 'game_over' }],
      { game_over: 'data:audio/wav;end' }
    );
    expect(sounds.over).toBe('data:audio/wav;end');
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
    expect(data.tileMapWidth).toBe(1024);
    expect(data.tileMapHeight).toBe(576);
    expect(data.sounds.jump).toMatch(/^data:audio\/wav/);
    expect(data.triggers.length).toBe(5);
    expect(data.triggers.every((t: { type: string }) => t.type === 'effect')).toBe(true);
    expect(html).toContain('function processTriggers');
    expect(html).toContain('function fireTrigger');
    expect(html).toContain('firedTriggers');
    expect(html).toContain('new Audio(src)');
    expect(html).toContain('function updateGame');
    expect(html).toContain('function moveBody');
    expect(html).toContain('const GAME_TUNING');
    expect(html).toContain('Shift');
    expect(html).toContain('hud-stats');
    expect(html).toContain('data-touch="left"');
    expect(html).toContain('data-touch="jump"');
    expect(html).toContain('function playSfx');
    expect(html).toContain('function startMusic');
    expect(html).toContain('GAME_DATA.music');
    expect(html).toContain('AudioContext');
    expect(html).toContain('KeyM');
    expect(html).toContain('KeyP');
    expect(html).toContain('KeyR');
    expect(html).toContain('for (const name of state.sfx) playSfx(name)');
    // امکانات UX بازی کامل: دکمه‌های HUD، شروع دوبارهٔ لمسی، تایمر/بهترین امتیاز و توقف خودکار تب
    expect(html).toContain('id="btn-game-pause"');
    expect(html).toContain('id="btn-game-mute"');
    expect(html).toContain('id="btn-game-restart"');
    expect(html).toContain('id="overlay-restart"');
    expect(html).toContain('id="hud-time"');
    expect(html).toContain('BEST_KEY');
    expect(html).toContain('function resetGame');
    expect(html).toContain('visibilitychange');
  });

  it('builds entities from explicit level objects and derives patrol bounds from the platform below', () => {
    const solids = [
      { x: 100, y: 300, w: 32, h: 32 },
      { x: 132, y: 300, w: 32, h: 32 },
      { x: 164, y: 300, w: 32, h: 32 },
    ];
    const built = buildLevelEntities(
      [
        { kind: 'spawn', x: 150, y: 300 },
        { kind: 'coin', x: 120, y: 250 },
        { kind: 'enemy', x: 180, y: 300 },
      ],
      solids
    );
    expect(built.spawn).toEqual({ x: 134, y: 252 });
    expect(built.coins).toEqual([{ x: 120, y: 250, r: 9 }]);
    expect(built.enemies).toHaveLength(1);
    expect(built.enemies[0]).toMatchObject({ x: 166, y: 272, w: 28, h: 28, minX: 100, maxX: 168, alive: true });
  });

  it('uses level objects (spawn, coins, enemies) when exporting a scene with them', () => {
    const project = buildSampleProject();
    const scene = project.scenes[0];
    scene.objects.push(
      { id: 'lvl_spawn', type: 'level', kind: 'spawn', name: 'Spawn', x: 120, y: 320, zIndex: 5 },
      { id: 'lvl_coin', type: 'level', kind: 'coin', name: 'Coin', x: 240, y: 260, zIndex: 5 },
      { id: 'lvl_enemy', type: 'level', kind: 'enemy', name: 'Enemy', x: 400, y: 320, zIndex: 5 }
    );
    const html = exportToGameHTML(project);
    const data = JSON.parse(html.match(/^const GAME_DATA = (.+);$/m)![1]);
    expect(data.playerStart).toEqual({ x: 104, y: 272 });
    expect(data.coins).toEqual([{ x: 240, y: 260, r: 9 }]);
    expect(data.enemies).toHaveLength(1);
    expect(data.enemies[0]).toMatchObject({ x: 386, y: 292, w: 28, h: 28, alive: true });
    expect(data.enemies[0].minX).toBeLessThan(data.enemies[0].x);
  });

  it('keeps automatic entities when only a spawn level object is placed', () => {
    const project = buildSampleProject();
    const scene = project.scenes[0];
    const originalCoins = JSON.parse(exportToGameHTML(project).match(/^const GAME_DATA = (.+);$/m)![1]).coins;
    scene.objects.push({ id: 'lvl_spawn', type: 'level', kind: 'spawn', name: 'Spawn', x: 200, y: 320, zIndex: 5 });
    const data = JSON.parse(exportToGameHTML(project).match(/^const GAME_DATA = (.+);$/m)![1]);
    expect(data.playerStart).toEqual({ x: 184, y: 272 });
    expect(data.coins).toEqual(originalCoins);
    expect(data.enemies.length).toBeGreaterThan(0);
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
