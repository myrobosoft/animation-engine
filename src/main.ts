import * as PIXI from 'pixi.js';
import type { Character, Project, Scene, SceneCharacterObject } from './core/types';
import { AnimationEngine } from './core/engine';
import { SkeletonRenderer } from './render/skeletonRenderer';
import { SceneRenderer } from './render/sceneRenderer';
import { applyCamera } from './render/cameraRenderer';
import { sampleCamera } from './core/camera';
import { sampleObjectPath } from './core/scene';
import { createKeyframe } from './core/animation';
import { createProject } from './core/serialization';
import { ProjectStore } from './core/projectStore';
import { getLastProjectId } from './core/storage';
import { setupStorageUI } from './ui/storageUI';
import { setupBoneEditor, getLivePose, setLivePose, clearLivePose } from './ui/boneEditor';
import { setupSpriteUI } from './ui/spriteUI';
import { setupAssetBrowserUI } from './ui/assetBrowserUI';
import { setupCharacterLibraryUI } from './ui/characterLibraryUI';
import { decodeShareToken, readShareToken } from './core/share';
import { computeWorldBones, pickBoneBySegment } from './core/skeleton';
import { setupAnimationLayersUI } from './ui/animationLayersUI';
import { setupDopeSheetUI } from './ui/dopeSheetUI';
import { setupCharacterPaletteUI } from './ui/characterPaletteUI';
import { setupCharacterColorUI } from './ui/characterColorUI';
import { setupAnimationLibraryUI } from './ui/animationLibraryUI';
import { setupCamera3DUI, type Camera3DState } from './ui/camera3DUI';
import { setupHelpUI } from './ui/helpModal';
import { DEFAULT_CAMERA_3D } from './core/projection3d';
import { parseHexColor } from './core/characterPalette';
import { setupHistoryUI } from './ui/historyUI';
import { setupSceneUI } from './ui/sceneUI';
import { setupTileMapUI } from './ui/tileMapUI';
import { setupSceneDrag } from './ui/sceneDrag';
import { setupCameraUI } from './ui/cameraUI';
import { setupExportUI } from './ui/exportUI';
import { setupGameExportUI } from './ui/gameExportUI';
import { setupGameBundleUI } from './ui/gameBundleUI';
import { setupSpineExportUI } from './ui/spineExportUI';
import { setupGodotExportUI } from './ui/godotExportUI';
import { setupUnityExportUI } from './ui/unityExportUI';
import { setupMusicUI } from './ui/musicUI';
import { setupPostFxUI } from './ui/postFxUI';
import { setupLightingUI } from './ui/lightingUI';
import { setupIKUI, getIKTargets, clearIKTargets } from './ui/ikUI';
import { setupCurveEditor } from './ui/curveEditor';
import { applyPoseTemplate } from './core/poseLibrary';
import { createDefaultLegChains, solveIK } from './core/ik';
import { EventRuntime } from './core/eventRuntime';
import { EventRenderer } from './render/eventRenderer';
import { setupEventUI } from './ui/eventUI';
import { buildSampleProject, getClipsForCharacter } from './core/sampleLoader';

// ─────────────────────────────────────────
// ۱. کاراکتر پیش‌فرض (fallback)
// ─────────────────────────────────────────
function makeDefaultCharacter(): Character {
  const bones = {
    root:  { id: 'root',  name: 'root',  parentId: null,    length: 0,  angle: 0, position: { x: 0, y: 0 } },
    spine: { id: 'spine', name: 'spine', parentId: 'root',  length: 80, angle: -Math.PI / 2, position: { x: 0, y: 0 } },
    neck:  { id: 'neck',  name: 'neck',  parentId: 'spine', length: 40, angle: 0, position: { x: 0, y: 0 } },
    head:  { id: 'head',  name: 'head',  parentId: 'neck',  length: 30, angle: 0, position: { x: 0, y: 0 } },
    armL:  { id: 'armL',  name: 'armL',  parentId: 'spine', length: 60, angle: Math.PI / 2 + 0.3, position: { x: 0, y: -60 } },
    armR:  { id: 'armR',  name: 'armR',  parentId: 'spine', length: 60, angle: Math.PI / 2 - 0.3, position: { x: 0, y: -60 } },
    legL:  { id: 'legL',  name: 'legL',  parentId: 'root',  length: 70, angle: Math.PI / 2 + 0.2, position: { x: -10, y: 80 } },
    legR:  { id: 'legR',  name: 'legR',  parentId: 'root',  length: 70, angle: Math.PI / 2 - 0.2, position: { x: 10, y: 80 } },
  };
  const initialPose: Record<string, { angle: number; position: { x: number; y: number } }> = {};
  for (const [id, b] of Object.entries(bones)) {
    initialPose[id] = { angle: b.angle, position: { ...b.position } };
  }
  const kf0 = createKeyframe(0, initialPose, { type: 'easeInOut' });
  const pose2 = JSON.parse(JSON.stringify(initialPose));
  pose2.armL.angle = Math.PI / 2 - 0.5;
  pose2.armR.angle = Math.PI / 2 + 0.5;
  const kf1 = createKeyframe(1.0, pose2, { type: 'easeInOut' });
  const kf2 = createKeyframe(2.0, initialPose, { type: 'easeInOut' });

  return {
    id: 'default', name: 'Default', bones, rootBoneId: 'root',
    clips: {
      idle: { id: 'idle', name: 'Idle', duration: 2.0, loop: true, keyframes: [kf0, kf1, kf2] },
    },
    activeClipId: 'idle',
    ikChains: createDefaultLegChains(bones),
  };
}

