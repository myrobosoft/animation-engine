/**
 * GIF exporter ساده — بدون dependency خارجی.
 * از color quantization با 256 رنگ و LZW encoding استفاده می‌کند.
 * برای انیمیشن‌های کوتاه (تا ~10 ثانیه) مناسب است.
 */

export interface GifFrame {
  data: Uint8ClampedArray;  // RGBA
  width: number;
  height: number;
}

export interface GifOptions {
  width: number;
  height: number;
  delayMs: number;      // بین فریم‌ها
  loop?: boolean;
}

export async function encodeGif(
  frames: GifFrame[],
  opts: GifOptions,
  onProgress?: (pct: number) => void
): Promise<Blob> {
  const { width, height, delayMs, loop = true } = opts;

  // ۱. quantize هر فریم به palette یکسان
  const palette = buildGlobalPalette(frames, 256);

  // ۲. تبدیل هر فریم به indexed pixels
  const indexedFrames: Uint8Array[] = [];
  for (let i = 0; i < frames.length; i++) {
    indexedFrames.push(rgbToIndexed(frames[i], palette));
    onProgress?.((i / frames.length) * 30);
  }

  // ۳. LZW encode هر فریم (min code size 8)
  const lzwFrames: Uint8Array[] = [];
  for (let i = 0; i < indexedFrames.length; i++) {
    lzwFrames.push(lzwEncode(indexedFrames[i], 8));
    onProgress?.(30 + (i / frames.length) * 50);
  }

  // ۴. assemble GIF
  const out: number[] = [];

  // Header
  writeString(out, 'GIF89a');
  // Logical Screen Descriptor
  writeU16(out, width);
  writeU16(out, height);
  out.push(0x80 | 0x70 | 0x07); // global color table, 256 colors (size bits = 7)
  out.push(0);  // background
  out.push(0);  // aspect ratio

  // Global Color Table
  for (let i = 0; i < 256; i++) {
    const r = palette[i * 3] ?? 0;
    const g = palette[i * 3 + 1] ?? 0;
    const b = palette[i * 3 + 2] ?? 0;
    out.push(r, g, b);
  }

  // Netscape loop extension
  if (loop) {
    out.push(0x21, 0xFF, 0x0B);
    writeString(out, 'NETSCAPE2.0');
    out.push(0x03, 0x01);
    writeU16(out, 0);  // loop forever
    out.push(0x00);
  }

  // Frames
  const delayCs = Math.max(2, Math.round(delayMs / 10));
  for (let i = 0; i < lzwFrames.length; i++) {
    // Graphic Control Extension
    out.push(0x21, 0xF9, 0x04);
    out.push(0x04);          // disposal: do not dispose
    writeU16(out, delayCs);
    out.push(0);             // transparent color index (none)
    out.push(0x00);

    // Image Descriptor
    out.push(0x2C);
    writeU16(out, 0); writeU16(out, 0);
    writeU16(out, width); writeU16(out, height);
    out.push(0x00);          // no local color table
    out.push(8);             // LZW minimum code size

    // LZW data
    const data = lzwFrames[i];
    let offset = 0;
    while (offset < data.length) {
      const chunk = Math.min(255, data.length - offset);
      out.push(chunk);
      for (let j = 0; j < chunk; j++) out.push(data[offset + j]);
      offset += chunk;
    }
    out.push(0x00);          // block terminator

    onProgress?.(80 + (i / lzwFrames.length) * 20);
    if (i % 5 === 0) await new Promise((r) => setTimeout(r, 0));
  }

  // Trailer
  out.push(0x3B);

  return new Blob([new Uint8Array(out)], { type: 'image/gif' });
}

// ─── helpers ───

function writeString(out: number[], s: string) {
  for (let i = 0; i < s.length; i++) out.push(s.charCodeAt(i));
}
function writeU16(out: number[], v: number) {
  out.push(v & 0xff, (v >> 8) & 0xff);
}

/**
 * palette: Uint8Array به طول N*3 (r,g,b)
 * با median cut ساده
 */
