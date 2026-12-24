# یادداشت برای ادامهٔ کار

اگر کاربر گفت «ادامه بده»، از **فاز ۱، هفتهٔ سوم (تست + بهبود)** در [نقشهٔ راه](roadmap.md) ادامه بده. از اول شروع نکن؛ فاز ۱ تقریباً کامل است. اول [راهنمای مخزن](AGENTS.md) و `git status` را ببین.

## وضعیت Git

- آخرین کامیت‌های روی `main`/`origin/main`: `8f5170f` (مستندات رندر اسپرایت و خروجی بازی)، `cb03153` (فیزیک و منطق بازی در خروجی HTML)، `a607a72` (رندر اسپرایت صحنه + اسکلت روی آن)، `9cd3127` (مستندات)، `004dc21` (رفع باگ‌ها)، `ba5bd6a` (Pixel Hero IK + صدای نمونه).
- **کار کامیت‌نشدهٔ روی دیسک:** افکت‌های صوتی/موسیقی/Eventهای صوتی صحنه و کنترل لمسی در خروجی HTML (`src/core/gameLogic.ts` + `src/core/gameExporter.ts` + `src/core/gameLogic.test.ts`) + خروجی Spine JSON (`src/core/spineExporter.ts` + `src/core/spineExporter.test.ts` + `src/ui/spineExportUI.ts` + `src/main.ts`) + مستندات (`docs/GAME_GUIDE.md`, `docs/EXAMPLES.md`, `docs/API.md`, `docs/TUTORIAL.md`, `README.md`) + `roadmap.md`/`HANDOFF.md`. تست‌ها (۸۳ تست / ۱۸ فایل)، `npm run build` و `npm run lint` (۰ error، ۶۰ warning) پاس شده‌اند. تغییرات را فقط وقتی کاربر گفت «git کن»/«کامیت کن» کامیت کن.

## چه چیزی تازه ساخته شد

### رفع باگ‌ها و بهبودها (کامیت‌شده در `004dc21`)
- **`main.ts` — باگ مهم dt صحنه:** قبلاً `lastSceneTs` قبل از محاسبهٔ `dt` به `now` ست می‌شد و `dt` همیشه صفر بود؛ در نتیجه افکت‌ها (flash/shake/fade/particles) هرگز پیشروی/منقضی نمی‌شدند. حالا `sceneDt` درست محاسبه و به `eventRuntime` و `eventRenderer` داده می‌شود.
- **`main.ts` — رندر صحنه:** افزودن `sceneFrameBusy` برای جلوگیری از اجرای هم‌زمان چند رندر async در هر ticker؛ `lastEventTime` برای عبور درست از eventها حتی با loop؛ `try/catch` برای بارگذاری نمونه؛ حذف `as any`.
- **`eventRuntime.ts`:** پارامتر اختیاری `duration` به `update` اضافه شد تا زمان سپری‌شدهٔ افکت‌ها هنگام loop صحنه درست محاسبه شود (قبلاً افکت‌های فعال هنگام wrap گیر می‌کردند). تست: `eventRuntime.test.ts`.
- **`eventUI.ts`:** باگ مرتب‌سازی Eventها — خروجی `sortEvents` که آرایهٔ جدید است دور ریخته می‌شد؛ حالا `scene.events` جایگزین می‌شود. `try/catch` برای آپلود صدا و حذف `as any`.
- **`sceneUI.ts`:** snapshot/undo برای «افزودن path keyframe» اضافه شد؛ `try/catch` برای آپلود نقشه.
- **`gifExporter.ts`:** رفع سه باگ واقعی GIF — بایت packed جدول رنگ (`0xF7` برای ۲۵۶ رنگ)، نبودن بایت «LZW minimum code size»، و مرز افزایش codeSize/جدول کامل LZW. تست round-trip با decoder در `gifExporter.test.ts`. همچنین خطای lint (`const buckets`) و متغیر بلااستفاده رفع شد.
- **`events.ts`:** حذف import بلااستفادهٔ `Scene`.

