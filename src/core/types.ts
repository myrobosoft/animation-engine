export interface Vec2 { x: number; y: number; }

export interface BoneSprite {
  imageId: string;
  scale: number;
  rotation: number;
  offset: Vec2;
  pivot?: Vec2;
  zIndex?: number;
}

export interface BoneConstraint {
  minAngle?: number;
  maxAngle?: number;
}

export interface IKChain {
  id: string;
  name: string;
  boneIds: string[];
  endBoneId: string;
  enabled: boolean;
  solver?: 'twoBone' | 'ccd';
  iterations?: number;
  pole?: Vec2 | null;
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
  constraint?: BoneConstraint;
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

export interface AnimationLayer {
  clipId: string;
  weight: number;
  enabled: boolean;
  rootBoneId?: string;
}

export interface CharacterPalette {
  /** رنگ استخوان‌ها (#RRGGBB) */
  bone: string;
  /** رنگ مفصل‌ها (#RRGGBB) */
  joint: string;
  /** رنگ حاشیه (#RRGGBB) */
  outline?: string;
}

export interface Character {
  id: string;
  name: string;
  bones: Record<string, Bone>;
  rootBoneId: string;
  clips: Record<string, AnimationClip>;
  activeClipId: string;
  animationLayers?: AnimationLayer[];
  ikChains: IKChain[];
  /** پالت رنگ مخصوص این کاراکتر */
  palette?: CharacterPalette;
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

export type LevelObjectKind = 'enemy' | 'coin' | 'spawn';

export interface SceneLevelObject {
  id: string;
  type: 'level';
  kind: LevelObjectKind;
  name: string;
  x: number;
  y: number;
  zIndex: number;
}

export type SceneObject = SceneCharacterObject | SceneMapObject | SceneLevelObject;

export interface CameraKeyframe {
  time: number;
  x: number;
  y: number;
  zoom: number;
  easing: Easing;
}
export interface Camera { keyframes: CameraKeyframe[]; }

export type TileLayerId = 'background' | 'midground' | 'foreground' | 'collision';

export interface TileLayer {
  parallax: number;
  cells: number[];
}

export interface TileMap {
  columns: number;
  rows: number;
  tileSize: number;
  layers: Record<TileLayerId, TileLayer>;
}

export interface Scene {
  id: string;
  name: string;
  duration: number;
  objects: SceneObject[];
  camera: Camera;
  events: SceneEvent[];
  tileMap?: TileMap;
}

export interface ExportSettings {
  format: 'webm' | 'mp4' | 'gif' | 'png';
  fps: number;
  width: number;
  height: number;
  bitrate: number;
  crf?: number;
  encoder?: 'auto' | 'ffmpeg' | 'mediarecorder';
}

export interface PixelHeroPalette {
  skin: string;
  shirt: string;
  pants: string;
  boots: string;
  hair: string;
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
  pixelHeroPalette?: PixelHeroPalette;
  /** سبک موسیقی پس‌زمینهٔ خروجی بازی (musicPresets.ts) */
  gameMusicStyle?: string;
  /** افکت Post-processing خروجی بازی (postFxPresets.ts) */
  gamePostFx?: string;
  /** نورپردازی/اتمسفر خروجی بازی (lightingPresets.ts) */
  gameLighting?: string;
  exportSettings?: ExportSettings;
}
