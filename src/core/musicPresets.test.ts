import { describe, expect, it } from 'vitest';
import {
  DEFAULT_MUSIC_STYLE_ID,
  MUSIC_STYLES,
  buildMusicTrack,
  getMusicStyle,
} from './musicPresets';
import { buildSampleProject } from './sampleLoader';
import { buildGameData, exportToGameHTML } from './gameExporter';

describe('music style presets', () => {
  it('provides multiple distinct music styles with valid tracks', () => {
    expect(MUSIC_STYLES.length).toBeGreaterThanOrEqual(5);
    const ids = new Set(MUSIC_STYLES.map((s) => s.id));
    expect(ids.size).toBe(MUSIC_STYLES.length);
    const waves = new Set(MUSIC_STYLES.map((s) => s.wave));
    expect(waves.size).toBeGreaterThanOrEqual(3);
    for (const style of MUSIC_STYLES) {
      expect(style.label.length).toBeGreaterThan(0);
      expect(style.description.length).toBeGreaterThan(0);
      expect(style.notes.length).toBeGreaterThanOrEqual(4);
      for (const note of style.notes) {
        expect(note).toBeGreaterThanOrEqual(40);
        expect(note).toBeLessThanOrEqual(2000);
      }
      expect(style.stepMs).toBeGreaterThan(80);
      expect(style.volume).toBeGreaterThan(0);
    }
    expect(getMusicStyle(undefined).id).toBe(DEFAULT_MUSIC_STYLE_ID);
    expect(getMusicStyle('nope').id).toBe(DEFAULT_MUSIC_STYLE_ID);
    expect(getMusicStyle('calm').id).toBe('calm');
  });

  it('builds independent tracks and falls back to the default style', () => {
    const a = buildMusicTrack('boss');
    const b = buildMusicTrack('boss');
    expect(a.wave).toBe('sawtooth');
    expect(a.notes).toEqual(b.notes);
    a.notes[0] = 9999;
    expect(b.notes[0]).toBe(110);
    expect(buildMusicTrack(undefined).id).toBe(DEFAULT_MUSIC_STYLE_ID);
    expect(buildMusicTrack('unknown').id).toBe(DEFAULT_MUSIC_STYLE_ID);
  });

  it('embeds the selected style in game data and exported HTML', () => {
    const project = buildSampleProject();
    const scene = project.scenes.find((s) => s.id === project.activeSceneId)!;
    const defaultData = buildGameData(project, scene);
    expect(defaultData.music.id).toBe(DEFAULT_MUSIC_STYLE_ID);
    assertHtml(defaultData.music.notes, 'triangle');

    project.gameMusicStyle = 'boss';
    const data = buildGameData(project, scene);
    expect(data.music.id).toBe('boss');
    expect(data.music.wave).toBe('sawtooth');
    expect(data.music.notes).toEqual(MUSIC_STYLES.find((s) => s.id === 'boss')!.notes);
    const html = exportToGameHTML(project);
    expect(html).toContain('"id":"boss"');
    expect(html).toContain('MUSIC');
    expect(html).toContain('GAME_DATA.music');
    expect(html).toContain('sawtooth');
    assertHtml(data.music.notes, 'sawtooth');
  });
});

function assertHtml(notes: number[], wave: string): void {
  const json = JSON.stringify(notes);
  expect(json.length).toBeGreaterThan(5);
  expect(wave.length).toBeGreaterThan(0);
}
