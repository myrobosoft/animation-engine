# یادداشت برای ادامهٔ کار

اگر کاربر گفت «ادامه بده»، از **فاز ۱، هفتهٔ سوم (تست + بهبود)** در [نقشهٔ راه](roadmap.md) ادامه بده. از اول شروع نکن؛ فاز ۱ تقریباً کامل است. اول [راهنمای مخزن](AGENTS.md) و `git status` را ببین.

## وضعیت Git

- آخرین کامیت روی `main`/`origin/main`: `ba5bd6a` — «pixel hero IK chains and sample jump sound».
- کامیت‌های قبلی: `59227d6` (صحنهٔ نمونهٔ ۱۰ ثانیه‌ای)، `0ae2a33` (Dope sheet + timeline)، `94aac3d` (خروجی MP4)، `f012261` (ویرایشگر کاشی)، `1d035f2` (لایه‌های انیمیشن).
- **کار کامیت‌نشدهٔ روی دیسک:** رفع باگ‌ها (روز ۴-۵) + تست‌های `eventRuntime.test.ts` و `gifExporter.test.ts` + مستندات `docs/API.md`, `docs/TUTORIAL.md`, `docs/EXAMPLES.md` + به‌روزرسانی `roadmap.md`/`README.md`/`HANDOFF.md`. تست‌ها (۵۰ تست / ۱۳ فایل)، `npm run build` و `npm run lint` (۰ error، ۶۱ warning) پاس شده‌اند. تغییرات را فقط وقتی کاربر گفت «git کن» کامیت کن.

## چه چیزی تازه ساخته شد

### رفع باگ‌ها و بهبودها (کامیت‌نشده)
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

## مستندات (کامیت‌نشده)

- `docs/API.md` — مستندات API هسته (types, skeleton, animation, engine, ik, timeline, scene/camera, tileMap, events/eventRuntime, serialization/projectStore/storage/history, samples/pixelSprites, exporters) + لیست تست‌ها.
- `docs/TUTORIAL.md` — آموزش گام‌به‌گام فارسی کار با ادیتور (بارگذاری نمونه، کاراکتر، IK، پیکسل‌هیرو، صحنه/نقشه/دوربین/رویداد، ذخیره، خروجی ویدیو/بازی).
- `docs/EXAMPLES.md` — ۸ نمونه کد آماده از API هسته.
- `README.md` به لینک‌های مستندات به‌روز شد. آموزش ویدیویی هنوز ضبط نشده است.

## قدم بعدی (به ترتیب)

۱. **بررسی دستی در مرورگر** (روی این ماشین مرورگر نیست): `npm run dev` → بارگذاری نمونه، Dope sheet، undo/redo، ذخیره/بارگذاری، خروجی MP4/GIF و بازکردن فایل.
۲. **بهبود باقی‌مانده:** در صحنه، `drawSceneCharactersAtTime` هنوز فقط اسکلت خطی می‌کشد و اسپرایت‌های Pixel Hero را رندر نمی‌کند (ایده برای بهبود UX).
۳. پس از تأیید کاربر، کامیت تغییرات کامیت‌نشده (باگ‌فیکس‌ها + مستندات).

## هشدارهای محیطی

- در این سندباکس هر دستور `exec` با خطای `bwrap: Can't mkdir parents ... Permission denied` شکست می‌خورد؛ همهٔ دستورات شل را با `sandbox_permissions: "require_escalated"` اجرا کن.
- `apply_patch` فقط یک فایل در هر patch و بدون حذف+بازسازی هم‌زمان همان فایل کار می‌کند؛ برای بازنویسی کامل فایل از `cat > path <<'TSEOF' ... TSEOF` با escalation استفاده کن.
- `npm install` حدود ۸ دقیقه طول می‌کشد (مرحلهٔ audit گیر می‌کند)؛ `@ffmpeg/ffmpeg` و `@ffmpeg/util` نصب و در `package.json` هستند.
- روی این ماشین نه مرورگر هست و نه ffmpeg CLI؛ بررسی مرورگر/خروجی MP4 را در گزارش صادقانه ذکر کن.
