import type {
  Scene, SceneCharacterObject, SceneMapObject, Character,
  CameraKeyframe, SceneEvent, Easing, TileMap,
} from './types';
import { createTileMap } from './tileMap';

const DEFAULT_EASING: Easing = { type: 'easeInOut' };

export const SAMPLE_SOUND_ASSET_ID = 'snd_jump';

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

/** یک صدای جهش کوتاه (WAV 16-bit mono) به صورت data URL، بدون نیاز به asset خارجی. */
export function makeSampleSoundDataUrl(): string {
  const sampleRate = 22050;
  const duration = 0.18;
  const sampleCount = Math.floor(sampleRate * duration);
  const dataBytes = sampleCount * 2;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);
  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };
  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(36, 'data');
  view.setUint32(40, dataBytes, true);
  let phase = 0;
  for (let i = 0; i < sampleCount; i++) {
    const progress = i / sampleCount;
    const freq = 480 + 720 * progress;
    phase += (2 * Math.PI * freq) / sampleRate;
    const attack = Math.min(1, progress * 40);
    const decay = (1 - progress) ** 2;
    const value = Math.sin(phase) * attack * decay * 0.5;
    view.setInt16(44 + i * 2, Math.round(value * 0x7fff), true);
  }
  return `data:audio/wav;base64,${bytesToBase64(new Uint8Array(buffer))}`;
}

