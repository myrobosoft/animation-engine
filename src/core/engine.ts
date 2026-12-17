import type { Character, AnimationClip } from './types';
import { computeWorldBones, type WorldBone } from './skeleton';
import { sampleClip, type SampledPose } from './animation';

export class AnimationEngine {
  character: Character;
  currentTime = 0;
  playing = false;
  private lastTs = 0;

  constructor(character: Character) {
    this.character = character;
  }

  get currentClip(): AnimationClip {
    return this.character.clips[this.character.activeClipId] || Object.values(this.character.clips)[0];
  }

  setClip(clipId: string): void {
    if (this.character.clips[clipId]) {
      this.character.activeClipId = clipId;
      this.currentTime = 0;
    }
  }

  getCurrentPose(): Record<string, SampledPose> {
    return sampleClip(this.currentClip, this.currentTime);
  }

  getWorldBones(overrides?: Record<string, { angle?: number; position?: { x: number; y: number } }>): Record<string, WorldBone> {
    const pose = this.getCurrentPose();
    const merged: Record<string, { angle?: number; position?: { x: number; y: number } }> = {};
    for (const [id, p] of Object.entries(pose)) {
      merged[id] = { angle: p.angle, position: p.position };
    }
    if (overrides) {
      Object.assign(merged, overrides);
    }
    return computeWorldBones(this.character.bones, this.character.rootBoneId, merged);
  }

  play(): void { this.playing = true; this.lastTs = 0; }
  pause(): void { this.playing = false; }
  toggle(): boolean {
    if (this.playing) this.pause(); else this.play();
    return this.playing;
  }

  update(ts: number): void {
    if (!this.playing) return;
    if (this.lastTs === 0) { this.lastTs = ts; return; }
    const dt = (ts - this.lastTs) / 1000;
    this.lastTs = ts;
    this.currentTime += dt;

    const clip = this.currentClip;
    if (this.currentTime > clip.duration) {
      if (clip.loop) {
        this.currentTime = this.currentTime % clip.duration;
      } else {
        this.currentTime = clip.duration;
        this.playing = false;
      }
    }
  }
}
