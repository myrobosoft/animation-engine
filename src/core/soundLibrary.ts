/** کتابخانهٔ افکت‌های صوتی آماده که به‌صورت WAV در حافظه ساخته می‌شوند (بدون فایل خارجی). */

export type Waveform = 'sine' | 'square' | 'triangle' | 'sawtooth' | 'noise';

export interface ToneSpec {
  wave: Waveform;
  /** فرکانس شروع (Hz) */
  from: number;
  /** فرکانس پایان (Hz) */
  to: number;
  /** زمان شروع نسبت به ابتدای صدا (ثانیه) */
  start: number;
  duration: number;
  volume?: number;
}

const B64_STD = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function bytesToBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    out += B64_STD[a >> 2];
    out += B64_STD[((a & 3) << 4) | (b >> 4)];
    out += i + 1 < bytes.length ? B64_STD[((b & 15) << 2) | (c >> 6)] : '=';
    out += i + 2 < bytes.length ? B64_STD[c & 63] : '=';
  }
  return out;
}

function sampleWave(wave: Waveform, phase: number, index: number): number {
  switch (wave) {
    case 'sine':
      return Math.sin(phase);
    case 'square':
      return Math.sin(phase) >= 0 ? 1 : -1;
    case 'triangle':
      return (2 / Math.PI) * Math.asin(Math.sin(phase));
    case 'sawtooth': {
      const frac = phase / (Math.PI * 2);
      return 2 * (frac - Math.floor(frac + 0.5));
    }
    case 'noise': {
      // نویز قطعی (قابل تست) بر اساس LCG
      const x = Math.sin(index * 12.9898 + 78.233) * 43758.5453;
      return (x - Math.floor(x)) * 2 - 1;
    }
  }
}

/** چند تُن را با پوش envelope ترکیب و به WAV 16-bit mono تبدیل می‌کند. */
export function synthesizeWav(tones: ToneSpec[], sampleRate = 22050): Uint8Array {
  if (tones.length === 0) throw new Error('حداقل یک تن صوتی لازم است');
  const totalSeconds = Math.max(...tones.map((t) => t.start + t.duration));
  const sampleCount = Math.max(1, Math.ceil(totalSeconds * sampleRate));
  const mix = new Float32Array(sampleCount);

  for (const tone of tones) {
    const startIdx = Math.round(tone.start * sampleRate);
    const count = Math.max(1, Math.round(tone.duration * sampleRate));
    const volume = tone.volume ?? 0.5;
    let phase = 0;
    for (let i = 0; i < count; i++) {
      const target = startIdx + i;
      if (target >= sampleCount) break;
      const t = i / sampleRate;
      const progress = i / Math.max(1, count - 1);
      const freq = tone.from + (tone.to - tone.from) * progress;
      phase += (Math.PI * 2 * freq) / sampleRate;
      const attack = Math.min(1, i / Math.max(1, sampleRate * 0.005));
      const release = Math.max(0, 1 - progress * progress);
      mix[target] += sampleWave(tone.wave, phase, i) * volume * attack * release;
    }
  }

  const dataBytes = sampleCount * 2;
  const out = new Uint8Array(44 + dataBytes);
  const view = new DataView(out.buffer);
  const writeStr = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) out[offset + i] = text.charCodeAt(i);
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataBytes, true);

  for (let i = 0; i < sampleCount; i++) {
    const clamped = Math.max(-1, Math.min(1, mix[i]));
    view.setInt16(44 + i * 2, Math.round(clamped * 32767), true);
  }
  return out;
}

export function wavToDataUrl(bytes: Uint8Array): string {
  return `data:audio/wav;base64,${bytesToBase64(bytes)}`;
}

export interface SoundPreset {
  id: string;
  /** نام قابل نمایش (همچنین برای نگاشت Eventهای صوتی در بازی استفاده می‌شود) */
  name: string;
  tones: ToneSpec[];
}

