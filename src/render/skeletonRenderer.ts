import * as PIXI from 'pixi.js';
import type { WorldBone } from '../core/skeleton';
import type { Bone, CharacterPalette } from '../core/types';
import { normalizeCharacterPalette, parseHexColor } from '../core/characterPalette';

interface SpriteEntry {
  sprite: PIXI.Sprite;
  imageId: string;
  texture: PIXI.Texture;
}

export class SkeletonRenderer {
  private gfx = new PIXI.Graphics();
  private onionGfx = new PIXI.Graphics();  // ✨ onion skin
  private joints = new PIXI.Graphics();
  private spriteLayer = new PIXI.Container();
  private boneSprites = new Map<string, SpriteEntry>();
  private textureCache = new Map<string, PIXI.Texture>();
  private spriteCacheVersion = 0;
  private getAsset: (id: string) => string | undefined;

  constructor(container: PIXI.Container, getAsset: (id: string) => string | undefined) {
    this.getAsset = getAsset;
    this.spriteLayer.sortableChildren = true;
    container.addChild(this.onionGfx);     // پشت همه
    container.addChild(this.spriteLayer);
    container.addChild(this.gfx);
    container.addChild(this.joints);
  }

  async render(
    bones: Record<string, Bone>,
    worldBones: Record<string, WorldBone>,
    origin: { x: number; y: number },
    hoveredBoneId: string | null,
    showSkeleton = true,
    palette?: CharacterPalette
  ): Promise<void> {
    const version = this.spriteCacheVersion;
    await this.syncSprites(bones, worldBones, origin);
    if (version !== this.spriteCacheVersion) return;
    this.renderSkeleton(worldBones, origin, hoveredBoneId, showSkeleton, palette);
  }

  /** ✨ رندر onion skin: یک سری اسکلت با alpha کم */
  renderOnionSkin(
    frames: { worldBones: Record<string, WorldBone>; color: number; alpha: number }[],
    origin: { x: number; y: number }
  ): void {
    this.onionGfx.clear();
    for (const f of frames) {
      for (const b of Object.values(f.worldBones)) {
        if (b.length === 0) continue;
        this.onionGfx.setStrokeStyle({ width: 4, color: f.color, alpha: f.alpha });
        this.onionGfx.moveTo(origin.x + b.start.x, origin.y + b.start.y);
        this.onionGfx.lineTo(origin.x + b.end.x, origin.y + b.end.y);
        this.onionGfx.stroke();
      }
    }
  }

  private async syncSprites(
    bones: Record<string, Bone>,
    worldBones: Record<string, WorldBone>,
    origin: { x: number; y: number }
  ): Promise<void> {
    const version = this.spriteCacheVersion;
    const activeIds = new Set<string>();
    for (const [id, bone] of Object.entries(bones)) {
      if (!bone.sprite) continue;
      const world = worldBones[id];
      if (!world || world.length === 0) continue;
      activeIds.add(id);
      const { imageId, scale, rotation, offset, pivot, zIndex } = bone.sprite;
      const dataUrl = this.getAsset(imageId);
      if (!dataUrl) continue;

      let entry = this.boneSprites.get(id);
      if (!entry || entry.imageId !== imageId) {
        let texture = this.textureCache.get(imageId);
        if (!texture) {
          try {
            texture = await PIXI.Assets.load(dataUrl);
            if (version !== this.spriteCacheVersion) return;
            this.textureCache.set(imageId, texture!);
          } catch (err) {
            console.warn('[sprite] load failed', imageId, err);
            continue;
          }
          entry = this.boneSprites.get(id);
        }
        if (!entry || entry.imageId !== imageId) {
          if (entry) entry.sprite.destroy();
          const sprite = new PIXI.Sprite(texture);
          this.spriteLayer.addChild(sprite);
          entry = { sprite, imageId, texture: texture! };
          this.boneSprites.set(id, entry);
        }
      }
      const s = entry!.sprite;
      s.anchor.set(pivot?.x ?? 0, pivot?.y ?? 0.5);
      s.zIndex = zIndex ?? 0;
      s.position.set(origin.x + world.start.x, origin.y + world.start.y);
      s.rotation = world.angleWorld + rotation;
      s.scale.set(scale);
      s.pivot.set(0, 0);
      s.position.x += Math.cos(world.angleWorld) * offset.x - Math.sin(world.angleWorld) * offset.y;
      s.position.y += Math.sin(world.angleWorld) * offset.x + Math.cos(world.angleWorld) * offset.y;
    }
    for (const [id, entry] of this.boneSprites) {
      if (!activeIds.has(id)) { entry.sprite.destroy(); this.boneSprites.delete(id); }
    }
  }

  private renderSkeleton(
    worldBones: Record<string, WorldBone>,
    origin: { x: number; y: number },
    hoveredBoneId: string | null,
    show: boolean,
    palette?: CharacterPalette
  ): void {
    this.gfx.clear();
    this.joints.clear();
    if (!show) return;
    const colors = normalizeCharacterPalette(palette);
    const boneColor = parseHexColor(colors.bone, 0x4a9eff);
    const jointColor = parseHexColor(colors.joint, 0xffcc00);

    for (const b of Object.values(worldBones)) {
      if (b.length === 0) continue;
      const isHovered = b.id === hoveredBoneId;
      this.gfx.setStrokeStyle({
        width: isHovered ? 8 : 6,
        color: isHovered ? 0xffcc00 : boneColor,
        alpha: 0.85,
      });
      this.gfx.moveTo(origin.x + b.start.x, origin.y + b.start.y);
      this.gfx.lineTo(origin.x + b.end.x, origin.y + b.end.y);
      this.gfx.stroke();
    }
    for (const b of Object.values(worldBones)) {
      if (b.length === 0) continue;
      this.joints.circle(origin.x + b.start.x, origin.y + b.start.y, 6);
      this.joints.fill({ color: jointColor, alpha: 0.9 });
      this.joints.circle(origin.x + b.start.x, origin.y + b.start.y, 6);
      this.joints.stroke({ width: 2, color: 0x111111 });
    }
  }

  clearSpriteCache(): void {
    this.spriteCacheVersion++;
    for (const entry of this.boneSprites.values()) entry.sprite.destroy();
    this.boneSprites.clear();
    this.textureCache.clear();
  }
}