export function makeSampleMapDataUrl(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#87ceeb"/>
      <stop offset="60%" stop-color="#b0e0e6"/>
      <stop offset="100%" stop-color="#e0f4f8"/>
    </linearGradient>
    <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#7cc47c"/>
      <stop offset="100%" stop-color="#4a8a4a"/>
    </linearGradient>
  </defs>
  <rect width="1920" height="1080" fill="url(#sky)"/>
  <circle cx="1600" cy="200" r="80" fill="#ffe066" opacity="0.9"/>
  <ellipse cx="400" cy="200" rx="150" ry="60" fill="#ffffff" opacity="0.8"/>
  <ellipse cx="1200" cy="150" rx="140" ry="55" fill="#ffffff" opacity="0.75"/>
  <rect y="750" width="1920" height="330" fill="url(#ground)"/>
  <g fill="#3d6e3d">
    <rect x="300" y="650" width="12" height="100"/>
    <circle cx="306" cy="640" r="40"/>
    <rect x="1500" y="620" width="14" height="130"/>
    <circle cx="1507" cy="610" r="50"/>
    <rect x="1700" y="670" width="10" height="80"/>
    <circle cx="1705" cy="660" r="32"/>
  </g>
</svg>`;
  const utf8 = new TextEncoder().encode(svg);
  let binary = '';
  for (let i = 0; i < utf8.length; i++) binary += String.fromCharCode(utf8[i]);
  return `data:image/svg+xml;base64,${btoa(binary)}`;
}

/**
 * نقشهٔ کاشی نمونه برای دموی ۱۰ ثانیه‌ای:
 * یک نوار زمین چمنی در میدگراند، آب در پس‌زمینه با پارالاکس ۰٫۵،
 * و چند بوته در فورگراند. ردیف‌های ۱۰ تا ۱۵ زمین قابل راه‌رفتن‌اند.
 */
export function makeSampleTileMap(): TileMap {
  const map = createTileMap(32, 18, 32);
  const { columns, layers } = map;

  const setRow = (layerId: 'background' | 'midground' | 'foreground', row: number, tile: number, from = 0, to = columns - 1) => {
    const cells = layers[layerId].cells;
    for (let col = from; col <= to; col++) cells[row * columns + col] = tile;
  };

  // پس‌زمینه: آب (tile 5) در ردیف‌های ۱۳-۱۴ با پارالاکس ۰٫۵
  setRow('background', 13, 5);
  setRow('background', 14, 5);

  // میدگراند: زمین چمن (tile 1) + خاک (tile 2) زیرش
  setRow('midground', 10, 1);
  setRow('midground', 11, 1);
  setRow('midground', 12, 2);
  setRow('midground', 13, 2);

  // فورگراند: چند بوته/سنگ پراکنده (tile 3) نزدیک لبه‌ها
  layers.foreground.cells[9 * columns + 3] = 3;
  layers.foreground.cells[9 * columns + 4] = 3;
  layers.foreground.cells[9 * columns + 20] = 3;
  layers.foreground.cells[9 * columns + 21] = 3;
  layers.foreground.cells[9 * columns + 28] = 3;

  // لایهٔ برخورد: فقط ردیف‌های زمین (۱۰ تا ۱۳) مانع‌اند
  const collision = layers.collision.cells;
  for (let row = 10; row <= 13; row++) {
    for (let col = 0; col < columns; col++) collision[row * columns + col] = 1;
  }

  return map;
}

export function makeSampleScene(
  mainChar: Character,
  secondChar: Character,
  mapAssetId: string,
  pixelHero?: Character
): Scene {
  const mapObj: SceneMapObject = {
    id: 'map_sample',
    type: 'map',
    name: 'Sample Map',
    imageId: mapAssetId,
    width: 1920,
    height: 1080,
    zIndex: 0,
  };

  // دموی ۱۰ ثانیه‌ای: قهرمان از چپ به راست راه می‌رود، می‌پرد و برمی‌گردد.
  const hero: SceneCharacterObject = {
    id: 'obj_hero',
    type: 'character',
    name: 'Hero',
    characterId: mainChar.id,
    clipId: 'walk',
    transform: { x: 300, y: 760, scale: 1.2, flipX: false },
    startTime: 0,
    zIndex: 10,
    path: [
      { time: 0.0, x: 300, y: 760, easing: { type: 'easeInOut' } },
      { time: 2.5, x: 760, y: 760, easing: { type: 'easeInOut' } },
      { time: 4.0, x: 980, y: 640, easing: { type: 'easeOut' } },   // جهش
      { time: 5.2, x: 1180, y: 760, easing: { type: 'easeIn' } },
      { time: 7.5, x: 1500, y: 760, easing: { type: 'easeInOut' } },
      { time: 10.0, x: 1500, y: 760, easing: { type: 'easeInOut' } },
    ],
  };

  const friend: SceneCharacterObject = {
    id: 'obj_friend',
    type: 'character',
    name: 'Friend',
    characterId: secondChar.id,
    clipId: 'wave',
    transform: { x: 1550, y: 770, scale: 1.0, flipX: true },
    startTime: 0,
    zIndex: 11,
    path: [
      { time: 0.0, x: 1550, y: 770, easing: { type: 'easeInOut' } },
      { time: 3.0, x: 1550, y: 770, easing: { type: 'easeInOut' } },
      { time: 5.0, x: 1480, y: 770, easing: { type: 'easeInOut' } },
      { time: 7.0, x: 1550, y: 770, easing: { type: 'easeInOut' } },
      { time: 10.0, x: 1550, y: 770, easing: { type: 'easeInOut' } },
    ],
  };

  // کاراکتر پیکسلی با IK در سمت راست صحنه، کنار دوست
  const pixelObjects: SceneCharacterObject[] = pixelHero ? [{
    id: 'obj_pixel_hero',
    type: 'character',
    name: 'Pixel Hero',
    characterId: pixelHero.id,
    clipId: 'idle',
    transform: { x: 1720, y: 760, scale: 1.4, flipX: true },
    startTime: 0,
    zIndex: 12,
    path: [
      { time: 0.0, x: 1720, y: 760, easing: { type: 'easeInOut' } },
      { time: 3.5, x: 1720, y: 752, easing: { type: 'easeInOut' } },
      { time: 7.0, x: 1710, y: 760, easing: { type: 'easeInOut' } },
      { time: 10.0, x: 1720, y: 760, easing: { type: 'easeInOut' } },
    ],
  }] : [];

  // دوربین: تعقیب قهرمان با زوم تدریجی و یک shake هنگام جهش
  const camera: CameraKeyframe[] = [
    { time: 0.0, x: 400, y: 700, zoom: 1.0, easing: DEFAULT_EASING },
    { time: 2.5, x: 800, y: 700, zoom: 0.95, easing: DEFAULT_EASING },
    { time: 4.0, x: 980, y: 660, zoom: 1.15, easing: DEFAULT_EASING },
    { time: 5.2, x: 1180, y: 700, zoom: 1.05, easing: DEFAULT_EASING },
    { time: 7.5, x: 1450, y: 700, zoom: 1.1, easing: DEFAULT_EASING },
    { time: 10.0, x: 1450, y: 700, zoom: 1.0, easing: DEFAULT_EASING },
  ];

  const events: SceneEvent[] = [
    {
      id: 'evt_sound_jump',
      type: 'sound',
      name: 'Jump Sound',
      time: 4.0,
      assetId: SAMPLE_SOUND_ASSET_ID,
    },
    {
      id: 'evt_flash_intro',
      type: 'effect',
      name: 'Flash Intro',
      time: 0.0,
      effectKind: 'flash',
      duration: 0.4,
      intensity: 0.7,
      color: 0xffffff,
    },
    {
      id: 'evt_shake_jump',
      type: 'effect',
      name: 'Shake Jump',
      time: 4.0,
      effectKind: 'shake',
      duration: 0.5,
      intensity: 0.8,
    },
    {
      id: 'evt_particles_land',
      type: 'effect',
      name: 'Particles Land',
      time: 5.2,
      effectKind: 'particles',
      duration: 0.8,
      intensity: 0.9,
      color: 0xffcc44,
    },
    {
      id: 'evt_flash_meet',
      type: 'effect',
      name: 'Flash Meet',
      time: 7.5,
      effectKind: 'flash',
      duration: 0.3,
      intensity: 0.5,
      color: 0xffffff,
    },
    {
      id: 'evt_fade_outro',
      type: 'effect',
      name: 'Fade Outro',
      time: 9.2,
      effectKind: 'fade',
      duration: 0.8,
      intensity: 0.9,
      color: 0x000000,
    },
  ];

  return {
    id: `scene_sample_${Date.now()}`,
    name: 'Sample Scene — 10s Demo',
    duration: 10.0,
    objects: [mapObj, hero, friend, ...pixelObjects],
    camera: { keyframes: camera },
    events,
    tileMap: makeSampleTileMap(),
  };
}