// ─────────────────────────────────────────
// ۲. Pixi
// ─────────────────────────────────────────
const viewport = document.getElementById('viewport');
if (!viewport) throw new Error('#viewport پیدا نشد');

const app = new PIXI.Application();
await app.init({ backgroundAlpha: 0, resizeTo: viewport, antialias: true });
if (!app.stage) throw new Error('PIXI stage undefined');

viewport.appendChild(app.canvas);
console.log('[pixi] ready', app.screen.width, 'x', app.screen.height);

const charWorld = new PIXI.Container();
const sceneWorld = new PIXI.Container();
app.stage.addChild(charWorld);
app.stage.addChild(sceneWorld);
sceneWorld.visible = false;

// ─────────────────────────────────────────
// ۳. State
// ─────────────────────────────────────────
let store: ProjectStore;
let engine: AnimationEngine;
let charRenderer: SkeletonRenderer;
let sceneRenderer: SceneRenderer;
let eventRuntime: EventRuntime | null = null;
let eventRenderer: EventRenderer | null = null;
let selectedEventId: string | null = null;
let eventUI: ReturnType<typeof setupEventUI> | null = null;
let selectedKeyframeIndex: number | null = null;
let editorRef: ReturnType<typeof setupBoneEditor> | null = null;
let selectedBoneId: string | null = null;
let spriteDropHover: string | null = null;
let visibleBones: ReturnType<AnimationEngine['getWorldBones']> | null = null;
let selectedObjectId: string | null = null;
let clipboardPose: Record<string, any> | null = null;
let showSkeleton = true;
let showOnion = false;
let mode: 'character' | 'scene' = 'character';
let sceneTime = 0;
let scenePlaying = false;
let lastSceneTs = 0;
let lastEventTime = 0;
let sceneFrameBusy = false;
let ikUI: ReturnType<typeof setupIKUI> | null = null;
let curveEditor: ReturnType<typeof setupCurveEditor> | null = null;
let refreshCharacterPalette: (() => void) | undefined = undefined;
let refreshCharacterColor: (() => void) | undefined = undefined;
let refreshAnimationLayers: (() => void) | undefined = undefined;
let dopeSheetRef: (() => void) | null = null;
let getCamera3DState: () => Camera3DState = () => ({ enabled: false, camera: { ...DEFAULT_CAMERA_3D } });

function getActiveScene(): Scene {
  return store.project.scenes.find((s) => s.id === store.project.activeSceneId)!;
}

function buildEngineFromStore() {
  const active = store.project.characters.find(
    (c) => c.id === store.project.activeCharacterId
  ) ?? store.project.characters[0];
  if (!active) throw new Error('هیچ کاراکتری در پروژه نیست');
  store.project.activeCharacterId = active.id;
  engine = new AnimationEngine(active);
  engine.currentTime = 0;
  selectedKeyframeIndex = null;
  selectedBoneId = null;
  spriteDropHover = null;
  visibleBones = null;
  clearLivePose(engine);
  clearIKTargets(engine);
  editorRef?.clearSelection();
  (window as any).__refreshSpriteUI?.();
  refreshKeyframeDots();
  (window as any).__refreshClipSelector?.();
  refreshCharacterPalette?.();
  refreshCharacterColor?.();
  refreshAnimationLayers?.();
  (window as any).__refreshAssetBrowser?.();
}

