import { describe, expect, it } from 'vitest';
import { buildGodotProject, exportGodotZip } from './godotExporter';
import { buildSampleProject } from './sampleLoader';
import { createProject } from './serialization';
import { makePixelHero } from './sampleCharacters';

describe('godot exporter', () => {
  it('builds project.godot, main.tscn and game.gd for the active scene', () => {
    const project = buildSampleProject();
    const files = buildGodotProject(project);
    expect(files['project.godot']).toContain('run/main_scene="res://main.tscn"');
    expect(files['project.godot']).toContain('config/name="Sample Project"');
    expect(files['main.tscn']).toContain('path="res://game.gd"');
    expect(files['main.tscn']).toContain('type="Node2D"');

    const gd = files['game.gd'];
    expect(gd).toContain('extends Node2D');
    expect(gd).toContain('var DATA = JSON.parse_string("');
    expect(gd).toContain('func _ready()');
    expect(gd).toContain('func _physics_process(delta: float)');
    expect(gd).toContain('move_and_slide()');
    expect(gd).toContain('STOMP_SCORE');
    expect(gd).toContain('KEY_SHIFT');
    expect(gd).toContain('reload_current_scene()');
  });

  it('embeds solids, player start, coins and enemies as valid escaped JSON', () => {
    const project = buildSampleProject();
    const gd = buildGodotProject(project)['game.gd'];
    const match = gd.match(/^var DATA = JSON\.parse_string\("(.+)"\)$/m);
    expect(match).toBeTruthy();
    const raw = match![1].replace(/\\"/g, '"').replace(/\\\\/g, '\\');
    const data = JSON.parse(raw);
    expect(data.solids.length).toBeGreaterThan(0);
    expect(data.playerStart).toEqual({ x: 0, y: 272 });
    expect(data.coins.length).toBe(11);
    expect(data.enemies.length).toBe(3);
    expect(data.enemies[0]).toHaveProperty('minX');
  });

  it('escapes project names with quotes and newlines', () => {
    const project = createProject('My "Game"\nNext', makePixelHero());
    const files = buildGodotProject(project);
    expect(files['project.godot']).toContain('config/name="My \\"Game\\"\\nNext"');
  });

  it('throws when the project has no scenes and zips files otherwise', () => {
    const project = createProject('Zip Game', makePixelHero());
    const zip = exportGodotZip(project);
    expect(zip[0]).toBe(0x50); // P
    expect(zip[1]).toBe(0x4b); // K
    const text = new TextDecoder().decode(zip);
    expect(text).toContain('project.godot');
    expect(text).toContain('main.tscn');
    expect(text).toContain('game.gd');
    expect(() => buildGodotProject({ ...project, scenes: [], activeSceneId: '' })).toThrow();
  });
});
