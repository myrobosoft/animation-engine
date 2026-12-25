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
}

export const DEFAULT_POST_FX_ID = 'none';

export const POST_FX_PRESETS: PostFxPreset[] = [
  { id: 'none', name: 'None', label: 'بدون افکت', description: 'رندر ساده بدون Post-processing', bloom: false, vignette: false, scanlines: false, grain: false },
  { id: 'bloom', name: 'Bloom', label: 'درخشش (Bloom)', description: 'هالهٔ نرم و درخشان دور اجسام روشن', bloom: true, vignette: false, scanlines: false, grain: false },
  { id: 'vignette', name: 'Vignette', label: 'وینیت', description: 'تاریک شدن گوشه‌های تصویر', bloom: false, vignette: true, scanlines: false, grain: false },
  { id: 'crt', name: 'CRT', label: 'نمایشگر قدیمی (CRT)', description: 'خطوط اسکن و گوشه‌های تیره', bloom: false, vignette: true, scanlines: true, grain: false },
  { id: 'grain', name: 'Film Grain', label: 'دانهٔ فیلم', description: 'نویز ریز وینتیج روی صحنه', bloom: false, vignette: false, scanlines: false, grain: true },
  { id: 'cinematic', name: 'Cinematic', label: 'سینمایی', description: 'بلوم + وینیت + دانهٔ ظریف فیلم', bloom: true, vignette: true, scanlines: false, grain: true },
  { id: 'retro', name: 'Retro', label: 'رترو', description: 'بلوم + خطوط اسکن + وینیت', bloom: true, vignette: true, scanlines: true, grain: true },
];

export interface PostFxConfig {
  id: string;
  name: string;
  bloom: boolean;
  vignette: boolean;
  scanlines: boolean;
  grain: boolean;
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
  };
}
