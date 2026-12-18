import { describe, expect, it } from 'vitest';
import {
  buildX264Arguments,
  formatBitrate,
  frameFormatFor,
  normalizeVideoSettings,
  qualityPresetFor,
} from './videoSettings';

describe('video export settings', () => {
  it('rounds dimensions to even numbers and clamps out-of-range values', () => {
    expect(normalizeVideoSettings({ fps: 0, width: 1281, height: 721, bitrate: 1 })).toEqual({
      fps: 1,
      width: 1280,
      height: 720,
      bitrate: 250_000,
    });
    expect(normalizeVideoSettings({ fps: 500, width: 5000, height: 10, bitrate: 1e12 })).toEqual({
      fps: 120,
      width: 4096,
      height: 64,
      bitrate: 80_000_000,
    });
  });

  it('maps a bitrate to the matching quality preset', () => {
    expect(qualityPresetFor(10_000_000)).toMatchObject({ label: 'بالا', crf: 20 });
    expect(qualityPresetFor(9_999_999).bitrate).toBe(5_000_000);
  });

  it('builds H.264 arguments that cap CRF quality with a VBV bitrate', () => {
    expect(buildX264Arguments({ fps: 60, crf: 16, bitrate: 20_000_000 })).toEqual([
      '-framerate', '60',
      '-i', 'frame_%05d.png',
      '-c:v', 'libx264',
      '-preset', 'veryfast',
      '-crf', '16',
      '-maxrate', '20000000',
      '-bufsize', '40000000',
      '-pix_fmt', 'yuv420p',
      '-movflags', '+faststart',
      '-y', 'output.mp4',
    ]);
    expect(formatBitrate(20_000_000)).toBe('20 Mbps');
  });

  it('keeps PNG at 720p and switches to high-quality JPEG above it', () => {
    expect(frameFormatFor(1280, 720)).toEqual({ extension: 'png', mime: 'image/png' });
    expect(frameFormatFor(1920, 1080)).toEqual({ extension: 'jpg', mime: 'image/jpeg', quality: 0.95 });
    expect(buildX264Arguments({ fps: 30, crf: 20, bitrate: 5e6, framePattern: 'frame_%05d.jpg' })[3])
      .toBe('frame_%05d.jpg');
  });
});
