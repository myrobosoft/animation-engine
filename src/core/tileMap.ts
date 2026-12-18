import type { TileLayer, TileLayerId, TileMap, Vec2 } from './types';

export const VISUAL_TILE_LAYERS = ['background', 'midground', 'foreground'] as const;
export const TILE_LAYER_IDS = [...VISUAL_TILE_LAYERS, 'collision'] as const;

export const TILE_PALETTE = [
  { name: 'چمن', color: '#386b3d', accent: '#82c653' },
  { name: 'خاک', color: '#764a33', accent: '#bd8152' },
  { name: 'آجر', color: '#893b43', accent: '#ce6660' },
  { name: 'سنگ', color: '#536371', accent: '#a1b2be' },
  { name: 'آب', color: '#28588d', accent: '#64bbf5' },
  { name: 'شن', color: '#aa824d', accent: '#ebc77b' },
] as const;

export function createTileMap(columns = 32, rows = 18, tileSize = 32): TileMap {
  const layer = (parallax: number): TileLayer => ({ parallax, cells: Array(columns * rows).fill(0) });
  return {
    columns, rows, tileSize,
    layers: { background: layer(0.5), midground: layer(1), foreground: layer(1), collision: layer(1) },
  };
}

export function isTileMap(value: unknown): value is TileMap {
  if (!value || typeof value !== 'object') return false;
  const { columns, rows, tileSize, layers } = value as TileMap;
  if (!isIntegerInRange(columns, 1, 80) || !isIntegerInRange(rows, 1, 60) ||
      !isIntegerInRange(tileSize, 4, 128)) return false;
  return TILE_LAYER_IDS.every((id) => {
    const layer = layers?.[id];
    const maxTile = id === 'collision' ? 1 : TILE_PALETTE.length;
    return layer && Number.isFinite(layer.parallax) && layer.parallax >= 0 && layer.parallax <= 2 &&
      Array.isArray(layer.cells) && layer.cells.length === columns * rows &&
      layer.cells.every((tile) => isIntegerInRange(tile, 0, maxTile));
  });
}

function isIntegerInRange(value: number, min: number, max: number): boolean {
  return Number.isInteger(value) && value >= min && value <= max;
}

export function paintTileLine(map: TileMap, cells: number[], from: Vec2, to: Vec2, tile: number): boolean {
  let { x: column, y: row } = from;
  const dx = Math.abs(to.x - column);
  const dy = -Math.abs(to.y - row);
  const stepX = column < to.x ? 1 : -1;
  const stepY = row < to.y ? 1 : -1;
  let error = dx + dy;
  let changed = false;
  for (;;) {
    if (column >= 0 && column < map.columns && row >= 0 && row < map.rows) {
      const index = row * map.columns + column;
      if (cells[index] !== tile) {
        cells[index] = tile;
        changed = true;
      }
    }
    if (column === to.x && row === to.y) return changed;
    const twice = 2 * error;
    if (twice >= dy) { error += dy; column += stepX; }
    if (twice <= dx) { error += dx; row += stepY; }
  }
}

export function getTileRects(
  map: TileMap,
  layerId: TileLayerId,
  cells = map.layers[layerId].cells
): { x: number; y: number; size: number; tile: number }[] {
  const rects: { x: number; y: number; size: number; tile: number }[] = [];
  cells.forEach((tile, index) => {
    if (tile === 0) return;
    rects.push({
      x: (index % map.columns) * map.tileSize,
      y: Math.floor(index / map.columns) * map.tileSize,
      size: map.tileSize,
      tile,
    });
  });
  return rects;
}
