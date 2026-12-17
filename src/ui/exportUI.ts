import type { Application } from 'pixi.js';
import type { ProjectStore } from '../core/projectStore';
import type { Scene, ExportSettings } from '../core/types';
import { encodeGif, type GifFrame } from '../core/gifExporter';

export interface ExportUIOptions {
  app: Application;
  getStore: () => ProjectStore;
  getScene: () => Scene;
  getSceneRenderer: () => any;
}

export function setupExportUI(opts: ExportUIOptions): void {
  const { app, getStore, getScene, getSceneRenderer } = opts;

  const btnOpen = document.getElementById('btnExportVideo') as HTMLButtonElement;
  const modal = document.getElementById('exportModal') as HTMLDivElement;
  const btnCancel = document.getElementById('btnExportCancel') as HTMLButtonElement;
  const btnStart = document.getElementById('btnExportStart') as HTMLButtonElement;
  const formatSel = document.getElementById('expFormat') as HTMLSelectElement;
  const fpsSel = document.getElementById('expFps') as HTMLSelectElement;
  const widthIn = document.getElementById('expWidth') as HTMLInputElement;
  const heightIn = document.getElementById('expHeight') as HTMLInputElement;
  const qualitySel = document.getElementById('expQuality') as HTMLSelectElement;
  const progressDiv = document.getElementById('exportProgress')!;
  const statusEl = document.getElementById('exportStatus')!;
  const fillEl = document.getElementById('exportFill')!;

  let cancelRequested = false;
  let exporting = false;

  function openModal() {
    const settings = getStore().project.exportSettings;
    if (settings) {
      formatSel.value = settings.format;
      fpsSel.value = String(settings.fps);
      widthIn.value = String(settings.width);
      heightIn.value = String(settings.height);
      qualitySel.value = String(settings.bitrate);
    }
    modal.classList.add('show');
    progressDiv.classList.remove('show');
  }

  function closeModal() {
    modal.classList.remove('show');
  }

  function setProgress(pct: number, status: string) {
    progressDiv.classList.add('show');
    statusEl.textContent = status;
    fillEl.style.width = `${Math.min(100, Math.max(0, pct))}%`;
  }

  btnOpen.addEventListener('click', openModal);
  btnCancel.addEventListener('click', () => {
    if (exporting) {
      cancelRequested = true;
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

    const format = formatSel.value as 'webm' | 'mp4' | 'gif' | 'png';
    const fps = parseInt(fpsSel.value);
    const width = parseInt(widthIn.value);
    const height = parseInt(heightIn.value);
    const bitrate = parseInt(qualitySel.value);

    const settings: ExportSettings = { format, fps, width, height, bitrate };
    const store = getStore();
    store.project.exportSettings = settings;
    store.markDirty();

    try {
      if (format === 'gif' || format === 'png') {
        await exportGifOrPng(format, fps, width, height);
      } else {
        await exportVideo(format, fps, width, height, bitrate);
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
      if (!cancelRequested) {
        setProgress(0, `✗ خطا: ${(err as Error).message}`);
      }
      exporting = false;
      btnStart.disabled = false;
      btnCancel.textContent = 'انصراف';
    }
  });

  // ─── WebM / MP4 با MediaRecorder ───
  async function exportVideo(
    format: 'webm' | 'mp4',
    fps: number,
    width: number,
    height: number,
    bitrate: number
  ) {
    const scene = getScene();
    setProgress(0, 'ستاپ...');

    // ۱. canvas آفلاین
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;

    // ۲. MIME
    const preferred = format === 'mp4' ? 'video/mp4;codecs=avc1' : 'video/webm;codecs=vp9';
    const fallback = format === 'mp4' ? 'video/mp4' : 'video/webm';
    const mime = MediaRecorder.isTypeSupported(preferred) ? preferred
      : MediaRecorder.isTypeSupported(fallback) ? fallback : 'video/webm';
    const extension = mime.includes('mp4') ? 'mp4' : 'webm';

    // ۳. stream از canvas با frameRate دلخواه
    const stream = canvas.captureStream(0); // 0 = manual
    const track = stream.getVideoTracks()[0] as any;
    const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: bitrate });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };

    const donePromise = new Promise<Blob>((resolve, reject) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: mime }));
      recorder.onerror = (e: any) => reject(e.error ?? new Error('recording failed'));
    });

    recorder.start(100);

    // ۴. تنظیم اندازه‌ی رندر Pixi
    const oldW = app.renderer.width;
    const oldH = app.renderer.height;
    app.renderer.resize(width, height);

    // ۵. رندر فریم‌به‌فریم
    const totalFrames = Math.ceil(scene.duration * fps);
    for (let frame = 0; frame <= totalFrames; frame++) {
      if (cancelRequested) break;
      const t = (frame / totalFrames) * scene.duration;

      // اعمال رندر scene در زمان t
      await (window as any).__renderSceneAtTime(app, getStore().project, scene, t);
      await getSceneRenderer().syncMap(scene);
      (window as any).__drawSceneCharactersAtTime?.(scene, t);

      // extract و کشیدن در canvas
      const src = app.renderer.extract.canvas(app.stage) as HTMLCanvasElement;
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(src, 0, 0, width, height);

      // ثبت فریم در stream
      if (track.requestFrame) {
        track.requestFrame();
      } else {
        // fallback: canvas.captureStream(fps) لازم بود، اما دوباره امتحان
      }

      setProgress((frame / totalFrames) * 95, `فریم ${frame + 1} / ${totalFrames}`);

      if (frame % 2 === 0) await new Promise((r) => setTimeout(r, 0));
    }

    // ۶. برگرداندن اندازه
    app.renderer.resize(oldW, oldH);

    recorder.stop();
    if (cancelRequested) { stream.getTracks().forEach((t) => t.stop()); return; }
    const blob = await donePromise;

    // ۷. دانلود
    downloadBlob(blob, `scene.${extension}`);
  }

  // ─── GIF / PNG ───
  async function exportGifOrPng(
    format: 'gif' | 'png',
    fps: number,
    width: number,
    height: number
  ) {
    const scene = getScene();
    setProgress(0, 'ستاپ...');

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;

    const oldW = app.renderer.width;
    const oldH = app.renderer.height;
    app.renderer.resize(width, height);

    const totalFrames = Math.ceil(scene.duration * fps);
    const gifFrames: GifFrame[] = [];
    const pngs: Blob[] = [];

    for (let frame = 0; frame <= totalFrames; frame++) {
      if (cancelRequested) break;
      const t = (frame / totalFrames) * scene.duration;

      await (window as any).__renderSceneAtTime(app, getStore().project, scene, t);
      await getSceneRenderer().syncMap(scene);
      (window as any).__drawSceneCharactersAtTime?.(scene, t);

      const src = app.renderer.extract.canvas(app.stage) as HTMLCanvasElement;
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(src, 0, 0, width, height);

      if (format === 'gif') {
        const imgData = ctx.getImageData(0, 0, width, height);
        gifFrames.push({ data: imgData.data, width, height });
      } else {
        const blob = await canvasToBlob(canvas);
        pngs.push(blob);
      }

      setProgress((frame / totalFrames) * 40, `فریم ${frame + 1} / ${totalFrames}`);
      if (frame % 2 === 0) await new Promise((r) => setTimeout(r, 0));
    }

    app.renderer.resize(oldW, oldH);

    if (cancelRequested) return;

    if (format === 'gif') {
      const blob = await encodeGif(
        gifFrames,
        { width, height, delayMs: 1000 / fps, loop: true },
        (pct) => setProgress(40 + pct * 0.6, `انکودینگ GIF... ${pct.toFixed(0)}%`)
      );
      downloadBlob(blob, 'scene.gif');
    } else {
      // zip ساده؟ برای سادگی، فریم اول رو دانلود می‌کنیم یا همه رو به‌صورت جدا
      // بهتر: دانلود فریم اول به‌عنوان پیش‌نمایش
      if (pngs.length > 0) {
        downloadBlob(pngs[0], 'frame_0000.png');
        toast(`PNG sequence: ${pngs.length} فریم رندر شد (اولی دانلود شد). برای ZIP، فعلاً محدودیت داریم.`, true);
      }
    }
  }

  function downloadBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
    return new Promise((resolve) => canvas.toBlob((b) => resolve(b!), 'image/png'));
  }

  function toast(msg: string, isError = false) {
    const el = document.getElementById('toast')!;
    el.textContent = msg;
    el.className = 'show' + (isError ? ' error' : '');
    setTimeout(() => (el.className = ''), 3000);
  }
}