import * as PIXI from 'pixi.js';
import type { Character, Scene, SceneLevelObject, SceneMapObject, TileMap, Vec2 } from '../core/types';
import type { WorldBone } from '../core/skeleton';
import type { ObjectWorldTransform } from '../core/scene';
import { getTileRects, TILE_PALETTE, VISUAL_TILE_LAYERS } from '../core/tileMap';

export interface SceneCharacterRender {
  objectId: string;
  transform: ObjectWorldTransform;
  zIndex: number;
  character: Character;
  world: Record<string, WorldBone>;
}

interface CharSpriteEntry {
  container: PIXI.Container;
  sprites: Map<string, { sprite: PIXI.Sprite; imageId: string }>;
}

export class SceneRenderer {
  private mapLayer = new PIXI.Container();
  private charLayer = new PIXI.Container();
  private spriteLayer = new PIXI.Container();
  private tileGraphics = {
    background: new PIXI.Graphics(),
    midground: new PIXI.Graphics(),
    foreground: new PIXI.Graphics(),
  };
  private drawnMap?: TileMap;
  private drawnCells: Partial<Record<keyof SceneRenderer['tileGraphics'], number[]>> = {};
  private mapSprites = new Map<string, PIXI.Sprite>();
  private charSprites = new Map<string, CharSpriteEntry>();
  private textureCache = new Map<string, PIXI.Texture>();
  private charGfx: PIXI.Graphics;
  private levelGfx = new PIXI.Graphics();
  private getAsset: (id: string) => string | undefined;

  constructor(container: PIXI.Container, getAsset: (id: string) => string | undefined) {
    this.getAsset = getAsset;
    this.charLayer.sortableChildren = true;
    this.spriteLayer.sortableChildren = true;
    this.charLayer.addChild(this.spriteLayer);
    this.charGfx = new PIXI.Graphics();
    this.charGfx.zIndex = 1000; // همیشه بالای اسپرایت‌ها
    this.levelGfx.zIndex = 950;
    this.charLayer.addChild(this.levelGfx);
    this.charLayer.addChild(this.charGfx);
    container.addChild(this.mapLayer);
    container.addChild(this.tileGraphics.background, this.tileGraphics.midground);
    container.addChild(this.charLayer);
    container.addChild(this.tileGraphics.foreground);
  }

  /** اسپرایت‌های استخوانی کاراکترهای صحنه را با موقعیت/scale/flip آبجکت همگام می‌کند. */
  async syncCharacterSprites(chars: SceneCharacterRender[]): Promise<void> {
    const activeObjects = new Set<string>();
    for (const item of chars) {
      activeObjects.add(item.objectId);
      let entry = this.charSprites.get(item.objectId);
      if (!entry) {
        const container = new PIXI.Container();
        this.spriteLayer.addChild(container);
        entry = { container, sprites: new Map() };
        this.charSprites.set(item.objectId, entry);
      }
      const container = entry.container;
      const { x, y, scale, flipX } = item.transform;
      container.position.set(x, y);
      container.scale.set(scale * (flipX ? -1 : 1), scale);
      container.zIndex = item.zIndex;

      const activeBones = new Set<string>();
      for (const [boneId, bone] of Object.entries(item.character.bones)) {
        if (!bone.sprite) continue;
        const world = item.world[boneId];
        if (!world || world.length === 0) continue;
        activeBones.add(boneId);

        const { imageId, scale: spriteScale, rotation, offset, pivot, zIndex } = bone.sprite;
        const dataUrl = this.getAsset(imageId);
        if (!dataUrl) continue;

        let spriteEntry = entry.sprites.get(boneId);
        if (!spriteEntry || spriteEntry.imageId !== imageId) {
          let texture = this.textureCache.get(imageId);
          if (!texture) {
            try {
              texture = await PIXI.Assets.load(dataUrl);
              this.textureCache.set(imageId, texture!);
            } catch (err) {
              console.warn('[scene sprite] load failed', imageId, err);
              continue;
            }
          }
          if (spriteEntry) spriteEntry.sprite.destroy();
          const sprite = new PIXI.Sprite(texture);
          container.addChild(sprite);
          spriteEntry = { sprite, imageId };
          entry.sprites.set(boneId, spriteEntry);
        }

        const sprite = spriteEntry.sprite;
        sprite.anchor.set(pivot?.x ?? 0, pivot?.y ?? 0.5);
        sprite.zIndex = zIndex ?? 0;
        sprite.rotation = world.angleWorld + rotation;
        sprite.scale.set(spriteScale);
        sprite.position.set(
          world.start.x + Math.cos(world.angleWorld) * offset.x - Math.sin(world.angleWorld) * offset.y,
          world.start.y + Math.sin(world.angleWorld) * offset.x + Math.cos(world.angleWorld) * offset.y
        );
      }

      for (const [boneId, spriteEntry] of entry.sprites) {
        if (!activeBones.has(boneId)) {
          spriteEntry.sprite.destroy();
          entry.sprites.delete(boneId);
        }
      }
    }

    for (const [objectId, entry] of this.charSprites) {
      if (activeObjects.has(objectId)) continue;
      entry.container.destroy({ children: true });
      this.charSprites.delete(objectId);
    }
  }

  /** نشانگرهای آبجکت‌های بازی (دشمن/سکه/شروع) را در صحنه رسم می‌کند. */
  syncLevelObjects(objects: SceneLevelObject[]): void {
    const g = this.levelGfx;
    g.clear();
    for (const obj of objects) {
      if (obj.kind === 'enemy') {
        g.rect(obj.x - 14, obj.y - 28, 28, 28).fill({ color: 0xc93b3b, alpha: 0.9 });
        g.rect(obj.x - 8, obj.y - 21, 5, 5).fill(0xffffff);
        g.rect(obj.x + 3, obj.y - 21, 5, 5).fill(0xffffff);
      } else if (obj.kind === 'coin') {
        g.circle(obj.x, obj.y, 10).fill({ color: 0xffd23f, alpha: 0.95 }).stroke({ width: 2, color: 0xb8860b });
      } else {
        // نقطهٔ شروع: پایه و پرچم سبز
        g.rect(obj.x - 3, obj.y - 44, 2, 44).fill(0x2e7d32);
        g.moveTo(obj.x - 1, obj.y - 44).lineTo(obj.x + 18, obj.y - 36).lineTo(obj.x - 1, obj.y - 28).fill(0x66bb6a);
        g.ellipse(obj.x, obj.y, 10, 4).fill({ color: 0x2e7d32, alpha: 0.6 });
      }
    }
  }

  get charContainer(): PIXI.Container {
    return this.charLayer;
  }

  getCharGfx(): PIXI.Graphics {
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
    for (const entry of this.charSprites.values()) entry.container.destroy({ children: true });
    this.charSprites.clear();
    this.textureCache.clear();
    this.charGfx.clear();
    this.levelGfx.clear();
  }
}
