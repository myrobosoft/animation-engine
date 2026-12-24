# راهنمای مشارکت (Contributing)

از اینکه می‌خواهید در پروژهٔ **Animation Engine** مشارکت کنید خوشحالیم!

## راه‌اندازی محیط توسعه

```bash
npm install
npm run dev      # اجرای محلی روی http://localhost:5173/animation-engine/
npm test         # تست‌های Vitest
npm run build    # بررسی تایپ‌ها + build تولیدی
npm run lint     # ESLint
npm run format   # Prettier
```

## ساختار پروژه

- `src/core/` — منطق خالص موتور و ابزارها (بدون وابستگی به DOM)
- `src/render/` — رندررهای PixiJS
- `src/ui/` — پنل‌ها و ویرایشگرهای DOM
- `src/main.ts` — نقطهٔ ورود و اتصال اجزا
- `docs/` — مستندات (API، آموزش، نمونه‌ها، راهنمای بازی)
- `updates/stageNNN.py` — پچ‌های مرحله‌ای (اختیاری)

## قوانین کدنویسی

- TypeScript با `strict`، ESM، ۲ فاصله، کوتیشن تکی و سمی‌کالن.
- نام فایل‌ها `camelCase.ts`، کلاس‌ها `PascalCase`، توابع `camelCase`.
- برای importهای صرفاً نوعی از `import type` استفاده کنید.
- در `src/core/` دسترسی مستقیم به DOM نداشته باشید.
- تست‌ها کنار کد با پسوند `*.test.ts` قرار می‌گیرند و در محیط `node` اجرا می‌شوند.

## ارسال تغییرات

1. یک برنچ جدید بسازید (`feat/...` یا `fix/...`).
2. تغییرات را متمرکز نگه دارید و پیام کامیت را با پیشوند Conventional Commit بنویسید: `feat:`, `fix:`, `chore:`, `docs:`.
3. قبل از ارسال، `npm test` و `npm run build` را اجرا کنید.
4. برای تغییرات UI، اسکرین‌شات یا توضیح رفتار را در Pull Request بیاورید.

## گزارش باگ و پیشنهاد

در GitHub Issues با توضیح مراحل بازتولید، نتیجهٔ مورد انتظار و نتیجهٔ واقعی (در صورت امکان همراه اسکرین‌شات) گزارش دهید.
