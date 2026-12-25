import { describe, expect, it } from 'vitest';
import { FFMPEG_CORE_BASE_URL } from './ffmpegEncoder';

describe('ffmpeg encoder', () => {
  it('loads the ESM core so Vite module workers can import it', () => {
    expect(FFMPEG_CORE_BASE_URL).toMatch(/^https:\/\/.+\/dist\/esm$/);
    expect(FFMPEG_CORE_BASE_URL).toContain('@ffmpeg/core@0.12.6');
  });
});
