import { describe, expect, it } from 'vitest';
import {
  base64UrlDecode,
  base64UrlEncode,
  buildShareUrl,
  decodeShareToken,
  encodeShareToken,
  readShareToken,
} from './share';
import { buildProjectZip } from './projectBundle';
import { buildSampleProject } from './sampleLoader';
import { createProject } from './serialization';
import { makePixelHero } from './sampleCharacters';

describe('share links', () => {
  it('round-trips base64url with utf-8 text and all byte lengths', () => {
    for (const text of ['', 'a', 'ab', 'abc', 'سلام دنیا 🌍', 'x'.repeat(100)]) {
      const bytes = new TextEncoder().encode(text);
      const encoded = base64UrlEncode(bytes);
      expect(encoded).toMatch(/^[A-Za-z0-9_-]*$/);
      expect(new TextDecoder().decode(base64UrlDecode(encoded))).toBe(text);
    }
  });

  it('encodes and decodes a project token', () => {
    const project = buildSampleProject();
    project.name = 'پروژهٔ اشتراکی';
    const token = encodeShareToken(project);
    const decoded = decodeShareToken(token);
    expect(decoded.name).toBe('پروژهٔ اشتراکی');
    expect(decoded.characters.length).toBe(project.characters.length);
    expect(decoded.scenes.length).toBe(project.scenes.length);
    expect(decoded.assets['snd_jump']).toBe(project.assets['snd_jump']);
    expect(() => decodeShareToken('')).toThrow();
    expect(() => decodeShareToken('!!!')).toThrow();
  });

  it('builds a share URL and reads its token from the hash', () => {
    const project = createProject('Shared', makePixelHero());
    const url = buildShareUrl(project, 'https://example.com/app/?x=1#old', 'p');
    expect(url.startsWith('https://example.com/app/?x=1#p=')).toBe(true);
    const hash = url.slice(url.indexOf('#'));
    const token = readShareToken(hash);
    expect(token).toBeTruthy();
    expect(decodeShareToken(token!).name).toBe('Shared');
    expect(readShareToken('#other=1&p=abc')).toBe('abc');
    expect(readShareToken('')).toBeNull();
    expect(readShareToken('#z=1')).toBeNull();
  });
});

describe('project zip bundle', () => {
  it('contains project.json, manifest.json, README and raw assets', () => {
    const project = buildSampleProject();
    const zip = buildProjectZip(project);
    const text = new TextDecoder().decode(zip);
    expect(text).toContain('project.json');
    expect(text).toContain('manifest.json');
    expect(text).toContain('README.txt');
    expect(text).toContain('assets/snd_jump.wav');
    expect(text).toContain('"kind": "audio"');
    expect(zip[0]).toBe(0x50);
    expect(zip[1]).toBe(0x4b);
  });
});
