import type { Application } from 'pixi.js';
import type { AnimationEngine } from '../core/engine';
import type { ProjectStore } from '../core/projectStore';
import { pickBoneByJoint } from '../core/skeleton';
import { handleIKDrag, getIKTargets } from './ikUI';

export interface BoneEditorOptions {
  app: Application;
  getEngine: () => AnimationEngine;
  getStore: () => ProjectStore;
  getOrigin: () => { x: number; y: number };
  onPoseChanged: () => void;
  onBoneSelected: (boneId: string | null) => void;
  isIKEnabled?: () => boolean;
}

const HIT_RADIUS = 18;
const IK_HIT_RADIUS = 22;

export function setupBoneEditor(opts: BoneEditorOptions): {
  getHovered: () => string | null;
  getSelected: () => string | null;
  selectBone: (boneId: string | null) => void;
  clearSelection: () => void;
} {
  const {
    app, getEngine, getStore, getOrigin, onPoseChanged, onBoneSelected,
    isIKEnabled
  } = opts;
  const stage = app.stage;
  stage.eventMode = 'static';
  stage.hitArea = app.screen;

  let hoveredBoneId: string | null = null;
  let selectedBoneId: string | null = null;
  let dragging: { boneId: string; startAngleWorld: number; pivotWorldAngle: number } | null = null;
  let ikDragging = false;

  function selectBone(boneId: string | null): void {
    selectedBoneId = boneId;
    onBoneSelected(boneId);
  }

  function toLocal(globalX: number, globalY: number) {
    const o = getOrigin();
    return { x: globalX - o.x, y: globalY - o.y };
  }

  stage.on('pointermove', (e) => {
    const p = toLocal(e.global.x, e.global.y);
    const engine = getEngine();

    // IK drag در اولویت
    if (ikDragging || (isIKEnabled?.() && getIKTargets(engine).length > 0)) {
      const changed = handleIKDrag(engine, p, IK_HIT_RADIUS, onPoseChanged);
      if (changed) {
        ikDragging = true;
        app.canvas.style.cursor = 'grabbing';
        return;
      }
      ikDragging = false;
    }

    const world = engine.getWorldBones();

    if (dragging) {
      const bone = world[dragging.boneId];
      if (!bone) return;
      const currentWorldAngle = Math.atan2(p.y - bone.start.y, p.x - bone.start.x);
      const delta = currentWorldAngle - dragging.startAngleWorld;
      const newWorldAngle = dragging.pivotWorldAngle + delta;
      const parentAngle = bone.parentId && world[bone.parentId] ? world[bone.parentId].angleWorld : 0;
      const pose = { ...getLivePose(engine) };
      const base = pose[dragging.boneId] ?? engine.getCurrentBasePose()[dragging.boneId] ?? {
        angle: engine.character.bones[dragging.boneId].angle,
        position: { ...engine.character.bones[dragging.boneId].position },
      };
      pose[dragging.boneId] = { ...base, angle: newWorldAngle - parentAngle };
      setLivePose(engine, pose);
      onPoseChanged();
      return;
    }

    const hit = pickBoneByJoint(world, p, HIT_RADIUS);
    hoveredBoneId = hit ? hit.boneId : null;
    app.canvas.style.cursor = hit ? 'grab' : 'default';
  });

  stage.on('pointerdown', (e) => {
    const p = toLocal(e.global.x, e.global.y);
    const engine = getEngine();

    // اگه IK فعال بود، اول target رو چک کن
    if (isIKEnabled?.()) {
      const changed = handleIKDrag(engine, p, IK_HIT_RADIUS, onPoseChanged);
      if (changed) { ikDragging = true; return; }
    }

    const world = engine.getWorldBones();
    const hit = pickBoneByJoint(world, p, HIT_RADIUS);
    if (!hit) {
      selectBone(null);
      return;
    }
    selectBone(hit.boneId);
    const bone = world[hit.boneId];
    if (!bone || bone.length === 0) return;
    getStore().snapshot(`drag ${hit.boneId}`);
    dragging = {
      boneId: hit.boneId,
      startAngleWorld: Math.atan2(p.y - bone.start.y, p.x - bone.start.x),
      pivotWorldAngle: bone.angleWorld,
    };
    app.canvas.style.cursor = 'grabbing';
  });

  const endDrag = () => {
    if (dragging) {
      dragging = null;
      app.canvas.style.cursor = 'default';
      onPoseChanged();
    }
    ikDragging = false;
  };

  stage.on('pointerup', endDrag);
  stage.on('pointerupoutside', endDrag);

  return {
    getHovered: () => hoveredBoneId,
    getSelected: () => selectedBoneId,
    selectBone,
    clearSelection: () => selectBone(null),
  };
}

// live pose
const livePoses = new WeakMap<AnimationEngine, Record<string, { angle: number; position: { x: number; y: number } }>>();
export function setLivePose(engine: AnimationEngine, pose: Record<string, any>): void {
  livePoses.set(engine, pose);
}
export function getLivePose(engine: AnimationEngine) {
  return livePoses.get(engine) ?? null;
}
export function clearLivePose(engine: AnimationEngine): void {
  livePoses.delete(engine);
}