// ─────────────────────────────────────────
// ۴. Init
// ─────────────────────────────────────────
async function init() {
  const lastId = getLastProjectId();
  let loaded: ProjectStore | null = null;
  const shareToken = readShareToken(window.location.hash);
  if (shareToken) {
    try {
      const shared = decodeShareToken(shareToken);
      loaded = new ProjectStore(shared);
      await loaded.saveNow();
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      console.log('[init] loaded from share link ✓', shared.name);
      toast('پروژه از لینک اشتراک بارگذاری شد ✓');
    } catch (err) {
      console.warn('[init] invalid share link', err);
      loaded = null;
    }
  }
  if (!loaded && lastId) {
    try { loaded = await ProjectStore.load(lastId); }
    catch (err) { console.warn('[init] load failed', err); }
  }

  if (loaded) {
    store = loaded;
    console.log('[init] restored from autosave');
  } else {
    try {
      const sample = buildSampleProject();
      store = new ProjectStore(sample);
      await store.saveNow();
      console.log('[init] sample project loaded ✓', sample.characters.length, 'characters');
    } catch (e) {
      console.error('[init] sample load failed:', e);
      store = new ProjectStore(createProject('Untitled', makeDefaultCharacter()));
      await store.saveNow();
    }
  }

  charRenderer = new SkeletonRenderer(charWorld, (id) => store.getAsset(id));
  sceneRenderer = new SceneRenderer(sceneWorld, (id) => store.getAsset(id));
  eventRenderer = new EventRenderer(sceneWorld);
  eventRuntime = new EventRuntime((id) => store.getAsset(id));

  buildEngineFromStore();

  setupStorageUI(() => store, () => {
    charRenderer.clearSpriteCache();
    sceneRenderer.clear();
    buildEngineFromStore();
    (window as any).__refreshSpriteUI?.();
  });

  (globalThis as any).__replaceStore = async (newStore: ProjectStore) => {
    store = newStore;
    await store.saveNow();
    charRenderer.clearSpriteCache();
    sceneRenderer.clear();
    buildEngineFromStore();
  };
}

// ─────────────────────────────────────────
// ۵. Editor
// ─────────────────────────────────────────
function bindEditor() {
  return setupBoneEditor({
    app,
    getEngine: () => engine,
    getStore: () => store,
    getOrigin: () => ({ x: 0, y: 0 }),
    onPoseChanged: () => store.markDirty(),
    onBoneSelected: (id) => {
      selectedBoneId = id;
      (window as any).__refreshSpriteUI?.();
    },
    isIKEnabled: () => ikUI?.isEnabled() ?? false,
  });
}

// ─────────────────────────────────────────
// ۶. Scene render helpers
// ─────────────────────────────────────────
function buildSceneCharacterRenders(project: Project, scene: Scene, time: number) {
  const chars = scene.objects.filter((o) => o.type === 'character') as SceneCharacterObject[];
  const renders: {
    obj: SceneCharacterObject;
    transform: ReturnType<typeof sampleObjectPath>;
    char: Character;
    world: ReturnType<typeof computeWorldBones>;
  }[] = [];
  for (const obj of chars) {
    const transform = sampleObjectPath(obj, time);
    const char = project.characters.find((c) => c.id === obj.characterId);
    if (!char) continue;
    const charEngine = new AnimationEngine(char);
    const pose = charEngine.getPoseAt(time, obj.clipId);
    const world = computeWorldBones(char.bones, char.rootBoneId, pose);
    renders.push({ obj, transform, char, world });
  }
  return renders;
}

async function renderSceneAtTime(
  appInstance: PIXI.Application,
  project: Project,
  scene: Scene,
  time: number
): Promise<void> {
  const cam = sampleCamera(scene.camera, time);
  applyCamera(sceneWorld, cam, appInstance.screen.width, appInstance.screen.height);
  sceneRenderer.syncTileMap(scene.tileMap, cam);
  sceneRenderer.syncLevelObjects(scene.objects.filter((o) => o.type === 'level'));
  const renders = buildSceneCharacterRenders(project, scene, time);
  await sceneRenderer.syncCharacterSprites(
    renders.map(({ obj, transform, char, world }) => ({
      objectId: obj.id,
      transform,
      zIndex: obj.zIndex,
      character: char,
      world,
    }))
  );
}

function drawSceneCharactersAtTime(scene: Scene, time: number): void {
  const g = sceneRenderer.getCharGfx();
  g.clear();
  const renders = buildSceneCharacterRenders(store.project, scene, time);
  for (const { transform: t, world, char } of renders) {
    const palette = char.palette;
    const outlineColor = palette ? parseHexColor(palette.outline, 0x0b1f12) : 0x0b1f12;
    const boneColor = palette ? parseHexColor(palette.bone, 0x9affb0) : 0x9affb0;
    const jointColor = palette ? parseHexColor(palette.joint, 0xffcc00) : 0xffcc00;
    for (const b of Object.values(world)) {
      if (b.length === 0) continue;
      const x1 = t.x + b.start.x * t.scale * (t.flipX ? -1 : 1);
      const y1 = t.y + b.start.y * t.scale;
      const x2 = t.x + b.end.x * t.scale * (t.flipX ? -1 : 1);
      const y2 = t.y + b.end.y * t.scale;
      // حاشیهٔ تیره برای خوانایی روی اسپرایت‌های رنگی
      g.setStrokeStyle({ width: 10, color: outlineColor, alpha: 0.75 });
      g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      g.setStrokeStyle({ width: 5, color: boneColor, alpha: 1 });
      g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    }
    for (const b of Object.values(world)) {
      if (b.length === 0) continue;
      const x = t.x + b.start.x * t.scale * (t.flipX ? -1 : 1);
      const y = t.y + b.start.y * t.scale;
      g.circle(x, y, 6); g.fill({ color: jointColor });
      g.circle(x, y, 6); g.stroke({ width: 2, color: outlineColor });
    }
  }
}

