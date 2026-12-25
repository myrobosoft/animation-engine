import { describe, expect, it } from 'vitest';
import {
  DEFAULT_LIGHTING_ID,
  LIGHTING_PRESETS,
  buildLightingConfig,
  getLightingPreset,
  hexToRgb,
} from './lightingPresets';
import { buildSampleProject } from './sampleLoader';
import { buildGameData, exportToGameHTML } from './gameExporter';

describe('game lighting presets', () => {
  it('provides 6+ valid presets covering fog and flat shading', () => {
    expect(LIGHTING_PRESETS.length).toBeGreaterThanOrEqual(6);
    const ids = new Set(LIGHTING_PRESETS.map((p) => p.id));
    expect(ids.size).toBe(LIGHTING_PRESETS.length);
    let fogged = 0;
    let flat = 0;
    for (const preset of LIGHTING_PRESETS) {
      expect(preset.label.length).toBeGreaterThan(0);
      expect(preset.description.length).toBeGreaterThan(0);
      expect(preset.ambient).toMatch(/^#[0-9a-f]{6}$/i);
      expect(preset.fogColor).toMatch(/^#[0-9a-f]{6}$/i);
      expect(preset.fogDensity).toBeGreaterThanOrEqual(0);
      expect(preset.fogDensity).toBeLessThanOrEqual(1);
      if (preset.fogDensity > 0) fogged++;
      if (preset.flatShading) flat++;
    }
    expect(fogged).toBeGreaterThanOrEqual(4);
    expect(flat).toBeGreaterThanOrEqual(2);
    expect(getLightingPreset(undefined).id).toBe(DEFAULT_LIGHTING_ID);
    expect(getLightingPreset('nope').id).toBe(DEFAULT_LIGHTING_ID);
    expect(getLightingPreset('fog').fogDensity).toBeGreaterThan(0.3);
  });

  it('converts hex colors and builds complete configs with fallbacks', () => {
    expect(hexToRgb('#ff8000')).toEqual([255, 128, 0]);
    expect(hexToRgb('#000000')).toEqual([0, 0, 0]);
    expect(hexToRgb('invalid')).toEqual([255, 255, 255]);
    expect(hexToRgb(undefined)).toEqual([255, 255, 255]);
    expect(buildLightingConfig(undefined)).toEqual({
      id: 'none',
      name: 'None',
      ambient: '#ffffff',
      fogRgb: [255, 255, 255],
      fogDensity: 0,
      flatShading: false,
    });
    expect(buildLightingConfig('cave')).toEqual({
      id: 'cave',
      name: 'Cave',
      ambient: '#5a6378',
      fogRgb: [5, 7, 12],
      fogDensity: 0.65,
      flatShading: true,
    });
  });

  it('embeds lighting config in game data and applies it in exported HTML', () => {
    const project = buildSampleProject();
    const scene = project.scenes.find((s) => s.id === project.activeSceneId)!;
    expect(buildGameData(project, scene).lighting.id).toBe(DEFAULT_LIGHTING_ID);

    project.gameLighting = 'sunset';
    const data = buildGameData(project, scene);
    expect(data.lighting.id).toBe('sunset');
    expect(data.lighting.fogRgb).toEqual([255, 138, 92]);
    expect(data.lighting.flatShading).toBe(false);

    const html = exportToGameHTML(project);
    expect(html).toContain('applyLighting');
    expect(html).toContain('GAME_DATA.lighting');
    expect(html).toContain('"id":"sunset"');
    expect(html).toContain('globalCompositeOperation');
    expect(html).toContain('createLinearGradient');
    // applyLighting قبل از applyPostFx صدا زده می‌شود
    expect(html.indexOf('applyLighting();')).toBeLessThan(html.indexOf('applyPostFx();'));
  });
});
