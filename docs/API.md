# 📘 مستندات API هستهٔ موتور

این سند ماژول‌های `src/core/` را توضیح می‌دهد. همهٔ این ماژول‌ها **بدون وابستگی به DOM** هستند (به‌جز `storage.ts` برای IndexedDB/`localStorage` و `ffmpegEncoder.ts` برای بارگذاری wasm) و در تست‌های Vitest با محیط `node` تست می‌شوند.

> لایه‌های `src/render/` (PixiJS) و `src/ui/` (DOM) روی این هسته ساخته شده‌اند و جزو API عمومی هسته نیستند.

---

## ۱. مدل داده — `core/types.ts`

| تایپ | توضیح |
|------|-------|
| `Bone` | استخوان: `id`, `parentId`, `length`, `angle`, `position`, `sprite?`, `constraint?` |
| `BoneSprite` | اسپرایت متصل به استخوان: `imageId`, `scale`, `rotation`, `offset`, `pivot?`, `zIndex?` |
| `IKChain` | زنجیرهٔ IK: `boneIds`, `endBoneId`, `enabled`, `solver?: 'twoBone' \| 'ccd'`, `iterations?`, `pole?` |
| `Pose` / `Keyframe` | پوز یک استخوان و یک کی‌فریم شامل `time`, `poses`, `easing` |
| `Easing` | `linear`, `easeInOut`, `easeIn`, `easeOut`, `bezier` (با `bezier: {x1,y1,x2,y2}`) |
| `AnimationClip` | کلیپ با `duration`, `loop`, `keyframes` |
| `AnimationLayer` | لایهٔ ترکیب کلیپ: `clipId`, `weight`, `enabled`, `rootBoneId?` |
| `Character` | `bones`, `rootBoneId`, `clips`, `activeClipId`, `animationLayers?`, `ikChains` |
| `Scene` | `duration`, `objects`, `camera`, `events`, `tileMap?` |
| `SceneEvent` | رویداد `sound` (با `assetId`) یا `effect` (`flash`/`shake`/`fade`/`particles`) |
| `TileMap` | `columns`, `rows`, `tileSize`, `layers: { background, midground, foreground, collision }` |
| `Project` | `characters`, `activeCharacterId`, `scenes`, `activeSceneId`, `assets`, `pixelHeroPalette?`, `exportSettings?` |

---

## ۲. اسکلت — `core/skeleton.ts`

```ts
computeWorldBones(bones, rootId, poseOverrides?): Record<string, WorldBone>
```
موقعیت جهانی استخوان‌ها (`start`, `end`, `angleWorld`) را از درخت استخوان و پوز محاسبه می‌کند.

```ts
pickBoneBySegment(worldBones, point, radius): string | null
pickBoneByJoint(worldBones, point, radius): { boneId; joint: 'start' | 'end' } | null
```
برای انتخاب استخوان/مفصل با کلیک یا درگ روی بوم.

---

## ۳. انیمیشن — `core/animation.ts`

| تابع | توضیح |
|------|-------|
| `ease(t, easing)` | اعمال easing (شامل bezier با حل عددی) |
| `findKeyframePair(clip, time)` | پیدا کردن دو کی‌فریم اطراف زمان و `alpha` (با پشتیبانی loop) |
| `sampleClip(clip, time)` | نمونه‌گیری پوز در زمان مشخص |
| `createKeyframe(time, pose, easing?)` | ساخت `Keyframe` |
| `blendPoses(from, to, weight)` | ترکیب دو پوز با کوتاه‌ترین مسیر زاویه |
| `applyAnimationLayers(character, basePose, time)` | اعمال لایه‌های انیمیشن با وزن و محدودهٔ استخوانی |

```ts
const pose = sampleClip(clip, 0.5);
const blended = blendPoses(poseA, poseB, 0.3);
```

---

## ۴. موتور انیمیشن — `core/engine.ts`

کلاس `AnimationEngine` وضعیت پخش یک کاراکتر را نگه می‌دارد.

