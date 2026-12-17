import type {
  Scene, SceneCharacterObject, SceneMapObject, Character,
  CameraKeyframe, SceneEvent, Easing
} from './types';

const DEFAULT_EASING: Easing = { type: 'easeInOut' };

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

export function makeSampleScene(
  mainChar: Character,
  secondChar: Character,
  mapAssetId: string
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

  const hero: SceneCharacterObject = {
    id: 'obj_hero',
    type: 'character',
    name: 'Hero',
    characterId: mainChar.id,
    clipId: 'walk',
    transform: { x: 400, y: 800, scale: 1.2, flipX: false },
    startTime: 0,
    zIndex: 10,
    path: [
      { time: 0.0, x: 400, y: 800, easing: { type: 'easeInOut' } },
      { time: 2.5, x: 900, y: 800, easing: { type: 'easeInOut' } },
      { time: 5.0, x: 1500, y: 800, easing: { type: 'easeInOut' } },
    ],
  };

  const friend: SceneCharacterObject = {
    id: 'obj_friend',
    type: 'character',
    name: 'Friend',
    characterId: secondChar.id,
    clipId: 'wave',
    transform: { x: 1200, y: 820, scale: 1.0, flipX: true },
    startTime: 0,
    zIndex: 11,
    path: [
      { time: 0.0, x: 1200, y: 820, easing: { type: 'easeInOut' } },
      { time: 2.0, x: 1500, y: 820, easing: { type: 'easeInOut' } },
      { time: 4.0, x: 1200, y: 820, easing: { type: 'easeInOut' } },
    ],
  };

  const camera: CameraKeyframe[] = [
    { time: 0.0, x: 400, y: 700, zoom: 1.0, easing: DEFAULT_EASING },
    { time: 2.5, x: 800, y: 700, zoom: 0.9, easing: DEFAULT_EASING },
    { time: 5.0, x: 1400, y: 700, zoom: 1.15, easing: DEFAULT_EASING },
    { time: 6.0, x: 1500, y: 700, zoom: 1.0, easing: DEFAULT_EASING },
  ];

  const events: SceneEvent[] = [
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
      id: 'evt_fade_outro',
      type: 'effect',
      name: 'Fade Outro',
      time: 5.5,
      effectKind: 'fade',
      duration: 0.6,
      intensity: 0.9,
      color: 0x000000,
    },
  ];

  return {
    id: `scene_sample_${Date.now()}`,
    name: 'Sample Scene',
    duration: 6.0,
    objects: [mapObj, hero, friend],
    camera: { keyframes: camera },
    events,
  };
}
