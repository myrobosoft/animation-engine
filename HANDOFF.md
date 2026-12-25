# یادداشت برای ادامهٔ کار

اگر کاربر گفت «ادامه بده»، از **فاز ۱، هفتهٔ سوم (تست + بهبود)** در [نقشهٔ راه](roadmap.md) ادامه بده. از اول شروع نکن؛ فاز ۱ تقریباً کامل است. اول [راهنمای مخزن](AGENTS.md) و `git status` را ببین.

## وضعیت Git

- آخرین کامیت‌های روی `main`/`origin/main`: `41100b9` (بازی کامل‌تر + رفع باگ Undo/Redo + مودال راهنما + README حرفه‌ای)، `3a6da41` (پیش‌نمایش ۳D اسکلت + Dropbox)، `bc6ed09` (QR Code)، `0b4c913` (GitHub storage + PS1 dithering + lighting)، `4b7380f` (پالت کاراکتر + game bundle + post-FX + ۵۰ انیمیشن)، `4381061` (اشتراک‌گذاری + کتابخانه‌ها + particles + Unity + موسیقی).
- **کار کامیت‌نشدهٔ روی دیسک (این batch):** رفع باگ واقعی خروجی MP4/ffmpeg.wasm در build ویت (`ffmpegEncoder.ts` — استفاده از هستهٔ ESM به‌جای UMD چون ورکر Vite از نوع module است و `importScripts` ندارد) + رفع خروجی صفر بایت WebM/MediaRecorder در رندر کند (`exportUI.ts` — `await sleep(0)` هر فریم تا event loop به MediaRecorder فرصت بدهد) + تست `ffmpegEncoder.test.ts` + به‌روزرسانی مستندات/نقشهٔ راه. تست‌ها ۱۵۵ تست / ۳۸ فایل، build/lint پاس. تغییرات را فقط وقتی کاربر گفت «push»/«git کن»/«کامیت کن» کامیت کن.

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

### اشتراک‌گذاری با لینک و بستهٔ ZIP پروژه (کامیت‌نشده)
- `src/core/share.ts`: `base64UrlEncode/Decode` (UTF-8)، `encodeShareToken`/`decodeShareToken` (استفاده از `serialize`/`deserialize` با validation)، `buildShareUrl` و `readShareToken` (hash `#p=...`).
- `src/core/projectBundle.ts`: `buildProjectZip(project)` → ZIP شامل `project.json`، `manifest.json` (assetId → فایل/نوع/حجم)، `assets/*` (تصاویر/صداهای decode شده) و `README.txt`.
- `src/ui/storageUI.ts`: دکمه‌های 🔗 لینک (کپی در clipboard با fallback `prompt`) و 📦 Zip (دانلود `.zip`).
- `src/main.ts`: هنگام شروع، اگر `#p=` در URL باشد پروژه از لینک بارگذاری و autosave می‌شود و hash پاک می‌شود.
- `src/core/share.test.ts`: ۴ تست (base64url، توکن پروژه، URL/hash، محتوای ZIP) → مجموع ۸۷ تست / ۱۹ فایل. `docs/FAQ.md` اضافه شد؛ چک‌لیست‌های «ذخیره در URL»، «Zip» و «FAQ» در `roadmap.md` تیک خورد.
- بررسی‌ها: `npm test`، `npm run build` و `npm run lint` (۰ error) پاس. UI در مرورگر دستی تست نشده.

### کتابخانهٔ افکت‌های صوتی سنتزی (کامیت‌نشده)
- `src/core/soundLibrary.ts`: `synthesizeWav(tones, sampleRate?)` (ترکیب چند تن با موج‌های sine/square/triangle/sawtooth/noise و envelope، خروجی WAV 16-bit mono)، `wavToDataUrl` (base64 استاندارد)، `SOUND_PRESETS` (۱۱ صدای Jump, Coin, Hurt, Stomp, Win, Game Over, Powerup, Laser, Explosion, Select Blip, Spring)، `getSoundPresetDataUrl` (کش) و `buildPresetSound`.
- `src/ui/eventUI.ts`: select «صدای آماده» + دکمهٔ افزودن؛ asset را به پروژه اضافه و Event صوتی در زمان فعلی می‌سازد (با snapshot/undo). نام‌ها با aliasهای `mapSoundEvents` هم‌خوان‌اند تا در خروجی بازی مستقیم نگاشت شوند.
- `src/core/soundLibrary.test.ts`: ۴ تست (ساختار WAV و نمونه‌ها، قطعی بودن/موج‌ها، ۱۱ preset و data URL، base64) → مجموع ۹۱ تست / ۲۰ فایل. build/lint پاس؛ UI در مرورگر دستی تست نشده.

