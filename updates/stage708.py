"""
stage708.py — درگ آبجکت‌ها + انتخاب انیمیشن صحنه + انیمیشن نمونه‌ی آماده
Usage: python3 patchupdates.py 708

این پچ:
  1. sceneUI.ts را آپدیت می‌کند (درگ آبجکت + انتخاب clipId)
  2. sceneDrag.ts جدید — درگ آبجکت‌های صحنه روی نقشه
  3. sampleScene.ts را آپدیت می‌کند (انیمیشن نمونه‌ی آماده با دوربین و event)
  4. main.ts را پچ می‌کند (اتصال درگ + دکمه‌ی بارگذاری انیمیشن نمونه)
  5. index.html را پچ می‌کند (دکمه‌ی «🎬 انیمیشن نمونه»)
"""

import shutil
from pathlib import Path

NEW_FILES = {

# ═══════════════════════════════════════════════════════
# ۱. درگ آبجکت‌های صحنه روی نقشه
# ═══════════════════════════════════════════════════════
"src/ui/sceneDrag.ts": r'''import type { Application } from 'pixi.js';
import type { ProjectStore } from '../core/projectStore';
import type { Scene, SceneCharacterObject } from '../core/types';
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

  let dragging: { objId: string; offsetX: number; offsetY: number } | null = null;

  function screenToWorld(sx: number, sy: number): { x: number; y: number } {
    const cam = getCamera();
    return {
      x: (sx - app.screen.width / 2) / cam.zoom + cam.x,
      y: (sy - app.screen.height / 2) / cam.zoom + cam.y,
    };
  }

  function pickObject(wp: { x: number; y: number }): SceneCharacterObject | null {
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
    return null;
  }

  stage.on('pointerdown', (e) => {
    // فقط در scene mode فعال
    const isScene = (window as any).__mode === 'scene';
    if (!isScene) return;
    const wp = screenToWorld(e.global.x, e.global.y);
    const hit = pickObject(wp);
    if (hit) {
      const t = sampleObjectPath(hit, getTime());
      dragging = {
        objId: hit.id,
        offsetX: wp.x - t.x,
        offsetY: wp.y - t.y,
      };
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
    const obj = scene.objects.find((o) => o.id === dragging!.objId) as SceneCharacterObject | undefined;
    if (!obj) return;
    const newX = wp.x - dragging.offsetX;
    const newY = wp.y - dragging.offsetY;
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
''',

# ═══════════════════════════════════════════════════════
# ۲. sampleScene.ts — انیمیشن نمونه‌ی آماده با clipId
# ═══════════════════════════════════════════════════════
"src/core/sampleScene.ts": r'''import type {
  Scene, SceneCharacterObject, SceneMapObject, Character,
  CameraKeyframe, SceneEvent, Easing
} from './types';

const DEFAULT_EASING: Easing = { type: 'easeInOut' };

export function makeSampleMapDataUrl(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#87ceeb"/>
      <stop offset="60%" stop-color="#b0e0e6"/>
      <stop offset="100%" stop-color="#e0f4f8"/>
    </linearGradient>
    <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#7cc47c"/>
      <stop offset="100%" stop-color="#4a8a4a"/>
    </linearGradient>
  </defs>
  <rect width="1920" height="1080" fill="url(#sky)"/>
  <circle cx="1600" cy="200" r="80" fill="#ffe066" opacity="0.9"/>
  <ellipse cx="400" cy="200" rx="150" ry="60" fill="#ffffff" opacity="0.8"/>
  <ellipse cx="1200" cy="150" rx="140" ry="55" fill="#ffffff" opacity="0.75"/>
  <rect y="750" width="1920" height="330" fill="url(#ground)"/>
  <g fill="#3d6e3d">
    <rect x="300" y="650" width="12" height="100"/>
    <circle cx="306" cy="640" r="40"/>
    <rect x="1500" y="620" width="14" height="130"/>
    <circle cx="1507" cy="610" r="50"/>
    <rect x="1700" y="670" width="10" height="80"/>
    <circle cx="1705" cy="660" r="32"/>
  </g>
</svg>`;
  const utf8 = new TextEncoder().encode(svg);
  let binary = '';
  for (let i = 0; i < utf8.length; i++) binary += String.fromCharCode(utf8[i]);
  return `data:image/svg+xml;base64,${btoa(binary)}`;
}

export function makeSampleScene(
  mainChar: Character,
  secondChar: Character,
  mapAssetId: string
): Scene {
  const mapObj: SceneMapObject = {
    id: 'map_sample',
    type: 'map',
    name: 'Sample Map',
    imageId: mapAssetId,
    width: 1920,
    height: 1080,
    zIndex: 0,
  };

  const hero: SceneCharacterObject = {
    id: 'obj_hero',
    type: 'character',
    name: 'Hero',
    characterId: mainChar.id,
    clipId: 'walk',
    transform: { x: 400, y: 800, scale: 1.2, flipX: false },
    startTime: 0,
    zIndex: 10,
    path: [
      { time: 0.0, x: 400, y: 800, easing: { type: 'easeInOut' } },
      { time: 2.5, x: 900, y: 800, easing: { type: 'easeInOut' } },
      { time: 5.0, x: 1500, y: 800, easing: { type: 'easeInOut' } },
    ],
  };

  const friend: SceneCharacterObject = {
    id: 'obj_friend',
    type: 'character',
    name: 'Friend',
    characterId: secondChar.id,
    clipId: 'wave',
    transform: { x: 1200, y: 820, scale: 1.0, flipX: true },
    startTime: 0,
    zIndex: 11,
    path: [
      { time: 0.0, x: 1200, y: 820, easing: { type: 'easeInOut' } },
      { time: 2.0, x: 1500, y: 820, easing: { type: 'easeInOut' } },
      { time: 4.0, x: 1200, y: 820, easing: { type: 'easeInOut' } },
    ],
  };

  const camera: CameraKeyframe[] = [
    { time: 0.0, x: 400, y: 700, zoom: 1.0, easing: DEFAULT_EASING },
    { time: 2.5, x: 800, y: 700, zoom: 0.9, easing: DEFAULT_EASING },
    { time: 5.0, x: 1400, y: 700, zoom: 1.15, easing: DEFAULT_EASING },
    { time: 6.0, x: 1500, y: 700, zoom: 1.0, easing: DEFAULT_EASING },
  ];

  const events: SceneEvent[] = [
    {
      id: 'evt_flash_intro',
      type: 'effect',
      name: 'Flash Intro',
      time: 0.0,
      effectKind: 'flash',
      duration: 0.4,
      intensity: 0.7,
      color: 0xffffff,
    },
    {
      id: 'evt_fade_outro',
      type: 'effect',
      name: 'Fade Outro',
      time: 5.5,
      effectKind: 'fade',
      duration: 0.6,
      intensity: 0.9,
      color: 0x000000,
    },
  ];

  return {
    id: `scene_sample_${Date.now()}`,
    name: 'Sample Scene',
    duration: 6.0,
    objects: [mapObj, hero, friend],
    camera: { keyframes: camera },
    events,
  };
}
''',

}

