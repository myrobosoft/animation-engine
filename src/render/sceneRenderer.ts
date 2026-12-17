import * as PIXI from 'pixi.js';
import type { Scene, SceneCharacterObject, SceneMapObject } from '../core/types';
import { sampleObjectPath, sortObjectsByZ } from '../core/scene';

export class SceneRenderer {
  private mapLayer = new PIXI.Container();
  private charLayer = new PIXI.Container();
  private mapSprites = new Map<string, PIXI.Sprite>();
  private textureCache = new Map<string, PIXI.Texture>();
  private charGfx: PIXI.Graphics | null = null;
  private getAsset: (id: string) => string | undefined;

  constructor(container: PIXI.Container, getAsset: (id: string) => string | undefined) {
    this.getAsset = getAsset;
    container.addChild(this.mapLayer);
    container.addChild(this.charLayer);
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
    for (const s of this.mapSprites.values()) s.destroy();
    this.mapSprites.clear();
    this.textureCache.clear();
    this.charGfx?.clear();
  }
}