(window as any).__renderSceneAtTime = renderSceneAtTime;
(window as any).__drawSceneCharactersAtTime = drawSceneCharactersAtTime;

// ─────────────────────────────────────────
// ۷. Render loop
// ─────────────────────────────────────────
app.ticker.add(() => {
  if (!engine || !store) return;
  const now = performance.now();

  if (mode === 'character') {
    engine.update(now);

    const livePose = getLivePose(engine);
    const overrides: Record<string, any> = {};
    if (livePose) for (const [id, p] of Object.entries(livePose)) overrides[id] = p;

    const baseWorld = engine.getWorldBones(overrides);
    const ikTargets = getIKTargets(engine);
    if (ikTargets.length > 0) {
      for (const target of ikTargets) {
        const chain = engine.character.ikChains.find((c) => c.id === target.chainId);
        if (!chain || !chain.enabled) continue;
        const angles = solveIK(baseWorld, chain, target, engine.character.bones);
        for (const [boneId, angle] of Object.entries(angles)) {
          overrides[boneId] = { ...(overrides[boneId] ?? {}), angle };
        }
      }
    }

    const finalWorld = engine.getWorldBones(overrides);
    visibleBones = finalWorld;
    const hovered = spriteDropHover ?? editorRef?.getHovered() ?? null;

    const view3D = getCamera3DState();
    if (showOnion && !view3D.enabled) {
      const onionFrames: { worldBones: any; color: number; alpha: number }[] = [];
      const clip = engine.currentClip;
      if (clip.keyframes.length > 0) {
        for (const dt of [-0.1, -0.05, 0.05, 0.1]) {
          let t = engine.currentTime + dt;
          if (t < 0) t += clip.duration;
          if (t > clip.duration) t -= clip.duration;
          const sampled = engine.getPoseAt(t);
          const merged = { ...overrides };
          for (const [id, p] of Object.entries(sampled)) {
            if (!merged[id]) merged[id] = p;
          }
          const w = computeWorldBones(engine.character.bones, engine.character.rootBoneId, merged);
          onionFrames.push({
            worldBones: w,
            color: dt < 0 ? 0x4a9eff : 0xff9a4a,
            alpha: 0.25,
          });
        }
      }
      charRenderer.renderOnionSkin(onionFrames, { x: 0, y: 0 });
    } else {
      charRenderer.renderOnionSkin([], { x: 0, y: 0 });
    }

    charWorld.x = app.screen.width / 2;
    charWorld.y = app.screen.height / 2 + 120;

    charRenderer
      .render(
        engine.character.bones,
        finalWorld,
        { x: 0, y: 0 },
        hovered,
        showSkeleton || spriteDropHover !== null,
        engine.character.palette,
        view3D.enabled ? view3D.camera : undefined
      )
      .catch((e) => console.error('[render char]', e));

    updateTimelineUI();
  } else {
    let sceneDt = 0;
    if (scenePlaying) {
      if (lastSceneTs === 0) lastSceneTs = now;
      sceneDt = Math.min(0.1, (now - lastSceneTs) / 1000);
      lastSceneTs = now;
      sceneTime += sceneDt;
      const dur = getActiveScene().duration;
      if (sceneTime > dur) sceneTime = sceneTime % dur;
    } else {
      lastSceneTs = 0;
    }
    if (sceneFrameBusy) return;
    sceneFrameBusy = true;
    const scene = getActiveScene();
    (async () => {
      try {
        await sceneRenderer.syncMap(scene);
        await renderSceneAtTime(app, store.project, scene, sceneTime);
        drawSceneCharactersAtTime(scene, sceneTime);
        eventRuntime?.update(lastEventTime, sceneTime, scene.events ?? [], scenePlaying, scene.duration);
        lastEventTime = sceneTime;
        if (eventRenderer) {
          const activeEffects = eventRuntime?.getActiveEffects() ?? [];
          eventRenderer.render(activeEffects, app.screen.width, app.screen.height, sceneDt);
          const shake = eventRenderer.getShakeOffset(activeEffects);
          if (shake.x !== 0 || shake.y !== 0) {
            sceneWorld.x += shake.x;
            sceneWorld.y += shake.y;
          }
        }
        updateSceneTimelineUI();
      } catch (e) { console.error('[render scene]', e); }
      finally { sceneFrameBusy = false; }
    })();
  }
});

