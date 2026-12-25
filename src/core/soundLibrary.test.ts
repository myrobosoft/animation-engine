import { describe, expect, it } from 'vitest';
import {
  SOUND_PRESETS,
  buildPresetSound,
  getSoundPresetDataUrl,
  synthesizeWav,
  wavToDataUrl,
} from './soundLibrary';

describe('synthesized sound library', () => {
  it('produces a valid 16-bit mono PCM WAV', () => {
    const wav = synthesizeWav([{ wave: 'sine', from: 440, to: 440, start: 0, duration: 0.1, volume: 0.5 }], 1000);
    const view = new DataView(wav.buffer);
    const text = (start: number, len: number) => new TextDecoder().decode(wav.slice(start, start + len));
    expect(text(0, 4)).toBe('RIFF');
    expect(text(8, 4)).toBe('WAVE');
    expect(text(12, 4)).toBe('fmt ');
    expect(text(36, 4)).toBe('data');
    expect(view.getUint16(20, true)).toBe(1); // PCM
    expect(view.getUint16(22, true)).toBe(1); // mono
    expect(view.getUint32(24, true)).toBe(1000);
    expect(view.getUint16(34, true)).toBe(16);
    const dataBytes = view.getUint32(40, true);
    expect(dataBytes).toBe(100 * 2);
    expect(wav.length).toBe(44 + dataBytes);
    expect(view.getUint32(4, true)).toBe(36 + dataBytes);

    // نمونه‌ها نباید صفر باشند
    let peak = 0;
    for (let i = 0; i < 100; i++) peak = Math.max(peak, Math.abs(view.getInt16(44 + i * 2, true)));
    expect(peak).toBeGreaterThan(1000);
  });

  it('is deterministic and supports every waveform and offset tones', () => {
    const tones = [
      { wave: 'square' as const, from: 300, to: 600, start: 0, duration: 0.05 },
      { wave: 'noise' as const, from: 0, to: 0, start: 0.05, duration: 0.05 },
      { wave: 'sawtooth' as const, from: 200, to: 100, start: 0, duration: 0.04 },
      { wave: 'triangle' as const, from: 500, to: 500, start: 0, duration: 0.04 },
    ];
    const a = synthesizeWav(tones, 2000);
    const b = synthesizeWav(tones, 2000);
    expect(Array.from(a)).toEqual(Array.from(b));
    const view = new DataView(a.buffer);
    expect(view.getUint32(40, true)).toBe(Math.ceil(0.1 * 2000) * 2);
    expect(() => synthesizeWav([])).toThrow();
  });

  it('exposes 10+ distinct presets and base64 wav data urls', () => {
    expect(SOUND_PRESETS.length).toBeGreaterThanOrEqual(10);
    const ids = new Set(SOUND_PRESETS.map((p) => p.id));
    expect(ids.size).toBe(SOUND_PRESETS.length);
    const names = new Set(SOUND_PRESETS.map((p) => p.name.toLowerCase()));
    // نام‌های لازم برای نگاشت Eventهای صوتی بازی
    for (const alias of ['jump', 'coin', 'hurt', 'stomp', 'win', 'game over']) {
      expect(names.has(alias)).toBe(true);
    }

    const jump = buildPresetSound('jump');
    expect(jump.name).toBe('Jump');
    expect(jump.dataUrl.startsWith('data:audio/wav;base64,')).toBe(true);
    expect(jump.dataUrl.length).toBeGreaterThan(1000);
    // base64 باید قابل decode باشد
    const decoded = atob(jump.dataUrl.split(',')[1]);
    expect(decoded.slice(0, 4)).toBe('RIFF');
    expect(jump.dataUrl).toBe(getSoundPresetDataUrl('jump'));
    expect(() => getSoundPresetDataUrl('nope')).toThrow();
  });

  it('encodes bytes as a standard base64 data url', () => {
    const bytes = new Uint8Array([0, 1, 2, 250, 251, 252, 253, 254, 255]);
    expect(wavToDataUrl(bytes)).toBe('data:audio/wav;base64,' + btoa(String.fromCharCode(...bytes)));
  });
});