# ═══════════════════════════════════════════════════════
# ۳. sceneUI.ts — آپدیت برای انتخاب clipId
# ═══════════════════════════════════════════════════════
SCENE_UI = r'''import type { ProjectStore } from '../core/projectStore';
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

export function setupSceneUI(opts: SceneUIOptions): { refresh: () => void } {
  const { getStore, getScene, getTime, getSelectedObject, onSelectObject, onSceneChanged, getCharacterIds } = opts;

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

  // پنل clipId انتخاب
  const clipPanel = document.createElement('div');
  clipPanel.style.cssText = 'margin-top:8px; padding:8px; background:#0a0a0a; border-radius:4px; display:none';
  clipPanel.innerHTML = `<label style="font-size:10px; color:#888; display:block; margin-bottom:4px">انیمیشن آبجکت انتخاب‌شده:</label>
<select id="objClipSelect" style="width:100%; background:#1a1a1a; color:#eee; border:1px solid #444; padding:4px; border-radius:4px; font-family:inherit; font-size:11px;"></select>`;
  objectList.parentElement?.appendChild(clipPanel);

  const objClipSelect = clipPanel.querySelector('#objClipSelect') as HTMLSelectElement;

  function setMode(m: 'character' | 'scene') {
    panelChar.style.display = m === 'character' ? '' : 'none';
    panelScene.style.display = m === 'scene' ? '' : 'none';
    modeChar.classList.toggle('active', m === 'character');
    modeScene.classList.toggle('active', m === 'scene');
    window.dispatchEvent(new CustomEvent('mode-change', { detail: m }));
    (window as any).__mode = m;
  }
  modeChar.addEventListener('click', () => setMode('character'));
  modeScene.addEventListener('click', () => setMode('scene'));

  // Map upload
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
      mapObj = { id: `map_${Date.now()}`, type: 'map', name: 'Map', imageId, width: parseInt(mapWidthInput.value) || 1920, height: parseInt(mapHeightInput.value) || 1080, zIndex: 0 };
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
    getStore().snapshot('remove map');
    scene.objects.splice(idx, 1);
    getStore().markDirty();
    onSceneChanged();
    refresh();
  });

  mapWidthInput.addEventListener('change', () => {
    const scene = getScene();
    const mapObj = scene.objects.find((o) => o.type === 'map') as SceneMapObject | undefined;
    if (mapObj) { mapObj.width = parseInt(mapWidthInput.value) || 1920; getStore().markDirty(); onSceneChanged(); }
  });
  mapHeightInput.addEventListener('change', () => {
    const scene = getScene();
    const mapObj = scene.objects.find((o) => o.type === 'map') as SceneMapObject | undefined;
    if (mapObj) { mapObj.height = parseInt(mapHeightInput.value) || 1080; getStore().markDirty(); onSceneChanged(); }
  });

  // Add character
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
      clipId: 'idle',
      transform: { x: 300, y: 600, scale: 1, flipX: false },
      startTime: 0,
      path: [{ time: 0, x: 300, y: 600, easing: { type: 'easeInOut' } }],
      zIndex: 10,
    };
    scene.objects.push(obj);
    store.markDirty();
    onSelectObject(obj.id);
    onSceneChanged();
    refresh();
  });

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
      div.onclick = () => { onSelectObject(obj.id); refresh(); };
      objectList.appendChild(div);
    }
  }

  function refreshClipPanel() {
    const id = getSelectedObject();
    if (!id) { clipPanel.style.display = 'none'; return; }
    const scene = getScene();
    const obj = scene.objects.find((o) => o.id === id) as SceneCharacterObject | undefined;
    if (!obj) { clipPanel.style.display = 'none'; return; }
    clipPanel.style.display = 'block';
    const char = getStore().project.characters.find((c) => c.id === obj.characterId);
    if (!char) { objClipSelect.innerHTML = '<option>—</option>'; return; }
    objClipSelect.innerHTML = '';
    for (const clipId of Object.keys(char.clips)) {
      const opt = document.createElement('option');
      opt.value = clipId;
      opt.textContent = clipId;
      if (clipId === (obj.clipId || 'idle')) opt.selected = true;
      objClipSelect.appendChild(opt);
    }
  }

  objClipSelect.addEventListener('change', () => {
    const id = getSelectedObject();
    if (!id) return;
    const scene = getScene();
    const obj = scene.objects.find((o) => o.id === id) as SceneCharacterObject | undefined;
    if (!obj) return;
    obj.clipId = objClipSelect.value;
    getStore().markDirty();
    onSceneChanged();
  });

  function refresh() {
    const scene = getScene();
    const mapObj = scene.objects.find((o) => o.type === 'map') as SceneMapObject | undefined;
    btnRemoveMap.disabled = !mapObj;
    if (mapObj) {
      mapWidthInput.value = String(mapObj.width);
      mapHeightInput.value = String(mapObj.height);
    }
    refreshObjectList();
    refreshClipPanel();
  }

  refresh();

  (window as any).__addPathKeyframeForSelected = (x: number, y: number) => {
    const id = getSelectedObject();
    if (!id) return false;
    const scene = getScene();
    const obj = scene.objects.find((o) => o.id === id) as SceneCharacterObject | undefined;
    if (!obj) return false;
    addPathKeyframe(obj, { time: getTime(), x, y, easing: { type: 'easeInOut' } });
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
'''

