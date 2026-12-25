import { describe, expect, it } from 'vitest';
import { MAP_PRESETS, createLibraryMap, getMapPreset, DEFAULT_MAP_PALETTE } from './mapLibrary';
import { isTileMap } from './tileMap';

describe('map library', () => {
  it('provides 20+ unique ready maps with 6-color palettes', () => {
    expect(MAP_PRESETS.length).toBeGreaterThanOrEqual(20);
    const ids = new Set(MAP_PRESETS.map((m) => m.id));
    const names = new Set(MAP_PRESETS.map((m) => m.name));
    expect(ids.size).toBe(MAP_PRESETS.length);
    expect(names.size).toBe(MAP_PRESETS.length);
    for (const preset of MAP_PRESETS) {
      expect(preset.palette.length).toBe(DEFAULT_MAP_PALETTE.length);
      for (const entry of preset.palette) {
        expect(entry.name.length).toBeGreaterThan(0);
        expect(entry.color).toMatch(/^#[0-9a-f]{6}$/i);
        expect(entry.accent).toMatch(/^#[0-9a-f]{6}$/i);
      }
      expect(preset.description.length).toBeGreaterThan(0);
    }
  });

  it('builds valid playable tile maps with ground, collision and platforms', () => {
    for (const preset of MAP_PRESETS) {
      const map = createLibraryMap(preset.id);
      expect(isTileMap(map)).toBe(true);
      expect(map.columns).toBe(32);
      expect(map.rows).toBe(18);
      const collision = map.layers.collision.cells;
      const top = preset.config.groundTop;
      const groundIndex = top * map.columns;
      // ردیف سطح زمین کاملاً برخورد دارد
      for (let col = 0; col < map.columns; col++) expect(collision[groundIndex + col]).toBe(1);
      // زمین میدگراند در ردیف سطح پر است
      for (let col = 0; col < map.columns; col++) {
        expect(map.layers.midground.cells[groundIndex + col]).toBe(preset.config.topTile);
      }
      // سکوهای معلق: حداقل یک خانهٔ برخورد بالای زمین
      let elevated = 0;
      for (let row = 0; row < top - 1; row++) {
        for (let col = 0; col < map.columns; col++) elevated += collision[row * map.columns + col];
      }
      expect(elevated).toBeGreaterThan(0);
      // پس‌زمینه/تزئینات
      if (preset.config.bgTile) {
        const bg = map.layers.background.cells;
        expect(bg[(top + preset.config.groundDepth) * map.columns]).toBe(preset.config.bgTile);
      }
      if (preset.config.decorTile && preset.config.decorCount) {
        const fg = map.layers.foreground.cells;
        const count = fg.filter((c) => c === preset.config.decorTile).length;
        expect(count).toBeGreaterThanOrEqual(preset.config.decorCount);
      }
    }
  });

  it('creates independent, deterministic maps and rejects unknown ids', () => {
    const a = createLibraryMap('forest');
    const b = createLibraryMap('forest');
    expect(a.layers.midground.cells).toEqual(b.layers.midground.cells);
    a.layers.midground.cells[0] = 99;
    expect(b.layers.midground.cells[0]).not.toBe(99);

    const layouts = new Set(MAP_PRESETS.map((m) => JSON.stringify(createLibraryMap(m.id).layers.collision.cells)));
    expect(layouts.size).toBeGreaterThan(10);
    expect(getMapPreset('desert')?.name).toBe('بیابان');
    expect(getMapPreset('nope')).toBeUndefined();
    expect(() => createLibraryMap('nope')).toThrow();
  });
});
