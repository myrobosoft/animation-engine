import { createTileMap, getTileRects, paintTileLine, TILE_PALETTE, VISUAL_TILE_LAYERS } from '../core/tileMap';
import type { ProjectStore } from '../core/projectStore';
import type { Scene, TileLayerId, TileMap, Vec2 } from '../core/types';

interface Stroke {
  pointerId: number;
  scene: Scene;
  map: TileMap;
  layer: TileLayerId;
  cells: number[];
  tile: number;
  previous: Vec2 | null;
  changed: boolean;
}

export function setupTileMapUI(getStore: () => ProjectStore, getScene: () => Scene, onHistoryChanged: () => void): void {
  const dialog = document.querySelector<HTMLDialogElement>('#tileMapDialog')!;
  const canvas = document.querySelector<HTMLCanvasElement>('#tileCanvas')!;
  const layerSelect = document.querySelector<HTMLSelectElement>('#tileLayer')!;
  const parallax = document.querySelector<HTMLInputElement>('#tileParallax')!;
  const palette = document.getElementById('tilePalette')!;
  const undo = document.querySelector<HTMLButtonElement>('#tileUndo')!;
  const redo = document.querySelector<HTMLButtonElement>('#tileRedo')!;
  const context = canvas.getContext('2d');
  if (!context) return;
  const ctx = context;
  const blankMap = createTileMap();
  let brush = 1;
  let stroke: Stroke | null = null;
  const activeLayer = () => layerSelect.value as TileLayerId;
  const currentMap = () => getScene().tileMap ?? blankMap;

  function edit(label: string, apply: (map: TileMap) => void): void {
    const store = getStore();
    store.snapshot(`before ${label}`);
    apply(getScene().tileMap ??= createTileMap());
    store.snapshot(label);
    store.markDirty();
    refresh();
  }

  function draw(): void {
    const map = currentMap();
    const width = map.columns * map.tileSize;
    const height = map.rows * map.tileSize;
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    ctx.fillStyle = '#242a35';
    ctx.fillRect(0, 0, width, height);

    const selected = activeLayer();
    const layers = selected === 'collision' ? [...VISUAL_TILE_LAYERS, selected] : VISUAL_TILE_LAYERS;
    for (const layer of layers) {
      ctx.globalAlpha = layer === selected ? 1 : 0.45;
      const cells = stroke?.layer === layer ? stroke.cells : undefined;
      for (const { x, y, tile, size } of getTileRects(map, layer, cells)) {
        const colors = layer === 'collision' ? { color: '#c43b6b', accent: '#ff9abd' } : TILE_PALETTE[tile - 1];
        ctx.fillStyle = colors.color;
        ctx.fillRect(x, y, size, size);
        ctx.fillStyle = colors.accent;
        ctx.fillRect(x + size / 8, y + size / 8, size * 0.75, size / 8);
      }
    }

    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#b0bfdf45';
    ctx.beginPath();
    for (let x = 0; x < width; x += map.tileSize) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, height);
    }
    for (let y = 0; y < height; y += map.tileSize) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
    }
    ctx.stroke();
  }

  function refresh(): void {
    const layer = activeLayer();
    parallax.value = String(currentMap().layers[layer].parallax);
    parallax.disabled = layer === 'collision';
    undo.disabled = !getStore().canUndo;
    redo.disabled = !getStore().canRedo;
    draw();
  }

  function refreshPalette(): void {
    const brushes = activeLayer() === 'collision'
      ? [{ name: 'مانع', color: '#c43b6b' }]
      : TILE_PALETTE;
    palette.replaceChildren();
    for (const [tile, item] of [{ name: 'پاک‌کن', color: '#242a35' }, ...brushes].entries()) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = item.name;
      button.style.borderBottomColor = item.color;
      button.style.borderBottomWidth = '4px';
      button.setAttribute('aria-pressed', String(tile === brush));
      button.addEventListener('click', () => {
        brush = tile;
        for (const [index, control] of Array.from(palette.children).entries()) {
          control.setAttribute('aria-pressed', String(index === brush));
        }
      });
      palette.append(button);
    }
  }

  function point(event: PointerEvent): Vec2 | null {
    const bounds = canvas.getBoundingClientRect();
    const map = currentMap();
    if (!bounds.width || !bounds.height) return null;
    const x = Math.floor((event.clientX - bounds.left) * map.columns / bounds.width);
    const y = Math.floor((event.clientY - bounds.top) * map.rows / bounds.height);
    return x >= 0 && x < map.columns && y >= 0 && y < map.rows ? { x, y } : null;
  }

  function paint(event: PointerEvent): void {
    if (!stroke || event.pointerId !== stroke.pointerId) return;
    const next = point(event);
    if (next && paintTileLine(stroke.map, stroke.cells, stroke.previous ?? next, next, stroke.tile)) {
      stroke.changed = true;
      draw();
    }
    stroke.previous = next;
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || stroke || !point(event)) return;
    const map = currentMap();
    const layer = activeLayer();
    canvas.setPointerCapture(event.pointerId);
    stroke = {
      pointerId: event.pointerId, scene: getScene(), map, layer,
      cells: [...map.layers[layer].cells], tile: brush, previous: null, changed: false,
    };
    paint(event);
  });
  canvas.addEventListener('pointermove', paint);
  canvas.addEventListener('pointerup', (event) => {
    if (!stroke || event.pointerId !== stroke.pointerId) return;
    paint(event);
    const finished = stroke;
    stroke = null;
    if (finished.changed && getScene() === finished.scene && currentMap() === finished.map) {
      edit('paint tiles', (map) => { map.layers[finished.layer].cells = finished.cells; });
    }
  });
  canvas.addEventListener('lostpointercapture', () => {
    if (!stroke) return;
    stroke = null;
    draw();
  });
  layerSelect.addEventListener('change', () => {
    brush = 1;
    refreshPalette();
    refresh();
  });
  parallax.addEventListener('change', () => {
    const layer = activeLayer();
    const value = parallax.valueAsNumber;
    const factor = Math.max(0, Math.min(2, value));
    if (Number.isFinite(factor) && factor !== currentMap().layers[layer].parallax) {
      edit('tile layer parallax', (map) => { map.layers[layer].parallax = factor; });
    } else {
      refresh();
    }
  });
  function stepHistory(forward: boolean): void {
    const store = getStore();
    stroke = null;
    if (forward ? store.redo() : store.undo()) onHistoryChanged();
    refresh();
  }
  undo.addEventListener('click', () => stepHistory(false));
  redo.addEventListener('click', () => stepHistory(true));
  dialog.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.target instanceof HTMLInputElement || (!event.ctrlKey && !event.metaKey)) return;
    if (['z', 'y'].includes(event.key.toLowerCase())) {
      event.preventDefault();
      stepHistory(event.shiftKey || event.key.toLowerCase() === 'y');
    }
  });
  dialog.addEventListener('close', () => { stroke = null; });
  document.getElementById('openTileEditor')!.addEventListener('click', () => {
    refreshPalette();
    refresh();
    dialog.showModal();
  });
}