// ─────────────────────────────────────────
// ۸. Timeline controls
// ─────────────────────────────────────────
const btnPlay = document.getElementById('btnPlay') as HTMLButtonElement;
const btnAddKey = document.getElementById('btnAddKey') as HTMLButtonElement;
const btnDeleteKey = document.getElementById('btnDeleteKey') as HTMLButtonElement;
const btnReset = document.getElementById('btnReset') as HTMLButtonElement;
const btnOnion = document.getElementById('btnOnionSkin') as HTMLButtonElement;
const info = document.getElementById('info')!;
const track = document.getElementById('timelineTrack')!;
const playhead = document.getElementById('playhead')!;

btnOnion.addEventListener('click', () => {
  showOnion = !showOnion;
  btnOnion.style.background = showOnion ? '#4a9eff' : '';
  btnOnion.style.borderColor = showOnion ? '#4a9eff' : '';
});

btnPlay.addEventListener('click', () => {
  if (mode === 'character') {
    const playing = engine.toggle();
    btnPlay.textContent = playing ? '⏸ توقف' : '▶ پخش';
  } else {
    scenePlaying = !scenePlaying;
    btnPlay.textContent = scenePlaying ? '⏸ توقف' : '▶ پخش';
  }
});

btnReset.addEventListener('click', () => {
  if (mode === 'character') {
    store.snapshot('reset time');
    engine.currentTime = 0;
    clearLivePose(engine);
  } else {
    sceneTime = 0;
    lastEventTime = 0;
  }
});

btnAddKey.addEventListener('click', () => {
  if (mode === 'character') {
    store.snapshot('add keyframe');
    const pose = { ...engine.getCurrentBasePose(), ...getLivePose(engine) };
    const kf = createKeyframe(engine.currentTime, pose);
    const clip = engine.currentClip;
    const existing = clip.keyframes.findIndex((k) => Math.abs(k.time - engine.currentTime) < 0.001);
    if (existing >= 0) clip.keyframes[existing] = kf;
    else clip.keyframes.push(kf);
    clip.keyframes.sort((a, b) => a.time - b.time);
    refreshKeyframeDots();
    store.markDirty();
    clearLivePose(engine);
  } else {
    if (!selectedObjectId) { toast('اول یک آبجکت انتخاب کن', true); return; }
    const scene = getActiveScene();
    const obj = scene.objects.find((o) => o.id === selectedObjectId);
    if (!obj || obj.type !== 'character') { toast('آبجکت کاراکتر انتخاب کن', true); return; }
    const cur = sampleObjectPath(obj, sceneTime);
    (window as any).__addPathKeyframeForSelected?.(cur.x, cur.y);
    toast(`path keyframe @ ${sceneTime.toFixed(2)}s`);
  }
});

btnDeleteKey.addEventListener('click', () => {
  if (mode === 'character') {
    if (selectedKeyframeIndex === null) { toast('اول یک کی‌فریم انتخاب کن', true); return; }
    const clip = engine.currentClip;
    if (clip.keyframes.length <= 1) { toast('حداقل یک کی‌فریم لازمه', true); return; }
    store.snapshot('delete keyframe');
    clip.keyframes.splice(selectedKeyframeIndex, 1);
    selectedKeyframeIndex = null;
    refreshKeyframeDots();
    store.markDirty();
  } else {
    if (!selectedObjectId) return;
    const scene = getActiveScene();
    const obj = scene.objects.find((o) => o.id === selectedObjectId);
    if (!obj || obj.type !== 'character') return;
    const idx = obj.path.findIndex((k) => Math.abs(k.time - sceneTime) < 0.05);
    if (idx < 0) { toast('کی‌فریمی نزدیک این زمان نیست', true); return; }
    if (obj.path.length <= 1) { toast('حداقل یک کی‌فریم لازمه', true); return; }
    store.snapshot('delete path keyframe');
    obj.path.splice(idx, 1);
    store.markDirty();
  }
});

track.addEventListener('click', (e) => {
  const rect = track.getBoundingClientRect();
  const pct = (e.clientX - rect.left) / rect.width;
  if (mode === 'character') {
    engine.currentTime = Math.max(0, Math.min(1, pct)) * engine.currentClip.duration;
    clearLivePose(engine);
    const clip = engine.currentClip;
    let bestIdx: number | null = null;
    let bestDist = 0.1;
    clip.keyframes.forEach((kf, i) => {
      const d = Math.abs(kf.time - engine.currentTime);
      if (d < bestDist) { bestDist = d; bestIdx = i; }
    });
    selectedKeyframeIndex = bestIdx;
    refreshKeyframeDots();
  } else {
    sceneTime = Math.max(0, Math.min(1, pct)) * getActiveScene().duration;
  }
});

// ─────────────────────────────────────────
// ۹. Pose library + tools
// ─────────────────────────────────────────
document.querySelectorAll<HTMLButtonElement>('[data-pose]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const name = btn.dataset.pose!;
    store.snapshot(`pose ${name}`);
    const pose = applyPoseTemplate(engine.character, name);
    setLivePose(engine, pose);
    store.markDirty();
    toast(`Pose: ${name}`);
  });
});

