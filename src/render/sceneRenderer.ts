import * as PIXI from 'pixi.js';
import type { Scene, SceneMapObject, TileMap, Vec2 } from '../core/types';
import { getTileRects, TILE_PALETTE, VISUAL_TILE_LAYERS } from '../core/tileMap';

export class SceneRenderer {
  private mapLayer = new PIXI.Container();
  private charLayer = new PIXI.Container();
  private tileGraphics = {
    background: new PIXI.Graphics(),
    midground: new PIXI.Graphics(),
    foreground: new PIXI.Graphics(),
  };
  private drawnMap?: TileMap;
  private drawnCells: Partial<Record<keyof SceneRenderer['tileGraphics'], number[]>> = {};
  private mapSprites = new Map<string, PIXI.Sprite>();
  private textureCache = new Map<string, PIXI.Texture>();
  private charGfx: PIXI.Graphics | null = null;
  private getAsset: (id: string) => string | undefined;

  constructor(container: PIXI.Container, getAsset: (id: string) => string | undefined) {
    this.getAsset = getAsset;
    container.addChild(this.mapLayer);
    container.addChild(this.tileGraphics.background, this.tileGraphics.midground);
    container.addChild(this.charLayer);
    container.addChild(this.tileGraphics.foreground);
  }

  get charContainer(): PIXI.Container {
    return this.charLayer;
  }

  getCharGfx(): PIXI.Graphics {
    if (!this.charGfx) {
      this.charGfx = new PIXI.Graphics();
      this.charLayer.addChild(this.charGfx);
    }
    return this.charGfx;
  }

  clearCharGfx(): void {
    this.getCharGfx().clear();
  }

  syncTileMap(map: TileMap | undefined, camera: Vec2): void {
    if (!map && !this.drawnMap) return;
    for (const id of VISUAL_TILE_LAYERS) {
      const graphics = this.tileGraphics[id];
      const layer = map?.layers[id];
      graphics.visible = Boolean(layer);
      if (!map || !layer) {
        graphics.clear();
        delete this.drawnCells[id];
        continue;
      }
      if (map !== this.drawnMap || this.drawnCells[id] !== layer.cells) {
        graphics.clear();
        for (const { x, y, size, tile } of getTileRects(map, id)) {
          const { color, accent } = TILE_PALETTE[tile - 1];
          graphics.rect(x, y, size, size).fill(color);
          graphics.rect(x + size / 8, y + size / 8, size * 0.75, size / 8).fill(accent);
        }
        this.drawnCells[id] = layer.cells;
      }
      graphics.position.set(
        (camera.x - map.columns * map.tileSize / 2) * (1 - layer.parallax),
        (camera.y - map.rows * map.tileSize / 2) * (1 - layer.parallax)
      );
    }
    this.drawnMap = map;
  }

  async syncMap(scene: Scene): Promise<void> {
    const mapObj = scene.objects.find((o) => o.type === 'map') as SceneMapObject | undefined;
    const activeIds = new Set<string>();

    if (mapObj) {
      activeIds.add(mapObj.id);
      let sprite = this.mapSprites.get(mapObj.id);
      if (!sprite) {
        const dataUrl = this.getAsset(mapObj.imageId);
        if (dataUrl) {
          let texture = this.textureCache.get(mapObj.imageId);
          if (!texture) {
            try {
              texture = await PIXI.Assets.load(dataUrl);
              this.textureCache.set(mapObj.imageId, texture!);
            } catch (err) {
              console.warn('map load failed', err);
              return;
            }
          }
          sprite = new PIXI.Sprite(texture);
          sprite.anchor.set(0, 0);
          this.mapLayer.addChild(sprite);
          this.mapSprites.set(mapObj.id, sprite);
        }
      }
      if (sprite) {
        sprite.width = mapObj.width;
        sprite.height = mapObj.height;
        sprite.position.set(0, 0);
        sprite.zIndex = mapObj.zIndex;
      }
    }

    for (const [id, sp] of this.mapSprites) {
      if (!activeIds.has(id)) {
        sp.destroy();
        this.mapSprites.delete(id);
      }
    }
  }

  clear(): void {
    this.syncTileMap(undefined, { x: 0, y: 0 });
    for (const s of this.mapSprites.values()) s.destroy();
    this.mapSprites.clear();
    this.textureCache.clear();
    this.charGfx?.clear();
  }
}
