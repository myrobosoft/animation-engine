import type { ProjectStore } from '../core/projectStore';
import type { SceneCharacterObject, SceneMapObject } from '../core/types';
import { addPathKeyframe } from '../core/scene';

export interface SceneUIOptions {
  getStore: () => ProjectStore;
  getScene: () => import('../core/types').Scene;
  getTime: () => number;
  getSelectedObject: () => string | null;
  onSelectObject: (id: string | null) => void;
  onSceneChanged: () => void;
  getCharacterIds: () => string[];
}

export function setupSceneUI(opts: SceneUIOptions): {
  refresh: () => void;
} {
  const {
    getStore, getScene, getTime, getSelectedObject, onSelectObject,
    onSceneChanged, getCharacterIds
  } = opts;

  const panelChar = document.getElementById('panelChar') as HTMLDivElement;
  const panelScene = document.getElementById('panelScene') as HTMLDivElement;
  const modeChar = document.getElementById('modeChar')!;
  const modeScene = document.getElementById('modeScene')!;

  const mapUpload = document.getElementById('mapUpload') as HTMLInputElement;
  const btnUploadMap = document.getElementById('btnUploadMap') as HTMLButtonElement;
  const btnRemoveMap = document.getElementById('btnRemoveMap') as HTMLButtonElement;
  const mapWidthInput = document.getElementById('mapWidth') as HTMLInputElement;
  const mapHeightInput = document.getElementById('mapHeight') as HTMLInputElement;
  const btnAddCharacter = document.getElementById('btnAddCharacterObj') as HTMLButtonElement;
  const objectList = document.getElementById('objectList')!;

  let mode: 'character' | 'scene' = 'character';

  function setMode(m: 'character' | 'scene') {
    mode = m;
    panelChar.style.display = m === 'character' ? '' : 'none';
    panelScene.style.display = m === 'scene' ? '' : 'none';
    modeChar.classList.toggle('active', m === 'character');
    modeScene.classList.toggle('active', m === 'scene');
    window.dispatchEvent(new CustomEvent('mode-change', { detail: m }));
  }

  modeChar.addEventListener('click', () => setMode('character'));
  modeScene.addEventListener('click', () => setMode('scene'));

  // ─── Map upload ───
  btnUploadMap.addEventListener('click', () => mapUpload.click());
  mapUpload.addEventListener('change', async () => {
    const file = mapUpload.files?.[0];
    if (!file) return;
    const dataUrl = await fileToDataUrl(file);
    const store = getStore();
    store.snapshot('upload map');
    const imageId = store.addAsset(dataUrl);

    const scene = getScene();
    let mapObj = scene.objects.find((o) => o.type === 'map') as SceneMapObject | undefined;
    if (mapObj) {
      mapObj.imageId = imageId;
      mapObj.width = parseInt(mapWidthInput.value) || 1920;
      mapObj.height = parseInt(mapHeightInput.value) || 1080;
    } else {
      mapObj = {
        id: `map_${Date.now()}`,
        type: 'map',
        name: 'Map',
        imageId,
        width: parseInt(mapWidthInput.value) || 1920,
        height: parseInt(mapHeightInput.value) || 1080,
        zIndex: 0,
      };
      scene.objects.push(mapObj);
    }
    store.markDirty();
    onSceneChanged();
    refresh();
    mapUpload.value = '';
  });

  btnRemoveMap.addEventListener('click', () => {
    const scene = getScene();
    const idx = scene.objects.findIndex((o) => o.type === 'map');
    if (idx < 0) return;
    const store = getStore();
    store.snapshot('remove map');
    scene.objects.splice(idx, 1);
    store.markDirty();
    onSceneChanged();
    refresh();
  });

  mapWidthInput.addEventListener('change', () => {
    const scene = getScene();
    const mapObj = scene.objects.find((o) => o.type === 'map') as SceneMapObject | undefined;
    if (mapObj) {
      mapObj.width = parseInt(mapWidthInput.value) || 1920;
      getStore().markDirty();
      onSceneChanged();
    }
  });
  mapHeightInput.addEventListener('change', () => {
    const scene = getScene();
    const mapObj = scene.objects.find((o) => o.type === 'map') as SceneMapObject | undefined;
    if (mapObj) {
      mapObj.height = parseInt(mapHeightInput.value) || 1080;
      getStore().markDirty();
      onSceneChanged();
    }
  });

  // ─── Add character ───
  btnAddCharacter.addEventListener('click', () => {
    const ids = getCharacterIds();
    if (!ids.length) return;
    const store = getStore();
    store.snapshot('add character object');
    const scene = getScene();
    const obj: SceneCharacterObject = {
      id: `char_${Date.now()}`,
      type: 'character',
      name: `Character ${scene.objects.filter((o) => o.type === 'character').length + 1}`,
      characterId: ids[0],
      transform: { x: 300, y: 600, scale: 1, flipX: false },
      startTime: 0,
      path: [{ time: 0, x: 300, y: 600, easing: 'easeInOut' }],
      zIndex: 10,
    };
    scene.objects.push(obj);
    store.markDirty();
    onSelectObject(obj.id);
    onSceneChanged();
    refresh();
  });

  // ─── Object list ───
  function refreshObjectList() {
    objectList.innerHTML = '';
    const scene = getScene();
    const chars = scene.objects.filter((o) => o.type === 'character') as SceneCharacterObject[];
    const sel = getSelectedObject();
    for (const obj of chars) {
      const div = document.createElement('div');
      div.className = 'objectItem' + (obj.id === sel ? ' selected' : '');
      div.innerHTML = `<span>🎭 ${obj.name}</span>`;
      const del = document.createElement('span');
      del.className = 'del';
      del.textContent = '✕';
      del.onclick = (e) => {
        e.stopPropagation();
        const store = getStore();
        store.snapshot('delete object');
        scene.objects = scene.objects.filter((o) => o.id !== obj.id);
        store.markDirty();
        onSelectObject(null);
        onSceneChanged();
        refresh();
      };
      div.appendChild(del);
      div.onclick = () => {
        onSelectObject(obj.id);
        refresh();
      };
      objectList.appendChild(div);
    }
  }

  function refresh() {
    const scene = getScene();
    const mapObj = scene.objects.find((o) => o.type === 'map') as SceneMapObject | undefined;
    btnRemoveMap.disabled = !mapObj;
    if (mapObj) {
      mapWidthInput.value = String(mapObj.width);
      mapHeightInput.value = String(mapObj.height);
    }
    refreshObjectList();
  }

  refresh();

  // ─── API برای main.ts وقتی کی‌فریم path اضافه می‌شه ───
  (window as any).__addPathKeyframeForSelected = (x: number, y: number) => {
    const id = getSelectedObject();
    if (!id) return false;
    const scene = getScene();
    const obj = scene.objects.find((o) => o.id === id) as SceneCharacterObject | undefined;
    if (!obj) return false;
    addPathKeyframe(obj, { time: getTime(), x, y, easing: 'easeInOut' });
    getStore().markDirty();
    return true;
  };

  return { refresh };
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}