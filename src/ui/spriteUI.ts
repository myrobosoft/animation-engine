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
  const pivotXInput = document.getElementById('spritePivotX') as HTMLInputElement;
  const pivotYInput = document.getElementById('spritePivotY') as HTMLInputElement;
  const zIndexInput = document.getElementById('spriteZIndex') as HTMLInputElement;
  const minAngleInput = document.getElementById('boneMinAngle') as HTMLInputElement;
  const maxAngleInput = document.getElementById('boneMaxAngle') as HTMLInputElement;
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
      pivot: {
        x: parseFloat(pivotXInput.value) || 0,
        y: isNaN(parseFloat(pivotYInput.value)) ? 0.5 : parseFloat(pivotYInput.value),
      },
      zIndex: parseInt(zIndexInput.value) || 0,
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

  pivotXInput.addEventListener('change', () => {
    const boneId = getSelectedBone();
    if (!boneId) return;
    const bone = getEngine().character.bones[boneId];
    if (!bone.sprite) return;
    bone.sprite.pivot = {
      x: parseFloat(pivotXInput.value) || 0,
      y: bone.sprite.pivot?.y ?? 0.5,
    };
    getStore().markDirty();
    onSpriteChanged();
  });

  pivotYInput.addEventListener('change', () => {
    const boneId = getSelectedBone();
    if (!boneId) return;
    const bone = getEngine().character.bones[boneId];
    if (!bone.sprite) return;
    bone.sprite.pivot = {
      x: bone.sprite.pivot?.x ?? 0,
      y: isNaN(parseFloat(pivotYInput.value)) ? 0.5 : parseFloat(pivotYInput.value),
    };
    getStore().markDirty();
    onSpriteChanged();
  });

  zIndexInput.addEventListener('change', () => {
    const boneId = getSelectedBone();
    if (!boneId) return;
    const bone = getEngine().character.bones[boneId];
    if (!bone.sprite) return;
    bone.sprite.zIndex = parseInt(zIndexInput.value) || 0;
    getStore().markDirty();
    onSpriteChanged();
  });

  function updateConstraint() {
    const boneId = getSelectedBone();
    if (!boneId) return;
    const bone = getEngine().character.bones[boneId];
    const min = minAngleInput.value === '' ? undefined : (parseFloat(minAngleInput.value) * Math.PI) / 180;
    const max = maxAngleInput.value === '' ? undefined : (parseFloat(maxAngleInput.value) * Math.PI) / 180;
    if (min === undefined && max === undefined) {
      delete bone.constraint;
    } else {
      bone.constraint = {
        minAngle: min !== undefined && !isNaN(min) ? min : undefined,
        maxAngle: max !== undefined && !isNaN(max) ? max : undefined,
      };
    }
    getStore().markDirty();
  }

  minAngleInput.addEventListener('change', updateConstraint);
  maxAngleInput.addEventListener('change', updateConstraint);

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
      pivotXInput.value = String(bone.sprite.pivot?.x ?? 0);
      pivotYInput.value = String(bone.sprite.pivot?.y ?? 0.5);
      zIndexInput.value = String(bone.sprite.zIndex ?? 0);
    }
    minAngleInput.value = bone.constraint?.minAngle !== undefined
      ? String(Math.round((bone.constraint.minAngle * 180) / Math.PI)) : '';
    maxAngleInput.value = bone.constraint?.maxAngle !== undefined
      ? String(Math.round((bone.constraint.maxAngle * 180) / Math.PI)) : '';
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
