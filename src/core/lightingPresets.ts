/** نورپردازی و اتمسفر خروجی بازی: سایه‌زنی مسطح (flat shading) و مه (fog). */
export interface LightingPreset {
  id: string;
  name: string;
  label: string;
  description: string;
  /** رنگ محیطی برای ضرب (multiply) روی صحنه (#RRGGBB) */
  ambient: string;
  /** رنگ مه (#RRGGBB) */
  fogColor: string;
  /** شدت مه بین ۰ (بدون مه) و ۱ */
  fogDensity: number;
  /** سایه‌زنی مسطح بدون گرادیان نرم */
  flatShading: boolean;
}

export const DEFAULT_LIGHTING_ID = 'none';

export const LIGHTING_PRESETS: LightingPreset[] = [
  {
    id: 'none',
    name: 'None',
    label: 'بدون نورپردازی',
    description: 'رنگ‌های اصلی صحنه بدون تغییر',
    ambient: '#ffffff',
    fogColor: '#ffffff',
    fogDensity: 0,
    flatShading: false,
  },
  {
    id: 'day',
    name: 'Day',
    label: 'روز روشن',
    description: 'نور خنثی با مه بسیار ملایم',
    ambient: '#ffffff',
    fogColor: '#dff3ff',
    fogDensity: 0.08,
    flatShading: false,
  },
  {
    id: 'sunset',
    name: 'Sunset',
    label: 'غروب',
    description: 'نور گرم نارنجی و مه افق',
    ambient: '#ffb37a',
    fogColor: '#ff8a5c',
    fogDensity: 0.24,
    flatShading: false,
  },
  {
    id: 'night',
    name: 'Night',
    label: 'شب',
    description: 'نور آبی تیره با سایه‌زنی مسطح',
    ambient: '#6d7ec2',
    fogColor: '#0b1030',
    fogDensity: 0.45,
    flatShading: true,
  },
  {
    id: 'fog',
    name: 'Fog',
    label: 'مه غلیظ',
    description: 'مه خاکستری روشن روی کل صحنه',
    ambient: '#eef2f5',
    fogColor: '#cfd8dc',
    fogDensity: 0.55,
    flatShading: false,
  },
  {
    id: 'mist',
    name: 'Mist',
    label: 'مه آبی',
    description: 'مه صبحگاهی آبی و ملایم',
    ambient: '#e3f4ff',
    fogColor: '#bfe3ff',
    fogDensity: 0.35,
    flatShading: false,
  },
  {
    id: 'cave',
    name: 'Cave',
    label: 'غار',
    description: 'تاریکی عمیق با مه سیاه و سایه‌زنی مسطح',
    ambient: '#5a6378',
    fogColor: '#05070c',
    fogDensity: 0.65,
    flatShading: true,
  },
  {
    id: 'neon',
    name: 'Neon',
    label: 'نئون بنفش',
    description: 'نور بنفش سایبری با مه تیره و سایه‌زنی مسطح',
    ambient: '#c9a6ff',
    fogColor: '#1a0033',
    fogDensity: 0.28,
    flatShading: true,
  },
];

export interface LightingConfig {
  id: string;
  name: string;
  ambient: string;
  fogRgb: [number, number, number];
  fogDensity: number;
  flatShading: boolean;
}

/** رنگ hex را به [r, g, b] تبدیل می‌کند؛ ورودی نامعتبر به سفید برمی‌گردد. */
export function hexToRgb(hex: string | undefined): [number, number, number] {
  if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) return [255, 255, 255];
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

export function getLightingPreset(id: string | undefined): LightingPreset {
  return LIGHTING_PRESETS.find((p) => p.id === id) ?? LIGHTING_PRESETS[0];
}

export function buildLightingConfig(id: string | undefined): LightingConfig {
  const preset = getLightingPreset(id);
  return {
    id: preset.id,
    name: preset.name,
    ambient: preset.ambient,
    fogRgb: hexToRgb(preset.fogColor),
    fogDensity: Math.max(0, Math.min(1, preset.fogDensity)),
    flatShading: preset.flatShading,
  };
}