### کاراکتر پیکسلی با IK (کامیت‌شده در `ba5bd6a`)
- `src/core/sampleCharacters.ts`: `makePixelHero()` حالا دست‌ها و پاها را دو استخوانی دارد (`armL`/`armLowerL`، `legL`/`legLowerL` و ...) و چهار زنجیرهٔ IK دو استخوانی (`ik_armL/R` غیرفعال، `ik_legL/R` فعال با solver `twoBone`).
- `src/core/pixelSprites.ts`: اسپرایت‌های جدید `px_armLower` و `px_legLower` + `attachPixelHeroSprites`.
- `src/core/sampleScene.ts`: نمونهٔ Pixel Hero (`obj_pixel_hero`) در صحنه؛ `src/core/sampleScene.test.ts` برای تست‌ها.

### صدای نمونه (کامیت‌شده در `ba5bd6a`)
- `makeSampleSoundDataUrl()` در `sampleScene.ts` — WAV کوتاه ۱۶ بیتی (sweep جهش) به صورت data URL. شناسه: `SAMPLE_SOUND_ASSET_ID = 'snd_jump'`.
- `sampleLoader.ts` آن را به `assets` اضافه می‌کند و صحنه یک `SceneEvent` با `type: 'sound'` در ثانیهٔ ۴٫۰ دارد.

### Dope sheet + Timeline (کامیت‌شده در `0ae2a33`)
- `src/core/timeline.ts` + `timeline.test.ts` — هلپرهای خالص: `clampTime`, `snapTime`, `timeToX`, `xToTime`, `pixelsPerSecondToFit`, `moveKeyframe`, `posesEqual`, `buildKeyframeRows`.
- `src/ui/dopeSheetUI.ts` — دیالوگ Dope sheet: ردیف خلاصهٔ کی‌فریم‌ها + یک ردیف برای هر استخوان؛ درگ سلول‌ها با اسنپ (مرتب‌سازی در `pointerup`)، حذف با Delete، زوم ۸..۶۰۰ px/s با اسلایدر و دکمه‌های +/−/جای‌گذاری، رولر زمان و playhead زیر رولر.
- **دستی در مرورگر بررسی نشده** (روی این ماشین مرورگر نیست).

### صحنهٔ نمونهٔ ۱۰ ثانیه‌ای (کامیت‌شده در `59227d6`)
- قهرمان (Full Human) از x=300 تا x=1500 راه می‌رود، در ثانیهٔ ۴ می‌پرد و در ۵٫۲ فرود می‌آید؛ دوست (Robot) دست تکان می‌دهد؛ Pixel Hero در سمت راست idle است.
- `makeSampleTileMap()` — نقشهٔ ۳۲×۱۸ با tileSize=32: آب (tile 5) پس‌زمینه با پارالاکس ۰٫۵، چمن/خاک (tile 1/2) میدگراند، بوته/سنگ (tile 3) فورگراند، لایهٔ برخورد ردیف‌های ۱۰ تا ۱۳.
- دوربین: ۶ کی‌فریم تعقیب + زوم + shake هنگام جهش.
- Eventها: `sound` (۴٫۰s)، `flash` (شروع)، `shake` (۴٫۰s)، `particles` (۵٫۲s)، `flash` (۷٫۵s)، `fade` (۹٫۲s).

## مستندات (کامیت‌شده در `9cd3127`)

- `docs/API.md` — مستندات API هسته (types, skeleton, animation, engine, ik, timeline, scene/camera, tileMap, events/eventRuntime, serialization/projectStore/storage/history, samples/pixelSprites, exporters) + لیست تست‌ها.
- `docs/TUTORIAL.md` — آموزش گام‌به‌گام فارسی کار با ادیتور (بارگذاری نمونه، کاراکتر، IK، پیکسل‌هیرو، صحنه/نقشه/دوربین/رویداد، ذخیره، خروجی ویدیو/بازی).
- `docs/EXAMPLES.md` — ۸ نمونه کد آماده از API هسته.
- `README.md` به لینک‌های مستندات به‌روز شد. آموزش ویدیویی هنوز ضبط نشده است.

