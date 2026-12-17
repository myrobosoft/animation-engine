"""
stage706.py — اعمال stage703 (clips library) + رفع خطاهای تایپ
Usage: python3 patchupdates.py 706
"""

import shutil
import re
from pathlib import Path

# ═══════════════════════════════════════════════════════
# فایل‌های کامل جایگزین
# ═══════════════════════════════════════════════════════
FILES = {

"src/core/types.ts": r'''export interface Vec2 { x: number; y: number; }

export interface BoneSprite {
  imageId: string;
  scale: number;
  rotation: number;
  offset: Vec2;
}

export interface IKChain {
  id: string;
  name: string;
  boneIds: string[];
  endBoneId: string;
  enabled: boolean;
}

export interface Bone {
  id: string;
  name: string;
  parentId: string | null;
  length: number;
  angle: number;
  position: Vec2;
  sprite?: BoneSprite;
  ikControlled?: boolean;
}

export interface Pose {
  boneId: string;
  angle: number;
  position: Vec2;
}

export type EasingType = 'linear' | 'easeInOut' | 'easeIn' | 'easeOut' | 'bezier';

export interface BezierHandle { x1: number; y1: number; x2: number; y2: number; }

export interface Easing {
  type: EasingType;
  bezier?: BezierHandle;
}

export interface Keyframe {
  time: number;
  poses: Record<string, Pose>;
  easing: Easing;
}

export interface AnimationClip {
  id: string;
  name: string;
  duration: number;
  loop: boolean;
  keyframes: Keyframe[];
}

export interface Character {
  id: string;
  name: string;
  bones: Record<string, Bone>;
  rootBoneId: string;
  clips: Record<string, AnimationClip>;
  activeClipId: string;
  ikChains: IKChain[];
}

export type SceneEventType = 'sound' | 'effect';
export type EffectKind = 'flash' | 'shake' | 'fade' | 'particles';

export interface SceneEvent {
  id: string;
  type: SceneEventType;
  name: string;
  time: number;
  assetId?: string;
  effectKind?: EffectKind;
  duration?: number;
  intensity?: number;
  color?: number;
  targetX?: number;
  targetY?: number;
}

export interface SceneCharacterObject {
  id: string;
  type: 'character';
  name: string;
  characterId: string;
  clipId?: string;
  transform: { x: number; y: number; scale: number; flipX: boolean };
  startTime: number;
  path: PathKeyframe[];
  zIndex: number;
}

export interface SceneMapObject {
  id: string;
  type: 'map';
  name: string;
  imageId: string;
  width: number;
  height: number;
  zIndex: number;
}

export interface PathKeyframe {
  time: number;
  x: number;
  y: number;
  easing: Easing;
}

export type SceneObject = SceneCharacterObject | SceneMapObject;

export interface CameraKeyframe {
  time: number;
  x: number;
  y: number;
  zoom: number;
  easing: Easing;
}
export interface Camera { keyframes: CameraKeyframe[]; }

export interface Scene {
  id: string;
  name: string;
  duration: number;
  objects: SceneObject[];
  camera: Camera;
  events: SceneEvent[];
}

export interface ExportSettings {
  format: 'webm' | 'mp4' | 'gif' | 'png';
  fps: number;
  width: number;
  height: number;
  bitrate: number;
}

export interface Project {
  version: string;
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  characters: Character[];
  activeCharacterId: string;
  scenes: Scene[];
  activeSceneId: string;
  assets: Record<string, string>;
  exportSettings?: ExportSettings;
}
''',

"src/core/engine.ts": r'''import type { Character, AnimationClip } from './types';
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
''',

"src/core/serialization.ts": r'''import type { Project, Character, Scene, Easing } from './types';

export const CURRENT_VERSION = '2.0.0';
const DEFAULT_EASING: Easing = { type: 'easeInOut' };

export function createProject(name: string, character: Character): Project {
  const now = Date.now();
  const scene: Scene = {
    id: `scene_${now}`, name: 'Scene 1', duration: 2.0, objects: [],
    camera: { keyframes: [{ time: 0, x: 0, y: 0, zoom: 1, easing: DEFAULT_EASING }] },
    events: [],
  };
  return {
    version: CURRENT_VERSION, id: crypto.randomUUID?.() ?? `${now}-${Math.random().toString(36).slice(2)}`,
    name, createdAt: now, updatedAt: now,
    characters: [character], activeCharacterId: character.id,
    scenes: [scene], activeSceneId: scene.id, assets: {},
    exportSettings: { format: 'webm', fps: 30, width: 1280, height: 720, bitrate: 5_000_000 },
  };
}

export function serialize(project: Project): string {
  const copy: Project = { ...project, updatedAt: Date.now() };
  return JSON.stringify(copy, null, 2);
}

export function deserialize(json: string): Project {
  let data: any;
  try { data = JSON.parse(json); } catch { throw new Error('فایل JSON نامعتبره'); }
  data = migrate(data);
  validate(data);
  return data as Project;
}

function migrate(data: any): any {
  const v = data.version ?? '0.0.0';
  if (v.startsWith('0.')) data.version = '1.0.0';
  if (data.version === '1.0.0') { data.assets = data.assets ?? {}; data.version = '1.1.0'; }
  if (data.version === '1.1.0') {
    const now = Date.now();
    const scene: Scene = {
      id: `scene_${now}`, name: 'Scene 1', duration: 2.0, objects: [],
      camera: { keyframes: [{ time: 0, x: 0, y: 0, zoom: 1, easing: DEFAULT_EASING }] },
      events: [],
    };
    data.scenes = [scene]; data.activeSceneId = scene.id; data.version = '1.2.0';
  }
  if (data.version === '1.2.0') {
    data.exportSettings = data.exportSettings ?? { format: 'webm', fps: 30, width: 1280, height: 720, bitrate: 5_000_000 };
    data.version = '1.3.0';
  }
  if (data.version === '1.3.0') {
    const fixEasing = (e: any): Easing => (typeof e === 'string' ? { type: e as any } : e ?? { type: 'easeInOut' });
    for (const scene of data.scenes ?? []) {
      for (const kf of scene.camera?.keyframes ?? []) kf.easing = fixEasing(kf.easing);
      for (const obj of scene.objects ?? []) for (const kf of obj.path ?? []) kf.easing = fixEasing(kf.easing);
    }
    for (const c of data.characters ?? []) {
      c.ikChains = c.ikChains ?? [];
      for (const kf of c.clip?.keyframes ?? []) kf.easing = fixEasing(kf.easing);
    }
    data.version = '1.4.0';
  }
  if (data.version === '1.4.0') {
    for (const scene of data.scenes ?? []) scene.events = scene.events ?? [];
    data.version = '1.5.0';
  }
  if (data.version === '1.5.0') {
    for (const c of data.characters ?? []) {
      if (c.clip) {
        c.clips = { [c.clip.id]: c.clip };
        c.activeClipId = c.clip.id;
        delete c.clip;
      }
      if (!c.clips) c.clips = {};
      if (!c.activeClipId) c.activeClipId = Object.keys(c.clips)[0] || 'idle';
    }
    for (const scene of data.scenes ?? []) {
      for (const obj of scene.objects ?? []) {
        if (obj.type === 'character' && !obj.clipId) {
          const char = data.characters.find((c: any) => c.id === obj.characterId);
          if (char) obj.clipId = char.activeClipId;
        }
      }
    }
    data.version = '2.0.0';
  }
  if (data.version !== CURRENT_VERSION) {
    console.warn(`[migrate] project ${data.version} ≠ engine ${CURRENT_VERSION}`);
  }
  return data;
}

function validate(data: any): void {
  if (!data || typeof data !== 'object') throw new Error('ساختار نامعتبر');
  if (!Array.isArray(data.characters) || !data.characters.length) throw new Error('پروژه حداقل یک کاراکتر لازم داره');
  for (const c of data.characters) {
    if (!c.id || !c.bones || !c.rootBoneId || !c.clips) throw new Error(`کاراکتر ${c.id ?? '?'} ساختار نامعتبر`);
  }
  if (!data.characters.find((c: any) => c.id === data.activeCharacterId)) throw new Error('activeCharacterId معتبر نیست');
  data.assets = data.assets ?? {};
  if (!Array.isArray(data.scenes) || !data.scenes.length) throw new Error('پروژه حداقل یک صحنه لازم داره');
  if (!data.scenes.find((s: any) => s.id === data.activeSceneId)) throw new Error('activeSceneId معتبر نیست');
  for (const s of data.scenes) s.events = s.events ?? [];
}
''',

"src/core/sampleAnimations.ts": r'''import type { Character, AnimationClip, Keyframe, Pose, Easing } from './types';

function makeKeyframe(time: number, angles: Record<string, number>, character: Character, easing: Easing = { type: 'easeInOut' }): Keyframe {
  const poses: Record<string, Pose> = {};
  for (const [id, bone] of Object.entries(character.bones)) {
    poses[id] = { boneId: id, angle: angles[id] ?? bone.angle, position: { ...bone.position } };
  }
  return { time, poses, easing };
}

function baseAngles(character: Character): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [id, b] of Object.entries(character.bones)) out[id] = b.angle;
  return out;
}

export function makeIdleClip(character: Character): AnimationClip {
  const base = baseAngles(character);
  const kf0 = makeKeyframe(0, base, character);
  const breathe = { ...base };
  if (breathe['spine'] !== undefined) breathe['spine'] += 0.02;
  if (breathe['head'] !== undefined) breathe['head'] -= 0.02;
  const kf1 = makeKeyframe(1.0, breathe, character);
  const kf2 = makeKeyframe(2.0, base, character);
  return { id: 'idle', name: 'idle', duration: 2.0, loop: true, keyframes: [kf0, kf1, kf2] };
}

export function makeWalkClip(character: Character): AnimationClip {
  const base = baseAngles(character);
  const legUpperL = base['upperLegL'] !== undefined ? 'upperLegL' : (base['legL'] ? 'legL' : null);
  const legUpperR = base['upperLegR'] !== undefined ? 'upperLegR' : (base['legR'] ? 'legR' : null);
  const legLowerL = base['lowerLegL'] !== undefined ? 'lowerLegL' : null;
  const legLowerR = base['lowerLegR'] !== undefined ? 'lowerLegR' : null;
  const armL = base['upperArmL'] !== undefined ? 'upperArmL' : (base['armL'] ? 'armL' : null);
  const armR = base['upperArmR'] !== undefined ? 'upperArmR' : (base['armR'] ? 'armR' : null);

  const phase1 = { ...base };
  if (legUpperL) phase1[legUpperL] = Math.PI / 2 + 0.6;
  if (legUpperR) phase1[legUpperR] = Math.PI / 2 - 0.6;
  if (legLowerL) phase1[legLowerL] = -0.3;
  if (legLowerR) phase1[legLowerR] = 0.3;
  if (armL) phase1[armL] = Math.PI / 2 + 0.5;
  if (armR) phase1[armR] = Math.PI / 2 - 0.5;
  if (phase1['spine']) phase1['spine'] += 0.05;
  if (phase1['head']) phase1['head'] -= 0.05;

  const phase2 = { ...base };
  if (legUpperL) phase2[legUpperL] = Math.PI / 2 + 0.15;
  if (legUpperR) phase2[legUpperR] = Math.PI / 2 - 0.15;
  if (legLowerL) phase2[legLowerL] = 0;
  if (legLowerR) phase2[legLowerR] = 0;
  if (armL) phase2[armL] = Math.PI / 2 + 0.15;
  if (armR) phase2[armR] = Math.PI / 2 - 0.15;

  const phase3 = { ...base };
  if (legUpperL) phase3[legUpperL] = Math.PI / 2 - 0.6;
  if (legUpperR) phase3[legUpperR] = Math.PI / 2 + 0.6;
  if (legLowerL) phase3[legLowerL] = 0.3;
  if (legLowerR) phase3[legLowerR] = -0.3;
  if (armL) phase3[armL] = Math.PI / 2 - 0.5;
  if (armR) phase3[armR] = Math.PI / 2 + 0.5;
  if (phase3['spine']) phase3['spine'] += 0.05;
  if (phase3['head']) phase3['head'] -= 0.05;

  const phase4 = { ...base };
  if (legUpperL) phase4[legUpperL] = Math.PI / 2 - 0.15;
  if (legUpperR) phase4[legUpperR] = Math.PI / 2 + 0.15;
  if (armL) phase4[armL] = Math.PI / 2 - 0.15;
  if (armR) phase4[armR] = Math.PI / 2 + 0.15;

  return {
    id: 'walk', name: 'walk', duration: 1.0, loop: true,
    keyframes: [
      makeKeyframe(0.0, phase1, character), makeKeyframe(0.25, phase2, character),
      makeKeyframe(0.5, phase3, character), makeKeyframe(0.75, phase4, character),
      makeKeyframe(1.0, phase1, character)
    ]
  };
}

export function makeRunClip(character: Character): AnimationClip {
  const base = baseAngles(character);
  const legL = base['upperLegL'] !== undefined ? 'upperLegL' : 'legL';
  const legR = base['upperLegR'] !== undefined ? 'upperLegR' : 'legR';
  const armL = base['upperArmL'] !== undefined ? 'upperArmL' : 'armL';
  const armR = base['upperArmR'] !== undefined ? 'upperArmR' : 'armR';

  const lean = { ...base };
  if (lean['spine']) lean['spine'] += 0.25;
  if (lean['chest']) lean['chest'] += 0.15;

  const phaseA = { ...lean };
  if (phaseA[legL]) phaseA[legL] = Math.PI / 2 + 1.0;
  if (phaseA[legR]) phaseA[legR] = Math.PI / 2 - 0.8;
  if (phaseA[armL]) phaseA[armL] = Math.PI / 2 + 0.9;
  if (phaseA[armR]) phaseA[armR] = Math.PI / 2 - 0.9;

  const phaseB = { ...lean };
  if (phaseB[legL]) phaseB[legL] = Math.PI / 2 - 0.8;
  if (phaseB[legR]) phaseB[legR] = Math.PI / 2 + 1.0;
  if (phaseB[armL]) phaseB[armL] = Math.PI / 2 - 0.9;
  if (phaseB[armR]) phaseB[armR] = Math.PI / 2 + 0.9;

  return {
    id: 'run', name: 'run', duration: 0.6, loop: true,
    keyframes: [makeKeyframe(0.0, phaseA, character), makeKeyframe(0.3, phaseB, character), makeKeyframe(0.6, phaseA, character)]
  };
}

export function makeJumpClip(character: Character): AnimationClip {
  const base = baseAngles(character);
  const legL = base['legL'] ? 'legL' : 'upperLegL';
  const legR = base['legR'] ? 'legR' : 'upperLegR';

  const crouch = { ...base };
  if (crouch[legL]) crouch[legL] = Math.PI / 2 + 0.6;
  if (crouch[legR]) crouch[legR] = Math.PI / 2 - 0.6;
  if (crouch['spine']) crouch['spine'] += 0.2;

  const airborne = { ...base };
  if (airborne[legL]) airborne[legL] = Math.PI / 2 - 0.3;
  if (airborne[legR]) airborne[legR] = Math.PI / 2 + 0.3;
  if (airborne['spine']) airborne['spine'] -= 0.1;

  return {
    id: 'jump', name: 'jump', duration: 1.1, loop: false,
    keyframes: [
      makeKeyframe(0.0, base, character), makeKeyframe(0.2, crouch, character, { type: 'easeOut' }),
      makeKeyframe(0.4, airborne, character, { type: 'easeOut' }), makeKeyframe(0.7, airborne, character, { type: 'easeIn' }),
      makeKeyframe(0.9, crouch, character, { type: 'easeIn' }), makeKeyframe(1.1, base, character, { type: 'easeOut' })
    ]
  };
}

export function makeWaveClip(character: Character): AnimationClip {
  const base = baseAngles(character);
  const armR = base['upperArmR'] !== undefined ? 'upperArmR' : 'armR';
  const lowerR = base['lowerArmR'] !== undefined ? 'lowerArmR' : null;

  const raised = { ...base };
  if (raised[armR]) raised[armR] = -Math.PI / 2 + 0.3;
  if (lowerR && raised[lowerR]) raised[lowerR] = 0.5;

  const raised2 = { ...raised };
  if (lowerR && raised2[lowerR]) raised2[lowerR] = -0.5;

  return {
    id: 'wave', name: 'wave', duration: 1.5, loop: false,
    keyframes: [
      makeKeyframe(0.0, base, character), makeKeyframe(0.3, raised, character, { type: 'easeOut' }),
      makeKeyframe(0.6, raised2, character), makeKeyframe(0.9, raised, character),
      makeKeyframe(1.2, raised2, character), makeKeyframe(1.5, base, character, { type: 'easeIn' })
    ]
  };
}

export function makeAttackClip(character: Character): AnimationClip {
  const base = baseAngles(character);
  const armR = base['upperArmR'] !== undefined ? 'upperArmR' : 'armR';

  const windup = { ...base };
  if (windup[armR]) windup[armR] = -Math.PI / 2 - 0.5;

  const strike = { ...base };
  if (strike[armR]) strike[armR] = Math.PI / 2 + 0.5;
  if (strike['spine']) strike['spine'] += 0.3;

  return {
    id: 'attack', name: 'attack', duration: 0.6, loop: false,
    keyframes: [
      makeKeyframe(0.0, base, character), makeKeyframe(0.15, windup, character, { type: 'easeOut' }),
      makeKeyframe(0.3, strike, character, { type: 'easeIn' }), makeKeyframe(0.6, base, character, { type: 'easeOut' })
    ]
  };
}

export function makeFallClip(character: Character): AnimationClip {
  const base = baseAngles(character);
  const tilt = { ...base };
  if (tilt['spine']) tilt['spine'] = 0.3;
  if (tilt['head']) tilt['head'] = -0.2;

  const ground = { ...base };
  if (ground['spine']) ground['spine'] = Math.PI / 2;
  if (ground['head']) ground['head'] = 0;

  return {
    id: 'fall', name: 'fall', duration: 1.0, loop: false,
    keyframes: [makeKeyframe(0.0, base, character), makeKeyframe(0.4, tilt, character, { type: 'easeIn' }), makeKeyframe(1.0, ground, character, { type: 'easeOut' })]
  };
}

export function makeFlyClip(character: Character): AnimationClip {
  const base = baseAngles(character);
  const wingTL = base['wingTopL'] ? 'wingTopL' : null;
  const wingTR = base['wingTopR'] ? 'wingTopR' : null;
  const wingBL = base['wingBotL'] ? 'wingBotL' : null;
  const wingBR = base['wingBotR'] ? 'wingBotR' : null;

  const up = { ...base };
  if (wingTL) up[wingTL] = -Math.PI / 2 - 0.6;
  if (wingTR) up[wingTR] = Math.PI / 2 + 0.6;
  if (wingBL) up[wingBL] = 0.2;
  if (wingBR) up[wingBR] = -0.2;

  const down = { ...base };
  if (wingTL) down[wingTL] = -Math.PI / 2 + 0.4;
  if (wingTR) down[wingTR] = Math.PI / 2 - 0.4;
  if (wingBL) down[wingBL] = -0.2;
  if (wingBR) down[wingBR] = 0.2;

  return {
    id: 'fly', name: 'fly', duration: 1.0, loop: true,
    keyframes: [
      makeKeyframe(0.0, up, character), makeKeyframe(0.25, base, character),
      makeKeyframe(0.5, down, character), makeKeyframe(0.75, base, character), makeKeyframe(1.0, up, character)
    ]
  };
}

export interface ClipLibrary { [clipId: string]: AnimationClip; }

export function getAllSampleClips(character: Character): ClipLibrary {
  const clips: ClipLibrary = {};
  clips.idle = makeIdleClip(character);
  clips.walk = makeWalkClip(character);
  clips.run = makeRunClip(character);
  clips.jump = makeJumpClip(character);
  clips.wave = makeWaveClip(character);
  clips.attack = makeAttackClip(character);
  clips.fall = makeFallClip(character);
  if (character.bones['wingTopL']) clips.fly = makeFlyClip(character);
  return clips;
}

export function applyDefaultAnimation(character: Character): Character { return character; }
export function decorateCharacterWithClips(character: Character, clipIds: string[]): Character { return character; }
export function buildClipLibrary(character: Character): Record<string, AnimationClip> { return getAllSampleClips(character); }
''',

"src/core/sampleCharacters.ts": r'''import type { Character, Bone, IKChain } from './types';

interface BoneDef { id: string; name: string; parentId: string | null; length: number; angle: number; position: { x: number; y: number }; }
function makeBones(defs: BoneDef[]): Record<string, Bone> {
  const out: Record<string, Bone> = {};
  for (const d of defs) out[d.id] = { ...d };
  return out;
}

export function makeStickman(): Character {
  const bones = makeBones([
    { id: 'root',  name: 'root',  parentId: null,    length: 0,  angle: 0, position: { x: 0, y: 0 } },
    { id: 'spine', name: 'spine', parentId: 'root',  length: 80, angle: -Math.PI / 2, position: { x: 0, y: 0 } },
    { id: 'neck',  name: 'neck',  parentId: 'spine', length: 40, angle: 0, position: { x: 0, y: 0 } },
    { id: 'head',  name: 'head',  parentId: 'neck',  length: 30, angle: 0, position: { x: 0, y: 0 } },
    { id: 'armL',  name: 'armL',  parentId: 'spine', length: 60, angle: Math.PI / 2 + 0.3, position: { x: 0, y: -60 } },
    { id: 'armR',  name: 'armR',  parentId: 'spine', length: 60, angle: Math.PI / 2 - 0.3, position: { x: 0, y: -60 } },
    { id: 'legL',  name: 'legL',  parentId: 'root',  length: 70, angle: Math.PI / 2 + 0.2, position: { x: -10, y: 80 } },
    { id: 'legR',  name: 'legR',  parentId: 'root',  length: 70, angle: Math.PI / 2 - 0.2, position: { x: 10, y: 80 } },
  ]);
  return { id: 'char_stickman', name: 'Stickman', bones, rootBoneId: 'root', clips: {}, activeClipId: 'idle', ikChains: [] };
}

export function makeFullHuman(): Character {
  const bones = makeBones([
    { id: 'root',      name: 'root',      parentId: null,        length: 0,   angle: 0,              position: { x: 0, y: 0 } },
    { id: 'hip',       name: 'hip',       parentId: 'root',      length: 20,  angle: -Math.PI / 2,   position: { x: 0, y: 0 } },
    { id: 'spine',     name: 'spine',     parentId: 'hip',       length: 70,  angle: 0,              position: { x: 0, y: 0 } },
    { id: 'chest',     name: 'chest',     parentId: 'spine',     length: 30,  angle: 0,              position: { x: 0, y: 0 } },
    { id: 'neck',      name: 'neck',      parentId: 'chest',     length: 20,  angle: 0,              position: { x: 0, y: 0 } },
    { id: 'head',      name: 'head',      parentId: 'neck',      length: 35,  angle: 0,              position: { x: 0, y: 0 } },
    { id: 'shoulderL', name: 'shoulderL', parentId: 'chest',     length: 15,  angle: Math.PI - 0.4,  position: { x: 0, y: -10 } },
    { id: 'upperArmL', name: 'upperArmL', parentId: 'shoulderL', length: 45,  angle: 0.4,            position: { x: 0, y: 0 } },
    { id: 'lowerArmL', name: 'lowerArmL', parentId: 'upperArmL', length: 40,  angle: 0.3,            position: { x: 0, y: 0 } },
    { id: 'shoulderR', name: 'shoulderR', parentId: 'chest',     length: 15,  angle: 0.4,            position: { x: 0, y: -10 } },
    { id: 'upperArmR', name: 'upperArmR', parentId: 'shoulderR', length: 45,  angle: -0.4,           position: { x: 0, y: 0 } },
    { id: 'lowerArmR', name: 'lowerArmR', parentId: 'upperArmR', length: 40,  angle: -0.3,           position: { x: 0, y: 0 } },
    { id: 'upperLegL', name: 'upperLegL', parentId: 'hip',       length: 55,  angle: Math.PI / 2 + 0.1, position: { x: -12, y: 0 } },
    { id: 'lowerLegL', name: 'lowerLegL', parentId: 'upperLegL', length: 55,  angle: -0.1,           position: { x: 0, y: 0 } },
    { id: 'footL',     name: 'footL',     parentId: 'lowerLegL', length: 25,  angle: Math.PI / 2,    position: { x: 0, y: 0 } },
    { id: 'upperLegR', name: 'upperLegR', parentId: 'hip',       length: 55,  angle: Math.PI / 2 - 0.1, position: { x: 12, y: 0 } },
    { id: 'lowerLegR', name: 'lowerLegR', parentId: 'upperLegR', length: 55,  angle: 0.1,            position: { x: 0, y: 0 } },
    { id: 'footR',     name: 'footR',     parentId: 'lowerLegR', length: 25,  angle: Math.PI / 2,    position: { x: 0, y: 0 } },
  ]);
  const ikChains: IKChain[] = [
    { id: 'ik_armL', name: 'بازوی چپ', boneIds: ['upperArmL', 'lowerArmL'], endBoneId: 'lowerArmL', enabled: false },
    { id: 'ik_armR', name: 'بازوی راست', boneIds: ['upperArmR', 'lowerArmR'], endBoneId: 'lowerArmR', enabled: false },
    { id: 'ik_legL', name: 'پای چپ', boneIds: ['upperLegL', 'lowerLegL'], endBoneId: 'lowerLegL', enabled: true },
    { id: 'ik_legR', name: 'پای راست', boneIds: ['upperLegR', 'lowerLegR'], endBoneId: 'lowerLegR', enabled: true },
  ];
  return { id: 'char_fullhuman', name: 'Full Human', bones, rootBoneId: 'root', clips: {}, activeClipId: 'idle', ikChains };
}

export function makeRobot(): Character {
  const bones = makeBones([
    { id: 'root',     name: 'root',     parentId: null,       length: 0,   angle: 0,               position: { x: 0, y: 0 } },
    { id: 'body',     name: 'body',     parentId: 'root',     length: 90,  angle: -Math.PI / 2,    position: { x: 0, y: 0 } },
    { id: 'headBase', name: 'headBase', parentId: 'body',     length: 30,  angle: 0,               position: { x: 0, y: 0 } },
    { id: 'head',     name: 'head',     parentId: 'headBase', length: 40,  angle: 0,               position: { x: 0, y: 0 } },
    { id: 'antenna',  name: 'antenna',  parentId: 'head',     length: 25,  angle: 0,               position: { x: 0, y: 0 } },
    { id: 'armMountL', name: 'armMountL', parentId: 'body',   length: 10,  angle: Math.PI - 0.2,   position: { x: 0, y: -30 } },
    { id: 'armL',      name: 'armL',      parentId: 'armMountL', length: 55, angle: 0.2,            position: { x: 0, y: 0 } },
    { id: 'handL',     name: 'handL',     parentId: 'armL',   length: 20,  angle: 0,               position: { x: 0, y: 0 } },
    { id: 'armMountR', name: 'armMountR', parentId: 'body',   length: 10,  angle: 0.2,             position: { x: 0, y: -30 } },
    { id: 'armR',      name: 'armR',      parentId: 'armMountR', length: 55, angle: -0.2,           position: { x: 0, y: 0 } },
    { id: 'handR',     name: 'handR',     parentId: 'armR',   length: 20,  angle: 0,               position: { x: 0, y: 0 } },
    { id: 'legL',      name: 'legL',      parentId: 'root',   length: 75,  angle: Math.PI / 2 + 0.1, position: { x: -15, y: 90 } },
    { id: 'legR',      name: 'legR',      parentId: 'root',   length: 75,  angle: Math.PI / 2 - 0.1, position: { x: 15, y: 90 } },
  ]);
  return { id: 'char_robot', name: 'Robot', bones, rootBoneId: 'root', clips: {}, activeClipId: 'idle', ikChains: [] };
}

export function makeBird(): Character {
  const bones = makeBones([
    { id: 'root',  name: 'root',  parentId: null,    length: 0,   angle: 0,             position: { x: 0, y: 0 } },
    { id: 'body',  name: 'body',  parentId: 'root',  length: 50,  angle: 0,             position: { x: 0, y: 0 } },
    { id: 'head',  name: 'head',  parentId: 'body',  length: 25,  angle: 0,             position: { x: 0, y: -20 } },
    { id: 'beak',  name: 'beak',  parentId: 'head',  length: 15,  angle: 0,             position: { x: 0, y: 0 } },
    { id: 'wingTopL', name: 'wingTopL', parentId: 'body', length: 60, angle: -Math.PI / 2, position: { x: -10, y: 0 } },
    { id: 'wingBotL', name: 'wingBotL', parentId: 'wingTopL', length: 50, angle: 0,       position: { x: 0, y: 0 } },
    { id: 'wingTopR', name: 'wingTopR', parentId: 'body', length: 60, angle: Math.PI / 2,  position: { x: 10, y: 0 } },
    { id: 'wingBotR', name: 'wingBotR', parentId: 'wingTopR', length: 50, angle: 0,       position: { x: 0, y: 0 } },
    { id: 'tail',  name: 'tail',  parentId: 'body',  length: 40,  angle: Math.PI,       position: { x: 0, y: 0 } },
  ]);
  return { id: 'char_bird', name: 'Bird', bones, rootBoneId: 'root', clips: {}, activeClipId: 'idle', ikChains: [] };
}

export function getAllSampleCharacters(): Character[] {
  return [makeStickman(), makeFullHuman(), makeRobot(), makeBird()];
}
''',

"src/core/sampleLoader.ts": r'''import type { Project, Character } from './types';
import { CURRENT_VERSION } from './serialization';
import { makeStickman, makeFullHuman, makeRobot, makeBird } from './sampleCharacters';
import { getAllSampleClips } from './sampleAnimations';
import { makeSampleScene, makeSampleMapDataUrl } from './sampleScene';

export function buildSampleProject(): Project {
  const now = Date.now();
  const characters: Character[] = [makeStickman(), makeFullHuman(), makeRobot(), makeBird()];
  for (const c of characters) {
    c.clips = getAllSampleClips(c);
    c.activeClipId = 'idle';
  }
  const mapAssetId = 'img_sample_map';
  const assets: Record<string, string> = { [mapAssetId]: makeSampleMapDataUrl() };
  const scene = makeSampleScene(characters[1], characters[2], mapAssetId);
  return {
    version: CURRENT_VERSION, id: crypto.randomUUID?.() ?? `sample_${now}`,
    name: 'Sample Project', createdAt: now, updatedAt: now,
    characters, activeCharacterId: characters[1].id,
    scenes: [scene], activeSceneId: scene.id, assets,
    exportSettings: { format: 'webm', fps: 30, width: 1280, height: 720, bitrate: 5_000_000 },
  };
}

export function getClipsForCharacter(characterId: string, project: Project): Record<string, any> {
  const char = project.characters.find((c) => c.id === characterId);
  return char ? char.clips : {};
}
''',

"src/core/gameExporter.ts": r'''import type { Project, Scene } from './types';

export function exportToGameHTML(project: Project): string {
  const scene = project.scenes.find((s) => s.id === project.activeSceneId)!;
  const gameData = buildGameData(project, scene);
  return `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(project.name)} — Game</title>
<style>
  body { margin:0; background:#0a0a0a; color:#eee; font-family:Tahoma,monospace; overflow:hidden; }
  #game { display:flex; flex-direction:column; height:100vh; }
  #viewport { flex:1; position:relative; background:#87ceeb; }
  canvas { display:block; width:100%; height:100%; image-rendering:pixelated; }
  #hud { position:absolute; top:12px; left:12px; background:rgba(0,0,0,.6); padding:8px 14px; border-radius:8px; font-size:13px; z-index:10; color:#fff; }
  #controls { position:absolute; bottom:12px; right:12px; background:rgba(0,0,0,.6); padding:8px 14px; border-radius:8px; font-size:11px; color:#aaa; line-height:1.6; z-index:10; }
  #controls kbd { background:#333; padding:1px 6px; border-radius:3px; color:#fff; }
</style>
</head>
<body>
<div id="game"><div id="viewport"><canvas id="c"></canvas>
<div id="hud"><div>🎮 ${escapeHtml(project.name)}</div><div style="font-size:10px;color:#888;margin-top:4px" id="hud-pos">x: 0 y: 0</div></div>
<div id="controls"><div><kbd>← →</kbd> حرکت</div><div><kbd>Space</kbd> پرش</div></div>
</div></div>
<script>
const GAME_DATA = ${JSON.stringify(gameData)};
const cv = document.getElementById('c');
const W = 640, H = 360, LW = 480, LH = Math.round(H * LW / W);
cv.width = LW; cv.height = LH;
const ctx = cv.getContext('2d');
const CAM = { x: 0 };
const P = { x: GAME_DATA.playerStart.x, y: GAME_DATA.playerStart.y, w: 32, h: 48, dx: 0, dy: 0, ground: false, dir: 1, clipTime: 0, activeClip: 'idle', scale: 1 };
const keys = {};
window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (['ArrowLeft','ArrowRight','ArrowUp','Space'].includes(e.code)) e.preventDefault();
});
window.addEventListener('keyup', e => keys[e.code] = false);
const GY = 280;
const solids = GAME_DATA.solids || [];
function mv(b) {
  b.x += b.dx;
  for (const s of solids) {
    if (b.x < s.x + s.w && b.x + b.w > s.x && b.y < s.y + s.h && b.y + b.h > s.y) {
      if (b.dx > 0) b.x = s.x - b.w; else if (b.dx < 0) b.x = s.x + s.w;
      b.dx = 0;
    }
  }
  b.y += b.dy; b.ground = false;
  for (const s of solids) {
    if (b.x < s.x + s.w && b.x + b.w > s.x && b.y < s.y + s.h && b.y + b.h > s.y) {
      if (b.dy > 0) { b.y = s.y - b.h; b.dy = 0; b.ground = true; }
      else if (b.dy < 0) { b.y = s.y + s.h; b.dy = 0; }
    }
  }
}
function samplePose(clips, clipId, time) {
  const clip = clips[clipId];
  if (!clip) return {};
  const kfs = clip.keyframes;
  if (kfs.length === 0) return {};
  if (kfs.length === 1) return kfs[0].poses;
  const t = time % clip.duration;
  for (let i = 0; i < kfs.length - 1; i++) {
    const a = kfs[i], b = kfs[i+1];
    if (t >= a.time && t <= b.time) {
      const span = b.time - a.time || 1;
      const alpha = (t - a.time) / span;
      const out = {};
      for (const id of Object.keys(a.poses)) {
        const p1 = a.poses[id], p2 = b.poses[id];
        if (!p1 || !p2) continue;
        out[id] = {
          angle: p1.angle + (p2.angle - p1.angle) * alpha,
          position: { x: p1.position.x + (p2.position.x - p1.position.x) * alpha, y: p1.position.y + (p2.position.y - p1.position.y) * alpha }
        };
      }
      return out;
    }
  }
  return kfs[kfs.length-1].poses;
}
function drawCharacter(char, x, y, dir, clipTime, clipId) {
  const pose = samplePose(char.clips, clipId, clipTime);
  const world = {};
  const visit = (boneId, parentAngle, parentEnd) => {
    const b = char.bones[boneId];
    if (!b) return;
    const p = pose[boneId];
    const angle = p?.angle ?? b.angle;
    const pos = p?.position ?? b.position;
    let start, aw;
    if (b.parentId === null) { start = { x: pos.x, y: pos.y }; aw = angle; }
    else { start = { x: parentEnd.x + pos.x, y: parentEnd.y + pos.y }; aw = parentAngle + angle; }
    const end = { x: start.x + Math.cos(aw) * b.length, y: start.y + Math.sin(aw) * b.length };
    world[boneId] = { start, end, aw, len: b.length };
    for (const childId of Object.keys(char.bones)) {
      if (char.bones[childId].parentId === boneId) visit(childId, aw, end);
    }
  };
  visit(char.rootBoneId, 0, { x: 0, y: 0 });
  for (const b of Object.values(world)) {
    if (b.len === 0) continue;
    const x1 = (x + b.start.x * P.scale * dir) * (LW/W);
    const y1 = (y + b.start.y * P.scale) * (LH/H);
    const x2 = (x + b.end.x * P.scale * dir) * (LW/W);
    const y2 = (y + b.end.y * P.scale) * (LH/H);
    ctx.strokeStyle = '#4a9eff'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.fillStyle = '#ffcc00'; ctx.beginPath(); ctx.arc(x1, y1, 4, 0, Math.PI * 2); ctx.fill();
  }
}
function update() {
  const sp = 4; P.dx = 0;
  if (keys['ArrowLeft'] || keys['KeyA']) { P.dx = -sp; P.dir = -1; }
  if (keys['ArrowRight'] || keys['KeyD']) { P.dx = sp; P.dir = 1; }
  if (keys['Space'] && P.ground) P.dy = -14;
  P.dy = Math.min(16, P.dy + 0.7);
  mv(P);
  if (P.ground && Math.abs(P.dx) > 0.1) P.activeClip = 'walk';
  else if (!P.ground) P.activeClip = 'jump';
  else P.activeClip = 'idle';
  P.clipTime += 1/60;
  CAM.x = P.x - W/2;
  document.getElementById('hud-pos').textContent = 'x: ' + P.x.toFixed(0) + ' y: ' + P.y.toFixed(0) + ' clip: ' + P.activeClip;
}
function render() {
  const grd = ctx.createLinearGradient(0, 0, 0, LH);
  grd.addColorStop(0, '#87ceeb'); grd.addColorStop(1, '#b0e0e6');
  ctx.fillStyle = grd; ctx.fillRect(0, 0, LW, LH);
  ctx.fillStyle = '#7cc47c'; ctx.fillRect(0, GY * (LH/H), LW, LH);
  for (const s of solids) {
    const sx = ((s.x - CAM.x) * (LW/W)), sy = s.y * (LH/H), sw = s.w * (LW/W), sh = s.h * (LH/H);
    if (sx + sw < 0 || sx > LW) continue;
    ctx.fillStyle = s.color || '#8b6f47'; ctx.fillRect(sx, sy, sw, sh);
    ctx.strokeStyle = '#5d4a30'; ctx.lineWidth = 2; ctx.strokeRect(sx, sy, sw, sh);
  }
  const char = GAME_DATA.characters[0];
  if (char) drawCharacter(char, P.x - CAM.x, P.y, P.dir, P.clipTime, P.activeClip);
}
let last = null, acc = 0;
const step = 1000/60;
function loop(t) {
  requestAnimationFrame(loop);
  if (last === null) last = t;
  acc += Math.min(100, t - last); last = t;
  let n = 0;
  while (acc >= step && n < 5) { acc -= step; n++; update(); }
  render();
}
requestAnimationFrame(loop);
window.__game = { P, CAM, GAME_DATA };
</script>
</body>
</html>`;
}

function buildGameData(project: Project, scene: Scene) {
  const characters = project.characters
    .filter((c) => scene.objects.some((o) => o.type === 'character' && o.characterId === c.id))
    .map((c) => ({ id: c.id, name: c.name, bones: c.bones, rootBoneId: c.rootBoneId, clips: c.clips, activeClipId: c.activeClipId }));
  const solids: any[] = [{ x: 0, y: 280, w: 3000, h: 80, color: '#7cc47c' }];
  for (let i = 0; i < 5; i++) {
    solids.push({ x: 400 + i * 200, y: 220 - i * 20, w: 100, h: 20, color: '#8b6f47' });
  }
  return { projectName: project.name, characters, playerStart: { x: 100, y: 232 }, solids, camera: scene.camera };
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}
''',

}

