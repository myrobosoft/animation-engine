import { describe, expect, it } from 'vitest';
import { encodeGif, type GifFrame } from './gifExporter';

function readU16(bytes: Uint8Array, offset: number): number {
  return bytes[offset] | (bytes[offset + 1] << 8);
}

function lzwDecode(data: Uint8Array, minCodeSize: number): number[] {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;
  let dict: number[][] = [];
  const reset = () => {
    dict = [];
    for (let i = 0; i < clearCode; i++) dict[i] = [i];
    codeSize = minCodeSize + 1;
    nextCode = eoiCode + 1;
  };
  reset();

  let bitPos = 0;
  const readCode = () => {
    let code = 0;
    for (let i = 0; i < codeSize; i++) {
      const byte = data[bitPos >> 3] ?? 0;
      code |= ((byte >> (bitPos & 7)) & 1) << i;
      bitPos++;
    }
    return code;
  };

  const out: number[] = [];
  let prev: number[] | null = null;
  while (bitPos < data.length * 8) {
    const code = readCode();
    if (code === clearCode) {
      reset();
      prev = null;
      continue;
    }
    if (code === eoiCode) break;
    let entry: number[];
    if (dict[code]) entry = dict[code];
    else if (prev && code === nextCode) entry = [...prev, prev[0]];
    else throw new Error(`bad LZW code ${code}`);

    out.push(...entry);
    if (prev && nextCode < 4096) {
      dict[nextCode++] = [...prev, entry[0]];
      if (nextCode === 1 << codeSize && codeSize < 12) codeSize++;
    }
    prev = entry;
  }
  return out;
}

interface ParsedGif {
  width: number;
  height: number;
  gctSize: number;
  frames: number[][];
  hasTrailer: boolean;
}

function parseGif(bytes: Uint8Array): ParsedGif {
  expect(String.fromCharCode(...bytes.slice(0, 6))).toBe('GIF89a');
  const width = readU16(bytes, 6);
  const height = readU16(bytes, 8);
  const packed = bytes[10];
  const gctSize = 1 << ((packed & 0x07) + 1);
  let pos = 13 + gctSize * 3;
  const frames: number[][] = [];
  let hasTrailer = false;

  while (pos < bytes.length) {
    const introducer = bytes[pos++];
    if (introducer === 0x3b) {
      hasTrailer = true;
      break;
    }
    if (introducer === 0x21) {
      pos++; // extension label
      for (let len = bytes[pos++]; len !== 0; len = bytes[pos++]) {
        pos += len;
      }
    } else if (introducer === 0x2c) {
      pos += 8; // left, top, width, height
      const imagePacked = bytes[pos++];
      if (imagePacked & 0x80) pos += (1 << ((imagePacked & 0x07) + 1)) * 3;
      const minCodeSize = bytes[pos++];
      const chunks: number[] = [];
      for (let len = bytes[pos++]; len !== 0; len = bytes[pos++]) {
        for (let i = 0; i < len; i++) chunks.push(bytes[pos++]);
      }
      frames.push(lzwDecode(new Uint8Array(chunks), minCodeSize));
    } else {
      throw new Error(`unexpected GIF block 0x${introducer.toString(16)} at ${pos - 1}`);
    }
  }
  return { width, height, gctSize, frames, hasTrailer };
}

function solidFrame(width: number, height: number, rgb: [number, number, number], offset = 0): GifFrame {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    data[i * 4] = (rgb[0] + (i % 7) * offset) & 0xff;
    data[i * 4 + 1] = rgb[1];
    data[i * 4 + 2] = rgb[2];
    data[i * 4 + 3] = 255;
  }
  return { data, width, height };
}

describe('encodeGif', () => {
  it('writes a valid 256-color GIF with frame data', async () => {
    const width = 8;
    const height = 8;
    const frames = [solidFrame(width, height, [255, 0, 0]), solidFrame(width, height, [0, 0, 255])];
    const blob = await encodeGif(frames, { width, height, delayMs: 100 });
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const parsed = parseGif(bytes);
    expect(parsed.width).toBe(width);
    expect(parsed.height).toBe(height);
    expect(parsed.gctSize).toBe(256);
    expect(parsed.frames).toHaveLength(2);
    expect(parsed.frames[0]).toHaveLength(width * height);
    expect(parsed.hasTrailer).toBe(true);
  });

  it('round-trips a large noisy frame through LZW', async () => {
    const width = 64;
    const height = 64;
    // نویز زیاد تا دیکشنری LZW از مرز افزایش codeSize عبور کند
    const data = new Uint8ClampedArray(width * height * 4);
    let seed = 12345;
    for (let i = 0; i < width * height; i++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      data[i * 4] = seed & 0xff;
      data[i * 4 + 1] = (seed >> 8) & 0xff;
      data[i * 4 + 2] = (seed >> 16) & 0xff;
      data[i * 4 + 3] = 255;
    }
    const blob = await encodeGif([{ data, width, height }], { width, height, delayMs: 40 });
    const parsed = parseGif(new Uint8Array(await blob.arrayBuffer()));
    expect(parsed.frames).toHaveLength(1);
    expect(parsed.frames[0]).toHaveLength(width * height);
    expect(parsed.frames[0].every((v) => v >= 0 && v < 256)).toBe(true);
  });
});
