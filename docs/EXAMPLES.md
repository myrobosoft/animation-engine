# 💡 نمونه‌های کد

چند نمونهٔ آماده برای استفاده از هستهٔ موتور در کد (بدون UI). این کدها با API فعلی `src/core/` هم‌خوانی دارند.

## ۱. ساخت پروژه از کاراکتر نمونه و نمونه‌گیری انیمیشن

```ts
import { buildSampleProject } from './src/core/sampleLoader';
import { AnimationEngine } from './src/core/engine';
import { computeWorldBones } from './src/core/skeleton';

const project = buildSampleProject();
const hero = project.characters.find((c) => c.id === 'char_pixelhero')!;

const engine = new AnimationEngine(hero);
engine.setClip('walk');
engine.currentTime = 0.4;

const pose = engine.getCurrentPose();
const world = computeWorldBones(hero.bones, hero.rootBoneId, pose);
console.log(world.legLowerL.end);
```

## ۲. ساخت کلیپ سفارشی

```ts
import { createKeyframe } from './src/core/animation';
import type { AnimationClip, Character } from './src/core/types';

function makeWaveClip(character: Character): AnimationClip {
  const base = Object.fromEntries(
    Object.entries(character.bones).map(([id, b]) => [id, { angle: b.angle, position: { ...b.position } }])
  );
  const raised = { ...base, armR: { ...base.armR, angle: -Math.PI / 2 + 0.3 } };
  return {
    id: 'wave',
    name: 'wave',
    duration: 1.0,
    loop: true,
    keyframes: [
      createKeyframe(0, base),
      createKeyframe(0.5, raised, { type: 'easeInOut' }),
      createKeyframe(1.0, base),
    ],
  };
}
```

## ۳. حل IK دو استخوانی و CCD

```ts
import { solveIK } from './src/core/ik';
import { computeWorldBones } from './src/core/skeleton';

const chain = hero.ikChains.find((c) => c.id === 'ik_legL')!;
const world = computeWorldBones(hero.bones, hero.rootBoneId);
const angles = solveIK(world, chain, { x: 30, y: 120 }, hero.bones);

const overrides = Object.fromEntries(
  Object.entries(angles).map(([id, angle]) => [id, { angle }])
);
const solved = computeWorldBones(hero.bones, hero.rootBoneId, overrides);
```

## ۴. نقشهٔ کاشی و نقاشی خط

```ts
import { createTileMap, paintTileLine, getTileRects } from './src/core/tileMap';

const map = createTileMap(32, 18, 32);
const cells = map.layers.midground.cells;
for (let col = 0; col < 32; col++) cells[10 * 32 + col] = 1; // چمن

paintTileLine(map, cells, { x: 2, y: 9 }, { x: 10, y: 9 }, 3); // سنگ
console.log(getTileRects(map, 'midground').length);
```

## ۵. رویدادها و پخش زمان‌بندی‌شده

```ts
import { createEffectEvent, createSoundEvent } from './src/core/events';
import { EventRuntime } from './src/core/eventRuntime';

const events = [
  createSoundEvent('jump', 4.0, 'snd_jump'),
  createEffectEvent('land', 5.2, 'particles', 0.8, 0.9, 0xffcc44),
];

const runtime = new EventRuntime((id) => project.assets[id]);
runtime.update(3.99, 4.01, events, true, 10);
runtime.update(4.01, 5.25, events, true, 10);
console.log(runtime.getActiveEffects().length, runtime.getActiveEffects()[0]?.elapsed);
```

## ۶. ذخیره/بارگذاری پروژه

```ts
import { serialize, deserialize } from './src/core/serialization';
import { ProjectStore } from './src/core/projectStore';

const json = serialize(project);
const restored = deserialize(json);

const store = new ProjectStore(restored);
store.snapshot('before change');
restored.name = 'My Animation';
store.markDirty();
await store.saveNow();
```

## ۷. خروجی GIF (بدون DOM)

```ts
import { encodeGif } from './src/core/gifExporter';

const width = 16;
const height = 16;
const data = new Uint8ClampedArray(width * height * 4).fill(255);
const blob = await encodeGif(
  [{ data, width, height }],
  { width, height, delayMs: 100, loop: true },
  (pct) => console.log(`encode ${pct.toFixed(0)}%`)
);
```

## ۸. صحنهٔ نمونه و بررسی محتوای آن

```ts
import { buildSampleProject } from './src/core/sampleLoader';
import { makeSampleTileMap } from './src/core/sampleScene';

const project = buildSampleProject();
const scene = project.scenes[0];
console.log(scene.duration);                       // 10
console.log(scene.objects.map((o) => o.name));    // Sample Map, Hero, Friend, Pixel Hero
console.log(scene.events.map((e) => e.type));     // sound + effects
console.log(makeSampleTileMap().columns);         // 32
```

## ۹. خروجی بازی HTML و نگاشت Eventهای صوتی

```ts
import { exportToGameHTML } from './src/core/gameExporter';
import { mapSoundEvents } from './src/core/gameLogic';

// نگاشت Eventهای صوتی صحنه به اکشن‌های بازی (jump/coin/hurt/stomp/win/over)
const project = buildSampleProject();
const sounds = mapSoundEvents(project.scenes[0].events, project.assets);
console.log(Object.keys(sounds)); // ['jump']

// خروجی فایل HTML خودکفا (در مرورگر دانلود کنید)
const html = exportToGameHTML(project);
const blob = new Blob([html], { type: 'text/html' });
const url = URL.createObjectURL(blob);
window.open(url);
```