```ts
const engine = new AnimationEngine(character);
engine.setClip('walk');          // تغییر فوری کلیپ
engine.crossfadeTo('run', 0.25); // محو شدن نرم به کلیپ جدید
engine.play();
engine.update(performance.now());
const world = engine.getWorldBones(overrides);
const poseAt = engine.getPoseAt(1.2, 'walk');
```
- `currentClip`, `currentTime`, `playing`, `isCrossfading`
- `getCurrentBasePose()` / `getCurrentPose()` (با لایه‌ها)
- `toggle()`, `pause()`

---

## ۵. IK — `core/ik.ts`

| تابع | توضیح |
|------|-------|
| `solveTwoBoneIK(worldBones, chain, target, bones)` | حل دقیق دو استخوانی با کسینوس و پشتیبانی `pole` |
| `solveCCDIK(worldBones, chain, target, bones)` | CCD برای زنجیره‌های ۲+ استخوانی با `iterations` و محدودیت زاویه |
| `solveIK(...)` | انتخاب خودکار: `solver === 'ccd'` یا طول > ۲ → CCD، وگرنه two-bone |
| `createDefaultLegChains(bones)` | ساخت زنجیره‌های پیش‌فرض پا برای استخوان‌های `legL`/`legLowerL` |

```ts
const chain = character.ikChains.find((c) => c.id === 'ik_legL')!;
const angles = solveIK(world, chain, { x: 40, y: 120 }, character.bones);
// angles: Record<boneId, relativeAngle>
```
خروجی را در `overrides` بدهید و دوباره `getWorldBones(overrides)` یا `computeWorldBones` صدا بزنید.
محدودیت زاویه از `bone.constraint = { minAngle, maxAngle }` خوانده می‌شود.

---

## ۶. تایم‌لاین و Dope sheet — `core/timeline.ts`

| تابع | توضیح |
|------|-------|
| `clampTime(time, duration)` | محدود کردن زمان |
| `snapTime(time, step)` | اسنپ به نزدیک‌ترین مضرب |
| `timeToX(t, pxPerSec)` / `xToTime(x, pxPerSec)` | تبدیل زمان ↔ پیکسل |
| `pixelsPerSecondToFit(duration, width, min?, max?)` | زوم مناسب برای جا شدن کل کلیپ |
| `moveKeyframe(clip, index, time)` | جابه‌جایی کی‌فریم با حفظ ترتیب و محدودیت `[0, duration]` |
| `posesEqual(a, b)` | مقایسهٔ پوز دو استخوان |
| `buildKeyframeRows(clip)` | ردیف‌های Dope sheet (خلاصه + هر استخوان) |

---

## ۷. صحنه و دوربین — `core/scene.ts`، `core/camera.ts`

```ts
sampleObjectPath(obj, time): { x, y, scale, flipX }   // درون‌یابی مسیر آبجکت + flip خودکار
addPathKeyframe(obj, kf)                              // افزودن/جایگزینی کی‌فریم مسیر
hitTestObject(obj, point, time)                       // تست کلیک روی نقشه/کاراکتر
sortObjectsByZ(objects)                               // مرتب‌سازی بر اساس zIndex
```

```ts
sampleCamera(camera, time): { x, y, zoom }
addCameraKeyframe(camera, kf)
deleteCameraKeyframe(camera, time): boolean
```

---

## ۸. نقشهٔ کاشی — `core/tileMap.ts`

- ثابت‌ها: `VISUAL_TILE_LAYERS`, `TILE_LAYER_IDS`, `TILE_PALETTE` (۶ کاشی: چمن، خاک، آجر، سنگ، آب، شن)
- `createTileMap(columns = 32, rows = 18, tileSize = 32)` — لایه‌ها: background (parallax 0.5)، midground/foreground/collision (parallax 1)
- `isTileMap(value)` — اعتبارسنجی دادهٔ ذخیره‌شده
- `paintTileLine(map, cells, from, to, tile)` — الگوریتم Bresenham برای نقاشی خط کاشی
- `getTileRects(map, layerId, cells?)` — لیست مستطیل‌های غیرخالی برای رندر

---

## ۹. رویدادها — `core/events.ts` و `core/eventRuntime.ts`

