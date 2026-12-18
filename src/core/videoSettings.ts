import type { ExportSettings } from './types';

export interface QualityPreset {
  bitrate: number;
  crf: number;
  label: string;
}

export const QUALITY_PRESETS: QualityPreset[] = [
  { bitrate: 2_000_000, crf: 28, label: 'پایین' },
  { bitrate: 5_000_000, crf: 23, label: 'متوسط' },
  { bitrate: 10_000_000, crf: 20, label: 'بالا' },
  { bitrate: 20_000_000, crf: 16, label: 'بسیار بالا' },
];

export function qualityPresetFor(bitrate: number): QualityPreset {
  return QUALITY_PRESETS.find((preset) => preset.bitrate === bitrate) ?? QUALITY_PRESETS[1];
}

export interface NormalizedVideoSettings {
  fps: number;
  width: number;
  height: number;
  bitrate: number;
}

function clampInteger(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function normalizeVideoSettings(
  settings: Pick<ExportSettings, 'fps' | 'width' | 'height' | 'bitrate'>
): NormalizedVideoSettings {
  return {
    fps: clampInteger(settings.fps, 1, 120, 30),
    width: clampInteger(settings.width, 64, 4096, 1280) & ~1,
    height: clampInteger(settings.height, 64, 4096, 720) & ~1,
    bitrate: clampInteger(settings.bitrate, 250_000, 80_000_000, 5_000_000),
  };
}

export interface X264ArgumentOptions {
  fps: number;
  crf: number;
  bitrate: number;
  framePattern?: string;
  output?: string;
}

export function buildX264Arguments({
  fps,
  crf,
  bitrate,
  framePattern = 'frame_%05d.png',
  output = 'output.mp4',
}: X264ArgumentOptions): string[] {
  return [
    '-framerate', String(fps),
    '-i', framePattern,
    '-c:v', 'libx264',
    '-preset', 'veryfast',
    '-crf', String(crf),
    '-maxrate', String(bitrate),
    '-bufsize', String(bitrate * 2),
    '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    '-y', output,
  ];
}

export function formatBitrate(bitrate: number): string {
  return `${Math.round(bitrate / 1_000_000)} Mbps`;
}

export interface FrameFormat {
  extension: 'png' | 'jpg';
  mime: 'image/png' | 'image/jpeg';
  quality?: number;
}

/**
 * PNG بدون افت کیفیت است اما در 1080p به بالا حافظهٔ ffmpeg.wasm را پر می‌کند،
 * پس برای رزولوشن‌های بزرگ‌تر JPEG با کیفیت 95٪ استفاده می‌شود.
 */
export function frameFormatFor(width: number, height: number): FrameFormat {
  return width * height <= 1280 * 720
    ? { extension: 'png', mime: 'image/png' }
    : { extension: 'jpg', mime: 'image/jpeg', quality: 0.95 };
}
