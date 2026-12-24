# یادداشت برای ادامهٔ کار

اگر کاربر گفت «ادامه بده»، از **فاز ۱، هفتهٔ سوم (تست + بهبود)** در [نقشهٔ راه](roadmap.md) ادامه بده. از اول شروع نکن؛ فاز ۱ تقریباً کامل است. اول [راهنمای مخزن](AGENTS.md) و `git status` را ببین.

## وضعیت Git

- آخرین کامیت روی `main`: `59227d6` — «10-second sample demo scene with tile map, camera and effects».
- کامیت‌های قبلی: `0ae2a33` (Dope sheet + timeline)، `94aac3d` (خروجی MP4 با ffmpeg.wasm)، `f012261` (ویرایشگر کاشی)، `1d035f2` (لایه‌های انیمیشن).
- **کار کامیت‌نشدهٔ روی دیسک:** کاراکتر پیکسلی با IK + صدای نمونه + تست‌های `sampleScene.test.ts` + به‌روزرسانی `roadmap.md`/`HANDOFF.md` (جزئیات پایین). تست‌ها (۴۴ تست / ۱۱ فایل) و `npm run build` پاس شده‌اند. تغییرات را فقط وقتی کاربر گفت «git کن» کامیت کن.

## چه چیزی تازه ساخته شد

### کاراکتر پیکسلی با IK (کامیت‌نشده)
- `src/core/sampleCharacters.ts`: `makePixelHero()` حالا دست‌ها و پاها را دو استخوانی دارد (`armL`/`armLowerL`، `legL`/`legLowerL` و ...) و چهار زنجیرهٔ IK دو استخوانی (`ik_armL/R` غیرفعال، `ik_legL/R` فعال با solver `twoBone`).
- `src/core/pixelSprites.ts`: اسپرایت‌های جدید `px_armLower` و `px_legLower` + `attachPixelHeroSprites` آن‌ها را به استخوان‌های پایینی وصل می‌کند (pivot و z-index مثل قبل).
- `src/core/sampleScene.ts`: صحنهٔ نمونه حالا یک نمونهٔ Pixel Hero (`obj_pixel_hero`) هم دارد (پارامتر چهارم اختیاری `makeSampleScene`).
- `src/core/sampleScene.test.ts`: تست‌های زنجیره‌های IK، قرارگیری پیکسل‌هیرو در صحنه و asset/event صوتی.

### صدای نمونه (کامیت‌نشده)
- `makeSampleSoundDataUrl()` در `sampleScene.ts` — یک WAV کوتاه ۱۶ بیتی (sweep جهش) به صورت data URL، بدون asset خارجی. شناسه: `SAMPLE_SOUND_ASSET_ID = 'snd_jump'`.
- `sampleLoader.ts` این asset را به `assets` اضافه می‌کند و صحنه یک `SceneEvent` با `type: 'sound'` در ثانیهٔ ۴٫۰ دارد.

### Dope sheet + Timeline (کامیت‌شده در `0ae2a33`)
- `src/core/timeline.ts` + `timeline.test.ts` — هلپرهای خالص: `clampTime`, `snapTime`, `timeToX`, `xToTime`, `pixelsPerSecondToFit`, `moveKeyframe`, `posesEqual`, `buildKeyframeRows`.
- `src/ui/dopeSheetUI.ts` — دیالوگ Dope sheet: ردیف خلاصهٔ کی‌فریم‌ها + یک ردیف برای هر استخوان؛ درگ سلول‌ها با اسنپ (مرتب‌سازی در `pointerup`)، حذف با Delete، زوم ۸..۶۰۰ px/s با اسلایدر و دکمه‌های +/−/جای‌گذاری، رولر زمان و playhead زیر رولر.
- `index.html` (CSS + دکمهٔ `#openDopeSheet` در `#panelChar` + `<dialog id="dopeSheetDialog">`)، `src/main.ts` (wiring و `dopeSheetRef?.()` در پایان `refreshKeyframeDots`).
- **دستی در مرورگر بررسی نشده** (روی این ماشین مرورگر نیست).

### صحنهٔ نمونهٔ ۱۰ ثانیه‌ای (کامیت‌شده در `59227d6`)
- `makeSampleScene` صحنه‌ای ۱۰ ثانیه‌ای می‌سازد: قهرمان (Full Human) از x=300 تا x=1500 راه می‌رود، در ثانیهٔ ۴ می‌پرد و در ۵٫۲ فرود می‌آید؛ دوست (Robot) در سمت راست دست تکان می‌دهد؛ Pixel Hero هم در سمت راست idle است.
- `makeSampleTileMap()` — نقشهٔ ۳۲×۱۸ با tileSize=32: آب (tile 5) در پس‌زمینه با پارالاکس ۰٫۵، چمن/خاک (tile 1/2) در میدگراند، بوته/سنگ (tile 3) در فورگراند، و لایهٔ برخورد برای ردیف‌های ۱۰ تا ۱۳.
- دوربین: ۶ کی‌فریم تعقیب + زوم + shake هنگام جهش.
- Eventها: `sound` (۴٫۰s)، `flash` (شروع)، `shake` (۴٫۰s)، `particles` (۵٫۲s)، `flash` (۷٫۵s)، `fade` (۹٫۲s).

## قدم بعدی (به ترتیب)

۱. **رفع باگ‌های UX / Performance / Error handling** (روز ۴-۵ نقشهٔ راه):
   - بررسی `npm run lint` — یک خطای قدیمی در `gifExporter.ts` (`buckets` → `const`) و ۶۷ warning.
   - در صحنه، `drawSceneCharactersAtTime` هنوز فقط اسکلت خطی می‌کشد و اسپرایت‌های Pixel Hero را رندر نمی‌کند؛ ایده برای بهبود.
۲. **مستندات** (روز ۶-۷): مستندات API، نمونه‌های آماده، آموزش ویدیویی.
۳. بررسی دستی در مرورگر: `npm run dev` → بارگذاری نمونه، Dope sheet، undo/redo، ذخیره/بارگذاری، خروجی MP4 و بازکردن فایل.

## هشدارهای محیطی

- در این سندباکس هر دستور `exec` با خطای `bwrap: Can't mkdir parents ... Permission denied` شکست می‌خورد؛ همهٔ دستورات شل را با `sandbox_permissions: "require_escalated"` اجرا کن.
- `apply_patch` فقط یک فایل در هر patch و بدون حذف+بازسازی هم‌زمان همان فایل کار می‌کند؛ برای بازنویسی کامل فایل از `cat > path <<'TSEOF' ... TSEOF` با escalation استفاده کن.
- `npm install` حدود ۸ دقیقه طول می‌کشد (مرحلهٔ audit گیر می‌کند)؛ `@ffmpeg/ffmpeg` و `@ffmpeg/util` نصب و در `package.json` هستند.
- روی این ماشین نه مرورگر هست و نه ffmpeg CLI؛ بررسی مرورگر/خروجی MP4 را در گزارش صادقانه ذکر کن.
