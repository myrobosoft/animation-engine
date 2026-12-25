import type { ParticleStyle } from './events';

/** افکت‌های ذره‌ای آماده — هم در ادیتور و هم در خروجی بازی قابل استفاده‌اند. */
export interface ParticlePreset {
  id: string;
  name: string;
  label: string;
  description: string;
  style: ParticleStyle;
  duration: number;
  intensity: number;
  color: number;
}

export const PARTICLE_PRESETS: ParticlePreset[] = [
  { id: 'explosion', name: 'Explosion', label: 'انفجار', description: 'ترکش‌های نارنجی به همهٔ جهات', style: 'burst', duration: 1.0, intensity: 1.0, color: 0xff8c2a },
  { id: 'smoke', name: 'Smoke', label: 'دود', description: 'توده‌های دود خاکستری که بالا می‌روند', style: 'rise', duration: 1.6, intensity: 0.7, color: 0x9aa0a6 },
  { id: 'sparkle', name: 'Sparkle', label: 'درخشش', description: 'جرقه‌های طلایی درخشان', style: 'sparkle', duration: 1.2, intensity: 0.8, color: 0xffe066 },
  { id: 'dust', name: 'Dust', label: 'گرد و خاک', description: 'ذرات خاکی هنگام فرود یا دویدن', style: 'burst', duration: 0.7, intensity: 0.5, color: 0xc9b28a },
  { id: 'fire', name: 'Fire', label: 'آتش', description: 'شعله‌های قرمز و نارنجی رو به بالا', style: 'rise', duration: 1.0, intensity: 0.9, color: 0xff5722 },
  { id: 'confetti', name: 'Confetti', label: 'کاغذرنگی', description: 'کاغذرنگی‌های جشن که می‌ریزند', style: 'fall', duration: 2.0, intensity: 1.0, color: 0xff4fa3 },
  { id: 'heal', name: 'Heal', label: 'درمان', description: 'ذرات سبز و صعودی درمان', style: 'rise', duration: 1.2, intensity: 0.8, color: 0x5ce68a },
  { id: 'magic', name: 'Magic', label: 'جادو', description: 'جرقه‌های بنفش جادویی', style: 'sparkle', duration: 1.5, intensity: 0.9, color: 0xb388ff },
  { id: 'splash', name: 'Splash', label: 'پاشش آب', description: 'قطرات آبی پاشیده‌شونده', style: 'burst', duration: 0.9, intensity: 0.8, color: 0x4fc3f7 },
  { id: 'leaves', name: 'Leaves', label: 'برگ‌ها', description: 'برگ‌های پاییزی در حال ریزش', style: 'fall', duration: 2.2, intensity: 0.8, color: 0xd98a2b },
];

export function getParticlePreset(id: string): ParticlePreset | undefined {
  return PARTICLE_PRESETS.find((p) => p.id === id);
}

export function buildParticlePreset(id: string): ParticlePreset {
  const preset = getParticlePreset(id);
  if (!preset) throw new Error(`افکت ذره‌ای «${id}» پیدا نشد`);
  return preset;
}