document.getElementById('btnMirror')!.addEventListener('click', () => {
  store.snapshot('mirror');
  const pose = { ...engine.getCurrentBasePose(), ...getLivePose(engine) } as Record<string, any>;
  const map: Record<string, string> = { armL: 'armR', armR: 'armL', legL: 'legR', legR: 'legL' };
  const mirrored: typeof pose = { ...pose };
  for (const [a, b] of Object.entries(map)) {
    if (pose[a] && pose[b]) {
      mirrored[a] = { ...pose[a], angle: Math.PI - pose[b].angle };
      mirrored[b] = { ...pose[b], angle: Math.PI - pose[a].angle };
    }
  }
  setLivePose(engine, mirrored);
  store.markDirty();
});

document.getElementById('btnCopyPose')!.addEventListener('click', () => {
  clipboardPose = { ...engine.getCurrentBasePose(), ...getLivePose(engine) };
  (document.getElementById('btnPastePose') as HTMLButtonElement).disabled = false;
  toast('Pose کپی شد');
});

document.getElementById('btnPastePose')!.addEventListener('click', () => {
  if (!clipboardPose) return;
  store.snapshot('paste pose');
  setLivePose(engine, JSON.parse(JSON.stringify(clipboardPose)));
  store.markDirty();
});

document.getElementById('btnResetPose')!.addEventListener('click', () => {
  store.snapshot('reset pose');
  clearLivePose(engine);
  engine.currentTime = 0;
  store.markDirty();
});

// ─────────────────────────────────────────
// ۱۰. UI helpers
// ─────────────────────────────────────────
function updateTimelineUI() {
  if (!engine) return;
  const clip = engine.currentClip;
  const pct = (engine.currentTime / clip.duration) * 100;
  playhead.style.left = `${pct}%`;
  info.textContent = `${engine.currentTime.toFixed(2)}s / ${clip.duration.toFixed(1)}s`;
}

function updateSceneTimelineUI() {
  const dur = getActiveScene().duration;
  const pct = (sceneTime / dur) * 100;
  playhead.style.left = `${pct}%`;
  info.textContent = `${sceneTime.toFixed(2)}s / ${dur.toFixed(1)}s`;
  track.querySelectorAll('.keyframe-dot').forEach((el) => el.remove());
  const scene = getActiveScene();
  for (const kf of scene.camera.keyframes) {
    const dot = document.createElement('div');
    dot.className = 'keyframe-dot camera';
    dot.style.left = `${(kf.time / dur) * 100}%`;
    track.appendChild(dot);
  }
  const evts = scene.events ?? [];
  for (const evt of evts) {
    const dot = document.createElement('div');
    dot.className = 'keyframe-dot event';
    dot.style.left = `${(evt.time / dur) * 100}%`;
    track.appendChild(dot);
  }
  if (selectedObjectId) {
    const obj = scene.objects.find((o) => o.id === selectedObjectId);
    if (obj && obj.type === 'character') {
      for (const kf of obj.path) {
        const dot = document.createElement('div');
        dot.className = 'keyframe-dot';
        dot.style.left = `${(kf.time / dur) * 100}%`;
        track.appendChild(dot);
      }
    }
  }
}

function refreshKeyframeDots() {
  track.querySelectorAll('.keyframe-dot').forEach((el) => el.remove());
  if (!engine) return;
  const clip = engine.currentClip;
  if (!clip || !clip.keyframes) return;
  clip.keyframes.forEach((kf, i) => {
    const dot = document.createElement('div');
    dot.className = 'keyframe-dot' + (i === selectedKeyframeIndex ? ' selected' : '');
    dot.style.left = `${(kf.time / clip.duration) * 100}%`;
    track.appendChild(dot);
  });
  dopeSheetRef?.();
}

function toast(msg: string, isError = false) {
  const el = document.getElementById('toast')!;
  el.textContent = msg;
  el.className = 'show' + (isError ? ' error' : '');
  setTimeout(() => (el.className = ''), 2000);
}

// ─────────────────────────────────────────
// ۱۱. Mode switch
// ─────────────────────────────────────────
window.addEventListener('mode-change', (e: any) => {
  mode = e.detail;
  spriteDropHover = null;
  visibleBones = null;
  charWorld.visible = mode === 'character';
  sceneWorld.visible = mode === 'scene';
  if (mode === 'character') {
    refreshKeyframeDots();
    btnPlay.textContent = engine?.playing ? '⏸ توقف' : '▶ پخش';
  } else {
    scenePlaying = false;
    lastEventTime = sceneTime;
    btnPlay.textContent = '▶ پخش';
  }
});