```ts
createSoundEvent(name, time, assetId): SceneEvent
createEffectEvent(name, time, kind, duration?, intensity?, color?): SceneEvent
sortEvents(events): SceneEvent[]       // آرایهٔ جدید مرتب‌شده بر اساس time
eventsInRange(events, from, to): SceneEvent[]
```

کلاس `EventRuntime` (سمت رندر/پخش):
```ts
const runtime = new EventRuntime((id) => project.assets[id]);
runtime.update(prevTime, time, scene.events, playing, scene.duration);
const effects = runtime.getActiveEffects(); // { event, elapsed }[]
runtime.renderEffectAt(event, elapsed);     // { kind, progress, intensity } | null
runtime.clear();
```
- هنگام عبور از زمان رویداد، `sound` پخش و `effect` فعال می‌شود.
- اگر `duration` بدهید، هنگام loop صحنه زمان سپری‌شدهٔ افکت‌ها درست محاسبه می‌شود.
- `Audio` فقط وقتی صدا واقعاً پخش شود ساخته می‌شود (در تست‌های node مشکلی ایجاد نمی‌کند).

---

## ۱۰. ذخیره‌سازی و پروژه — `core/serialization.ts`، `core/projectStore.ts`، `core/storage.ts`، `core/history.ts`

```ts
CURRENT_VERSION // '2.0.0'
createProject(name, character): Project
serialize(project): string
deserialize(json): Project   // اعتبارسنجی و مهاجرت داده‌های قدیمی
```

کلاس `ProjectStore`:
```ts
const store = new ProjectStore(project); // یک snapshot پایه ثبت می‌شود
store.snapshot('label'); // قبل از تغییر
// ... اعمال تغییر ...
store.markDirty();       // وضعیت نهایی را در تاریخچه ثبت و autosave را زمان‌بندی می‌کند
store.undo(); store.redo(); // canUndo / canRedo
store.snapshot('add keyframe');   // برای Undo
store.markDirty();                // autosave با تأخیر ۱٫۵ ثانیه
await store.saveNow();
const loaded = await ProjectStore.load(id);
const fromFile = await ProjectStore.fromBlob(blob);
store.addAsset(dataUrl);          // برمی‌گرداند: assetId
store.getAsset(id); store.removeAsset(id);
store.undo(); store.redo();
```
- `History`: ۵۰ مرحله اسنپ‌شات JSON با برچسب.
- `storage.ts`: IndexedDB (`anim-engine`) + `localStorage` برای آخرین پروژه.

---

## ۱۱. کاراکترهای نمونه و اسپرایت — `core/sampleCharacters.ts`، `core/sampleAnimations.ts`، `core/pixelSprites.ts`، `core/sampleScene.ts`، `core/sampleLoader.ts`

```ts
buildSampleProject(): Project // پروژهٔ کامل نمونه: ۵ کاراکتر، ۸+ کلیپ، صحنهٔ ۱۰ ثانیه‌ای، نقشه، صدا
makeStickman() / makeFullHuman() / makeRobot() / makeBird() / makePixelHero()
getAllSampleClips(character): ClipLibrary
makePixelHeroAssets(palette?): Record<string, string>
attachPixelHeroSprites(character): void
makeSampleTileMap(): TileMap
makeSampleScene(mainChar, secondChar, mapAssetId, pixelHero?)
makeSampleSoundDataUrl(): string
SAMPLE_SOUND_ASSET_ID // 'snd_jump'
```
اسپرایت‌های Pixel Hero: `px_body`, `px_head`, `px_arm`, `px_armLower`, `px_leg`, `px_legLower`. پالت قابل تغییر روی `project.pixelHeroPalette` است.

---

## ۱۲. خروجی‌ها — `core/gifExporter.ts`، `core/ffmpegEncoder.ts`، `core/gameExporter.ts`، `core/videoSettings.ts`، `core/recorder.ts`

```ts
await encodeGif(frames, { width, height, delayMs, loop }, onProgress?): Promise<Blob>
```
GIF 256 رنگ با جدول رنگ جهانی، LZW استاندارد و پشتیبانی loop.