export const SOUND_PRESETS: SoundPreset[] = [
  {
    id: 'jump',
    name: 'Jump',
    tones: [{ wave: 'square', from: 420, to: 880, start: 0, duration: 0.14, volume: 0.45 }],
  },
  {
    id: 'coin',
    name: 'Coin',
    tones: [
      { wave: 'sine', from: 990, to: 990, start: 0, duration: 0.06, volume: 0.45 },
      { wave: 'sine', from: 1480, to: 1480, start: 0.06, duration: 0.09, volume: 0.45 },
    ],
  },
  {
    id: 'hurt',
    name: 'Hurt',
    tones: [{ wave: 'sawtooth', from: 220, to: 80, start: 0, duration: 0.22, volume: 0.45 }],
  },
  {
    id: 'stomp',
    name: 'Stomp',
    tones: [
      { wave: 'triangle', from: 520, to: 240, start: 0, duration: 0.11, volume: 0.5 },
      { wave: 'noise', from: 0, to: 0, start: 0, duration: 0.06, volume: 0.2 },
    ],
  },
  {
    id: 'win',
    name: 'Win',
    tones: [
      { wave: 'square', from: 523, to: 523, start: 0, duration: 0.12, volume: 0.4 },
      { wave: 'square', from: 659, to: 659, start: 0.12, duration: 0.12, volume: 0.4 },
      { wave: 'square', from: 784, to: 784, start: 0.24, duration: 0.18, volume: 0.42 },
      { wave: 'sine', from: 1046, to: 1046, start: 0.3, duration: 0.22, volume: 0.35 },
    ],
  },
  {
    id: 'over',
    name: 'Game Over',
    tones: [
      { wave: 'sawtooth', from: 440, to: 440, start: 0, duration: 0.18, volume: 0.4 },
      { wave: 'sawtooth', from: 330, to: 330, start: 0.18, duration: 0.18, volume: 0.4 },
      { wave: 'sawtooth', from: 220, to: 110, start: 0.36, duration: 0.4, volume: 0.42 },
    ],
  },
  {
    id: 'powerup',
    name: 'Powerup',
    tones: [
      { wave: 'square', from: 523, to: 523, start: 0, duration: 0.08, volume: 0.38 },
      { wave: 'square', from: 659, to: 659, start: 0.08, duration: 0.08, volume: 0.38 },
      { wave: 'square', from: 784, to: 784, start: 0.16, duration: 0.08, volume: 0.38 },
      { wave: 'square', from: 1046, to: 1046, start: 0.24, duration: 0.14, volume: 0.4 },
    ],
  },
  {
    id: 'laser',
    name: 'Laser',
    tones: [
      { wave: 'square', from: 1200, to: 180, start: 0, duration: 0.16, volume: 0.35 },
      { wave: 'sine', from: 1800, to: 400, start: 0, duration: 0.12, volume: 0.2 },
    ],
  },
  {
    id: 'explosion',
    name: 'Explosion',
    tones: [
      { wave: 'noise', from: 0, to: 0, start: 0, duration: 0.4, volume: 0.6 },
      { wave: 'sawtooth', from: 120, to: 30, start: 0, duration: 0.35, volume: 0.35 },
    ],
  },
  {
    id: 'select',
    name: 'Select Blip',
    tones: [{ wave: 'sine', from: 740, to: 880, start: 0, duration: 0.06, volume: 0.35 }],
  },
  {
    id: 'spring',
    name: 'Spring',
    tones: [
      { wave: 'triangle', from: 200, to: 700, start: 0, duration: 0.18, volume: 0.45 },
      { wave: 'sine', from: 400, to: 1100, start: 0.02, duration: 0.16, volume: 0.25 },
    ],
  },
];

const cache = new Map<string, string>();

export function getSoundPresetDataUrl(id: string): string {
  const preset = SOUND_PRESETS.find((p) => p.id === id);
  if (!preset) throw new Error(`صدای آمادهٔ «${id}» پیدا نشد`);
  let dataUrl = cache.get(id);
  if (!dataUrl) {
    dataUrl = wavToDataUrl(synthesizeWav(preset.tones));
    cache.set(id, dataUrl);
  }
  return dataUrl;
}

export function buildPresetSound(id: string): { id: string; name: string; dataUrl: string } {
  const preset = SOUND_PRESETS.find((p) => p.id === id);
  if (!preset) throw new Error(`صدای آمادهٔ «${id}» پیدا نشد`);
  return { id: preset.id, name: preset.name, dataUrl: getSoundPresetDataUrl(id) };
}
