import type { Project } from './types';
import { serialize } from './serialization';
import { getAssetKind } from './assets';
import { createZip, type ZipFile } from './zip';

const MIME_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/mpeg': 'mp3',
  'audio/ogg': 'ogg',
  'audio/webm': 'webm',
  'audio/mp4': 'm4a',
};

function parseDataUrl(dataUrl: string): { mime: string; bytes: Uint8Array } | null {
  const match = /^data:([^,]*?),(.*)$/s.exec(dataUrl);
  if (!match) return null;
  const header = match[1];
  const payload = match[2];
  const isBase64 = header.includes(';base64');
  const mime = header.split(';')[0] || 'application/octet-stream';
  if (!isBase64) {
    return { mime, bytes: new TextEncoder().encode(decodeURIComponent(payload)) };
  }
  const binary = atob(payload);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return { mime, bytes };
}

function safeAssetFileName(assetId: string, mime: string): string {
  const safe = assetId.replace(/[^A-Za-z0-9._-]/g, '_');
  const ext = MIME_EXT[mime] ?? (mime.startsWith('image/') ? 'img' : mime.startsWith('audio/') ? 'bin' : 'dat');
  return `assets/${safe}.${ext}`;
}

/**
 * پروژه را به‌صورت ZIP قابل انتقال می‌سازد:
 * project.json + assets/* + manifest.json (نقشهٔ assetId به فایل).
 */
export function buildProjectZip(project: Project): Uint8Array {
  const files: ZipFile[] = [];
  const manifest: Record<string, { file: string; kind: string; mime: string; bytes: number }> = {};

  for (const [assetId, dataUrl] of Object.entries(project.assets ?? {})) {
    try {
      const parsed = parseDataUrl(dataUrl);
      if (!parsed) continue;
      const file = safeAssetFileName(assetId, parsed.mime);
      files.push({ name: file, content: parsed.bytes });
      manifest[assetId] = {
        file,
        kind: getAssetKind(dataUrl),
        mime: parsed.mime,
        bytes: parsed.bytes.length,
      };
    } catch (err) {
      console.warn('[bundle] asset decode failed', assetId, err);
    }
  }

  const manifestJson = JSON.stringify({ project: project.name, assets: manifest }, null, 2);
  const readme = `Animation Engine project bundle

Project: ${project.name}
Characters: ${project.characters.length}
Scenes: ${project.scenes.length}
Assets: ${Object.keys(manifest).length}

Files:
- project.json : complete project (can be imported via "⬆ پروژه")
- manifest.json: assetId -> asset file mapping
- assets/* : raw image/audio assets
`;
  files.unshift(
    { name: 'manifest.json', content: manifestJson },
    { name: 'project.json', content: serialize(project) },
    { name: 'README.txt', content: readme }
  );
  return createZip(files);
}
