import { FFmpeg } from '@ffmpeg/ffmpeg';
import { toBlobURL } from '@ffmpeg/util';
import { buildX264Arguments, frameFormatFor, type FrameFormat } from './videoSettings';

/**
 * نسخهٔ تک‌رشته‌ای ffmpeg.wasm است تا بدون هدرهای COOP/COEP هم کار کند.
 * فایل‌های هسته از CDN خوانده می‌شوند تا حجم مخزن و خروجی Pages بالا نرود.
 *
 * از بیلد ESM استفاده می‌کنیم چون Vite ورکر را به‌صورت module می‌سازد؛ در module worker
 * دستور importScripts در دسترس نیست و مسیر fallback کتابخانه با import() هستهٔ ESM را
 * می‌خواهد. هستهٔ UMD در این حالت با خطای «failed to import ffmpeg-core.js» رد می‌شد.
 */
export const FFMPEG_CORE_BASE_URL = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/esm';

let instance: FFmpeg | null = null;
let pendingLoad: Promise<FFmpeg> | null = null;

export async function loadFfmpeg(
  coreBaseUrl = FFMPEG_CORE_BASE_URL,
  onLog?: (message: string) => void
): Promise<FFmpeg> {
  if (instance?.loaded) return instance;
  if (pendingLoad) return pendingLoad;

  const ffmpeg = new FFmpeg();
  ffmpeg.on('log', ({ message }) => onLog?.(message));
  pendingLoad = (async () => {
    try {
      await ffmpeg.load({
        coreURL: await toBlobURL(`${coreBaseUrl}/ffmpeg-core.js`, 'text/javascript'),
        wasmURL: await toBlobURL(`${coreBaseUrl}/ffmpeg-core.wasm`, 'application/wasm'),
      });
    } catch (error) {
      pendingLoad = null;
      ffmpeg.terminate();
      throw new Error(
        `ffmpeg.wasm بارگذاری نشد (اتصال اینترنت لازم است): ${(error as Error).message ?? error}`
      );
    }
    instance = ffmpeg;
    pendingLoad = null;
    return ffmpeg;
  })();
  return pendingLoad;
}

export function terminateFfmpeg(): void {
  instance?.terminate();
  instance = null;
  pendingLoad = null;
}

export function isFfmpegLoaded(): boolean {
  return Boolean(instance?.loaded);
}

export interface EncodeMp4Options {
  totalFrames: number;
  fps: number;
  crf: number;
  bitrate: number;
  getFrame: (frameIndex: number) => Promise<Uint8Array>;
  onProgress?: (ratio: number, message: string) => void;
  shouldCancel?: () => boolean;
  coreBaseUrl?: string;
  frameFormat?: FrameFormat;
}

const frameName = (frameIndex: number, format: FrameFormat): string =>
  `frame_${String(frameIndex + 1).padStart(5, '0')}.${format.extension}`;

export async function encodeMp4(options: EncodeMp4Options): Promise<Blob> {
  const { totalFrames, fps, crf, bitrate, getFrame, onProgress, shouldCancel } = options;
  if (totalFrames < 1) throw new Error('صحنه هیچ فریمی برای خروجی ندارد');
  const frameFormat = options.frameFormat ?? frameFormatFor(1280, 720);

  onProgress?.(0, 'بارگذاری ffmpeg.wasm...');
  const ffmpeg = await loadFfmpeg(options.coreBaseUrl);

  const written: string[] = [];
  const cleanup = async (): Promise<void> => {
    for (const name of written) await ffmpeg.deleteFile(name).catch(() => undefined);
    written.length = 0;
  };

  try {
    // ۱. رندر هر فریم به PNG و نوشتن مستقیم در حافظهٔ ffmpeg
    for (let frameIndex = 0; frameIndex < totalFrames; frameIndex++) {
      if (shouldCancel?.()) {
        await cleanup();
        throw new Error('خروجی لغو شد');
      }
      const frame = await getFrame(frameIndex);
      const name = frameName(frameIndex, frameFormat);
      await ffmpeg.writeFile(name, frame);
      written.push(name);
      onProgress?.((frameIndex + 1) / totalFrames * 0.55, `رندر فریم ${frameIndex + 1} / ${totalFrames}`);
    }

    // ۲. انکود H.264؛ پیشرفت از لاگ‌های ffmpeg خوانده می‌شود
    let encodeRatio = 0;
    const onLog = ({ message }: { message: string }) => {
      const match = message.match(/frame=\s*(\d+)/);
      if (!match) return;
      const ratio = Math.min(1, Number(match[1]) / totalFrames);
      if (ratio <= encodeRatio) return;
      encodeRatio = ratio;
      onProgress?.(0.55 + ratio * 0.4, `انکود H.264... ${Math.round(ratio * 100)}%`);
    };
    ffmpeg.on('log', onLog);

    const args = buildX264Arguments({
      fps,
      crf,
      bitrate,
      framePattern: `frame_%05d.${frameFormat.extension}`,
    });
    const exitCode = await ffmpeg.exec(args);
    ffmpeg.off('log', onLog);
    if (exitCode !== 0) throw new Error(`ffmpeg با کد ${exitCode} پایان یافت`);

    onProgress?.(0.96, 'آماده‌سازی فایل MP4...');
    const data = await ffmpeg.readFile('output.mp4');
    await ffmpeg.deleteFile('output.mp4').catch(() => undefined);
    if (typeof data === 'string') throw new Error('خروجی ffmpeg قابل خواندن نبود');
    return new Blob([new Uint8Array(data)], { type: 'video/mp4' });
  } finally {
    await cleanup();
  }
}
