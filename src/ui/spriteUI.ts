import type { ProjectStore } from '../core/projectStore';
import type { AnimationEngine } from '../core/engine';

export interface SpriteUIOptions {
  getStore: () => ProjectStore;
  getEngine: () => AnimationEngine;
  getSelectedBone: () => string | null;
  onSpriteChanged: () => void;
}

export function setupSpriteUI(opts: SpriteUIOptions): void {
  const { getStore, getEngine, getSelectedBone, onSpriteChanged } = opts;

  const uploadInput = document.getElementById('spriteUpload') as HTMLInputElement;
  const btnUpload = document.getElementById('btnUploadSprite') as HTMLButtonElement;
  const btnRemove = document.getElementById('btnRemoveSprite') as HTMLButtonElement;
  const scaleInput = document.getElementById('spriteScale') as HTMLInputElement;
  const rotInput = document.getElementById('spriteRotation') as HTMLInputElement;
  const boneInfo = document.getElementById('selectedBoneInfo')!;

  btnUpload.addEventListener('click', () => {
    if (!getSelectedBone()) {
      toast('اول یک استخوان رو انتخاب کن', true);
      return;
    }
    uploadInput.click();
  });

  uploadInput.addEventListener('change', async () => {
    const file = uploadInput.files?.[0];
    if (!file) return;
    const boneId = getSelectedBone();
    if (!boneId) return;

    const dataUrl = await fileToDataUrl(file);
    const store = getStore();
    const engine = getEngine();
    const bone = engine.character.bones[boneId];

    store.snapshot(`sprite upload ${boneId}`);
    const imageId = store.addAsset(dataUrl);
    bone.sprite = {
      imageId,
      scale: parseFloat(scaleInput.value) || 1,
      rotation: ((parseFloat(rotInput.value) || 0) * Math.PI) / 180,
      offset: { x: 0, y: 0 },
    };
    store.markDirty();
    refreshSelectionUI();
    onSpriteChanged();
    uploadInput.value = '';
  });

  btnRemove.addEventListener('click', () => {
    const boneId = getSelectedBone();
    if (!boneId) return;
    const store = getStore();
    const bone = getEngine().character.bones[boneId];
    if (!bone.sprite) return;

    store.snapshot(`sprite remove ${boneId}`);
    store.removeAsset(bone.sprite.imageId);
    delete bone.sprite;
    store.markDirty();
    refreshSelectionUI();
    onSpriteChanged();
  });

  scaleInput.addEventListener('change', () => {
    const boneId = getSelectedBone();
    if (!boneId) return;
    const bone = getEngine().character.bones[boneId];
    if (!bone.sprite) return;
    bone.sprite.scale = parseFloat(scaleInput.value) || 1;
    getStore().markDirty();
    onSpriteChanged();
  });

  rotInput.addEventListener('change', () => {
    const boneId = getSelectedBone();
    if (!boneId) return;
    const bone = getEngine().character.bones[boneId];
    if (!bone.sprite) return;
    bone.sprite.rotation = ((parseFloat(rotInput.value) || 0) * Math.PI) / 180;
    getStore().markDirty();
    onSpriteChanged();
  });

  function refreshSelectionUI() {
    const boneId = getSelectedBone();
    if (!boneId) {
      boneInfo.textContent = 'هیچ استخوانی انتخاب نشده';
      btnRemove.disabled = true;
      return;
    }
    const bone = getEngine().character.bones[boneId];
    const hasSprite = !!bone.sprite;
    boneInfo.textContent = `${bone.name} ${hasSprite ? '🖼' : '·'}`;
    btnRemove.disabled = !hasSprite;
    if (bone.sprite) {
      scaleInput.value = String(bone.sprite.scale);
      rotInput.value = String(Math.round((bone.sprite.rotation * 180) / Math.PI));
    }
  }

  // API برای صدا زدن از بیرون
  (window as any).__refreshSpriteUI = refreshSelectionUI;
  refreshSelectionUI();
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function toast(msg: string, isError = false) {
  const el = document.getElementById('toast')!;
  el.textContent = msg;
  el.className = 'show' + (isError ? ' error' : '');
  setTimeout(() => (el.className = ''), 2000);
}