```ts
await encodeMp4({ totalFrames, fps, crf, bitrate, frameFormat, getFrame, onProgress, shouldCancel }): Promise<Blob>
terminateFfmpeg(); isFfmpegLoaded();
```
H.264 با ffmpeg.wasm؛ `getFrame(i)` باید `Uint8Array` فریم RGB/RGBA را برگرداند. هستهٔ ESM (`@ffmpeg/core@0.12.6/dist/esm`) از CDN بارگذاری می‌شود چون Vite ورکر را به‌صورت module می‌سازد و `importScripts` در module worker در دسترس نیست.

```ts
exportToGameHTML(project): string // خروجی HTML خودکفا و قابل‌بازی (فیزیک + دشمن + سکه + امتیاز/جان)
```
بازی خروجی‌گرفته‌شده شامل کنترل کیبورد (`← →`/`A D`، `Shift` دویدن، `Space` پرش، `P`/`Esc` توقف، `Enter` شروع دوباره، `M` قطع/وصل صدا و موسیقی) و کنترل لمسی (دکمه‌های چپ/راست/دویدن/پرش)، جاذبه، برخورد AABB با لایهٔ collision، coyote time/jump buffer، دشمن‌های گشت‌زن (با پرش روی آن‌ها از بین می‌روند و امتیاز می‌دهند)، سکه‌ها، امتیاز، ۳ جان، افکت‌های صوتی WebAudio (jump/coin/hurt/stomp/win/over)، موسیقی پس‌زمینهٔ حلقه‌ای، اجرای Triggerهای زمانی صحنه (افکت‌های flash/shake/fade/particles و صدای asset)، محدود شدن دوربین به محدودهٔ نقشه (`tileMapWidth`/`tileMapHeight`) و برد/باخت است.

```ts
// core/spineExporter.ts — خروجی Spine JSON 4.2
buildSpineSkeleton(character): SpineSkeleton
exportToSpineJSON(character): string
exportProjectToSpineJSON(project, characterId?): string // کاراکتر مشخص، فعال یا اول
```
خروجی شامل `bones` (سلسله‌مراتب با مختصات/زاویهٔ درجه)، `slots` و `skins` برای استخوان‌های دارای اسپرایت، و `animations` با کلیدهای `rotate`/`translate` و منحنی‌های easing (cubic-bezier برای bezier/easeIn/easeOut/easeInOut) است. دکمهٔ «🦴 Spine JSON» در نوار بالا کاراکتر فعال را دانلود می‌کند.

