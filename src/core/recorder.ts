import type { Application } from 'pixi.js';
import type { Project, Scene } from './types';
import { sampleCamera } from './camera';
import { applyCamera } from '../render/cameraRenderer';
import { sampleObjectPath } from './scene';
import { AnimationEngine } from './engine';

export interface RecorderOptions {
  app: Application;
  project: Project;
  scene: Scene;
  getSceneRenderer: () => any;  // SceneRenderer
  width: number;
  height: number;
  fps: number;
  bitrate: number;
  onProgress: (pct: number, status: string) => void;
}

export interface RecorderResult {
  blob: Blob;
  mimeType: string;
  extension: string;
}

/**
 * رندر آفلاین: scene را در زمان‌های مشخص رندر می‌کند،
 * از canvas هر فریم عکس می‌گیرد و به MediaRecorder می‌دهد.
 */
export async function recordScene(opts: RecorderOptions): Promise<RecorderResult> {
  const {
    app, project, scene, getSceneRenderer, width, height, fps, bitrate, onProgress
  } = opts;

  // ۱. ستاپ canvas آفلاین
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // ۲. انتخاب MIME
  const mimeCandidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
    'video/mp4',
  ];
  const mime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? 'video/webm';
  const extension = mime.includes('mp4') ? 'mp4' : 'webm';

  // ۳. MediaRecorder روی stream از canvas
  const stream = (canvas as HTMLCanvasElement).captureStream(fps);
  const recorder = new MediaRecorder(stream, {
    mimeType: mime,
    videoBitsPerSecond: bitrate,
  });

  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const donePromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mime }));
    recorder.onerror = (e: any) => reject(e.error ?? new Error('recording failed'));
  });

  recorder.start(100);

  // ۴. رندر فریم‌به‌فریم
  const duration = scene.duration;
  const totalFrames = Math.ceil(duration * fps);
  const sceneRenderer = getSceneRenderer();

  // چون Pixi در حالت عادی به app.ticker وابسته است، اینجا مستقیماً
  // worldContainer رو برای هر زمان تنظیم و رندر می‌کنیم.
  // اما ما به canvas خودمان نیاز داریم — پس از extract استفاده می‌کنیم.
  // راه ساده‌تر: از app.renderer.extract.canvas استفاده می‌کنیم.
  // اما برای اینکه world رو دستکاری نکنیم، sceneWorld جدا می‌سازیم؟

  // راه‌حل: از یک RenderTexture برای رندر در ابعاد دلخواه استفاده می‌کنیم.
  // مرحله‌ی ۱: ذخیره‌ی state فعلی
  // مرحله‌ی ۲: به ازای هر فریم، sceneTime رو ست می‌کنیم و رندر می‌کنیم.

  for (let frame = 0; frame <= totalFrames; frame++) {
    const t = (frame / totalFrames) * duration;
    const cam = sampleCamera(scene.camera, t);

    // موقعیت‌دهی صحنه در یک container که به اندازه‌ی دلخواه scale می‌شه
    // برای سادگی، فرض می‌کنیم sceneWorld در main با scale متناسب تنظیم شده
    // اینجا فقط زمان رو جابه‌جا می‌کنیم و از extract استفاده می‌کنیم.

    await renderFrameAtTime(app, project, scene, t, width, height);

    // extract از renderer و کشیدن در canvas ما
    const frameCanvas = app.renderer.extract.canvas(app.stage) as HTMLCanvasElement;
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(frameCanvas, 0, 0, width, height);

    onProgress((frame / totalFrames) * 100, `فریم ${frame + 1} / ${totalFrames}`);

    // اجازه‌ی event loop
    if (frame % 2 === 0) await new Promise((r) => setTimeout(r, 0));
  }

  recorder.stop();
  const blob = await donePromise;
  return { blob, mimeType: mime, extension };
}

/**
 * رندر یک فریم از scene در زمان مشخص.
 * از main.ts یک تابع مشابه داریم — اینجا مستقیم از دیتا استفاده می‌کنیم.
 */
async function renderFrameAtTime(
  app: Application,
  project: Project,
  scene: Scene,
  time: number,
  width: number,
  height: number
): Promise<void> {
  // این تابع باید توسط main.ts تأمین شود
  // برای جداسازی، main.ts یک renderer function به recorder می‌ده.
  // فعلاً از global استفاده می‌کنیم.
  const fn = (window as any).__renderSceneAtTime as
    | ((app: Application, project: Project, scene: Scene, time: number) => Promise<void>)
    | undefined;
  if (fn) await fn(app, project, scene, time);
}