import type { Application } from 'pixi.js';
import type { ProjectStore } from '../core/projectStore';
import type { Scene, SceneCharacterObject, SceneLevelObject } from '../core/types';
import { sampleObjectPath } from '../core/scene';

export interface SceneDragOptions {
  app: Application;
  getStore: () => ProjectStore;
  getScene: () => Scene;
  getTime: () => number;
  getSelectedObject: () => string | null;
  onSelectObject: (id: string | null) => void;
  getCamera: () => { x: number; y: number; zoom: number };
  onChanged: () => void;
}

export function setupSceneDrag(opts: SceneDragOptions): void {
  const { app, getStore, getScene, getTime, getSelectedObject, onSelectObject, getCamera, onChanged } = opts;
  const stage = app.stage;
  stage.eventMode = 'static';
  stage.hitArea = app.screen;

  let dragging: { kind: 'character' | 'level'; objId: string; offsetX: number; offsetY: number } | null = null;

  function screenToWorld(sx: number, sy: number): { x: number; y: number } {
    const cam = getCamera();
    return {
      x: (sx - app.screen.width / 2) / cam.zoom + cam.x,
      y: (sy - app.screen.height / 2) / cam.zoom + cam.y,
    };
  }

  function pickObject(wp: { x: number; y: number }): SceneCharacterObject | SceneLevelObject | null {
    const scene = getScene();
    const time = getTime();
    const chars = scene.objects.filter((o) => o.type === 'character') as SceneCharacterObject[];
    // از بالا به پایین (zIndex بیشتر اول)
    const sorted = [...chars].sort((a, b) => b.zIndex - a.zIndex);
    for (const obj of sorted) {
      const t = sampleObjectPath(obj, time);
      const dx = wp.x - t.x;
      const dy = wp.y - (t.y - 40);
      if (Math.hypot(dx, dy) < 70) return obj;
    }
    const levels = scene.objects.filter((o) => o.type === 'level') as SceneLevelObject[];
    for (const obj of levels) {
      const cy = obj.kind === 'enemy' ? obj.y - 14 : obj.kind === 'spawn' ? obj.y - 22 : obj.y;
      if (Math.hypot(wp.x - obj.x, wp.y - cy) < 30) return obj;
    }
    return null;
  }

  stage.on('pointerdown', (e) => {
    // فقط در scene mode فعال
    const isScene = (window as any).__mode === 'scene';
    if (!isScene) return;
    const wp = screenToWorld(e.global.x, e.global.y);
    const hit = pickObject(wp);
    if (hit) {
      if (hit.type === 'level') {
        dragging = {
          kind: 'level',
          objId: hit.id,
          offsetX: wp.x - hit.x,
          offsetY: wp.y - hit.y,
        };
      } else {
        const t = sampleObjectPath(hit, getTime());
        dragging = {
          kind: 'character',
          objId: hit.id,
          offsetX: wp.x - t.x,
          offsetY: wp.y - t.y,
        };
      }
      onSelectObject(hit.id);
      app.canvas.style.cursor = 'grabbing';
    } else {
      onSelectObject(null);
    }
  });

  stage.on('pointermove', (e) => {
    const isScene = (window as any).__mode === 'scene';
    if (!isScene) return;
    if (!dragging) {
      const wp = screenToWorld(e.global.x, e.global.y);
      const hit = pickObject(wp);
      app.canvas.style.cursor = hit ? 'grab' : 'default';
      return;
    }
    const wp = screenToWorld(e.global.x, e.global.y);
    const scene = getScene();
    const found = scene.objects.find((o) => o.id === dragging!.objId);
    if (!found) return;
    const newX = wp.x - dragging.offsetX;
    const newY = wp.y - dragging.offsetY;
    if (dragging.kind === 'level' && found.type === 'level') {
      found.x = newX;
      found.y = newY;
      getStore().markDirty();
      onChanged();
      return;
    }
    const obj = found as SceneCharacterObject;
    // جابه‌جایی transform
    obj.transform.x = newX;
    obj.transform.y = newY;
    // آپدیت کی‌فریم فعلی path (اگه نزدیک باشه) یا اضافه کن
    const t = getTime();
    const near = obj.path.findIndex((k) => Math.abs(k.time - t) < 0.05);
    if (near >= 0) {
      obj.path[near].x = newX;
      obj.path[near].y = newY;
    }
    getStore().markDirty();
    onChanged();
  });

  const endDrag = () => {
    if (dragging) {
      dragging = null;
      app.canvas.style.cursor = 'default';
      onChanged();
    }
  };

  stage.on('pointerup', endDrag);
  stage.on('pointerupoutside', endDrag);
}
