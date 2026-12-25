import type { Project } from './types';
import { deserialize, serialize } from './serialization';

/** تنظیمات ذخیره‌سازی پروژه در مخزن GitHub از طریق Contents API. */
export interface GitHubConfig {
  owner: string;
  repo: string;
  branch?: string;
  path: string;
}

export interface GitHubSaveResult {
  commitSha: string;
  htmlUrl: string;
  path: string;
  branch: string;
  created: boolean;
}

export type FetchLike = (
  input: string,
  init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
  }
) => Promise<{
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
  text(): Promise<string>;
}>;

export class GitHubStorageError extends Error {
  status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.name = 'GitHubStorageError';
    this.status = status;
  }
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** کدگذاری Base64 سازگار با UTF-8 (بدون وابستگی به Buffer یا btoa). */
export function encodeBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    out += B64[a >> 2];
    out += B64[((a & 3) << 4) | (b >> 4)];
    out += i + 1 < bytes.length ? B64[((b & 15) << 2) | (c >> 6)] : '=';
    out += i + 2 < bytes.length ? B64[c & 63] : '=';
  }
  return out;
}

export function decodeBase64(base64: string): string {
  const clean = base64.replace(/[^A-Za-z0-9+/]/g, '');
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const ch of clean) {
    const value = B64.indexOf(ch);
    if (value < 0) continue;
    buffer = (buffer << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 0xff);
    }
  }
  return new TextDecoder().decode(new Uint8Array(bytes));
}

/** ورودی «owner/repo» یا URL مخزن GitHub را به owner/repo تبدیل می‌کند. */
export function parseGitHubRepo(input: string): { owner: string; repo: string } {
  const raw = input.trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/i, '');
  const parts = raw.split('/').filter(Boolean);
  if (parts.length < 2) throw new GitHubStorageError('قالب مخزن باید owner/repo باشد');
  const owner = parts[0];
  const repo = parts[1];
  const valid = /^[A-Za-z0-9_.-]+$/;
  if (!valid.test(owner) || !valid.test(repo) || owner === '.' || owner === '..' || repo === '.' || repo === '..') {
    throw new GitHubStorageError('نام owner یا repo نامعتبر است');
  }
  return { owner, repo };
}

/** مسیر فایل را پاک‌سازی می‌کند و از خروج از مخزن جلوگیری می‌کند. */
export function normalizeRepoPath(path: string): string {
  const clean = path.trim().replace(/\\/g, '/').replace(/^\/+/, '');
  const parts = clean.split('/').filter((p) => p.length > 0);
  if (parts.length === 0) throw new GitHubStorageError('مسیر فایل در مخزن خالی است');
  if (parts.some((p) => p === '.' || p === '..')) {
    throw new GitHubStorageError('مسیر فایل نامعتبر است');
  }
  return parts.join('/');
}

/** نام فایل پیش‌فرض بر اساس نام پروژه. */
export function defaultProjectRepoPath(projectName: string): string {
  const slug = (projectName || 'project')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06ff_-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'project';
  return `projects/${slug}.animproj`;
}

function requireToken(token: string): string {
  const clean = token.trim();
  if (!clean) throw new GitHubStorageError('توکن GitHub وارد نشده است');
  return clean;
}

function contentsUrl(config: GitHubConfig, filePath: string, includeRef: boolean): string {
  const branch = (config.branch || 'main').trim() || 'main';
  const encoded = filePath.split('/').map(encodeURIComponent).join('/');
  const ref = includeRef ? `?ref=${encodeURIComponent(branch)}` : '';
  return `https://api.github.com/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(
    config.repo
  )}/contents/${encoded}${ref}`;
}

function headersFor(token: string, withContentType: boolean): Record<string, string> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (withContentType) headers['Content-Type'] = 'application/json';
  return headers;
}

async function errorFromResponse(res: { status: number; text(): Promise<string> }, fallback: string): Promise<GitHubStorageError> {
  let detail = '';
  try {
    const raw = await res.text();
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as { message?: string };
        detail = parsed.message || raw;
      } catch {
        detail = raw;
      }
    }
  } catch {
    detail = '';
  }
  const suffix = detail ? `: ${detail}` : '';
  return new GitHubStorageError(`${fallback} (HTTP ${res.status})${suffix}`, res.status);
}

/** پروژه را در مخزن GitHub ذخیره (یا به‌روزرسانی) می‌کند. */
export async function saveProjectToGitHub(
  project: Project,
  config: GitHubConfig,
  token: string,
  fetcher: FetchLike = fetch as unknown as FetchLike
): Promise<GitHubSaveResult> {
  const authToken = requireToken(token);
  const filePath = normalizeRepoPath(config.path);
  const branch = (config.branch || 'main').trim() || 'main';
  const url = contentsUrl(config, filePath, true);

  let sha: string | undefined;
  const head = await fetcher(url, { method: 'GET', headers: headersFor(authToken, false) });
  if (head.ok) {
    const existing = (await head.json()) as { sha?: string };
    sha = existing.sha;
  } else if (head.status !== 404) {
    throw await errorFromResponse(head, 'خواندن فایل موجود از GitHub ناموفق بود');
  }

  const body: Record<string, unknown> = {
    message: `${sha ? 'Update' : 'Add'} animation project: ${project.name || 'project'}`,
    content: encodeBase64(serialize(project)),
    branch,
  };
  if (sha) body.sha = sha;

  const put = await fetcher(contentsUrl(config, filePath, false), {
    method: 'PUT',
    headers: headersFor(authToken, true),
    body: JSON.stringify(body),
  });
  if (!put.ok) throw await errorFromResponse(put, 'ذخیره در GitHub ناموفق بود');
  const result = (await put.json()) as {
    commit?: { sha?: string };
    content?: { html_url?: string };
  };
  return {
    commitSha: result.commit?.sha || '',
    htmlUrl: result.content?.html_url || `https://github.com/${config.owner}/${config.repo}/blob/${branch}/${filePath}`,
    path: filePath,
    branch,
    created: !sha,
  };
}

/** پروژه را از مخزن GitHub بارگذاری می‌کند. */
export async function loadProjectFromGitHub(
  config: GitHubConfig,
  token: string,
  fetcher: FetchLike = fetch as unknown as FetchLike
): Promise<Project> {
  const authToken = requireToken(token);
  const filePath = normalizeRepoPath(config.path);
  const res = await fetcher(contentsUrl(config, filePath, true), {
    method: 'GET',
    headers: headersFor(authToken, false),
  });
  if (!res.ok) throw await errorFromResponse(res, 'بارگذاری از GitHub ناموفق بود');
  const payload = (await res.json()) as { content?: string; encoding?: string };
  if (!payload.content || (payload.encoding && payload.encoding !== 'base64')) {
    throw new GitHubStorageError('پاسخ GitHub محتوای base64 معتبر ندارد');
  }
  const json = decodeBase64(payload.content);
  return deserialize(json);
}
