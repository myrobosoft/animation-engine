import type { Project } from './types';
import { deserialize, serialize } from './serialization';

const B64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

export function base64UrlEncode(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    out += B64_ALPHABET[a >> 2];
    out += B64_ALPHABET[((a & 3) << 4) | (b >> 4)];
    if (i + 1 < bytes.length) out += B64_ALPHABET[((b & 15) << 2) | (c >> 6)];
    if (i + 2 < bytes.length) out += B64_ALPHABET[c & 63];
  }
  return out;
}

export function base64UrlDecode(text: string): Uint8Array {
  const clean = text.replace(/[^A-Za-z0-9_-]/g, '');
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const ch of clean) {
    const value = B64_ALPHABET.indexOf(ch);
    if (value < 0) continue;
    buffer = (buffer << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 0xff);
    }
  }
  return new Uint8Array(bytes);
}

/** پروژه را به یک توکن فشرده (base64 URL-safe از JSON) تبدیل می‌کند. */
export function encodeShareToken(project: Project): string {
  return base64UrlEncode(new TextEncoder().encode(serialize(project)));
}

/** توکن اشتراک را به پروژهٔ معتبر تبدیل می‌کند (با migration/validation موجود). */
export function decodeShareToken(token: string): Project {
  if (!token.trim()) throw new Error('لینک اشتراک خالی است');
  const json = new TextDecoder().decode(base64UrlDecode(token));
  if (!json) throw new Error('لینک اشتراک نامعتبر است');
  return deserialize(json);
}

export function buildShareUrl(project: Project, baseUrl: string, param = 'p'): string {
  const base = baseUrl.split('#')[0];
  return `${base}#${param}=${encodeShareToken(project)}`;
}

export function readShareToken(hash: string, param = 'p'): string | null {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  if (!raw) return null;
  const parts = raw.split('&');
  for (const part of parts) {
    const eq = part.indexOf('=');
    if (eq < 0) continue;
    if (part.slice(0, eq) === param) {
      const value = part.slice(eq + 1);
      return value || null;
    }
  }
  return null;
}
