import type { Project, Character, Scene, Easing } from './types';
import { isTileMap } from './tileMap';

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
  for (const s of data.scenes) {
    s.events = s.events ?? [];
    if (s.tileMap !== undefined && !isTileMap(s.tileMap)) throw new Error('نقشهٔ کاشی نامعتبر است');
  }
}
