import type { CharacterPalette } from './types';

export const DEFAULT_CHARACTER_PALETTE: Required<CharacterPalette> = {
  bone: '#4a9eff',
  joint: '#ffcc00',
  outline: '#111111',
};

export interface CharacterPalettePreset {
  id: string;
  name: string;
  label: string;
  palette: Required<CharacterPalette>;
}

export const CHARACTER_PALETTE_PRESETS: CharacterPalettePreset[] = [
  { id: 'classic', name: 'Classic', label: 'کلاسیک آبی', palette: { bone: '#4a9eff', joint: '#ffcc00', outline: '#111111' } },
  { id: 'fire', name: 'Fire', label: 'آتشین', palette: { bone: '#ff5722', joint: '#ffd54f', outline: '#3e1a00' } },
  { id: 'nature', name: 'Nature', label: 'طبیعت', palette: { bone: '#4caf50', joint: '#c6ff00', outline: '#102a12' } },
  { id: 'ice', name: 'Ice', label: 'یخی', palette: { bone: '#4fc3f7', joint: '#e1f5fe', outline: '#0d2a3a' } },
  { id: 'shadow', name: 'Shadow', label: 'سایه', palette: { bone: '#7e57c2', joint: '#b388ff', outline: '#120a20' } },
  { id: 'gold', name: 'Gold', label: 'طلایی', palette: { bone: '#ffb300', joint: '#fff59d', outline: '#2b1d00' } },
  { id: 'rose', name: 'Rose', label: 'صورتی', palette: { bone: '#ec407a', joint: '#ffd1dc', outline: '#2a0a15' } },
];

function validHex(value: string | undefined): string | undefined {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : undefined;
}

/** پالت کاراکتر را با مقادیر پیش‌فرض تکمیل و مقادیر نامعتبر را اصلاح می‌کند. */
export function normalizeCharacterPalette(palette?: Partial<CharacterPalette> | null): Required<CharacterPalette> {
  return {
    bone: validHex(palette?.bone) ?? DEFAULT_CHARACTER_PALETTE.bone,
    joint: validHex(palette?.joint) ?? DEFAULT_CHARACTER_PALETTE.joint,
    outline: validHex(palette?.outline) ?? DEFAULT_CHARACTER_PALETTE.outline,
  };
}

/** رنگ hex را به عدد 0xRRGGBB برای PixiJS تبدیل می‌کند. */
export function parseHexColor(hex: string | undefined, fallback = 0xffffff): number {
  const value = validHex(hex);
  if (!value) return fallback;
  return parseInt(value.slice(1), 16);
}

export function getCharacterPalettePreset(id: string): CharacterPalettePreset | undefined {
  return CHARACTER_PALETTE_PRESETS.find((p) => p.id === id);
}
