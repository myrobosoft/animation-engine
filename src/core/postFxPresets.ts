/** افکت‌های Post-processing برای خروجی بازی (روی بوم 2D با Canvas اعمال می‌شوند). */
export interface PostFxPreset {
  id: string;
  name: string;
  label: string;
  description: string;
  bloom: boolean;
  vignette: boolean;
  scanlines: boolean;
  grain: boolean;
  /** دایترینگ مرتب PS1-style (Bayer 4x4) */
  dithering: boolean;
}

export const DEFAULT_POST_FX_ID = 'none';

export const POST_FX_PRESETS: PostFxPreset[] = [
  { id: 'none', name: 'None', label: 'بدون افکت', description: 'رندر ساده بدون Post-processing', bloom: false, vignette: false, scanlines: false, grain: false, dithering: false },
  { id: 'bloom', name: 'Bloom', label: 'درخشش (Bloom)', description: 'هالهٔ نرم و درخشان دور اجسام روشن', bloom: true, vignette: false, scanlines: false, grain: false, dithering: false },
  { id: 'vignette', name: 'Vignette', label: 'وینیت', description: 'تاریک شدن گوشه‌های تصویر', bloom: false, vignette: true, scanlines: false, grain: false, dithering: false },
  { id: 'crt', name: 'CRT', label: 'نمایشگر قدیمی (CRT)', description: 'خطوط اسکن و گوشه‌های تیره', bloom: false, vignette: true, scanlines: true, grain: false, dithering: false },
  { id: 'grain', name: 'Film Grain', label: 'دانهٔ فیلم', description: 'نویز ریز وینتیج روی صحنه', bloom: false, vignette: false, scanlines: false, grain: true, dithering: false },
  { id: 'cinematic', name: 'Cinematic', label: 'سینمایی', description: 'بلوم + وینیت + دانهٔ ظریف فیلم', bloom: true, vignette: true, scanlines: false, grain: true, dithering: false },
  { id: 'retro', name: 'Retro', label: 'رترو', description: 'بلوم + خطوط اسکن + وینیت', bloom: true, vignette: true, scanlines: true, grain: true, dithering: false },
  { id: 'ps1', name: 'PS1', label: 'پلی‌استیشن ۱ (Dithering)', description: 'دایترینگ مرتب با ماتریس Bayer و رنگ‌های محدود', bloom: false, vignette: true, scanlines: false, grain: false, dithering: true },
  { id: 'ps1_crt', name: 'PS1 CRT', label: 'پلی‌استیشن ۱ + CRT', description: 'دایترینگ PS1 + خطوط اسکن + وینیت', bloom: false, vignette: true, scanlines: true, grain: false, dithering: true },
];

export interface PostFxConfig {
  id: string;
  name: string;
  bloom: boolean;
  vignette: boolean;
  scanlines: boolean;
  grain: boolean;
  dithering: boolean;
}

export function getPostFxPreset(id: string | undefined): PostFxPreset {
  return POST_FX_PRESETS.find((p) => p.id === id) ?? POST_FX_PRESETS[0];
}

export function buildPostFxConfig(id: string | undefined): PostFxConfig {
  const preset = getPostFxPreset(id);
  return {
    id: preset.id,
    name: preset.name,
    bloom: preset.bloom,
    vignette: preset.vignette,
    scanlines: preset.scanlines,
    grain: preset.grain,
    dithering: preset.dithering,
  };
}