### کتابخانهٔ کاراکترهای آماده (کامیت‌نشده)
- `src/core/characterLibrary.ts`: ۱۷ preset (`Stickman`, `Full Human`, `Robot`, `Bird`, `Pixel Hero`, `Chibi Hero`, `Knight`, `Mage`, `Ninja`, `Zombie`, `Goblin`, `Giant`, `Slime`, `Ghost`, `Dino`, `Alien`, `Snowman`) با ساختار استخوانی متنوع (شنل/شمشیر/کلاه/عصا/شال/گوش/آنتن/دم/بال و ...)، `createLibraryCharacter(presetId, uniqueSuffix?)` با id جدید و ۸ کلیپ آماده از `sampleAnimations` (Pixel Hero با اسپرایت‌های استخوانی).
- `src/ui/characterLibraryUI.ts` + `main.ts`: بخش «🧙 کتابخانهٔ کاراکتر» در پنل کاراکتر (select + دکمهٔ افزودن)؛ کاراکتر به پروژه اضافه و فعال می‌شود (با snapshot/undo) و در صورت نیاز assetهای Pixel Hero اضافه می‌شوند.
- `src/core/characterLibrary.test.ts`: ۴ تست (تعداد/یکتایی، اعتبار سلسله‌مراتب و کلیپ‌ها، کپی مستقل و خطای preset ناشناس، اسپرایت فقط برای Pixel Hero) → مجموع ۹۵ تست / ۲۱ فایل. build/lint پاس؛ UI در مرورگر دستی تست نشده.

### کتابخانهٔ نقشه‌های آماده + پالت (کامیت‌نشده)
- `src/core/mapLibrary.ts`: ۲۴ نقشهٔ آماده (`meadow, forest, desert, snowfield, beach, cave, volcano, castle, city, space, underwater, jungle, swamp, graveyard, candy, ice, factory, mountain, sky, farm, mines, ruins, cyberpunk, autumn`) با `MAP_PRESETS` (نام/توضیح/پالت ۶رنگی/`config`)، `buildLibraryMap(config)` (زمین + پس‌زمینه + سکوهای معلق با برخورد + تزئینات فورگراند با RNG قطعی و بدون تکرار ستون)، `createLibraryMap(id)` و `getMapPreset(id)`. خروجی همیشه `isTileMap` معتبر است.
- `src/ui/sceneUI.ts`: بخش «🗺 نقشه‌های آماده» در پنل صحنه: select + نمایش swatch پالت + دکمهٔ اعمال (snapshot/undo، جایگزینی `scene.tileMap`). رندر loop نقشه را خودکار sync می‌کند.
- `src/core/mapLibrary.test.ts`: ۳ تست (۲۰+ نقشهٔ یکتا و پالت، اعتبار زمین/برخورد/سکو/تزئینات/پس‌زمینه، قطعی بودن/استقلال/رد id ناشناس) → مجموع ۹۸ تست / ۲۲ فایل. build/lint پاس؛ UI در مرورگر دستی تست نشده.

### افکت‌های ذره‌ای آماده (کامیت‌نشده)
- `src/core/particlePresets.ts`: ۱۰ افکت (`Explosion`, `Smoke`, `Sparkle`, `Dust`, `Fire`, `Confetti`, `Heal`, `Magic`, `Splash`, `Leaves`) با `style` (`burst/rise/fall/sparkle`)، duration/intensity/color و `buildParticlePreset`/`getParticlePreset`.
- `src/core/events.ts`: `ParticleStyle` + فیلد اختیاری `SceneEvent.particleStyle`؛ `createEffectEvent` پارامتر ۷ام اختیاری `particleStyle`.
- `src/core/gameLogic.ts`: `GameTrigger.particleStyle` و انتقال آن از Event در `buildGameTriggers`.
- `src/core/gameExporter.ts`: `fireTrigger` برای هر سبک مسیر/جاذبه/رنگ متفاوت می‌سازد (`fall` با رنگ‌های متنوع کاغذرنگی، `rise` سبک، `sparkle` جرقه، `burst` شعاعی) + `gravity` هر ذره.
- `src/render/eventRenderer.ts`: پیش‌نمایش ادیتور هم `particleStyle` و `color` Event را رعایت می‌کند.
- `src/ui/eventUI.ts`: select افکت آماده + دکمهٔ افزودن در پنل Eventها.
- `src/core/particlePresets.test.ts`: ۲ تست (اعتبار presetها، انتقال به GameTrigger) → مجموع ۱۰۰ تست / ۲۳ فایل. build/lint پاس؛ UI در مرورگر دستی تست نشده.

