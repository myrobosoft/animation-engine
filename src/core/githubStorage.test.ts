import { describe, expect, it, vi } from 'vitest';
import {
  GitHubStorageError,
  decodeBase64,
  defaultProjectRepoPath,
  encodeBase64,
  loadProjectFromGitHub,
  normalizeRepoPath,
  parseGitHubRepo,
  saveProjectToGitHub,
  type FetchLike,
} from './githubStorage';
import { buildSampleProject } from './sampleLoader';
import { serialize } from './serialization';

type FetchInit = { method?: string; headers?: Record<string, string>; body?: string };

function jsonResponse(status: number, body: unknown): Awaited<ReturnType<FetchLike>> {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  };
}

describe('github storage helpers', () => {
  it('parses repository input formats and validates names', () => {
    expect(parseGitHubRepo('owner/repo')).toEqual({ owner: 'owner', repo: 'repo' });
    expect(parseGitHubRepo('https://github.com/myrobosoft/animation-engine.git')).toEqual({
      owner: 'myrobosoft',
      repo: 'animation-engine',
    });
    expect(parseGitHubRepo('  acme/my.project/  ')).toEqual({ owner: 'acme', repo: 'my.project' });
    expect(() => parseGitHubRepo('justowner')).toThrow(GitHubStorageError);
    expect(() => parseGitHubRepo('bad owner/repo')).toThrow();
    expect(() => parseGitHubRepo('../repo')).toThrow();
  });

  it('normalizes repo paths and builds default project paths', () => {
    expect(normalizeRepoPath('/projects//demo.animproj')).toBe('projects/demo.animproj');
    expect(normalizeRepoPath('a\\b\\c.json')).toBe('a/b/c.json');
    expect(() => normalizeRepoPath('')).toThrow();
    expect(() => normalizeRepoPath('a/../b')).toThrow();
    expect(defaultProjectRepoPath('My Game!')).toBe('projects/my-game.animproj');
    expect(defaultProjectRepoPath('')).toBe('projects/project.animproj');
    expect(defaultProjectRepoPath('بازی من')).toBe('projects/بازی-من.animproj');
  });

  it('round-trips utf-8 base64 including unicode and emoji', () => {
    for (const text of ['', 'hello', 'سلام دنیا 🎮', JSON.stringify({ a: 'مقدار', n: 42 })]) {
      expect(decodeBase64(encodeBase64(text))).toBe(text);
    }
    expect(encodeBase64('Hi')).toBe('SGk=');
    expect(decodeBase64('SGVsbG8=')).toBe('Hello');
    expect(decodeBase64('SGVs\nbG8=')).toBe('Hello');
  });
});

