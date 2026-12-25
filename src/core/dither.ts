/** ماتریس Bayer 4x4 برای دایترینگ مرتب (PS1-style). مقادیر ۰ تا ۱۵. */
export const BAYER_4X4: readonly (readonly number[])[] = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

/** آستانهٔ دایترینگ در بازهٔ [0, 1) برای مختصات پیکسل. */
export function bayerThreshold(x: number, y: number): number {
  const row = ((y % 4) + 4) % 4;
  const col = ((x % 4) + 4) % 4;
  return (BAYER_4X4[row][col] + 0.5) / 16;
}

/** یک کانال رنگ را با دایترینگ مرتب به تعداد سطوح داده‌شده کوانتیزه می‌کند. */
export function ditherChannel(value: number, x: number, y: number, levels = 4): number {
  const safeLevels = Math.max(2, Math.floor(levels));
  const step = 255 / (safeLevels - 1);
  const normalized = Math.max(0, Math.min(255, value)) / step;
  const threshold = bayerThreshold(x, y);
  const quantized = Math.round(normalized + (threshold - 0.5) * 0.85) * step;
  return Math.max(0, Math.min(255, Math.round(quantized)));
}

/** روی ImageData (آرایهٔ RGBA) دایترینگ اعمال می‌کند؛ کانال آلفا دست‌نخورده می‌ماند. */
export function applyDitherToImageData(
  data: Uint8ClampedArray | number[],
  width: number,
  height: number,
  levels = 4
): void {
  // NOTE: این تابع در خروجی بازی با toString() تزریق می‌شود؛ باید خودکفا بماند
  // و فقط به BAYER_4X4 (که جداگانه تزریق می‌شود) ارجاع دهد.
  const safeLevels = Math.max(2, Math.floor(levels));
  const step = 255 / (safeLevels - 1);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const threshold = (BAYER_4X4[y & 3][x & 3] + 0.5) / 16;
      const offset = (threshold - 0.5) * 0.85;
      for (let c = 0; c < 3; c++) {
        const normalized = Math.max(0, Math.min(255, data[idx + c])) / step;
        const quantized = Math.round(normalized + offset) * step;
        data[idx + c] = Math.max(0, Math.min(255, Math.round(quantized)));
      }
    }
  }
}