// ─────────────────────────────────────────
// ۱۲. Keyboard
// ─────────────────────────────────────────
window.addEventListener('keydown', (e) => {
  const target = e.target as HTMLElement | null;
  if (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    target?.isContentEditable
  ) {
    return;
  }
  if (e.code === 'Space') { e.preventDefault(); btnPlay.click(); }
  else if (e.key.toLowerCase() === 'k') { e.preventDefault(); btnAddKey.click(); }
  else if (e.key.toLowerCase() === 'h') { showSkeleton = !showSkeleton; }
  else if (e.key.toLowerCase() === 'o') { btnOnion.click(); }
});

// ─────────────────────────────────────────
// ۱۳. Start
// ─────────────────────────────────────────
await init();
editorRef = bindEditor();

setupHelpUI();

// ─── UI انتخاب انیمیشن ───
const clipSelectorContainer = document.createElement('div');
clipSelectorContainer.style.cssText = 'position:absolute; top:12px; right:12px; background:rgba(15,15,15,0.9); border:1px solid #333; padding:8px; border-radius:6px; z-index:100;';
clipSelectorContainer.innerHTML = `<label style="font-size:10px; color:#888; display:block; margin-bottom:4px; direction:rtl">انیمیشن فعال</label>
<select id="clipSelector" style="width:120px; background:#1a1a1a; color:#eee; border:1px solid #444; padding:4px; border-radius:4px; font-family:inherit;"></select>
<label style="font-size:10px; color:#888; display:block; margin:6px 0 2px; direction:rtl">Crossfade (ثانیه)</label>
<input id="crossfadeDur" type="number" value="0.25" step="0.05" min="0" max="2" style="width:120px; background:#1a1a1a; color:#eee; border:1px solid #444; padding:4px; border-radius:4px;" />`;
document.getElementById('viewport')!.appendChild(clipSelectorContainer);

const clipSelector = document.getElementById('clipSelector') as HTMLSelectElement;
clipSelector.addEventListener('change', (e) => {
  const id = (e.target as HTMLSelectElement).value;
  const cf = parseFloat((document.getElementById('crossfadeDur') as HTMLInputElement).value) || 0;
  engine.crossfadeTo(id, cf);
  refreshKeyframeDots();
  store.markDirty();
});

function refreshClipSelector() {
  if (!engine || !engine.character) return;
  clipSelector.innerHTML = '';
  const clips = engine.character.clips || {};
  for (const id of Object.keys(clips)) {
    const opt = document.createElement('option');
    opt.value = id;
    opt.textContent = clips[id].name;
    if (id === engine.character.activeClipId) opt.selected = true;
    clipSelector.appendChild(opt);
  }
}
(window as any).__refreshClipSelector = refreshClipSelector;
refreshClipSelector();

setupSpriteUI({
  getStore: () => store,
  getEngine: () => engine,
  getSelectedBone: () => selectedBoneId,
  canvas: app.canvas,
  pickDropBone: (clientX, clientY) => {
    if (mode !== 'character' || !visibleBones) return null;
    const bounds = app.canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return null;
    const point = {
      x: ((clientX - bounds.left) * app.screen.width) / bounds.width - charWorld.x,
      y: ((clientY - bounds.top) * app.screen.height) / bounds.height - charWorld.y,
    };
    return pickBoneBySegment(visibleBones, point, 18);
  },
  onDropHover: (boneId) => { spriteDropHover = boneId; },
  selectBone: (boneId) => editorRef?.selectBone(boneId),
  onSpriteChanged: () => refreshCharacterPalette?.(),
});

refreshCharacterPalette = setupCharacterPaletteUI(
  () => store,
  () => {
    charRenderer.clearSpriteCache();
    buildEngineFromStore();
  },
  () => charRenderer.clearSpriteCache()
);
refreshCharacterColor = setupCharacterColorUI(
  () => store,
  () => {
    charRenderer.clearSpriteCache();
    sceneRenderer.clear();
  }
);
refreshAnimationLayers = setupAnimationLayersUI(() => store, () => engine.character);
setupAssetBrowserUI(
  () => store,
  () => {
    charRenderer.clearSpriteCache();
    sceneRenderer.clear();
    buildEngineFromStore();
  }
);
setupCharacterLibraryUI(
  () => store,
  () => {
    buildEngineFromStore();
    refreshKeyframeDots();
  }
);

getCamera3DState = setupCamera3DUI({ enabled: false, camera: { ...DEFAULT_CAMERA_3D } });

setupAnimationLibraryUI(
  () => store,
  () => {
    buildEngineFromStore();
    refreshKeyframeDots();
  }
);

dopeSheetRef = setupDopeSheetUI({
  getStore: () => store,
  getEngine: () => engine,
  getSelectedKeyframe: () => selectedKeyframeIndex,
  setSelectedKeyframe: (index) => {
    selectedKeyframeIndex = index;
    refreshKeyframeDots();
  },
  onScrub: (time) => {
    engine.currentTime = Math.max(0, Math.min(engine.currentClip.duration, time));
    clearLivePose(engine);
    refreshKeyframeDots();
    updateTimelineUI();
  },
  onKeyframesChanged: () => store.markDirty(),
  onAddKeyframe: () => btnAddKey.click(),
  onDeleteKeyframe: () => btnDeleteKey.click(),
}).refresh;

