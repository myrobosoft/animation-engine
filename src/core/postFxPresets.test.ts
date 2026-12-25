import { describe, expect, it } from 'vitest';
import { DEFAULT_POST_FX_ID, POST_FX_PRESETS, buildPostFxConfig, getPostFxPreset } from './postFxPresets';
import { buildSampleProject } from './sampleLoader';
import { buildGameData, exportToGameHTML } from './gameExporter';

describe('game post-processing presets', () => {
  it('provides 6+ distinct presets with valid flags', () => {
    expect(POST_FX_PRESETS.length).toBeGreaterThanOrEqual(6);
    const ids = new Set(POST_FX_PRESETS.map((p) => p.id));
    expect(ids.size).toBe(POST_FX_PRESETS.length);
    for (const preset of POST_FX_PRESETS) {
      expect(preset.label.length).toBeGreaterThan(0);
      expect(preset.description.length).toBeGreaterThan(0);
      expect(typeof preset.bloom).toBe('boolean');
      expect(typeof preset.vignette).toBe('boolean');
      expect(typeof preset.scanlines).toBe('boolean');
      expect(typeof preset.grain).toBe('boolean');
      expect(typeof preset.dithering).toBe('boolean');
    }
    const effects = new Set(POST_FX_PRESETS.flatMap((p) => [p.bloom && 'bloom', p.vignette && 'vignette', p.scanlines && 'scan', p.grain && 'grain', p.dithering && 'dither']).filter(Boolean));
    expect(effects.size).toBe(5);
    expect(getPostFxPreset('ps1').dithering).toBe(true);
    expect(getPostFxPreset('ps1_crt').scanlines).toBe(true);
    expect(getPostFxPreset(undefined).id).toBe(DEFAULT_POST_FX_ID);
    expect(getPostFxPreset('unknown').id).toBe(DEFAULT_POST_FX_ID);
    expect(getPostFxPreset('bloom').bloom).toBe(true);
  });

  it('builds configs and embeds the selected preset into game data and HTML', () => {
    expect(buildPostFxConfig('retro')).toEqual({
      id: 'retro',
      name: 'Retro',
      bloom: true,
      vignette: true,
      scanlines: true,
      grain: true,
      dithering: false,
    });
    expect(buildPostFxConfig(undefined).id).toBe(DEFAULT_POST_FX_ID);

    const project = buildSampleProject();
    const scene = project.scenes.find((s) => s.id === project.activeSceneId)!;
    expect(buildGameData(project, scene).postFx.id).toBe(DEFAULT_POST_FX_ID);

    project.gamePostFx = 'cinematic';
    const data = buildGameData(project, scene);
    expect(data.postFx).toEqual({ id: 'cinematic', name: 'Cinematic', bloom: true, vignette: true, scanlines: false, grain: true, dithering: false });

    const html = exportToGameHTML(project);
    expect(html).toContain('applyPostFx');
    expect(html).toContain('GAME_DATA.postFx');
    expect(html).toContain('"id":"cinematic"');
    expect(html).toContain('offCanvas');
  });
});
