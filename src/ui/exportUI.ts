import type { Application } from 'pixi.js';
import type { ProjectStore } from '../core/projectStore';
import type { ExportSettings, Scene } from '../core/types';
import { encodeMp4, terminateFfmpeg } from '../core/ffmpegEncoder';
import { encodeGif, type GifFrame } from '../core/gifExporter';
import { frameFormatFor, normalizeVideoSettings, qualityPresetFor } from '../core/videoSettings';

export interface ExportUIOptions {
  app: Application;
  getStore: () => ProjectStore;
  getScene: () => Scene;
  getSceneRenderer: () => any;
}

type VideoFormat = 'webm' | 'mp4';

export function setupExportUI(opts: ExportUIOptions): void {
  const { app, getStore, getScene, getSceneRenderer } = opts;

  const btnOpen = document.getElementById('btnExportVideo') as HTMLButtonElement;
  const modal = document.getElementById('exportModal') as HTMLDivElement;
  const btnCancel = document.getElementById('btnExportCancel') as HTMLButtonElement;
  const btnStart = document.getElementById('btnExportStart') as HTMLButtonElement;
  const formatSel = document.getElementById('expFormat') as HTMLSelectElement;
  const encoderSel = document.getElementById('expEncoder') as HTMLSelectElement;
  const fpsSel = document.getElementById('expFps') as HTMLSelectElement;
  const widthIn = document.getElementById('expWidth') as HTMLInputElement;
  const heightIn = document.getElementById('expHeight') as HTMLInputElement;
  const qualitySel = document.getElementById('expQuality') as HTMLSelectElement;
  const progressDiv = document.getElementById('exportProgress')!;
  const statusEl = document.getElementById('exportStatus')!;
  const fillEl = document.getElementById('exportFill')!;

  let cancelRequested = false;
  let exporting = false;
  let usingFfmpeg = false;

  function openModal() {
    const settings = getStore().project.exportSettings;
    if (settings) {
      formatSel.value = settings.format;
      fpsSel.value = String(settings.fps);
      widthIn.value = String(settings.width);
      heightIn.value = String(settings.height);
      qualitySel.value = String(settings.bitrate);
      encoderSel.value = settings.encoder ?? 'auto';
    }
    updateEncoderAvailability();
    modal.classList.add('show');
    progressDiv.classList.remove('show');
  }

  function closeModal() {
    modal.classList.remove('show');
  }

  function setProgress(percent: number, status: string) {
    progressDiv.classList.add('show');
    statusEl.textContent = status;
    fillEl.style.width = `${Math.min(100, Math.max(0, percent))}%`;
  }

  function updateEncoderAvailability() {
    encoderSel.disabled = formatSel.value !== 'mp4';
  }

  formatSel.addEventListener('change', updateEncoderAvailability);
  btnOpen.addEventListener('click', openModal);
  btnCancel.addEventListener('click', () => {
    if (exporting) {
      cancelRequested = true;
      if (usingFfmpeg) {
        terminateFfmpeg();
        usingFfmpeg = false;
      }
      setProgress(0, 'در حال لغو...');
    } else {
      closeModal();
    }
  });

  btnStart.addEventListener('click', async () => {
    if (exporting) return;
    exporting = true;
    cancelRequested = false;
    btnStart.disabled = true;
    btnCancel.textContent = 'لغو';

    const format = formatSel.value as ExportSettings['format'];
    const encoder = encoderSel.value as NonNullable<ExportSettings['encoder']>;
    const bitrate = parseInt(qualitySel.value);
    const preset = qualityPresetFor(bitrate);
    const { fps, width, height } = normalizeVideoSettings({
      fps: parseInt(fpsSel.value),
      width: parseInt(widthIn.value),
      height: parseInt(heightIn.value),
      bitrate,
    });

    const store = getStore();
    store.project.exportSettings = { format, fps, width, height, bitrate, crf: preset.crf, encoder };
    store.markDirty();

    try {
      if (format === 'gif' || format === 'png') {
        await exportGifOrPng(format, fps, width, height);
      } else if (format === 'mp4' && encoder !== 'mediarecorder') {
        await exportMp4WithFfmpeg(fps, width, height, bitrate, preset.crf);
      } else {
        await exportWithMediaRecorder(format, fps, width, height, bitrate);
      }
      setProgress(100, '✓ تمام شد');
      setTimeout(() => {
        closeModal();
        exporting = false;
        btnStart.disabled = false;
        btnCancel.textContent = 'انصراف';
      }, 800);
    } catch (err) {
      console.error(err);
      if (cancelRequested) {
        setProgress(0, 'خروجی لغو شد');
      } else if (format === 'mp4' && encoder === 'auto') {
        toast(`ffmpeg.wasm در دسترس نبود؛ ضبط سریع اجرا می‌شود. ${(err as Error).message}`, true);
        try {
          await exportWithMediaRecorder('mp4', fps, width, height, bitrate);
          setProgress(100, '✓ تمام شد (ضبط سریع)');
        } catch (fallbackError) {
          console.error(fallbackError);
          setProgress(0, `✗ خطا: ${(fallbackError as Error).message}`);
        }
      } else {
        setProgress(0, `✗ خطا: ${(err as Error).message}`);
      }
      exporting = false;
      btnStart.disabled = false;
      btnCancel.textContent = 'انصراف';
    } finally {
      usingFfmpeg = false;
    }
  });

  function makeTargetCanvas(width: number, height: number): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  async function renderFrameInto(
    time: number,
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number
  ): Promise<void> {
    const scene = getScene();
    await getSceneRenderer().syncMap(scene);
    await (window as any).__renderSceneAtTime(app, getStore().project, scene, time);
    (window as any).__drawSceneCharactersAtTime?.(scene, time);
    const source = app.renderer.extract.canvas(app.stage) as HTMLCanvasElement;
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(source, 0, 0, width, height);
  }

  // ─── MP4 با ffmpeg.wasm (H.264 با کیفیت CRF) ───
  async function exportMp4WithFfmpeg(
    fps: number,
    width: number,
    height: number,
    bitrate: number,
    crf: number
  ) {
    const scene = getScene();
    if (typeof MediaRecorder === 'undefined') {
      throw new Error('ضبط ویدیوی مرورگر پشتیبانی نمی‌شود؛ از ffmpeg.wasm استفاده کنید');
    }
    const totalFrames = Math.max(1, Math.ceil(scene.duration * fps));
    const canvas = makeTargetCanvas(width, height);
    const ctx = canvas.getContext('2d')!;
    const frameFormat = frameFormatFor(width, height);

    const oldW = app.renderer.width;
    const oldH = app.renderer.height;
    app.renderer.resize(width, height);
    usingFfmpeg = true;
    setProgress(0, 'آماده‌سازی ffmpeg.wasm...');

    try {
      const blob = await encodeMp4({
        totalFrames,
        fps,
        crf,
        bitrate,
        frameFormat,
        getFrame: async (frameIndex) => {
          await renderFrameInto((frameIndex / totalFrames) * scene.duration, ctx, width, height);
          const image = await canvasToBlob(canvas, frameFormat.mime, frameFormat.quality);
          return new Uint8Array(await image.arrayBuffer());
        },
        onProgress: (ratio, message) => setProgress(ratio * 100, message),
        shouldCancel: () => cancelRequested,
      });
      if (cancelRequested) return;
      downloadBlob(blob, `${sceneFileName(scene)}_${width}x${height}.mp4`);
    } finally {
      usingFfmpeg = false;
      app.renderer.resize(oldW, oldH);
    }
  }

  // ─── WebM / MP4 با MediaRecorder و زمان‌بندی واقعی فریم‌ها ───
  async function exportWithMediaRecorder(
    format: VideoFormat,
    fps: number,
    width: number,
    height: number,
    bitrate: number
  ) {
    const scene = getScene();
    const totalFrames = Math.max(1, Math.ceil(scene.duration * fps));
    const canvas = makeTargetCanvas(width, height);
    const ctx = canvas.getContext('2d')!;

    const { mime, extension } = pickRecorderMime(format);
    const stream = canvas.captureStream(fps);
    const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: bitrate });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };
    const finished = new Promise<Blob>((resolve, reject) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: mime }));
      recorder.onerror = (event: any) => reject(event.error ?? new Error('ضبط ویدیو ناموفق بود'));
    });

    const oldW = app.renderer.width;
    const oldH = app.renderer.height;
    app.renderer.resize(width, height);
    setProgress(0, 'شروع ضبط...');

    try {
      recorder.start(250);
      const frameDuration = 1000 / fps;
      const started = performance.now();
      for (let frame = 0; frame <= totalFrames; frame++) {
        if (cancelRequested) break;
        const delay = started + frame * frameDuration - performance.now();
        // حتی وقتی رندر از fps کندتر است یک بار به event loop فرصت می‌دهیم تا
        // MediaRecorder فریم‌های canvas را دریافت کند (وگرنه خروجی خالی می‌شود).
        if (delay > 0) await sleep(delay);
        else await sleep(0);
        await renderFrameInto((frame / totalFrames) * scene.duration, ctx, width, height);
        setProgress((frame / totalFrames) * 90, `ضبط فریم ${frame + 1} / ${totalFrames + 1}`);
      }
      await sleep(Math.max(120, frameDuration));
      recorder.stop();

      if (cancelRequested) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      const blob = await finished;
      downloadBlob(blob, `${sceneFileName(scene)}.${extension}`);
    } finally {
      if (recorder.state !== 'inactive') recorder.stop();
      stream.getTracks().forEach((track) => track.stop());
      app.renderer.resize(oldW, oldH);
    }
  }

  // ─── GIF / PNG ───
  async function exportGifOrPng(format: 'gif' | 'png', fps: number, width: number, height: number) {
    const scene = getScene();
    setProgress(0, 'ستاپ...');

    const canvas = makeTargetCanvas(width, height);
    const ctx = canvas.getContext('2d')!;

    const oldW = app.renderer.width;
    const oldH = app.renderer.height;
    app.renderer.resize(width, height);

    const totalFrames = Math.ceil(scene.duration * fps);
    const gifFrames: GifFrame[] = [];
    const pngs: Blob[] = [];

    try {
      for (let frame = 0; frame <= totalFrames; frame++) {
        if (cancelRequested) break;
        await renderFrameInto((frame / totalFrames) * scene.duration, ctx, width, height);

        if (format === 'gif') {
          const imageData = ctx.getImageData(0, 0, width, height);
          gifFrames.push({ data: imageData.data, width, height });
        } else {
          pngs.push(await canvasToBlob(canvas, 'image/png'));
        }

        setProgress((frame / totalFrames) * 40, `فریم ${frame + 1} / ${totalFrames}`);
        if (frame % 2 === 0) await sleep(0);
      }
    } finally {
      app.renderer.resize(oldW, oldH);
    }

    if (cancelRequested) return;

    if (format === 'gif') {
      const blob = await encodeGif(
        gifFrames,
        { width, height, delayMs: 1000 / fps, loop: true },
        (percent) => setProgress(40 + percent * 0.6, `انکودینگ GIF... ${percent.toFixed(0)}%`)
      );
      downloadBlob(blob, 'scene.gif');
    } else if (pngs.length > 0) {
      downloadBlob(pngs[0], 'frame_0000.png');
      toast(`PNG sequence: ${pngs.length} فریم رندر شد (اولی دانلود شد).`, true);
    }
  }

  function pickRecorderMime(format: VideoFormat): { mime: string; extension: string } {
    const candidates =
      format === 'mp4'
        ? ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm']
        : ['video/webm;codecs=vp9', 'video/webm', 'video/mp4'];
    const mime = candidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? 'video/webm';
    return { mime, extension: mime.includes('mp4') ? 'mp4' : 'webm' };
  }

  function sceneFileName(scene: Scene): string {
    const safe = scene.name.replace(/[^\w-]+/g, '_').replace(/^_+|_+$/g, '');
    return safe || 'scene';
  }

  function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function downloadBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
    return new Promise((resolve, reject) =>
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('ساخت تصویر از بوم ناموفق بود'))),
        type,
        quality
      )
    );
  }

  function toast(message: string, isError = false) {
    const element = document.getElementById('toast')!;
    element.textContent = message;
    element.className = 'show' + (isError ? ' error' : '');
    setTimeout(() => (element.className = ''), 4000);
  }
}