### خروجی Unity 2D (کامیت‌نشده)
- `src/core/unityExporter.ts`: `buildUnityProject(project)` → `Assets/Scripts/GameBootstrap.cs` (C# با دادهٔ JSON تعبیه‌شده از `buildGameData`)، `.meta`، `ProjectSettings/ProjectVersion.txt` (2022.3)، `Packages/manifest.json`، `README.txt`؛ `exportUnityZip(project)` → ZIP. اسکریپت در `Start` صحنه را هندسی می‌سازد: سکوها، بازیکن با فیزیک AABB دستی (جاذبه/پرش/دویدن)، دوربین، سکه‌ها، دشمن‌های گشت‌زن، stomp، جان/امتیاز، برد/باخت/R restart و HUD با `OnGUI`.
- `src/ui/unityExportUI.ts` + `main.ts`: دکمهٔ «🎮 Unity» بعد از دکمهٔ Godot برای دانلود ZIP.
- `src/core/unityExporter.test.ts`: ۳ تست (فایل‌ها/اسکریپت، JSON معتبر و دادهٔ صحنه، ZIP و خطای بدون صحنه) → مجموع ۱۰۳ تست / ۲۴ فایل. ZIP نمونه با `python3 -m zipfile -t` معتبر است؛ build/lint پاس. **Unity روی این ماشین نیست** و اسکریپت اجرا/کامپایل نشده؛ اسپرایت/انیمیشن/صدا/Trigger در خروجی نیستند.

### موسیقی پس‌زمینه با چند سبک (کامیت‌نشده)
- `src/core/musicPresets.ts`: ۷ سبک (`chiptune, adventure, calm, epic, tropical, boss, space`) با `wave`، `stepMs`، `volume` و آرایهٔ `notes`؛ `getMusicStyle(id?)` با fallback به چیپ‌تان و `buildMusicTrack(id?)`.
- `src/core/types.ts`: فیلد اختیاری `Project.gameMusicStyle`.
- `src/core/gameExporter.ts`: `buildGameData` حالا `music: buildMusicTrack(project.gameMusicStyle)` برمی‌گرداند؛ اسکریپت خروجی به‌جای `MUSIC_NOTES` ثابت از `GAME_DATA.music` (نت/گام/موج/حجم) استفاده می‌کند.
- `src/ui/musicUI.ts` + `main.ts`: بخش «🎵 موسیقی بازی» در پنل صحنه با select سبک و توضیح، ذخیره در پروژه با snapshot/undo.
- `src/core/musicPresets.test.ts`: ۳ تست (اعتبار سبک‌ها، ساخت ترک مستقل/fallback، تزریق در `buildGameData` و HTML خروجی) → مجموع ۱۰۶ تست / ۲۵ فایل. `gameLogic.test.ts` به `GAME_DATA.music` به‌روز شد. build/lint پاس و اسکریپت خروجی با `node --check` معتبر است. UI در مرورگر دستی تست نشده.

### پالت رنگ هر کاراکتر (کامیت‌نشده)
- `src/core/characterPalette.ts`: `DEFAULT_CHARACTER_PALETTE`، ۷ preset (`classic, fire, nature, ice, shadow, gold, rose`)، `normalizeCharacterPalette` (اعتبار hex + fallback)، `parseHexColor` (برای PixiJS) و `getCharacterPalettePreset`.
- `src/core/types.ts`: `CharacterPalette { bone, joint, outline? }` + `Character.palette?`.
- `src/render/skeletonRenderer.ts`: متد `render` پالت اختیاری می‌گیرد و رنگ استخوان/مفصل را از آن می‌گیرد؛ `src/main.ts` پالت کاراکتر فعال را پاس می‌دهد و در `drawSceneCharactersAtTime` هم رنگ حاشیه/استخوان/مفصل هر آبجکت از `char.palette` می‌آید.
- `src/core/gameExporter.ts`: `buildGameData` فیلد `palette` کاراکتر را شامل می‌شود و `drawCharacter` در HTML از `char.palette` استفاده می‌کند.
- `src/ui/characterColorUI.ts` + `main.ts`: بخش «🎨 پالت رنگ کاراکتر» در پنل کاراکتر: سه color input (استخوان/مفصل/حاشیه)، select پالت‌های آماده، دکمهٔ ریست؛ با snapshot/undo و refresh در `buildEngineFromStore`.
- `src/core/characterPalette.test.ts`: ۳ تست (پالت‌های آماده، normalize/parseHexColor، تزریق در `buildGameData` و HTML خروجی) → مجموع ۱۰۹ تست / ۲۶ فایل. build/lint پاس و اسکریپت خروجی با `node --check` معتبر است. UI در مرورگر دستی تست نشده.

### باندل بازی (کامیت‌نشده)
- `src/core/gameBundle.ts`: `buildGameBundleFiles(project)` → `{ files, manifest }` شامل `game.html` (خروجی مستقل بازی)، `project.json` (سریال‌شده)، `manifest.json` (نام پروژه/صحنه، فایل‌ها، آمار characters/solids/coins/enemies/sounds/triggers، سبک موسیقی، حجم HTML) و `README.txt`؛ `exportGameBundleZip(project)` → ZIP. برای صحنهٔ بدون آبجکت یا بدون صحنه خطا می‌دهد.
- `src/ui/gameBundleUI.ts` + `main.ts`: دکمهٔ «📦 باندل بازی» کنار «🎮 خروجی بازی» برای دانلود `<name>-bundle.zip`.
- `src/core/gameBundle.test.ts`: ۳ تست (محتوای فایل‌ها و manifest و سبک موسیقی، اعتبار ZIP و خطای بدون صحنه، fallback موسیقی) → مجموع ۱۱۲ تست / ۲۷ فایل. ZIP نمونه با `python3 -m zipfile -t` معتبر است؛ build/lint پاس. UI در مرورگر دستی تست نشده.
- `roadmap.md`: «Bundle (برای بازی)» و «API docs» تیک خوردند.

### Post-processing خروجی بازی (کامیت‌نشده)
- `src/core/postFxPresets.ts`: ۷ گزینه (`none, bloom, vignette, crt, grain, cinematic, retro`) با فلگ‌های `bloom/vignette/scanlines/grain`؛ `getPostFxPreset(id?)` و `buildPostFxConfig(id?)`.
- `src/core/types.ts`: `Project.gamePostFx?: string`.
- `src/core/gameExporter.ts`: `buildGameData` فیلد `postFx` را شامل می‌شود؛ اسکریپت خروجی `offCanvas` + `applyPostFx()` دارد (بلوم با blur/lighter روی بوم کمکی، وینیت با radial gradient، خطوط اسکن، دانهٔ فیلم) و قبل از `drawOverlay()` صدا زده می‌شود.
- `src/ui/postFxUI.ts` + `main.ts`: بخش «✨ Post-processing بازی» در پنل صحنه با select و توضیح (snapshot/undo).
- `src/core/postFxPresets.test.ts`: ۲ تست (اعتبار presetها، تزریق در `buildGameData` و HTML و وجود `applyPostFx`) → مجموع ۱۱۴ تست / ۲۸ فایل. build/lint پاس و اسکریپت خروجی با `node --check` معتبر است. UI در مرورگر دستی تست نشده.

### کتابخانهٔ ۵۰ انیمیشن آماده (کامیت‌نشده)
- `src/core/animationLibrary.ts`: `EXTRA_CLIP_SPECS` (۵۰ spec در ۵ دسته: حرکت، پرش/پرواز، مبارزه، رقص/احساسات، مهارت‌ها)، `buildClipFromSpec(character, spec)` (۵ کی‌فریم با easing، همهٔ استخوان‌ها pose می‌شوند)، `buildExtraClips(character, includeExisting?)` (بدون تکرار شناسه‌های موجود)؛ نقش استخوان‌ها (armL/armR/legL/legR/spine/head/wingL/...) با fallback بین نام‌های رایج.
- `src/ui/animationLibraryUI.ts` + `main.ts`: بخش «🎬 کتابخانهٔ انیمیشن» در پنل کاراکتر؛ select ۵۰ کلیپ + دکمهٔ افزودن به کاراکتر فعال با snapshot/undo و `buildEngineFromStore`.
- `src/core/animationLibrary.test.ts`: ۴ تست (۵۰+ spec یکتا و سازگار با کلیپ‌های پایه، کی‌فریم‌های معتبر با زمان صعودی و pose کامل، حرکت متمایز و merge/عدم تکرار، سازگاری با کاراکترهای پروژهٔ نمونه) → مجموع ۱۱۸ تست / ۲۹ فایل. build/lint پاس. UI در مرورگر دستی تست نشده.

### ذخیره‌سازی GitHub (کامیت‌نشده)
- `src/core/githubStorage.ts`: `parseGitHubRepo` (owner/repo یا URL)، `normalizeRepoPath` (جلوگیری از `..`)، `defaultProjectRepoPath`، `encodeBase64/decodeBase64` سازگار با UTF-8 بدون Buffer/btoa، `saveProjectToGitHub(project, config, token, fetcher?)` (GET برای sha، PUT با committed base64 و branch؛ خروجی `commitSha/htmlUrl/path/branch/created`)، `loadProjectFromGitHub(config, token, fetcher?)` (GET، decode base64 با newline، deserialize)، `GitHubStorageError` با status. fetcher تزریق‌پذیر است.
- `src/ui/storageUI.ts`: دکمه‌های «☁️ GitHub» و «📥 GitHub» کنار Zip؛ prompt برای repo/مسیر/شاخه/توکن، ذخیرهٔ تنظیمات (و توکن) در localStorage، دانلود/جایگزینی store با `__replaceStore` و toast خطا/موفقیت.
- `src/core/githubStorage.test.ts`: ۸ تست (parse/normalize، base64 یونیکد، ایجاد فایل جدید با GET 404 + PUT، به‌روزرسانی با sha، بارگذاری با base64 چندخطی، خطاهای HTTP 401/404/encoding نامعتبر، رد توکن خالی/مسیر نامعتبر بدون شبکه) → مجموع ۱۲۶ تست / ۳۰ فایل. build/lint پاس. UI و فراخوانی واقعی GitHub API در مرورگر/شبکه تست نشده (تست‌ها با mock).

### دایترینگ PS1-style (کامیت‌نشده)
- `src/core/dither.ts`: `BAYER_4X4`، `bayerThreshold(x,y)` در بازهٔ [0,1)، `ditherChannel(value,x,y,levels=4)` و `applyDitherToImageData(data,width,height,levels)` (کانال آلفا دست‌نخورده).
- `src/core/postFxPresets.ts`: فیلد `dithering` به `PostFxPreset`/`PostFxConfig` اضافه شد و دو گزینهٔ `ps1` و `ps1_crt` (مجموع ۹ گزینه).
- `src/core/gameExporter.ts`: `BAYER_4X4` و `applyDitherToImageData` با `.toString()`/JSON در اسکریپت خروجی تزریق می‌شوند و `applyPostFx` در صورت `fx.dithering` روی `getImageData`/`putImageData` اعمال می‌کند.
- `src/core/dither.test.ts`: ۴ تست (اعتبار جایگشت Bayer و بازهٔ آستانه، کوانتیزاسیون/حفظ آلفا، قطعیت و تفاوت پیکسل‌های مجاور، وجود dithering در HTML خروجی) + به‌روزرسانی `postFxPresets.test.ts` → مجموع ۱۳۰ تست / ۳۱ فایل. build/lint پاس و اسکریپت خروجی با `node --check` معتبر است. UI مرورگر دستی تست نشده.

### نورپردازی و اتمسفر بازی (کامیت‌نشده)
- `src/core/lightingPresets.ts`: ۸ preset (`none, day, sunset, night, fog, mist, cave, neon`) با `ambient`، `fogColor`، `fogDensity` (۰..۱) و `flatShading`؛ `hexToRgb`، `getLightingPreset(id?)` و `buildLightingConfig(id?)` که `fogRgb` آماده می‌دهد.
- `src/core/types.ts`: `Project.gameLighting?: string`.
- `src/core/gameExporter.ts`: `buildGameData` فیلد `lighting` را شامل می‌شود؛ تابع `applyLighting()` در اسکریپت خروجی: نور محیطی با `multiply`، سایه‌زنی مسطح با دو نوار ثابت، مه یکنواخت + گرادیان خطی؛ پیش از `applyPostFx()` صدا زده می‌شود.
- `src/ui/lightingUI.ts` + `main.ts`: بخش «💡 نورپردازی بازی» در پنل صحنه با select و توضیح (snapshot/undo).
- `src/core/lightingPresets.test.ts`: ۳ تست (اعتبار presetها و پوشش fog/flatShading، hexToRgb و config با fallback، تزریق در game data/HTML و ترتیب applyLighting قبل از applyPostFx) → مجموع ۱۳۳ تست / ۳۲ فایل. build/lint پاس و اسکریپت خروجی با `node --check` معتبر است. UI در مرورگر دستی تست نشده.

### QR Code برای اشتراک‌گذاری (کامیت‌نشده)
- `src/core/qr.ts`: رمزگذار کامل QR بدون وابستگی: حالت byte، نسخهٔ خودکار ۱-۴۰ (`forceVersion` اختیاری)، سطوح `L/M/Q/H`، جدول بلوک‌های RS (از استاندارد ISO/IEC 18004)، میدان گالوا GF(256)، محاسبهٔ Reed-Solomon، الگوهای finder/alignment/timing/version/format (BCH)، ماسک ۰-۷ با انتخاب کمترین جریمه (`lostPoint`)، `getQrDataCapacity`، `encodeQr`، `qrToSvg` و `QrCapacityError`.
- `src/ui/qrModal.ts` + `storageUI.ts`: دکمهٔ «📱 QR» کنار «🔗 لینک»؛ مودال با canvas، نمایش نسخه/ابعاد، دانلود PNG و SVG، بستن با Esc/کلیک؛ خطای ظرفیت برای لینک‌های بزرگ‌تر از ۲۹۵۳ بایت با راهنمای استفاده از لینک/Zip.
- `src/core/qr.test.ts`: ۵ تست (ظرفیت‌های معلوم نسخهٔ ۱ و ۴۰ و ۱۰، ماتریس دقیق HELLO-L نسخهٔ ۱ که با کتابخانهٔ مرجع ASCII یکسان است، انتخاب نسخه/forceVersion/خطاها، UTF-8 فارسی/ایموجی و محدودیت ۲۹۵۳ بایت، خروجی SVG) → مجموع ۱۳۸ تست / ۳۳ فایل. کدگذاری ASCII با کتابخانهٔ `qrcode-terminal` سیستم مقایسه و ۸ مورد ASCII یکسان بود؛ دیکودر تصویری در دسترس نبود (QUIRC لینک نشده). build/lint پاس. UI مرورگر دستی تست نشده.

### پیش‌نمایش ۳بعدی اسکلت و دوربین ۳D (کامیت‌نشده)
- `src/core/projection3d.ts`: `Camera3D { yawDeg, pitchDeg, distance }`، `DEFAULT_CAMERA_3D`، `CAMERA_3D_LIMITS`، `clampCamera3D`، `rotatePoint3D` (چرخش Y سپس X)، `projectPoint3D` (پرسپکتیو با `scale = distance/depth` و مخفی‌کردن نقاط پشت دوربین)، `projectSkeleton3D` (تصویر استخوان‌ها و مرتب‌سازی از دورترین).
- `src/render/skeletonRenderer.ts`: پارامتر اختیاری `camera3D` در `render`؛ در حالت ۳D اسپرایت‌ها مخفی و `renderSkeleton3D` با ضخامت/شعاع/آلفای وابسته به عمق، رنگ‌های پالت و هایلایت استخوان hover رسم می‌شود.
- `src/ui/camera3DUI.ts` + `main.ts`: بخش «🧊 نمای سه‌بعدی» در پنل کاراکتر: چک‌باکس فعال‌سازی، اسلایدرهای Yaw/Pitch/Distance با نمایش مقدار، دکمهٔ ریست؛ در حلقهٔ رندر دوربین به `charRenderer.render` پاس می‌شود و onion skin در حالت ۳D خاموش می‌شود. حالت ۳D ذخیره نمی‌شود (فقط پیش‌نمایش نشست).
- `src/core/projection3d.test.ts`: ۴ تست (تصویر identity در yaw/pitch صفر، چرخش‌ها و مقیاس پرسپکتیو، مخفی‌شدن پشت دوربین و clamp، تصویر اسکلت و ترتیب عمق) → مجموع ۱۴۲ تست / ۳۴ فایل. build/lint پاس. UI مرورگر دستی تست نشده؛ اتصال به R3/PXE و رندر ۳D در خروجی بازی انجام نشده.

### ذخیره‌سازی Dropbox (کامیت‌نشده)
- `src/core/dropboxStorage.ts`: `normalizeDropboxPath`، `defaultDropboxPath`، `toAsciiJson` (escape یونیکد برای هدر `Dropbox-API-Arg`)، `saveProjectToDropbox` (POST upload با mode=overwrite و Content-Type octet-stream)، `loadProjectFromDropbox` (POST download و deserialize)، `DropboxStorageError` با status. fetcher تزریق‌پذیر.
- `src/ui/storageUI.ts`: دکمه‌های «☁️ Dropbox» و «📥 Dropbox» کنار GitHub/Zip؛ prompt مسیر و توکن، ذخیره در localStorage (`ae_dbx_path`, `ae_dbx_token`)، جایگزینی store با `__replaceStore` و toast موفقیت/خطا.
- `src/core/dropboxStorage.test.ts`: ۵ تست (normalize/default path، escape ASCII برای مسیر فارسی، آپلود با هدرها/بدنهٔ درست، دانلود/deserialize، خطاهای 401/فایل خالی/توکن خالی/مسیر نامعتبر بدون شبکهٔ اضافه) → مجموع ۱۴۷ تست / ۳۵ فایل. build/lint پاس. UI و API واقعی Dropbox دستی/شبکه تست نشده‌اند.

### بازی کامل‌تر + رفع باگ تاریخچه + بهبود UX + README حرفه‌ای (کامیت‌نشده)
- `src/core/gameExporter.ts`: HUD با تایمر و بهترین امتیاز (`localStorage` با کلید `ae_game_best_<name>` و try/catch)، دکمه‌های `#btn-game-pause` / `#btn-game-mute` / `#btn-game-restart`، دکمهٔ `#overlay-restart` روی برد/باخت، کلید `R` برای شروع دوباره، تابع `resetGame`، `updateBest`، `updateHudButtons`، توقف خودکار با `visibilitychange`، پاک‌شدن حالت لمس/کلیدها در blur، محافظت از `MUSIC.notes` خالی، نمایش امتیاز/زمان/بهترین در overlay برد/باخت.
- `src/core/history.ts` + `src/core/projectStore.ts` + `src/core/storage.ts`: رفع باگ Undo/Redo — snapshot پایه در سازنده، `markDirty` وضعیت نهایی snapshotهای «قبل از تغییر» را ثبت می‌کند، `replaceCurrent` برای ویرایش‌های پیوسته (درگ)، flush قبل از undo/redo/snapshot، حذف شاخهٔ redo پس از ویرایش جدید، گارد `typeof window/localStorage === 'undefined'` برای تست node. `src/ui/curveEditor.ts` برای درگ دسته و preset snapshot می‌زند.
- `src/ui/helpModal.ts` + `index.html` + `src/main.ts`: دکمهٔ «❓ راهنما» و مودال میانبرها (ادیتور + بازی) با `F1`/`?`، بستن با Esc/کلیک بیرون؛ اصلاح تشخیص target قابل‌تایپ (input/textarea/select/contentEditable) در `main.ts` و `historyUI.ts`.
- `src/core/gamePlaythrough.test.ts`: ۲ تست شبیه‌سازی کامل بازی (برد با جمع‌آوری همهٔ سکه‌ها؛ باخت با سه بار سقوط در گودال)؛ `src/core/projectStore.test.ts`: ۵ تست (واگرد اولین تغییر، تغییرات متوالی، جفت before/after، coalesce درگ و حفظ وضعیت نهایی، ویرایش markDirty-only و حذف redo).
- مستندات: بازنویسی کامل `README.md` (بج‌ها، لینک دمو، اسکرین‌شات‌ها، جدول کنترل‌ها، ساختار، لایسنس MIT)، رفع `\n`های لفظی در `docs/TUTORIAL.md`، به‌روزرسانی `docs/GAME_GUIDE.md` (کنترل‌ها و امکانات HUD) و `docs/API.md` (تعداد تست‌ها و الگوی snapshot/markDirty)، تیک‌زدن موارد قابل‌تأیید `roadmap.md`.
- اسکرین‌شات‌های واقعی در `docs/screenshots/` (`editor-character.png`، `editor-scene.png`، `game.png`، `game-win.png`) با Chromium headless گرفته شدند.
- تأیید مرورگر واقعی (Chromium 156 headless + CDP روی `dist`): بارگذاری نمونهٔ ۵ کاراکتری/۱ صحنه، Play/Pause، مودال راهنما (۳ گروه)، تغییر حالت صحنه، پیام ظرفیت QR برای پروژهٔ نمونه (۷۱۵۵۴۸ بایت > ۲۹۵۳)، و در فایل خروجی بازی: حرکت/پرش، توقف/صدا با دکمه‌ها، برد با جمع‌آوری سکه‌ها، شروع دوباره، باخت با سقوط و شروع دوباره — بدون خطای کنسول. Undo/Redo در مرورگر پس از رفع باگ تاریخچه دوباره تأیید شد (افزودن کی‌فریم → canUndo=true → undo → canRedo=true → redo).
- مجموع تست‌ها: ۱۵۴ تست / ۳۷ فایل.

### خروجی MP4 واقعی + رفع باگ WebM (کامیت‌نشده)
- `src/core/ffmpegEncoder.ts`: آدرس هسته به `@ffmpeg/core@0.12.6/dist/esm` تغییر کرد. در build ویت ورکر به‌صورت module ساخته می‌شود، `importScripts` در آن خطا می‌دهد و مسیر fallback کتابخانه با `import()` هستهٔ ESM را می‌خواهد؛ هستهٔ UMD با خطای «failed to import ffmpeg-core.js» رد می‌شد و خروجی به MediaRecorder خالی می‌افتاد.
- `src/ui/exportUI.ts`: در حلقهٔ MediaRecorder وقتی رندر از fps کند‌تر است هم `await sleep(0)` انجام می‌شود تا event loop به MediaRecorder فرصت دریافت فریم‌های canvas بدهد؛ قبلاً در رندر نرم‌افزاری/کند خروجی WebM صفر بایت می‌شد.
- تأیید واقعی در Chromium 156 headless روی `dist` (پیش‌نمایش `http://localhost:4173/animation-engine/`):
  - **MP4 با ffmpeg.wasm**: صحنهٔ ۲ ثانیه‌ای، 24fps، 320×180 → فایل `Sample_Scene_10s_Demo_320x180.mp4` (۱۵۷۳۳ بایت)، `ffprobe`: `h264`, `yuv420p`, 48 فریم، 24/1، 2.000s؛ فریم‌های استخراج‌شده محتوای واقعی صحنه داشتند؛ بدون خطای کنسول.
  - **GIF**: 1 ثانیه، 24fps، 160×90 → `scene.gif` (۸۱۹۷۱ بایت)؛ قابل بازکردن با PIL.
  - **PNG**: `frame_0000.png` (۶۵۶۷ بایت).
  - **WebM (MediaRecorder)**: پس از رفع باگ → `Sample_Scene_10s_Demo.webm` (۳۳۷۶۵ بایت)، `ffprobe`: `vp9`, 160×90؛ فریم استخراج‌شده محتوای واقعی داشت. (طول فایل WebM از MediaRecorder ممکن است metadata duration نداشته باشد؛ رفتار خود مرورگر است.)
  - **Spine JSON**: `Full Human.spine.json` (۱۰۵۳۸۹ بایت) با کلیدهای `skeleton/bones/slots/skins/animations` و انیمیشن‌های `idle, walk, run, jump, wave`؛ `slots` خالی است (طبق پیاده‌سازی فعلی).
  - **ذخیره/بارگذاری**: کلیک «💾 ذخیره» سپس reload صفحه → پروژه با `duration=1`، ۵ کاراکتر و همان `lastId` از IndexedDB بازیابی شد؛ بدون خطای کنسول.
- مجموع تست‌ها: ۱۵۵ تست / ۳۸ فایل.

## قدم بعدی (به ترتیب)

۱. **آموزش ویدیویی / ویدیو در README** (ضبط صفحهٔ واقعی ۵-۱۰ دقیقه‌ای در دسترس نیست؛ آموزش متنی در `docs/TUTORIAL.md` آماده است).
۲. **اتصال R3/PXE** یا رندر ۳D در خروجی بازی (پیش‌نمایش ۳D داخلی در `projection3d.ts` و پنل کاراکتر هست، ولی رندرر R3/PXE نصب/متصل نشده).
۳. **موارد جامعه:** GitHub Issues/Discord/Telegram/نمونه‌های کاربران/مسابقه (خارج از کد) و معیارهای باقی‌مانده: ۱۰۰+ کاربر.
۴. **بررسی دستی عمیق‌تر در مرورگر:** Dope sheet، ذخیره/بارگذاری، خروجی MP4/GIF، GitHub/Dropbox با API واقعی (نیازمند شبکه/توکن)، Godot/Unity/Spine و بازکردن فایل‌ها. Chromium headless موجود است (`/usr/bin/chromium`) و smoke/flow تست‌ها با CDP انجام شده‌اند.
۵. پس از تأیید کاربر، کامیت و پوش تغییرات کامیت‌نشده.

## هشدارهای محیطی

- در این سندباکس هر دستور `exec` با خطای `bwrap: Can't mkdir parents ... Permission denied` شکست می‌خورد؛ همهٔ دستورات شل را با `sandbox_permissions: "require_escalated"` اجرا کن.
- `apply_patch` فقط یک فایل در هر patch و بدون حذف+بازسازی هم‌زمان همان فایل کار می‌کند؛ برای بازنویسی کامل فایل از `cat > path <<'TSEOF' ... TSEOF` با escalation استفاده کن.
- `npm install` حدود ۸ دقیقه طول می‌کشد (مرحلهٔ audit گیر می‌کند)؛ `@ffmpeg/ffmpeg` و `@ffmpeg/util` نصب و در `package.json` هستند.
- روی این ماشین `/usr/bin/chromium` (headless + CDP)، `/usr/bin/ffmpeg` و `/usr/bin/ffprobe` موجودند؛ اسکریپت‌های تست CDP در `/tmp/opencode/cdp_test.py`، `/tmp/opencode/cdp_mp4.py`، `/tmp/opencode/cdp_exports.py` و `/tmp/opencode/cdp_video.py` هستند. (یادداشت قدیمی «مرورگر/ffmpeg نیست» منسوخ است.)
