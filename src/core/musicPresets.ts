/** سبک‌های موسیقی پس‌زمینهٔ بازی — در خروجی HTML با WebAudio پخش می‌شوند. */
export interface MusicStyle {
  id: string;
  name: string;
  label: string;
  description: string;
  wave: 'sine' | 'square' | 'triangle' | 'sawtooth';
  /** فاصلهٔ زمانی هر نت (میلی‌ثانیه) */
  stepMs: number;
  volume: number;
  notes: number[];
}

export const DEFAULT_MUSIC_STYLE_ID = 'chiptune';

export const MUSIC_STYLES: MusicStyle[] = [
  {
    id: 'chiptune',
    name: 'Chiptune',
    label: 'چیپ‌تان',
    description: 'ملودی کلاسیک بازی‌های ۸ بیتی',
    wave: 'triangle',
    stepMs: 180,
    volume: 0.018,
    notes: [330, 392, 440, 392, 523, 440, 392, 294],
  },
  {
    id: 'adventure',
    name: 'Adventure',
    label: 'ماجراجویی',
    description: 'ملودی شاد و پرانرژی برای مرحله‌ها',
    wave: 'triangle',
    stepMs: 170,
    volume: 0.016,
    notes: [392, 440, 493.88, 523.25, 587.33, 523.25, 493.88, 440],
  },
  {
    id: 'calm',
    name: 'Calm',
    label: 'آرام',
    description: 'آرپژ ملایم برای مراحل آرام',
    wave: 'sine',
    stepMs: 300,
    volume: 0.02,
    notes: [261.63, 329.63, 392, 329.63, 293.66, 349.23, 440, 349.23],
  },
  {
    id: 'epic',
    name: 'Epic',
    label: 'حماسی',
    description: 'ملودی مینور و جدی برای باس‌فایت‌ها',
    wave: 'square',
    stepMs: 240,
    volume: 0.014,
    notes: [220, 261.63, 329.63, 440, 329.63, 261.63, 220, 164.81],
  },
  {
    id: 'tropical',
    name: 'Tropical',
    label: 'استوایی',
    description: 'ریتم جزیره‌ای و سبک برای مراحل ساحلی',
    wave: 'sine',
    stepMs: 220,
    volume: 0.018,
    notes: [293.66, 329.63, 440, 392, 293.66, 349.23, 523.25, 440],
  },
  {
    id: 'boss',
    name: 'Boss',
    label: 'باس',
    description: 'ریتم تند و تیره با موج دندانه‌ای',
    wave: 'sawtooth',
    stepMs: 140,
    volume: 0.012,
    notes: [110, 130.81, 146.83, 110, 155.56, 146.83, 130.81, 98],
  },
  {
    id: 'space',
    name: 'Space',
    label: 'فضایی',
    description: 'نت‌های شناور و مرموز',
    wave: 'sine',
    stepMs: 320,
    volume: 0.016,
    notes: [440, 554.37, 659.25, 880, 659.25, 554.37, 493.88, 440],
  },
];

export function getMusicStyle(id: string | undefined): MusicStyle {
  return MUSIC_STYLES.find((s) => s.id === id) ?? MUSIC_STYLES[0];
}

/** ترک موسیقی قابل تزریق در GAME_DATA را می‌سازد. */
export function buildMusicTrack(id: string | undefined): {
  id: string;
  name: string;
  wave: string;
  stepMs: number;
  volume: number;
  notes: number[];
} {
  const style = getMusicStyle(id);
  return {
    id: style.id,
    name: style.name,
    wave: style.wave,
    stepMs: style.stepMs,
    volume: style.volume,
    notes: [...style.notes],
  };
}