function onProjectHistoryChanged(): void {
  charRenderer.clearSpriteCache();
  sceneRenderer.clear();
  buildEngineFromStore();
  (window as any).__refreshSpriteUI?.();
}
setupHistoryUI(() => store, onProjectHistoryChanged);

setupSceneUI({
  getStore: () => store,
  getScene: getActiveScene,
  getTime: () => sceneTime,
  getSelectedObject: () => selectedObjectId,
  onSelectObject: (id) => { selectedObjectId = id; },
  onSceneChanged: () => {},
  getCharacterIds: () => store.project.characters.map((c) => c.id),
});
setupTileMapUI(() => store, getActiveScene, onProjectHistoryChanged);

setupSceneDrag({
  app,
  getStore: () => store,
  getScene: getActiveScene,
  getTime: () => sceneTime,
  getSelectedObject: () => selectedObjectId,
  onSelectObject: (id) => { selectedObjectId = id; },
  getCamera: () => {
    const cam = sampleCamera(getActiveScene().camera, sceneTime);
    return { x: cam.x, y: cam.y, zoom: cam.zoom };
  },
  onChanged: () => {},
});

setupCameraUI({
  getStore: () => store,
  getScene: getActiveScene,
  getTime: () => sceneTime,
  onCameraChanged: () => {},
});

eventUI = setupEventUI({
  getStore: () => store,
  getScene: getActiveScene,
  getTime: () => sceneTime,
  onEventsChanged: () => { updateSceneTimelineUI(); },
  onSelectEvent: (id) => { selectedEventId = id; },
  getSelectedEvent: () => selectedEventId,
});

setupExportUI({
  app,
  getStore: () => store,
  getScene: getActiveScene,
  getSceneRenderer: () => sceneRenderer,
});

setupGameExportUI(() => store);
setupGameBundleUI(() => store);
setupSpineExportUI(() => store);
setupGodotExportUI(() => store);
setupUnityExportUI(() => store);
setupMusicUI(() => store);
setupPostFxUI(() => store);
setupLightingUI(() => store);

ikUI = setupIKUI(() => store, () => engine);
curveEditor = setupCurveEditor(() => store);
track.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  if (selectedKeyframeIndex === null) return;
  const kf = engine.currentClip.keyframes[selectedKeyframeIndex];
  curveEditor!.show(kf, (easing) => {
    kf.easing = easing;
    store.markDirty();
    refreshKeyframeDots();
  });
});

const sceneDurationInput = document.getElementById('sceneDuration') as HTMLInputElement | null;
if (sceneDurationInput) {
  sceneDurationInput.addEventListener('change', () => {
    const dur = parseFloat(sceneDurationInput.value);
    if (isNaN(dur) || dur <= 0) return;
    store.snapshot('scene duration');
    getActiveScene().duration = dur;
    store.markDirty();
  });
}
setInterval(() => {
  const cur = getActiveScene()?.duration;
  if (cur && sceneDurationInput && parseFloat(sceneDurationInput.value) !== cur) {
    sceneDurationInput.value = String(cur);
  }
}, 1000);

// ─── دکمه‌ی بارگذاری نمونه ───
const btnLoadSample = document.getElementById('btnLoadSample');
if (btnLoadSample) {
  btnLoadSample.addEventListener('click', async () => {
    if (!confirm('پروژه‌ی نمونه بارگذاری بشه؟ (پروژه‌ی فعلی از دست می‌ره)')) return;
    try {
      const sample = buildSampleProject();
      store = new ProjectStore(sample);
      await store.saveNow();
      charRenderer.clearSpriteCache();
      sceneRenderer.clear();
      buildEngineFromStore();
      (window as any).__refreshSpriteUI?.();
      toast('نمونه بارگذاری شد ✓');
    } catch (err) {
      console.error('[sample] load failed', err);
      toast('بارگذاری نمونه ناموفق بود', true);
    }
  });
}

// ─── دکمه‌ی بارگذاری انیمیشن‌ها ───
const btnLoadClips = document.getElementById('btnLoadClips');
if (btnLoadClips) {
  btnLoadClips.addEventListener('click', () => {
    const active = store.project.characters.find(
      (c) => c.id === store.project.activeCharacterId
    );
    if (!active) return;
    const clips = getClipsForCharacter(active.id, store.project);
    if (clips.idle) active.clips.idle = clips.idle;
    store.markDirty();
    buildEngineFromStore();
    toast(`انیمیشن‌های ${active.name} بارگذاری شد`);
  });
}

// expose برای دیباگ
(window as any).__store = store!;
(window as any).__engine = engine!;

console.log('[ready] v0.7.2 — sample characters + animations + events + IK + game export');