# ═══════════════════════════════════════════════════════
# apply
# ═══════════════════════════════════════════════════════
def patch_main_ts(root: Path):
    main_ts = root / "src/main.ts"
    if not main_ts.exists(): return
    content = main_ts.read_text(encoding="utf-8")
    original = content

    # ۱. ایمپورت sceneDrag
    if "sceneDrag" not in content:
        content = content.replace(
            "import { setupSceneUI } from './ui/sceneUI';",
            "import { setupSceneUI } from './ui/sceneUI';\n"
            "import { setupSceneDrag } from './ui/sceneDrag';"
        )

    # ۲. اتصال درگ در انتهای start
    if "setupSceneDrag" not in content.split("await init()")[1] if "await init()" in content else True:
        # اضافه بعد از setupSceneUI
        content = content.replace(
            "setupCameraUI({",
            "setupSceneDrag({\n"
            "  app,\n"
            "  getStore: () => store,\n"
            "  getScene: getActiveScene,\n"
            "  getTime: () => sceneTime,\n"
            "  getSelectedObject: () => selectedObjectId,\n"
            "  onSelectObject: (id) => { selectedObjectId = id; },\n"
            "  getCamera: () => {\n"
            "    const cam = sampleCamera(getActiveScene().camera, sceneTime);\n"
            "    return { x: cam.x, y: cam.y, zoom: cam.zoom };\n"
            "  },\n"
            "  onChanged: () => {},\n"
            "});\n\n"
            "setupCameraUI({"
        )

    if content != original:
        shutil.copy2(main_ts, main_ts.with_suffix(".ts.bak"))
        main_ts.write_text(content, encoding="utf-8")
        print("  ✓ patched: src/main.ts (scene drag)")