```ts
// core/dropboxStorage.ts — ذخیره/بارگذاری پروژه در Dropbox API v2
normalizeDropboxPath(path): string
defaultDropboxPath(projectName): string
toAsciiJson(value): string
saveProjectToDropbox(project, path, token, fetcher?): Promise<DropboxSaveResult>
loadProjectFromDropbox(path, token, fetcher?): Promise<Project>

// core/projection3d.ts — دوربین و تصویرسازی ۳بعدی اسکلت
Camera3D { yawDeg, pitchDeg, distance }
DEFAULT_CAMERA_3D / CAMERA_3D_LIMITS
clampCamera3D(camera): Camera3D
rotatePoint3D(point, camera): Point3D
projectPoint3D(point, camera, center?): ProjectedPoint // { x, y, scale, depth, visible }
projectSkeleton3D(worldBones, camera, center?): ProjectedBone3D[] // مرتب‌شده از دورترین

// core/qr.ts — تولید QR Code (byte mode، نسخه ۱ تا ۴۰، سطوح L/M/Q/H)
QrErrorLevel = 'L' | 'M' | 'Q' | 'H'
QrCapacityError
getQrDataCapacity(version, level?): number
encodeQr(text, { errorLevel?, forceVersion? }?): QrMatrix // { text, version, size, errorLevel, mask, modules }
qrToSvg(matrix, { moduleSize?, quietZone? }?): string

// core/githubStorage.ts — ذخیره/بارگذاری پروژه در GitHub Contents API
parseGitHubRepo(input): { owner, repo }
normalizeRepoPath(path): string
defaultProjectRepoPath(projectName): string
encodeBase64(text) / decodeBase64(base64) // UTF-8 سازگار
saveProjectToGitHub(project, config, token, fetcher?): Promise<GitHubSaveResult>
loadProjectFromGitHub(config, token, fetcher?): Promise<Project>

// core/animationLibrary.ts — کتابخانهٔ انیمیشن (۵۰ کلیپ اضافه)
EXTRA_CLIP_SPECS: ClipSpec[] // idle_breathe, walk_slow, run_sprint, punch, kick, dance, swim, climb, ... (۵۰ مورد)
buildClipFromSpec(character, spec): AnimationClip
buildExtraClips(character, includeExisting?): Record<string, AnimationClip>

// core/lightingPresets.ts — نورپردازی/اتمسفر خروجی بازی
LIGHTING_PRESETS: { id, name, label, description, ambient, fogColor, fogDensity, flatShading }[] // ۸ گزینه
DEFAULT_LIGHTING_ID: 'none'
hexToRgb(hex?): [r, g, b]
getLightingPreset(id?): LightingPreset
buildLightingConfig(id?): LightingConfig // { id, name, ambient, fogRgb, fogDensity, flatShading }
// Project.gameLighting?: string

// core/dither.ts — دایترینگ مرتب PS1-style
BAYER_4X4: number[][]
bayerThreshold(x, y): number
ditherChannel(value, x, y, levels?): number
applyDitherToImageData(data, width, height, levels?): void

// core/postFxPresets.ts — Post-processing خروجی بازی
POST_FX_PRESETS: { id, name, label, description, bloom, vignette, scanlines, grain, dithering }[] // ۹ گزینه
DEFAULT_POST_FX_ID: 'none'
getPostFxPreset(id?): PostFxPreset
buildPostFxConfig(id?): PostFxConfig
// Project.gamePostFx?: string

// core/gameBundle.ts — باندل قابل‌توزیع بازی
buildGameBundleFiles(project): { files: ZipFile[], manifest: GameBundleManifest }
exportGameBundleZip(project): Uint8Array // ZIP شامل game.html + project.json + manifest.json + README.txt

// core/characterPalette.ts — پالت رنگ هر کاراکتر
DEFAULT_CHARACTER_PALETTE: { bone, joint, outline }
CHARACTER_PALETTE_PRESETS: { id, name, label, palette }[] // ۷ پالت
normalizeCharacterPalette(palette?): { bone, joint, outline }
parseHexColor(hex, fallback?): number
// Character.palette?: CharacterPalette

// core/musicPresets.ts — سبک‌های موسیقی بازی
MUSIC_STYLES: { id, name, label, description, wave, stepMs, volume, notes }[] // ۷ سبک
DEFAULT_MUSIC_STYLE_ID: 'chiptune'
getMusicStyle(id?): MusicStyle
buildMusicTrack(id?): { id, name, wave, stepMs, volume, notes }
// Project.gameMusicStyle?: string

// core/unityExporter.ts — خروجی پروژهٔ Unity 2D
buildUnityProject(project): { 'Assets/Scripts/GameBootstrap.cs', ... } // اسکریپت + تنظیمات + README
exportUnityZip(project): Uint8Array // ZIP پروژهٔ Unity (روش store)

// core/particlePresets.ts — افکت‌های ذره‌ای آماده
PARTICLE_PRESETS: { id, name, label, description, style, duration, intensity, color }[] // ۱۰ افکت
getParticlePreset(id): ParticlePreset | undefined
buildParticlePreset(id): ParticlePreset
// SceneEvent.particleStyle: 'burst' | 'rise' | 'fall' | 'sparkle'

// core/mapLibrary.ts — نقشه‌های آماده (TileMap) + پالت رنگ
MAP_PRESETS: { id, name, description, palette, config }[] // ۲۴ نقشه
createLibraryMap(presetId): TileMap
buildLibraryMap(config): TileMap
getMapPreset(id): MapPreset | undefined
DEFAULT_MAP_PALETTE: MapPaletteEntry[]

// core/characterLibrary.ts — کتابخانهٔ کاراکترهای آماده
CHARACTER_PRESETS: { id, name, description, build() }[] // ۱۷ کاراکتر
createLibraryCharacter(presetId, uniqueSuffix?): Character // با id جدید و ۸ کلیپ آماده

// core/soundLibrary.ts — افکت‌های صوتی آماده (WAV سنتزی در حافظه)
SOUND_PRESETS: { id, name, tones }[] // ۱۱ صدای آماده
synthesizeWav(tones, sampleRate?): Uint8Array // WAV 16-bit mono
wavToDataUrl(bytes): string
getSoundPresetDataUrl(id): string
buildPresetSound(id): { id, name, dataUrl }

// core/share.ts — لینک اشتراک (base64 URL-safe در hash)
encodeShareToken(project): string
decodeShareToken(token): Project
buildShareUrl(project, baseUrl, param?): string
readShareToken(hash, param?): string | null
base64UrlEncode(bytes): string / base64UrlDecode(text): Uint8Array

// core/projectBundle.ts — بستهٔ ZIP پروژه
buildProjectZip(project): Uint8Array // project.json + manifest.json + assets/* + README.txt

// core/godotExporter.ts — خروجی پروژهٔ Godot 4
buildGodotProject(project): { 'project.godot': string, 'main.tscn': string, 'game.gd': string }
exportGodotZip(project): Uint8Array // ZIP پروژهٔ Godot (روش store)

// core/zip.ts — نویسندهٔ ZIP بدون dependency
createZip(files, modified?): Uint8Array
crc32(data): number

// core/assets.ts — مدیریت assetهای پروژه (برای مرور assetها)
listProjectAssets(project): AssetEntry[] // { id, kind: 'image'|'audio'|'other', dataUrl, bytes }
getAssetKind(dataUrl): AssetKind
getAssetUsages(project, assetId): { kind: 'sprite'|'map'|'event', label }[]
deleteAsset(project, assetId): void // حذف asset + پاک کردن ارجاع‌های اسپرایت/نقشه/Event
formatBytes(bytes): string

// core/gameLogic.ts — منطق خالص بازی (در HTML خروجی جاسازی می‌شود)
buildGameEntities(solids): { coins, enemies } // ساخت سکه/دشمن روی سطوح بالای مانع‌ها
mapSoundEvents(events, assets): Partial<Record<GameSfx, string>> // نگاشت Eventهای صوتی صحنه به اکشن‌های بازی
buildLevelEntities(objects, solids): { coins, enemies, spawn? } // ساخت موجودیت‌ها از آبجکت‌های صحنه (kind: enemy/coin/spawn)
buildGameTriggers(events, assets): GameTrigger[] // Triggerهای زمانی (افکت‌ها + صداهای نگاشت‌نشده) مرتب بر اساس زمان
createGameState(spawn, coins, enemies): GameState // شامل sfx: GameSfx[]
updateGame(state, input, solids, tuning, dt?): GameState // رویدادهای صوتی فریم را در state.sfx می‌گذارد
moveBody(body, solids): void
overlaps(a, b): boolean
DEFAULT_GAME_TUNING: GameTuning
```
تنظیمات ویدیو: `qualityPresetFor(bitrate)`, `normalizeVideoSettings(...)`, `buildX264Arguments(...)`, `formatBitrate(...)`, `frameFormatFor(width, height)`.

---

## ۱۳. تست‌ها

```bash
npm test
```
۳۸ فایل تست / ۱۵۵ تست برای: `skeleton`, `animation`, `engine`, `ik`, `timeline`, `serialization`, `history`, `projectStore`, `tileMap`, `videoSettings`, `pixelSprites`, `sampleScene`, `eventRuntime`, `gifExporter`, `gameLogic`, `gamePlaythrough`, `spineExporter`, `assets`, `godotExporter`, `unityExporter`, `zip`, `share`, `soundLibrary`, `characterLibrary`, `characterPalette`, `animationLibrary`, `mapLibrary`, `particlePresets`, `musicPresets`, `gameBundle`, `postFxPresets`, `dither`, `lightingPresets`, `githubStorage`, `qr`, `projection3d`, `dropboxStorage`, `ffmpegEncoder`.
