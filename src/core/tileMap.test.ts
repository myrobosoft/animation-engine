import { describe, expect, it } from 'vitest';
import { exportToGameHTML } from './gameExporter';
import { makePixelHero } from './sampleCharacters';
import { createProject, deserialize, serialize } from './serialization';
import { createTileMap, getTileRects, paintTileLine } from './tileMap';

describe('tile maps', () => {
  it('fills gaps in a brush stroke and erases cells without touching another layer', () => {
    const map = createTileMap(7, 3, 16);
    const cells = map.layers.foreground.cells;
    expect(paintTileLine(map, cells, { x: 5, y: 1 }, { x: 1, y: 1 }, 3)).toBe(true);
    expect(paintTileLine(map, cells, { x: 2, y: 1 }, { x: 4, y: 1 }, 0)).toBe(true);
    expect(paintTileLine(map, cells, { x: 2, y: 1 }, { x: 4, y: 1 }, 0)).toBe(false);
    expect(getTileRects(map, 'foreground')).toEqual([
      { x: 16, y: 16, size: 16, tile: 3 },
      { x: 80, y: 16, size: 16, tile: 3 },
    ]);
    expect(getTileRects(map, 'midground')).toEqual([]);
  });

  it('preserves the painted map and exports only collision tiles as solids', () => {
    const project = createProject('Tiles', makePixelHero());
    const map = createTileMap(5, 5, 32);
    project.scenes[0].tileMap = map;
    map.layers.background.parallax = 0.3;
    map.layers.background.cells[0] = 2;
    map.layers.collision.cells[12] = 1;
    const restored = deserialize(serialize(project));
    expect(restored.scenes[0].tileMap).toEqual(map);
    const html = exportToGameHTML(restored);
    const data = JSON.parse(html.match(/^const GAME_DATA = (.+);$/m)![1]);
    expect(data.solids).toEqual([{ x: 64, y: 64, w: 32, h: 32, color: '#8b6f47' }]);
    expect(data.playerStart).toEqual({ x: 64, y: 16 });
  });
});
