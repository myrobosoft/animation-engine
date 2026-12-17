import type { Character, AnimationClip } from './types';
import { computeWorldBones, type WorldBone } from './skeleton';
import { blendPoses, ease, sampleClip, type SampledPose } from './animation';

interface CrossfadeState {
  fromClipId: string;
  fromTime: number;
  elapsed: number;
  duration: number;
}

export class AnimationEngine {
  character: Character;
  currentTime = 0;
  playing = false;
  private lastTs = 0;
  private crossfade: CrossfadeState | null = null;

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
      this.crossfade = null;
    }
  }

  /** تغییر نرم کلیپ با محو شدن از انیمیشن فعلی به انیمیشن جدید */
  crossfadeTo(clipId: string, duration = 0.25): void {
    if (!this.character.clips[clipId] || clipId === this.character.activeClipId) return;
    if (duration <= 0) {
      this.setClip(clipId);
      return;
    }
    this.crossfade = {
      fromClipId: this.character.activeClipId,
      fromTime: this.currentTime,
      elapsed: 0,
      duration,
    };
    this.character.activeClipId = clipId;
    this.currentTime = 0;
  }

  get isCrossfading(): boolean {
    return this.crossfade !== null;
  }

  getCurrentPose(): Record<string, SampledPose> {
    const pose = sampleClip(this.currentClip, this.currentTime);
    if (!this.crossfade) return pose;

    const fromClip = this.character.clips[this.crossfade.fromClipId];
    if (!fromClip) return pose;

    const fromPose = sampleClip(fromClip, this.crossfade.fromTime + this.crossfade.elapsed);
    const weight = ease(this.crossfade.elapsed / this.crossfade.duration, { type: 'easeInOut' });
    return blendPoses(fromPose, pose, weight);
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
    if (this.lastTs === 0) { this.lastTs = ts; return; }
    const dt = Math.min(0.1, (ts - this.lastTs) / 1000);
    this.lastTs = ts;

    if (this.crossfade) {
      this.crossfade.elapsed += dt;
      if (this.crossfade.elapsed >= this.crossfade.duration) {
        this.crossfade = null;
      }
    }

    if (!this.playing) return;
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