# ═══════════════════════════════════════════════════════
# رفع خطاهای کوچک در فایل‌های موجود
# ═══════════════════════════════════════════════════════
def fix_small_errors(root: Path):
    # cameraUI.ts — easing string → object
    p = root / "src/ui/cameraUI.ts"
    if p.exists():
        content = p.read_text(encoding="utf-8")
        content = content.replace("easing: 'easeInOut'", "easing: { type: 'easeInOut' }")
        p.write_text(content, encoding="utf-8")
        print(f"  ✓ fixed: src/ui/cameraUI.ts (easing)")

    # sceneUI.ts
    p = root / "src/ui/sceneUI.ts"
    if p.exists():
        content = p.read_text(encoding="utf-8")
        content = content.replace("easing: 'easeInOut'", "easing: { type: 'easeInOut' }")
        p.write_text(content, encoding="utf-8")
        print(f"  ✓ fixed: src/ui/sceneUI.ts (easing)")

    # skeletonRenderer.ts — texture possibly undefined
    p = root / "src/render/skeletonRenderer.ts"
    if p.exists():
        content = p.read_text(encoding="utf-8")
        content = content.replace(
            "this.textureCache.set(imageId, texture);",
            "this.textureCache.set(imageId, texture!);"
        )
        content = content.replace(
            "entry = { sprite, imageId, texture };",
            "entry = { sprite, imageId, texture: texture! };"
        )
        content = content.replace(
            "this.boneSprites.set(id, entry);",
            "this.boneSprites.set(id, entry!);"
        )
        content = content.replace(
            "const s = entry.sprite;",
            "const s = entry!.sprite;"
        )
        p.write_text(content, encoding="utf-8")
        print(f"  ✓ fixed: src/render/skeletonRenderer.ts (texture types)")

    # sceneRenderer.ts
    p = root / "src/render/sceneRenderer.ts"
    if p.exists():
        content = p.read_text(encoding="utf-8")
        content = content.replace(
            "this.textureCache.set(mapObj.imageId, texture);",
            "this.textureCache.set(mapObj.imageId, texture!);"
        )
        p.write_text(content, encoding="utf-8")
        print(f"  ✓ fixed: src/render/sceneRenderer.ts (texture types)")

    # main.ts — store used before assigned
    p = root / "src/main.ts"
    if p.exists():
        content = p.read_text(encoding="utf-8")
        content = content.replace(
            "(window as any).__store = store;",
            "(window as any).__store = store!;"
        )
        content = content.replace(
            "(window as any).__engine = engine;",
            "(window as any).__engine = engine!;"
        )
        p.write_text(content, encoding="utf-8")
        print(f"  ✓ fixed: src/main.ts (store before assigned)")

# ═══════════════════════════════════════════════════════
# apply
# ═══════════════════════════════════════════════════════
def apply(root: Path):
    root = Path(root)
    print(f"\n📦 stage706 — اعمال clips library + رفع خطاهای تایپ\n")

    for rel, content in FILES.items():
        path = root / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        if path.exists():
            shutil.copy2(path, path.with_suffix(path.suffix + ".bak"))
        path.write_text(content, encoding="utf-8")
        print(f"  ✓ updated: {rel}")

    print()
    fix_small_errors(root)

    vite_cache = root / "node_modules/.vite"
    if vite_cache.exists():
        shutil.rmtree(vite_cache, ignore_errors=True)
        print("\n  ✓ Vite cache cleared")

    print("\n✅ stage706 done.")
    print("\n📋 قدم‌های بعدی:")
    print("  1. npm run build        (باید بدون خطا باشه)")
    print("  2. npm run deploy       (استقرار روی GitHub Pages)")