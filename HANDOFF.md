# یادداشت برای ادامهٔ کار

اگر کاربر گفت «ادامه بده»، از **فاز ۱، هفتهٔ سوم (تست + بهبود)** در [نقشهٔ راه](roadmap.md) ادامه بده. از اول شروع نکن؛ فاز ۱ تقریباً کامل است. اول [راهنمای مخزن](AGENTS.md) و `git status` را ببین.

## وضعیت Git

- آخرین کامیت روی `main`/`origin/main`: `0ae2a33` — «Dope sheet panel with timeline zoom, snap and playhead».
- کامیت‌های قبلی: `94aac3d` (خروجی MP4 با ffmpeg.wasm)، `f012261` (ویرایشگر کاشی)، `1d035f2` (لایه‌های انیمیشن).
- **کار کامیت‌نشدهٔ روی دیسک:** `src/core/sampleScene.ts` و `roadmap.md` — صحنهٔ نمونهٔ ۱۰ ثانیه‌ای (جزئیات پایین). تست‌ها (۴۱ تست / ۱۰ فایل)، `tsc --noEmit`، eslint و `npm run build` پاس شده‌اند. تغییرات را فقط وقتی کاربر گفت «git کن» کامیت کن.

## چه چیزی تازه ساخته شد

### Dope sheet + Timeline (کامیت‌شده در `0ae2a33`)
- `src/core/timeline.ts` + `timeline.test.ts` — هلپرهای خالص: `clampTime`, `snapTime`, `timeToX`, `xToTime`, `pixelsPerSecondToFit`, `moveKeyframe`, `posesEqual`, `buildKeyframeRows`.
- `src/ui/dopeSheetUI.ts` — دیالوگ Dope sheet: ردیف خلاصهٔ کی‌فریم‌ها + یک ردیف برای هر استخوان؛ درگ سلول‌ها با اسنپ (مرتب‌سازی در `pointerup`)، حذف با Delete، زوم ۸..۶۰۰ px/s با اسلایدر و دکمه‌های +/−/جای‌گذاری، رولر زمان و playhead زیر رولر.
- `index.html` (CSS + دکمهٔ `#openDopeSheet` در `#panelChar` + `<dialog id="dopeSheetDialog">`)، `src/main.ts` (wiring و `dopeSheetRef?.()` در پایان `refreshKeyframeDots`).
- **دستی در مرورگر بررسی نشده** (روی این ماشین مرورگر نیست).

### صحنهٔ نمونهٔ ۱۰ ثانیه‌ای (کامیت‌نشده — `src/core/sampleScene.ts`)
- `makeSampleScene` حالا صحنه‌ای ۱۰ ثانیه‌ای می‌سازد: قهرمان (Full Human) از x=300 تا x=1500 راه می‌رود، در ثانیهٔ ۴ می‌پرد و در ۵٫۲ فرود می‌آید؛ دوست (Robot) در سمت راست دست تکان می‌دهد.
- `makeSampleTileMap()` — نقشهٔ ۳۲×۱۸ با tileSize=32: آب (tile 5) در پس‌زمینه با پارالاکس ۰٫۵، چمن/خاک (tile 1/2) در میدگراند، بوته/سنگ (tile 3) در فورگراند، و لایهٔ برخورد برای ردیف‌های ۱۰ تا ۱۳.
- دوربین: ۶ کی‌فریم تعقیب + زوم + shake هنگام جهش.
- Eventها: `flash` (شروع)، `shake` (۴٫۰s)، `particles` (۵٫۲s)، `flash` (۷٫۵s)، `fade` (۹٫۲s). **صدای نمونه هنوز اضافه نشده** (به asset صوتی نیاز دارد).
- `roadmap.md`: تیک‌های «انیمیشن ۱۰ ثانیه‌ای»، «نقشهٔ tile-based با پارالاکس»، «دوربین با حرکت»؛ «Eventها» فقط افکت‌ها انجام شده.

## قدم بعدی (به ترتیب)

۱. **کاراکتر پیکسلی با IK در صحنهٔ نمونه** — `makePixelHero()` الان `ikChains: []` دارد؛ برایش دو زنجیرهٔ پا/دست تعریف کن و در صحنهٔ نمونه یک نمونه از آن بگذار (اسپرایت‌ها با `attachPixelHeroSprites` اضافه می‌شوند).
۲. **صدای نمونه** — یک asset صوتی کوچک (data URL) به `assets` اضافه کن و یک `SceneEvent` با `type: 'sound'` و `assetId` در صحنه بگذار.
۳. **رفع باگ‌های UX / Performance / Error handling** (روز ۴-۵ نقشهٔ راه).
۴. **مستندات** (روز ۶-۷): مستندات API، نمونه‌های آماده، آموزش ویدیویی.
۵. بررسی دستی در مرورگر: `npm run dev` → بارگذاری نمونه، Dope sheet، undo/redo، ذخیره/بارگذاری، خروجی MP4 و بازکردن فایل.

## هشدارهای محیطی

- در این سندباکس هر دستور `exec` با خطای `bwrap: Can't mkdir parents ... Permission denied` شکست می‌خورد؛ همهٔ دستورات شل را با `sandbox_permissions: "require_escalated"` اجرا کن.
- `apply_patch` فقط یک فایل در هر patch و بدون حذف+بازسازی هم‌زمان همان فایل کار می‌کند؛ برای بازنویسی کامل فایل از `cat > path <<'TSEOF' ... TSEOF` با escalation استفاده کن.
- `npm install` حدود ۸ دقیقه طول می‌کشد (مرحلهٔ audit گیر می‌کند)؛ `@ffmpeg/ffmpeg` و `@ffmpeg/util` نصب و در `package.json` هستند.
- روی این ماشین نه مرورگر هست و نه ffmpeg CLI؛ بررسی مرورگر/خروجی MP4 را در گزارش صادقانه ذکر کن.
