# یادداشت برای ادامهٔ کار

اگر کاربر گفت «ادامه بده»، از **فاز ۱، هفتهٔ سوم (تست + بهبود)** در [نقشهٔ راه](roadmap.md) ادامه بده. فاز ۱ تقریباً کامل است: زیرساخت، IK، لایه‌های انیمیشن، ویرایشگر کاشی، پارالاکس، خروجی MP4 و Dope sheet پیاده‌سازی شده‌اند. اول [راهنمای مخزن](AGENTS.md) و وضعیت Git را بررسی کن.

آخرین کامیت روی `main`/`origin/main`: `94aac3d` (خروجی MP4 با ffmpeg.wasm). دو کامیت پیش از آن: `f012261` (ویرایشگر کاشی) و `1d035f2` (لایه‌های انیمیشن).

## کارهای کامیت‌نشدهٔ روی دیسک: Dope sheet + Timeline

- `src/core/timeline.ts` + `timeline.test.ts` — هلپرهای خالص: `clampTime`, `snapTime`, `timeToX`, `xToTime`, `pixelsPerSecondToFit`, `moveKeyframe`, `posesEqual`, `buildKeyframeRows` (۴ تست).
- `src/ui/dopeSheetUI.ts` — پنل `setupDopeSheetUI(options)` که `{ refresh }` برمی‌گرداند. جدول کی‌فریم کلیپ (ردیف خلاصه) + یک ردیف برای هر استخوان؛ جابه‌جایی سلول‌ها با درگ (اسنپ‌دار، مرتب‌سازی در `pointerup`)، حذف با Delete، زوم (اسلایدر ۸..۶۰۰ + دکمه‌های +/−/جای‌گذاری)، نوار زمان، و پخش‌سر (playhead) که زیر رولر شروع می‌شود.
- `index.html` — بلوک CSS داپ‌شیت + دکمهٔ `#openDopeSheet` در `#panelChar` + `<dialog id="dopeSheetDialog">` قبل از `#tileMapDialog`.
- `src/main.ts` — `refreshKeyframeDots()` در پایان `dopeSheetRef?.()` را صدا می‌زند؛ wiring بعد از `refreshAnimationLayers` با `onAddKeyframe → btnAddKey.click()` و `onDeleteKeyframe → btnDeleteKey.click()`.
- `roadmap.md` — تیک‌های «Dope sheet» و «Timeline بهتر».

وضعیت بررسی: **۴۱ تست در ۱۰ فایل، `npm run build` و eslint و `git diff --check` پاس شدند.** رابط Dope sheet در مرورگر دستی بررسی **نشده** (روی این ماشین نه مرورگر است و نه ffmpeg CLI)؛ اولین قدم مدل بعدی باید `npm run dev` و باز کردن پنل Dope sheet باشد.

## قدم بعدی نقشهٔ راه: هفتهٔ سوم

۱. **انیمیشن نمونهٔ ۱۰ ثانیه‌ای** با کاراکتر پیکسلی + IK، نقشهٔ tile-based با پارالاکس، حرکت دوربین و ایونت‌ها.
۲. رفع باگ‌های UX/کارایی/error handling.
۳. مستندات: آموزش ویدیویی، مستندات API، نمونه‌های آماده.
نکته: در فهرست «خروجی فاز ۱» ردیف «یک انیمیشن ۱۰ ثانیه‌ای قابل قبول» از قبل تیک خورده ولی تسک هفتهٔ ۳ نه؛ هنگام ساخت نمونه هم‌راستا کن.

## هشدارهای محیطی

- در این سندباکس هر دستور `exec` با خطای `bwrap: Can't mkdir parents ... Permission denied` شکست می‌خورد؛ همهٔ دستورات شل را با `sandbox_permissions: "require_escalated"` اجرا کن.
- `npm install` قبلاً حدود ۸ دقیقه طول کشید (مرحلهٔ audit گیر می‌کند)؛ `@ffmpeg/ffmpeg` و `@ffmpeg/util` نصب و در `package.json` هستند.
- تغییرات را فقط وقتی کاربر گفت «git کن» کامیت/پوش کن.