### رندر اسپرایت در صحنه (کامیت‌شده در `a607a72`)
- `SceneRenderer.syncCharacterSprites(...)` در `src/render/sceneRenderer.ts`: برای هر آبجکت کاراکتر یک `PIXI.Container` با transform خودش (x,y,scale,flipX) می‌سازد و اسپرایت استخوان‌ها (با pivot/offset/rotation/zIndex) را زیر خطوط اسکلت رندر می‌کند؛ textureها کش می‌شوند و اسپرایت‌های حذف‌شده پاک می‌شوند.
- `charGfx` از ابتدا ساخته می‌شود و با `zIndex = 1000` و `charLayer.sortableChildren = true` همیشه بالای اسپرایت‌ها قرار می‌گیرد؛ خطوط اسکلت صحنه حاشیهٔ تیره دارند تا روی اسپرایت‌های رنگی خوانا باشند.
- `main.ts`: `buildSceneCharacterRenders` (نمونه‌گیری مشترک پوز/مسیر) و `renderSceneAtTime` حالا قبل از کشیدن اسکلت، اسپرایت‌ها را sync می‌کند؛ چون خروجی ویدیو هم از `__renderSceneAtTime` استفاده می‌کند، در Export هم اسپرایت‌ها رندر می‌شوند.
- **دستی در مرورگر بررسی نشده** (روی این ماشین مرورگر نیست).

### فیزیک و منطق بازی در خروجی HTML (کامیت‌شده در `cb03153`)
- `src/core/gameLogic.ts` (بدون DOM): `overlaps`, `moveBody` (برخورد AABB جدا روی x/y)، `createGameState`, `updateGame` (جاذبه، پرش با coyote time/jump buffer، راه رفتن/دویدن با Shift، برخورد با دشمن + invulnerability، جمع‌آوری سکه/امتیاز، سقوط/ریسپاون، برد با همهٔ سکه‌ها و باخت با صفر شدن جان‌ها)، `buildGameEntities` (سکه و دشمن گشت‌زن روی سطوح بالای مانع‌ها)، `DEFAULT_GAME_TUNING`.
- `src/core/gameExporter.ts`: توابع `gameLogic` با `toString()` در اسکریپت HTML جاسازی می‌شوند (پس همان کد تست‌شده در بازی اجرا می‌شود)؛ HUD با ❤️/⭐/🪙، رسم سکه‌ها و دشمن‌ها، overlay برد/باخت، شروع دوباره با Enter، `window.__game.state`، escape شدن `</script>` در JSON و `fallY` بر اساس ارتفاع نقشه.
- `src/core/gameLogic.test.ts`: ۱۱ تست برای فیزیک/برخورد/پرش/دویدن/سکه/دشمن/سقوط/ساخت entityها/خروجی HTML. سینتکس اسکریپت HTML خروجی نمونه هم با `node --check` بررسی شد.
- **بازی در مرورگر به‌صورت دستی اجرا نشده** (روی این ماشین مرورگر نیست).