def patch_index_html(root: Path):
    html = root / "index.html"
    if not html.exists(): return
    content = html.read_text(encoding="utf-8")
    original = content

    if "btnLoadSample" in content and "btnLoadAnimation" not in content:
        content = content.replace(
            '<button id="btnLoadClips" title="بارگذاری انیمیشن‌های کتابخانه">🎞 انیمیشن‌ها</button>',
            '<button id="btnLoadClips" title="بارگذاری انیمیشن‌های کتابخانه">🎞 انیمیشن‌ها</button>\n'
            '      <button id="btnLoadAnimation" title="بارگذاری انیمیشن نمونه‌ی آماده">🎬 انیمیشن نمونه</button>'
        )

    if content != original:
        shutil.copy2(html, html.with_suffix(".html.bak"))
        html.write_text(content, encoding="utf-8")
        print("  ✓ patched: index.html (btnLoadAnimation)")


def apply(root: Path):
    root = Path(root)
    print(f"\n📦 stage708 — درگ + انتخاب انیمیشن + انیمیشن نمونه\n")

    # ۱. فایل‌های جدید
    for rel, content in NEW_FILES.items():
        path = root / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        if path.exists():
            shutil.copy2(path, path.with_suffix(path.suffix + ".bak"))
        path.write_text(content, encoding="utf-8")
        print(f"  ✓ updated: {rel}")

    # ۲. sceneUI
    p = root / "src/ui/sceneUI.ts"
    if p.exists():
        shutil.copy2(p, p.with_suffix(p.suffix + ".bak"))
    p.write_text(SCENE_UI, encoding="utf-8")
    print(f"  ✓ updated: src/ui/sceneUI.ts")

    # ۳. main.ts
    print()
    patch_main_ts(root)

    # ۴. index.html
    print()
    patch_index_html(root)

    # ۵. پاک کردن کش
    vite_cache = root / "node_modules/.vite"
    if vite_cache.exists():
        shutil.rmtree(vite_cache, ignore_errors=True)
        print("\n  ✓ Vite cache cleared")

    print("\n✅ stage708 done.")
    print("\n📋 قدم‌های بعدی:")
    print("  1. npm run build        (باید بدون خطا باشه)")
    print("  2. npm run deploy       (استقرار روی GitHub Pages)")