describe('github project save/load', () => {
  const project = buildSampleProject();
  const config = { owner: 'acme', repo: 'games', branch: 'main', path: 'projects/demo.animproj' };

  it('creates a new file when it does not exist yet', async () => {
    const calls: { url: string; method?: string; headers?: Record<string, string>; body?: string }[] = [];
    const fetcher = vi.fn(async (url: string, init?: FetchInit) => {
      calls.push({ url, method: init?.method, headers: init?.headers, body: init?.body });
      if (init?.method === 'GET') return jsonResponse(404, { message: 'Not Found' });
      return jsonResponse(201, {
        commit: { sha: 'abc123' },
        content: { html_url: 'https://github.com/acme/games/blob/main/projects/demo.animproj' },
      });
    }) as unknown as FetchLike;
    const result = await saveProjectToGitHub(project, config, 'tok_123', fetcher);
    expect(result).toEqual({
      commitSha: 'abc123',
      htmlUrl: 'https://github.com/acme/games/blob/main/projects/demo.animproj',
      path: 'projects/demo.animproj',
      branch: 'main',
      created: true,
    });
    expect(calls.length).toBe(2);
    expect(calls[0].method).toBe('GET');
    expect(calls[0].url).toBe(
      'https://api.github.com/repos/acme/games/contents/projects/demo.animproj?ref=main'
    );
    expect(calls[0].headers?.Authorization).toBe('Bearer tok_123');
    expect(calls[1].method).toBe('PUT');
    expect(calls[1].url).toBe('https://api.github.com/repos/acme/games/contents/projects/demo.animproj');
    const body = JSON.parse(calls[1].body!);
    expect(body.branch).toBe('main');
    expect(body.sha).toBeUndefined();
    expect(body.message).toContain(project.name);
    const decoded = JSON.parse(decodeBase64(body.content));
    expect(decoded.id).toBe(project.id);
    expect(decoded.name).toBe(project.name);
    expect(decoded.characters.length).toBe(project.characters.length);
    expect(serialize(project).length).toBeGreaterThan(100);
  });

  it('updates an existing file using its sha', async () => {
    const bodies: Record<string, unknown>[] = [];
    const fetcher = vi.fn(async (_url: string, init?: FetchInit) => {
      if (init?.method === 'GET') return jsonResponse(200, { sha: 'oldsha' });
      bodies.push(JSON.parse(init?.body || '{}'));
      return jsonResponse(200, { commit: { sha: 'newsha' }, content: {} });
    }) as unknown as FetchLike;
    const result = await saveProjectToGitHub(project, { ...config, branch: 'dev' }, 't', fetcher);
    expect(result.created).toBe(false);
    expect(result.commitSha).toBe('newsha');
    expect(bodies[0].sha).toBe('oldsha');
    expect(bodies[0].branch).toBe('dev');
    expect(result.htmlUrl).toContain('/blob/dev/projects/demo.animproj');
  });

  it('loads and deserializes a project, tolerating newlines in base64', async () => {
    const content = encodeBase64(serialize(project));
    const wrapped = content.replace(/(.{60})/g, '$1\n');
    const fetcher = vi.fn(async (url: string, init?: FetchInit) => {
      expect(url).toContain('/repos/acme/games/contents/projects/demo.animproj?ref=main');
      expect(init?.method).toBe('GET');
      expect(init?.headers?.Authorization).toBe('Bearer secret');
      return jsonResponse(200, { content: wrapped, encoding: 'base64' });
    }) as unknown as FetchLike;
    const loaded = await loadProjectFromGitHub(config, 'secret', fetcher);
    expect(loaded.name).toBe(project.name);
    expect(loaded.characters.length).toBe(project.characters.length);
    expect(loaded.scenes.length).toBe(project.scenes.length);
  });

  it('reports HTTP errors with status and message', async () => {
    const fail = vi.fn(async () => jsonResponse(401, { message: 'Bad credentials' })) as unknown as FetchLike;
    await expect(saveProjectToGitHub(project, config, 'bad', fail)).rejects.toMatchObject({
      status: 401,
      message: expect.stringContaining('Bad credentials'),
    });
    const missing = vi.fn(async () => jsonResponse(404, { message: 'Not Found' })) as unknown as FetchLike;
    await expect(loadProjectFromGitHub(config, 'tok', missing)).rejects.toMatchObject({ status: 404 });
    const malformed = vi.fn(async () => jsonResponse(200, { encoding: 'utf-8', content: 'x' })) as unknown as FetchLike;
    // encoding غیر base64 باید رد شود
    await expect(loadProjectFromGitHub(config, 'tok', malformed)).rejects.toThrow(GitHubStorageError);
  });

  it('rejects empty tokens and invalid paths before calling the network', async () => {
    const fetcherMock = vi.fn();
    const fetcher = fetcherMock as unknown as FetchLike;
    await expect(saveProjectToGitHub(project, config, '  ', fetcher)).rejects.toThrow(/توکن/);
    await expect(loadProjectFromGitHub(config, '', fetcher)).rejects.toThrow(/توکن/);
    await expect(saveProjectToGitHub(project, { ...config, path: '../x' }, 'tok', fetcher)).rejects.toThrow();
    expect(fetcherMock).not.toHaveBeenCalled();
  });
});
