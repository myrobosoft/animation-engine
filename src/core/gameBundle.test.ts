import { describe, expect, it } from 'vitest';
import { buildGameBundleFiles, exportGameBundleZip } from './gameBundle';
import { buildSampleProject } from './sampleLoader';

describe('game bundle', () => {
  it('builds a manifest with scene statistics and all bundle files', () => {
    const project = buildSampleProject();
    project.gameMusicStyle = 'calm';
    const { files, manifest } = buildGameBundleFiles(project);
    expect(files.map((f) => f.name)).toEqual(['game.html', 'project.json', 'manifest.json', 'README.txt']);
    expect(manifest.project).toBe(project.name);
    expect(manifest.scene).toBe(project.scenes.find((s) => s.id === project.activeSceneId)!.name);
    expect(manifest.counts.solids).toBeGreaterThan(0);
    expect(manifest.counts.coins).toBe(11);
    expect(manifest.counts.enemies).toBe(3);
    expect(manifest.counts.triggers).toBeGreaterThan(0);
    expect(manifest.musicStyle).toBe('calm');
    expect(manifest.htmlBytes).toBeGreaterThan(1000);

    const html = files.find((f) => f.name === 'game.html')!.content as string;
    expect(html).toContain('GAME_DATA');
    expect(html).toContain('"id":"calm"');
    const source = files.find((f) => f.name === 'project.json')!.content as string;
    const parsed = JSON.parse(source);
    expect(parsed.name).toBe(project.name);
    expect(parsed.gameMusicStyle).toBe('calm');
    const readme = files.find((f) => f.name === 'README.txt')!.content as string;
    expect(readme).toContain('Game Bundle');
    expect(readme).toContain(project.name);
  });

  it('produces a valid zip and throws without scenes', () => {
    const project = buildSampleProject();
    const zip = exportGameBundleZip(project);
    expect(zip[0]).toBe(0x50);
    expect(zip[1]).toBe(0x4b);
    const text = new TextDecoder().decode(zip);
    expect(text).toContain('game.html');
    expect(text).toContain('manifest.json');
    expect(text).toContain('project.json');
    expect(text).toContain('README.txt');
    expect(() => buildGameBundleFiles({ ...project, scenes: [], activeSceneId: '' })).toThrow();
  });

  it('uses the default music style when none is set', () => {
    const project = buildSampleProject();
    delete project.gameMusicStyle;
    const { manifest } = buildGameBundleFiles(project);
    expect(manifest.musicStyle).toBe('chiptune');
  });
});
