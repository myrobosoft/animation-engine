import { describe, expect, it, vi } from 'vitest';
import {
  DropboxStorageError,
  defaultDropboxPath,
  loadProjectFromDropbox,
  normalizeDropboxPath,
  saveProjectToDropbox,
  toAsciiJson,
  type DropboxFetch,
} from './dropboxStorage';
import { buildSampleProject } from './sampleLoader';
import { serialize } from './serialization';

type FetchInit = { method?: string; headers?: Record<string, string>; body?: string };

function response(status: number, body: unknown, raw?: string) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => raw ?? JSON.stringify(body),
  };
}

describe('dropbox storage helpers', () => {
  it('normalizes paths and builds default project paths', () => {
    expect(normalizeDropboxPath('animation-engine/demo.animproj')).toBe('/animation-engine/demo.animproj');
    expect(normalizeDropboxPath('/a\\b/c.animproj/')).toBe('/a/b/c.animproj');
    expect(() => normalizeDropboxPath('')).toThrow(DropboxStorageError);
    expect(() => normalizeDropboxPath('a/../b')).toThrow();
    expect(defaultDropboxPath('My Game!')).toBe('/animation-engine/my-game.animproj');
    expect(defaultDropboxPath('')).toBe('/animation-engine/project.animproj');
    expect(defaultDropboxPath('بازی من')).toBe('/animation-engine/بازی-من.animproj');
  });

  it('escapes unicode in Dropbox-API-Arg headers as ASCII JSON', () => {
    const ascii = toAsciiJson({ path: '/بازی/فایل.animproj' });
    expect(/^[\x20-\x7e]*$/.test(ascii)).toBe(true);
    expect(JSON.parse(ascii)).toEqual({ path: '/بازی/فایل.animproj' });
  });
});

describe('dropbox project save/load', () => {
  const project = buildSampleProject();

  it('uploads the serialized project with overwrite mode', async () => {
    const calls: { url: string; init?: FetchInit }[] = [];
    const fetcher = vi.fn(async (url: string, init?: FetchInit) => {
      calls.push({ url, init });
      return response(200, { rev: 'rev1', size: 123, path_display: '/animation-engine/demo.animproj' });
    }) as unknown as DropboxFetch;
    const result = await saveProjectToDropbox(project, 'animation-engine/demo.animproj', 'tok', fetcher);
    expect(result).toEqual({ path: '/animation-engine/demo.animproj', rev: 'rev1', size: 123 });
    expect(calls.length).toBe(1);
    expect(calls[0].url).toBe('https://content.dropboxapi.com/2/files/upload');
    expect(calls[0].init?.method).toBe('POST');
    expect(calls[0].init?.headers?.Authorization).toBe('Bearer tok');
    expect(calls[0].init?.headers?.['Content-Type']).toBe('application/octet-stream');
    const arg = JSON.parse(calls[0].init?.headers?.['Dropbox-API-Arg'] || '{}');
    expect(arg).toEqual({
      path: '/animation-engine/demo.animproj',
      mode: 'overwrite',
      autorename: false,
      mute: true,
    });
    const uploaded = JSON.parse(calls[0].init?.body || '{}');
    expect(uploaded.id).toBe(project.id);
    expect(uploaded.name).toBe(project.name);
    expect(calls[0].init?.body?.length).toBeGreaterThan(100);
  });

  it('downloads and deserializes a project from Dropbox', async () => {
    const content = serialize(project);
    const fetcher = vi.fn(async (url: string, init?: FetchInit) => {
      expect(url).toBe('https://content.dropboxapi.com/2/files/download');
      expect(init?.headers?.Authorization).toBe('Bearer secret');
      const arg = JSON.parse(init?.headers?.['Dropbox-API-Arg'] || '{}');
      expect(arg).toEqual({ path: '/animation-engine/demo.animproj' });
      return response(200, {}, content);
    }) as unknown as DropboxFetch;
    const loaded = await loadProjectFromDropbox('/animation-engine/demo.animproj', 'secret', fetcher);
    expect(loaded.id).toBe(project.id);
    expect(loaded.name).toBe(project.name);
    expect(loaded.characters.length).toBe(project.characters.length);
  });

  it('reports API errors and invalid input without leaking network calls', async () => {
    const fail = vi.fn(async () =>
      response(401, { error_summary: 'invalid_access_token/', error: { message: 'Invalid token' } })
    ) as unknown as DropboxFetch;
    await expect(saveProjectToDropbox(project, '/demo.animproj', 'bad', fail)).rejects.toMatchObject({
      status: 401,
      message: expect.stringContaining('invalid_access_token'),
    });
    const empty = vi.fn(async () => response(200, {}, '   ')) as unknown as DropboxFetch;
    await expect(loadProjectFromDropbox('/demo.animproj', 'tok', empty)).rejects.toThrow(/خالی/);
    const networkMock = vi.fn();
    const network = networkMock as unknown as DropboxFetch;
    await expect(saveProjectToDropbox(project, '/demo.animproj', '  ', network)).rejects.toThrow(/توکن/);
    await expect(loadProjectFromDropbox('', 'tok', network)).rejects.toThrow();
    expect(networkMock).not.toHaveBeenCalled();
  });
});