### صدا و کنترل لمسی بازی (کامیت‌نشده)
- `GameState.sfx` در `gameLogic.ts`: رویدادهای صوتی `jump`, `coin`, `hurt`, `win`, `over` در هر فریم (و پاک شدن در ابتدای فریم بعد)؛ تست‌ها وجود/عدم تکرار صداها را بررسی می‌کنند.
- `gameExporter.ts`: افکت‌های صوتی با WebAudio و بدون فایل خارجی (`playTone`/`playSfx`)، دکمهٔ `M` برای قطع/وصل صدا، `AudioContext` فقط بعد از اولین ورودی کاربر ساخته/باز می‌شود.
- کنترل لمسی: دکمه‌های شیشه‌ای چپ/راست/دویدن/پرش (`#touch` با `pointerdown/up/cancel` و pointer capture) که در دستگاه‌های لمسی یا عرض ≤۷۲۰px نمایش داده می‌شوند؛ پرش/Enter روی صفحهٔ برد/باخت هم بازی را دوباره شروع می‌کند.
- سینتکس اسکریپت HTML خروجی نمونه با `node --check` بررسی شد؛ **روی مرورگر واقعی تست نشده** (مرورگر روی این ماشین نیست).
### خروجی Spine JSON (کامیت‌نشده)
- `src/core/spineExporter.ts`: `buildSpineSkeleton(character)`, `exportToSpineJSON(character)`, `exportProjectToSpineJSON(project, characterId?)` — خروجی Spine 4.2 با `bones` (ترتیب والد قبل از فرزند، تبدیل مختصات Y به بالا و زاویه به درجه)، `slots`/`skins` برای استخوان‌های اسپرایت‌دار (Pixel Hero)، و `animations` با کلیدهای `rotate`/`translate` و منحنی‌های cubic-bezier برای easing.
- `src/ui/spineExportUI.ts` + `main.ts`: دکمهٔ «🦴 Spine JSON» در نوار بالا که کاراکتر فعال را به `*.spine.json` دانلود می‌کند (با try/catch و toast).
- `src/core/spineExporter.test.ts`: ۵ تست برای سلسله‌مراتب/زاویه‌ها، کلیپ‌ها و curveها، bezier سفارشی/translate، اسلات‌های اسپرایت و انتخاب کاراکتر.
- بررسی‌ها: ۶۶ تست / ۱۵ فایل، `npm run build` و `npm run lint` (۰ error، ۶۰ warning) پاس. UI در مرورگر دستی تست نشده.

### موسیقی پس‌زمینه و بهبود گیم‌پلی (کامیت‌نشده)
- **موسیقی:** `startMusic` در اسکریپت HTML یک ملودی حلقه‌ای ۸ نتی با WebAudio (`triangle`, حجم کم، هر ۱۸۰ms) بعد از اولین ورودی کاربر پخش می‌کند؛ در pause/باخت/برد یا `M` متوقف می‌شود.
- **پرش روی دشمن:** در `gameLogic.ts` اگر بازیکن در حال سقوط از بالا با دشمن برخورد کند، دشمن از بین می‌رود، `stompBounce` اعمال می‌شود و `stompScore` (۲۵) امتیاز + صدای `stomp` می‌گیرد؛ برخورد از پهلو هنوز آسیب می‌زند (حتی در زمان مصونیت اگر از بالا باشد، دشمن stomp می‌شود).
- **توقف بازی:** کلید `P`/`Esc` بازی را pause می‌کند (overlay توقف + توقف موسیقی و فیزیک).
- **دوربین:** محدود به محدودهٔ نقشه با `tileMapWidth` (جدید در `GAME_DATA`) و `tileMapHeight`.
- تست‌ها: ۲ تست جدید stomp (از جمله با invulnerability) → مجموع ۶۸ تست / ۱۵ فایل. سینتکس HTML خروجی با `node --check` تأیید شد.
- **اجرای دستی در مرورگر انجام نشده** (مرورگر روی این ماشین نیست).

### Eventهای صوتی صحنه و راهنمای بازی (کامیت‌نشده)
- `mapSoundEvents(events, assets)` در `gameLogic.ts`: Eventهای `type: 'sound'` صحنه را بر اساس نام/assetId به اکشن‌های `jump`, `coin`/`pickup`, `hurt`/`hit`/`damage`, `stomp`, `win`/`victory`, `over`/`game over`/`lose` نگاشت می‌کند (با پشتیبانی از `_` و `-`).
- `gameExporter.ts`: `GAME_DATA.sounds` شامل asset واقعی (data URL) است؛ `playSfx` اول با `new Audio(src)` پخش می‌کند و در صورت نبود/خطا به صدای سنتزی fallback می‌کند. در پروژهٔ نمونه Event «Jump Sound» با `snd_jump` به پرش وصل می‌شود.
- `docs/GAME_GUIDE.md`: راهنمای کامل خروجی بازی (خروجی، کنترل‌ها، قوانین، جدول نگاشت صداها، سفارشی‌سازی، رفع اشکال). `docs/EXAMPLES.md` بخش ۹ (خروجی بازی + mapSoundEvents) اضافه شد.
- تست‌ها: ۲ تست جدید نگاشت صدا → مجموع ۷۰ تست / ۱۵ فایل. `npm run build`/`lint` پاس؛ سینتکس HTML خروجی با `node --check` تأیید شد.

