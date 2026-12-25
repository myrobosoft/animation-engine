import { describe, expect, it } from 'vitest';
import { BAYER_4X4, applyDitherToImageData, bayerThreshold, ditherChannel } from './dither';
import { buildSampleProject } from './sampleLoader';
import { exportToGameHTML } from './gameExporter';

describe('ordered dithering', () => {
  it('uses a valid 4x4 Bayer matrix permutation', () => {
    expect(BAYER_4X4.length).toBe(4);
    const values = BAYER_4X4.flat().sort((a, b) => a - b);
    expect(values).toEqual(Array.from({ length: 16 }, (_, i) => i));
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const t = bayerThreshold(x, y);
        expect(t).toBeGreaterThan(0);
        expect(t).toBeLessThan(1);
      }
    }
    expect(bayerThreshold(4, 4)).toBe(bayerThreshold(0, 0));
    expect(bayerThreshold(-1, -1)).toBe(bayerThreshold(3, 3));
  });

  it('quantizes channels to a limited palette while keeping alpha intact', () => {
    const levels = 4;
    const step = 255 / (levels - 1);
    for (let v = 0; v <= 255; v += 17) {
      for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 4; x++) {
          const q = ditherChannel(v, x, y, levels);
          expect(q).toBeGreaterThanOrEqual(0);
          expect(q).toBeLessThanOrEqual(255);
          expect(Math.abs(q - Math.round(q / step) * step)).toBeLessThanOrEqual(1);
        }
      }
    }
    const data = new Uint8ClampedArray(4 * 4 * 4);
    for (let i = 0; i < data.length; i += 4) {
      data[i] = 100;
      data[i + 1] = 150;
      data[i + 2] = 200;
      data[i + 3] = 123;
    }
    applyDitherToImageData(data, 4, 4, 4);
    for (let i = 0; i < data.length; i += 4) {
      expect(data[i + 3]).toBe(123);
      expect(data[i]).not.toBe(100);
    }
  });

  it('is deterministic and differs between adjacent pixels for mid tones', () => {
    const outputs = new Set<number>();
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) outputs.add(ditherChannel(128, x, y, 4));
    expect(outputs.size).toBeGreaterThan(1);
    expect(ditherChannel(128, 1, 2, 4)).toBe(ditherChannel(128, 1, 2, 4));
  });

  it('embeds dithering support in exported game HTML', () => {
    const project = buildSampleProject();
    project.gamePostFx = 'ps1';
    const html = exportToGameHTML(project);
    expect(html).toContain('applyDitherToImageData');
    expect(html).toContain('BAYER_4X4');
    expect(applyDitherToImageData.toString()).not.toContain('ditherChannel');
    expect(applyDitherToImageData.toString()).not.toContain('bayerThreshold');
    expect(html).not.toContain('ditherChannel(');
    expect(html).toContain('dithering');
    expect(html).toContain('"id":"ps1"');
  });
});
