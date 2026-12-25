import type { Project } from './types';
import { deserialize, serialize } from './serialization';

/** ذخیره/بارگذاری پروژه در Dropbox از طریق API v2 (upload/download). */
export interface DropboxSaveResult {
  path: string;
  rev: string;
  size: number;
}

export type DropboxFetch = (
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

export class DropboxStorageError extends Error {
  status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.name = 'DropboxStorageError';
    this.status = status;
  }
}

/** مسیر Dropbox را استاندارد می‌کند: شروع با /، بدون .. و بدون اسلش انتهایی. */
export function normalizeDropboxPath(path: string): string {
  const clean = path.trim().replace(/\\/g, '/').replace(/\/+$/, '');
  const parts = clean.split('/').filter((p) => p.length > 0);
  if (parts.length === 0) throw new DropboxStorageError('مسیر فایل در Dropbox خالی است');
  if (parts.some((p) => p === '.' || p === '..')) {
    throw new DropboxStorageError('مسیر فایل Dropbox نامعتبر است');
  }
  return `/${parts.join('/')}`;
}

/** مسیر پیش‌فرض بر اساس نام پروژه. */
export function defaultDropboxPath(projectName: string): string {
  const slug =
    (projectName || 'project')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\u0600-\u06ff_-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'project';
  return `/animation-engine/${slug}.animproj`;
}

/** JSON را به رشتهٔ ASCII تبدیل می‌کند تا برای هدر Dropbox-API-Arg امن باشد. */
export function toAsciiJson(value: unknown): string {
  return JSON.stringify(value).replace(/[\u007f-\uffff]/g, (ch) => {
    return `\\u${ch.charCodeAt(0).toString(16).padStart(4, '0')}`;
  });
}

function requireToken(token: string): string {
  const clean = token.trim();
  if (!clean) throw new DropboxStorageError('توکن Dropbox وارد نشده است');
  return clean;
}

function headersFor(token: string, apiArg: unknown, contentType?: string): Record<string, string> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    'Dropbox-API-Arg': toAsciiJson(apiArg),
  };
  if (contentType) headers['Content-Type'] = contentType;
  return headers;
}

async function errorFromResponse(
  res: { status: number; text(): Promise<string> },
  fallback: string
): Promise<DropboxStorageError> {
  let detail = '';
  try {
    const raw = await res.text();
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as { error_summary?: string; error?: { message?: string } };
        detail = parsed.error_summary || parsed.error?.message || raw;
      } catch {
        detail = raw.slice(0, 200);
      }
    }
  } catch {
    detail = '';
  }
  return new DropboxStorageError(`${fallback} (HTTP ${res.status})${detail ? `: ${detail}` : ''}`, res.status);
}

/** پروژه را در Dropbox آپلود (overwrite) می‌کند. */
export async function saveProjectToDropbox(
  project: Project,
  path: string,
  token: string,
  fetcher: DropboxFetch = fetch as unknown as DropboxFetch
): Promise<DropboxSaveResult> {
  const authToken = requireToken(token);
  const cleanPath = normalizeDropboxPath(path);
  const content = serialize(project);
  const res = await fetcher('https://content.dropboxapi.com/2/files/upload', {
    method: 'POST',
    headers: headersFor(
      authToken,
      { path: cleanPath, mode: 'overwrite', autorename: false, mute: true },
      'application/octet-stream'
    ),
    body: content,
  });
  if (!res.ok) throw await errorFromResponse(res, 'ذخیره در Dropbox ناموفق بود');
  const result = (await res.json()) as { rev?: string; size?: number; path_display?: string };
  return {
    path: result.path_display || cleanPath,
    rev: result.rev || '',
    size: result.size ?? new TextEncoder().encode(content).length,
  };
}

/** پروژه را از Dropbox دانلود و deserialize می‌کند. */
export async function loadProjectFromDropbox(
  path: string,
  token: string,
  fetcher: DropboxFetch = fetch as unknown as DropboxFetch
): Promise<Project> {
  const authToken = requireToken(token);
  const cleanPath = normalizeDropboxPath(path);
  const res = await fetcher('https://content.dropboxapi.com/2/files/download', {
    method: 'POST',
    headers: headersFor(authToken, { path: cleanPath }),
  });
  if (!res.ok) throw await errorFromResponse(res, 'بارگذاری از Dropbox ناموفق بود');
  const json = await res.text();
  if (!json.trim()) throw new DropboxStorageError('فایل Dropbox خالی است');
  return deserialize(json);
}