### Level editor: آبجکت‌های دشمن/سکه/شروع (کامیت‌نشده)
- `SceneLevelObject` (`type: 'level'`, `kind: 'enemy' | 'coin' | 'spawn'`) به `SceneObject` در `types.ts` اضافه شد.
- `buildLevelEntities(objects, solids)` در `gameLogic.ts`: نقطهٔ شروع، سکه‌ها و دشمن‌ها را از آبجکت‌های صحنه می‌سازد؛ محدودهٔ گشت دشمن از کاشی‌های هم‌ردیف سکوی زیر آن محاسبه می‌شود.
- `gameExporter.ts`: اگر صحنه سکه/دشمن دستی داشته باشد از همان‌ها استفاده می‌کند، در غیر این صورت ساخت خودکار؛ آبجکت «شروع» نقطهٔ شروع بازیکن را override می‌کند.
- `sceneUI.ts`: بخش «🧩 آبجکت‌های بازی» با دکمه‌های افزودن دشمن/سکه/شروع، لیست، حذف و ورودی X/Y.
- `sceneRenderer.ts`: `syncLevelObjects` نشانگرهای دشمن/سکه/پرچم شروع را رسم می‌کند. `sceneDrag.ts`: درگ آبجکت‌های level در صحنه. `scene.ts`: `hitTestObject` برای آبجکت‌های level. `main.ts`: گارد `obj.type !== 'character'` برای path keyframeها و فراخوانی `syncLevelObjects`.
- تست‌ها: ۳ تست جدید (`buildLevelEntities`، خروجی با آبجکت‌های دستی، حالت فقط spawn) → مجموع ۷۳ تست / ۱۵ فایل. build/lint پاس؛ سینتکس HTML خروجی با `node --check` تأیید شد.
- R3/3D، Triggerها، خروجی Godot/Unity و آموزش ویدیویی هنوز باقی است.

### Triggerهای زمانی در بازی (کامیت‌نشده)
- `buildGameTriggers(events, assets)` در `gameLogic.ts`: Eventهای افکت (flash/shake/fade/particles) و صداهای دارای asset که در `mapSoundEvents` استفاده نشده‌اند را به‌صورت Trigger مرتب‌شده بر اساس زمان برمی‌گرداند (`mapSoundEventsInternal` برای تشخیص صداهای استفاده‌شده اضافه شد؛ API `mapSoundEvents` تغییر نکرد).
- `gameExporter.ts`: `GAME_DATA.triggers` + `processTriggers`/`fireTrigger`/`resetRunState` در اسکریپت بازی؛ فلاش/لرزش دوربین/محو شدن/ذرات و پخش صدای asset در زمان Trigger؛ ریست Triggerها و ذرات هنگام شروع دوباره.
- تست جدید `buildGameTriggers` + بررسی `data.triggers` نمونه (۵ افکت) → مجموع ۷۴ تست / ۱۵ فایل. build/lint پاس؛ سینتکس HTML خروجی با `node --check` تأیید شد.
- R3/3D، خروجی Godot/Unity و آموزش ویدیویی هنوز باقی است.

### Asset browser + مستندات پایه (کامیت‌نشده)
- `src/core/assets.ts`: `listProjectAssets`, `getAssetKind`, `getAssetUsages` (اسپرایت/نقشه/Event)، `deleteAsset` (حذف asset + پاک کردن ارجاع‌ها) و `formatBytes`.
- `src/ui/assetBrowserUI.ts`: بخش «🗂 مرور assetها» در پنل کاراکتر — پیش‌نمایش تصویر، پخش صدای asset، حجم، تعداد/جزئیات کاربردها و حذف با تأیید و snapshot برای undo؛ رفرش هنگام لود پروژه/حذف.
- `src/core/assets.test.ts`: ۳ تست (نوع/حجم، کاربردها، حذف با ارجاع‌ها) → مجموع ۷۷ تست / ۱۶ فایل.
- `LICENSE` (MIT) و `CONTRIBUTING.md` اضافه شدند؛ چک‌لیست‌های انجام‌شدهٔ فاز ۰ و «Asset browser» در `roadmap.md` تیک خوردند.
- بررسی‌ها: `npm test`، `npm run build` و `npm run lint` (۰ error، ۲ warning جدید در assetBrowserUI) پاس. UI در مرورگر دستی بررسی نشده.

