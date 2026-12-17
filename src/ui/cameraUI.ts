import type { ProjectStore } from '../core/projectStore';
import type { Scene } from '../core/types';
import { addCameraKeyframe, deleteCameraKeyframe, sampleCamera } from '../core/camera';

export interface CameraUIOptions {
  getStore: () => ProjectStore;
  getScene: () => Scene;
  getTime: () => number;
  onCameraChanged: () => void;
}

export function setupCameraUI(opts: CameraUIOptions): void {
  const { getStore, getScene, getTime, onCameraChanged } = opts;

  const btnAdd = document.getElementById('btnAddCameraKey') as HTMLButtonElement;
  const btnPreview = document.getElementById('btnPreviewCamera') as HTMLButtonElement;
  const btnReset = document.getElementById('btnResetCamera') as HTMLButtonElement;
  const zoomInput = document.getElementById('cameraZoom') as HTMLInputElement;

  btnAdd.addEventListener('click', () => {
    const store = getStore();
    const scene = getScene();
    store.snapshot('add camera keyframe');
    const state = sampleCamera(scene.camera, getTime());
    addCameraKeyframe(scene.camera, {
      time: getTime(),
      x: state.x,
      y: state.y,
      zoom: parseFloat(zoomInput.value) || 1,
      easing: { type: 'easeInOut' },
    });
    store.markDirty();
    onCameraChanged();
    toast(`کی‌فریم دوربین @ ${getTime().toFixed(2)}s`);
  });

  btnReset.addEventListener('click', () => {
    const store = getStore();
    const scene = getScene();
    store.snapshot('reset camera');
    scene.camera.keyframes = [{ time: 0, x: 0, y: 0, zoom: 1, easing: { type: 'easeInOut' } }];
    store.markDirty();
    onCameraChanged();
  });

  btnPreview.addEventListener('click', () => {
    // toggle play
    const btn = document.getElementById('btnPlay') as HTMLButtonElement;
    btn.click();
  });

  zoomInput.addEventListener('change', () => {
    const scene = getScene();
    const state = sampleCamera(scene.camera, getTime());
    // ذخیره‌ی zoom در نزدیک‌ترین کی‌فریم یا افزودن کی‌فریم جدید
    const store = getStore();
    store.snapshot('camera zoom');
    addCameraKeyframe(scene.camera, {
      time: getTime(),
      x: state.x,
      y: state.y,
      zoom: parseFloat(zoomInput.value) || 1,
      easing: { type: 'easeInOut' },
    });
    store.markDirty();
    onCameraChanged();
  });
}

function toast(msg: string, isError = false) {
  const el = document.getElementById('toast')!;
  el.textContent = msg;
  el.className = 'show' + (isError ? ' error' : '');
  setTimeout(() => (el.className = ''), 2000);
}