import type { Character, PixelHeroPalette, Project } from './types';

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

export const DEFAULT_PIXEL_HERO_PALETTE: Readonly<PixelHeroPalette> = {
  skin: '#f2c49b',
  shirt: '#3b82f6',
  pants: '#1e3a8a',
  boots: '#4b3621',
  hair: '#3b2a1a',
};

const HERO_ASSET_IDS = new Set(['px_body', 'px_head', 'px_arm', 'px_armLower', 'px_leg', 'px_legLower']);
const OUTLINE = '#111827';

export function getPixelHeroPalette(palette?: PixelHeroPalette): PixelHeroPalette {
  const colors = { ...DEFAULT_PIXEL_HERO_PALETTE };
  for (const key of Object.keys(colors) as (keyof PixelHeroPalette)[]) {
    const value = palette?.[key];
    if (typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)) colors[key] = value.toLowerCase();
  }
  return colors;
}

function shade(color: string, base: string, shaded: string): string {
  const channels = [1, 3, 5].map((offset) => {
    const channel = (hex: string) => parseInt(hex.slice(offset, offset + 2), 16);
    return Math.round((channel(color) * channel(shaded)) / channel(base)).toString(16).padStart(2, '0');
  });
  return `#${channels.join('')}`;
}

export function usesPixelHeroSprites(character: Character, assets: Project['assets']): boolean {
  return Object.values(character.bones).some(({ sprite }) =>
    sprite && HERO_ASSET_IDS.has(sprite.imageId) && Object.prototype.hasOwnProperty.call(assets, sprite.imageId)
  );
}

export function makePixelHeroAssets(palette?: PixelHeroPalette): Record<string, string> {
  const { skin, shirt, pants, boots, hair } = getPixelHeroPalette(palette);
  const skinShade = shade(skin, DEFAULT_PIXEL_HERO_PALETTE.skin, '#d9a273');
  const shirtShade = shade(shirt, DEFAULT_PIXEL_HERO_PALETTE.shirt, '#2563eb');
  return {
    px_body: svgToDataUrl(pixels(60, 24, [
      [0, 0, 60, 24, OUTLINE],
      [2, 2, 56, 20, shirt],
      [2, 14, 56, 8, shirtShade],
      [46, 4, 8, 4, skinShade],
    ])),
    px_head: svgToDataUrl(pixels(24, 24, [
      [0, 0, 24, 24, OUTLINE],
      [2, 2, 20, 20, skin],
      [2, 2, 20, 6, hair],
      [6, 10, 4, 4, OUTLINE],
      [14, 10, 4, 4, OUTLINE],
      [8, 17, 8, 2, skinShade],
    ])),
    px_arm: svgToDataUrl(pixels(20, 12, [
      [0, 0, 20, 12, OUTLINE],
      [2, 2, 18, 8, shirt],
    ])),
    px_armLower: svgToDataUrl(pixels(20, 12, [
      [0, 0, 20, 12, OUTLINE],
      [2, 2, 6, 8, shirtShade],
      [8, 2, 10, 8, skin],
    ])),
    px_leg: svgToDataUrl(pixels(20, 12, [
      [0, 0, 20, 12, OUTLINE],
      [2, 2, 18, 8, pants],
    ])),
    px_legLower: svgToDataUrl(pixels(24, 12, [
      [0, 0, 24, 12, OUTLINE],
      [2, 2, 12, 8, pants],
      [14, 2, 8, 8, boots],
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
  assign('legLowerL', 'px_legLower', 0);
  assign('legR', 'px_leg', 0);
  assign('legLowerR', 'px_legLower', 0);
  assign('body', 'px_body', 1);
  assign('armL', 'px_arm', 2);
  assign('armLowerL', 'px_armLower', 2);
  assign('armR', 'px_arm', 2);
  assign('armLowerR', 'px_armLower', 2);
  assign('head', 'px_head', 3);
}
