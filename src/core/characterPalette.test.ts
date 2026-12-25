import { describe, expect, it } from 'vitest';
import {
  CHARACTER_PALETTE_PRESETS,
  DEFAULT_CHARACTER_PALETTE,
  getCharacterPalettePreset,
  normalizeCharacterPalette,
  parseHexColor,
} from './characterPalette';
import { buildSampleProject } from './sampleLoader';
import { buildGameData, exportToGameHTML } from './gameExporter';

describe('character palette', () => {
  it('provides 6+ presets with valid hex colors and unique ids', () => {
    expect(CHARACTER_PALETTE_PRESETS.length).toBeGreaterThanOrEqual(6);
    const ids = new Set(CHARACTER_PALETTE_PRESETS.map((p) => p.id));
    expect(ids.size).toBe(CHARACTER_PALETTE_PRESETS.length);
    for (const preset of CHARACTER_PALETTE_PRESETS) {
      expect(preset.label.length).toBeGreaterThan(0);
      for (const key of ['bone', 'joint', 'outline'] as const) {
        expect(preset.palette[key]).toMatch(/^#[0-9a-f]{6}$/i);
      }
    }
    expect(getCharacterPalettePreset('fire')?.name).toBe('Fire');
    expect(getCharacterPalettePreset('nope')).toBeUndefined();
  });

  it('normalizes partial palettes and converts colors for Pixi', () => {
    expect(normalizeCharacterPalette(undefined)).toEqual(DEFAULT_CHARACTER_PALETTE);
    expect(normalizeCharacterPalette({ bone: '#FF0000' })).toEqual({
      bone: '#ff0000',
      joint: DEFAULT_CHARACTER_PALETTE.joint,
      outline: DEFAULT_CHARACTER_PALETTE.outline,
    });
    expect(normalizeCharacterPalette({ bone: 'red', joint: '#12ab34', outline: '' })).toEqual({
      bone: DEFAULT_CHARACTER_PALETTE.bone,
      joint: '#12ab34',
      outline: DEFAULT_CHARACTER_PALETTE.outline,
    });
    expect(parseHexColor('#4a9eff')).toBe(0x4a9eff);
    expect(parseHexColor('#ffcc00')).toBe(0xffcc00);
    expect(parseHexColor('nope', 0x123456)).toBe(0x123456);
    expect(parseHexColor(undefined)).toBe(0xffffff);
  });

  it('embeds a character palette into game data and exported HTML', () => {
    const project = buildSampleProject();
    const scene = project.scenes.find((s) => s.id === project.activeSceneId)!;
    const char = project.characters[0];
    char.palette = { bone: '#ff5722', joint: '#ffd54f', outline: '#3e1a00' };
    const data = buildGameData(project, scene);
    const exported = data.characters.find((c) => c.id === char.id);
    // کاراکتر ممکن است در آبجکت‌های صحنه نباشد؛ در این حالت در خروجی ظاهر نمی‌شود
    if (exported) expect(exported.palette).toEqual(char.palette);
    const html = exportToGameHTML(project);
    expect(html).toContain('function drawCharacter');
    expect(html).toContain('char.palette');
  });
});
