import type { Character } from './types';

function svgToDataUrl(svg: string): string {
  const utf8 = new TextEncoder().encode(svg);
  let binary = '';
  for (let i = 0; i < utf8.length; i++) binary += String.fromCharCode(utf8[i]);
  return `data:image/svg+xml;base64,${btoa(binary)}`;
}

function pixels(width: number, height: number, rects: [number, number, number, number, string][]): string {
  const body = rects
    .map(([x, y, w, h, fill]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`)
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${body}</svg>`;
}

const SKIN = '#f2c49b';
const SKIN_SHADE = '#d9a273';
const SHIRT = '#3b82f6';
const SHIRT_DARK = '#2563eb';
const PANTS = '#1e3a8a';
const BOOTS = '#4b3621';
const HAIR = '#3b2a1a';
const OUTLINE = '#111827';

export function makePixelHeroAssets(): Record<string, string> {
  return {
    px_body: svgToDataUrl(pixels(60, 24, [
      [0, 0, 60, 24, OUTLINE],
      [2, 2, 56, 20, SHIRT],
      [2, 14, 56, 8, SHIRT_DARK],
      [46, 4, 8, 4, SKIN_SHADE],
    ])),
    px_head: svgToDataUrl(pixels(24, 24, [
      [0, 0, 24, 24, OUTLINE],
      [2, 2, 20, 20, SKIN],
      [2, 2, 20, 6, HAIR],
      [6, 10, 4, 4, OUTLINE],
      [14, 10, 4, 4, OUTLINE],
      [8, 17, 8, 2, SKIN_SHADE],
    ])),
    px_arm: svgToDataUrl(pixels(36, 12, [
      [0, 0, 36, 12, OUTLINE],
      [2, 2, 24, 8, SHIRT],
      [26, 2, 8, 8, SKIN],
    ])),
    px_leg: svgToDataUrl(pixels(40, 12, [
      [0, 0, 40, 12, OUTLINE],
      [2, 2, 28, 8, PANTS],
      [30, 2, 8, 8, BOOTS],
    ])),
  };
}

export function attachPixelHeroSprites(character: Character): void {
  const assign = (boneId: string, imageId: string, zIndex: number) => {
    const bone = character.bones[boneId];
    if (!bone) return;
    bone.sprite = {
      imageId,
      scale: 1,
      rotation: 0,
      offset: { x: 0, y: 0 },
      pivot: { x: 0, y: 0.5 },
      zIndex,
    };
  };
  assign('legL', 'px_leg', 0);
  assign('legR', 'px_leg', 0);
  assign('body', 'px_body', 1);
  assign('armL', 'px_arm', 2);
  assign('armR', 'px_arm', 2);
  assign('head', 'px_head', 3);
}
