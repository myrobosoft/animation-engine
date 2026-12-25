import { describe, expect, it } from 'vitest';
import { buildUnityProject, exportUnityZip } from './unityExporter';
import { buildSampleProject } from './sampleLoader';

describe('unity exporter', () => {
  it('builds GameBootstrap.cs plus meta, settings and readme', () => {
    const project = buildSampleProject();
    const files = buildUnityProject(project);
    const script = files['Assets/Scripts/GameBootstrap.cs'];
    expect(script).toContain('public class GameBootstrap : MonoBehaviour');
    expect(script).toContain('const string Json = "');
    expect(script).toContain('void Start()');
    expect(script).toContain('void Update()');
    expect(script).toContain('GRAVITY');
    expect(script).toContain('KeyCode.Space');
    expect(script).toContain('KeyCode.R');
    expect(script).toContain('STOMP_SCORE');
    expect(script).toContain('OnGUI()');
    expect(files['Assets/Scripts/GameBootstrap.cs.meta']).toContain('guid:');
    expect(files['ProjectSettings/ProjectVersion.txt']).toContain('m_EditorVersion: 2022.3');
    expect(files['README.txt']).toContain('Animation Engine - Unity export');
    expect(JSON.parse(files['Packages/manifest.json']).dependencies['com.unity.modules.physics2d']).toBe('1.0.0');
  });

  it('embeds valid escaped scene data in the C# constant', () => {
    const project = buildSampleProject();
    const script = buildUnityProject(project)['Assets/Scripts/GameBootstrap.cs'];
    const match = script.match(/const string Json = "(.+)";/);
    expect(match).toBeTruthy();
    const raw = match![1].replace(/\\"/g, '"').replace(/\\\\/g, '\\');
    const data = JSON.parse(raw);
    expect(data.solids.length).toBeGreaterThan(0);
    expect(data.playerStart).toEqual({ x: 0, y: 272 });
    expect(data.coins.length).toBe(11);
    expect(data.enemies.length).toBe(3);
    expect(data.enemies[0]).toHaveProperty('maxX');
  });

  it('throws when there are no scenes and zips files otherwise', () => {
    const project = buildSampleProject();
    const zip = exportUnityZip(project);
    expect(zip[0]).toBe(0x50);
    expect(zip[1]).toBe(0x4b);
    const text = new TextDecoder().decode(zip);
    expect(text).toContain('Assets/Scripts/GameBootstrap.cs');
    expect(text).toContain('ProjectSettings/ProjectVersion.txt');
    expect(text).toContain('README.txt');
    expect(() => buildUnityProject({ ...project, scenes: [], activeSceneId: '' })).toThrow();
  });
});