### خروجی Godot 4 + نویسندهٔ ZIP (کامیت‌نشده)
- `src/core/zip.ts`: `createZip` (روش store، CRC32، UTF-8) و `crc32` — بدون dependency.
- `src/core/godotExporter.ts`: `buildGodotProject(project)` → سه فایل `project.godot`، `main.tscn`، `game.gd`؛ `exportGodotZip(project)` → ZIP. اسکریپت GDScript با `JSON.parse_string` دادهٔ `buildGameData` (solids/playerStart/coins/enemies) را می‌خواند و فیزیک، حرکت/دویدن/پرش، سکه، دشمن و stomp، جان/امتیاز و برد/باخت/restart را پیاده می‌سازد. `buildGameData` در `gameExporter.ts` export شد.
- `src/ui/godotExportUI.ts` + `main.ts`: دکمهٔ «🤖 Godot» در نوار بالا برای دانلود ZIP.
- تست‌ها: `zip.test.ts` (۲) و `godotExporter.test.ts` (۴) → مجموع ۸۳ تست / ۱۸ فایل. ZIP نمونه با `python3 -m zipfile -t` اعتبارسنجی شد. build/lint پاس.
- **Godot روی این ماشین نصب نیست**؛ پروژهٔ تولیدشده در Godot باز/اجرا نشده است. تصاویر/انیمیشن/صدا/Trigger در خروجی Godot نیستند.

## قدم بعدی (به ترتیب)

۱. **بررسی دستی در مرورگر** (روی این ماشین مرورگر نیست): `npm run dev` → بارگذاری نمونه، حالت صحنه (اسپرایت Pixel Hero + خطوط اسکلت)، Dope sheet، undo/redo، ذخیره/بارگذاری، خروجی MP4/GIF، خروجی بازی HTML (حرکت/پرش/stomp/سکه/دشمن/موسیقی/صدا/توقف/کنترل لمسی/برد و باخت)، دکمهٔ Spine JSON و بازکردن فایل‌ها.
۲. ادامهٔ فاز ۲ نقشهٔ راه: R3 (رندرر ۳D)، Level editor/Triggerها، Eventهای صوتی از فاز ۱ در بازی، خروجی Godot/Unity، آموزش ساخت بازی/نمونه‌ها، یا ضبط آموزش ویدیویی.
۳. پس از تأیید کاربر، کامیت تغییرات کامیت‌نشده (صدا/موسیقی/کنترل لمسی بازی + خروجی Spine JSON + مستندات).

## هشدارهای محیطی

- در این سندباکس هر دستور `exec` با خطای `bwrap: Can't mkdir parents ... Permission denied` شکست می‌خورد؛ همهٔ دستورات شل را با `sandbox_permissions: "require_escalated"` اجرا کن.
- `apply_patch` فقط یک فایل در هر patch و بدون حذف+بازسازی هم‌زمان همان فایل کار می‌کند؛ برای بازنویسی کامل فایل از `cat > path <<'TSEOF' ... TSEOF` با escalation استفاده کن.
- `npm install` حدود ۸ دقیقه طول می‌کشد (مرحلهٔ audit گیر می‌کند)؛ `@ffmpeg/ffmpeg` و `@ffmpeg/util` نصب و در `package.json` هستند.
- روی این ماشین نه مرورگر هست و نه ffmpeg CLI؛ بررسی مرورگر/خروجی MP4 را در گزارش صادقانه ذکر کن.