function buildGlobalPalette(frames: GifFrame[], maxColors: number): Uint8Array {
  // sample pixels
  const samples: [number, number, number][] = [];
  const step = Math.max(1, Math.floor((frames[0].width * frames[0].height) / 4000));
  for (const f of frames) {
    for (let i = 0; i < f.data.length; i += 4 * step) {
      samples.push([f.data[i], f.data[i + 1], f.data[i + 2]]);
    }
  }
  // median cut
  const palette = medianCut(samples, maxColors);
  const out = new Uint8Array(maxColors * 3);
  for (let i = 0; i < palette.length; i++) {
    out[i * 3] = palette[i][0];
    out[i * 3 + 1] = palette[i][1];
    out[i * 3 + 2] = palette[i][2];
  }
  return out;
}

function medianCut(samples: [number, number, number][], maxColors: number): [number, number, number][] {
  const buckets: [number, number, number][][] = [samples];
  while (buckets.length < maxColors) {
    // انتخاب بزرگ‌ترین bucket
    let maxIdx = 0, maxLen = 0;
    for (let i = 0; i < buckets.length; i++) {
      if (buckets[i].length > maxLen) { maxLen = buckets[i].length; maxIdx = i; }
    }
    const bucket = buckets[maxIdx];
    if (bucket.length < 2) break;
    // کانال با بیشترین بازه
    let minR = 255, maxR = 0, minG = 255, maxG = 0, minB = 255, maxB = 0;
    for (const [r, g, b] of bucket) {
      if (r < minR) minR = r; if (r > maxR) maxR = r;
      if (g < minG) minG = g; if (g > maxG) maxG = g;
      if (b < minB) minB = b; if (b > maxB) maxB = b;
    }
    const rRange = maxR - minR, gRange = maxG - minG, bRange = maxB - minB;
    const ch = rRange >= gRange && rRange >= bRange ? 0 : gRange >= bRange ? 1 : 2;
    bucket.sort((a, b) => a[ch] - b[ch]);
    const mid = Math.floor(bucket.length / 2);
    buckets.splice(maxIdx, 1, bucket.slice(0, mid), bucket.slice(mid));
  }
  return buckets.map((b) => {
    let r = 0, g = 0, bl = 0;
    for (const p of b) { r += p[0]; g += p[1]; bl += p[2]; }
    const n = b.length || 1;
    return [Math.round(r / n), Math.round(g / n), Math.round(bl / n)];
  });
}

function rgbToIndexed(frame: GifFrame, palette: Uint8Array): Uint8Array {
  const n = frame.width * frame.height;
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const r = frame.data[i * 4];
    const g = frame.data[i * 4 + 1];
    const b = frame.data[i * 4 + 2];
    let best = 0, bestDist = Infinity;
    for (let p = 0; p < 256; p++) {
      const dr = r - palette[p * 3];
      const dg = g - palette[p * 3 + 1];
      const db = b - palette[p * 3 + 2];
      const d = dr * dr + dg * dg + db * db;
      if (d < bestDist) { bestDist = d; best = p; }
    }
    out[i] = best;
  }
  return out;
}

function lzwEncode(indices: Uint8Array, minCodeSize: number): Uint8Array {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;

  const dict = new Map<string, number>();
  const reset = () => {
    dict.clear();
    for (let i = 0; i < clearCode; i++) dict.set(String.fromCharCode(i), i);
    codeSize = minCodeSize + 1;
    nextCode = eoiCode + 1;
  };
  reset();

  const bits: number[] = [];
  let bitBuf = 0, bitCount = 0;
  const writeCode = (code: number) => {
    bitBuf |= code << bitCount;
    bitCount += codeSize;
    while (bitCount >= 8) {
      bits.push(bitBuf & 0xff);
      bitBuf >>= 8;
      bitCount -= 8;
    }
  };

  writeCode(clearCode);
  let cur = String.fromCharCode(indices[0]);
  for (let i = 1; i < indices.length; i++) {
    const c = String.fromCharCode(indices[i]);
    const combined = cur + c;
    if (dict.has(combined)) {
      cur = combined;
    } else {
      writeCode(dict.get(cur)!);
      if (nextCode < 4096) {
        dict.set(combined, nextCode++);
        if (nextCode > (1 << codeSize) && codeSize < 12) codeSize++;
      } else {
        writeCode(clearCode);
        reset();
      }
      cur = c;
    }
  }
  writeCode(dict.get(cur)!);
  writeCode(eoiCode);
  if (bitCount > 0) bits.push(bitBuf & 0xff);
  return new Uint8Array(bits);
}