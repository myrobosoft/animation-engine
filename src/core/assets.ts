import type { Project } from './types';

export type AssetKind = 'image' | 'audio' | 'other';

export interface AssetEntry {
  id: string;
  kind: AssetKind;
  dataUrl: string;
  /** حجم تقریبی دادهٔ asset بر حسب بایت */
  bytes: number;
}

export interface AssetUsage {
  kind: 'sprite' | 'map' | 'event';
  label: string;
}

export function getAssetKind(dataUrl: string): AssetKind {
  if (dataUrl.startsWith('data:image/')) return 'image';
  if (dataUrl.startsWith('data:audio/')) return 'audio';
  return 'other';
}

function estimateBytes(dataUrl: string): number {
  const comma = dataUrl.indexOf(',');
  if (comma < 0) return dataUrl.length;
  const payload = dataUrl.slice(comma + 1);
  if (dataUrl.slice(0, comma).includes(';base64')) {
    const padding = payload.endsWith('==') ? 2 : payload.endsWith('=') ? 1 : 0;
    return Math.max(0, Math.floor((payload.length * 3) / 4) - padding);
  }
  return payload.length;
}

/** لیست assetهای پروژه به‌همراه نوع و حجم تخمینی. */
export function listProjectAssets(project: Pick<Project, 'assets'>): AssetEntry[] {
  const assets = project.assets ?? {};
  return Object.entries(assets).map(([id, dataUrl]) => ({
    id,
    kind: getAssetKind(dataUrl),
    dataUrl,
    bytes: estimateBytes(dataUrl),
  }));
}

/** کاربردهای یک asset در کاراکترها/صحنه‌ها (برای هشدار قبل از حذف). */
export function getAssetUsages(project: Project, assetId: string): AssetUsage[] {
  const usages: AssetUsage[] = [];
  for (const character of project.characters ?? []) {
    for (const bone of Object.values(character.bones ?? {})) {
      if (bone.sprite?.imageId === assetId) {
        usages.push({ kind: 'sprite', label: `${character.name} › ${bone.name}` });
      }
    }
  }
  for (const scene of project.scenes ?? []) {
    for (const obj of scene.objects ?? []) {
      if (obj.type === 'map' && obj.imageId === assetId) {
        usages.push({ kind: 'map', label: `${scene.name} › ${obj.name}` });
      }
    }
    for (const event of scene.events ?? []) {
      if (event.assetId === assetId) {
        usages.push({ kind: 'event', label: `${scene.name} › ${event.name}` });
      }
    }
  }
  return usages;
}

/**
 * حذف asset و پاک کردن ارجاع‌های آن:
 * اسپرایت استخوان‌ها حذف، آبجکت نقشه حذف و Eventهای صوتی وابسته حذف می‌شوند.
 * قبل از صدا زدن، snapshot بگیرید تا undo ممکن باشد.
 */
export function deleteAsset(project: Project, assetId: string): void {
  delete project.assets[assetId];
  for (const character of project.characters ?? []) {
    for (const bone of Object.values(character.bones ?? {})) {
      if (bone.sprite?.imageId === assetId) delete bone.sprite;
    }
  }
  for (const scene of project.scenes ?? []) {
    scene.objects = (scene.objects ?? []).filter((obj) => !(obj.type === 'map' && obj.imageId === assetId));
    scene.events = (scene.events ?? []).filter((event) => event.assetId !== assetId);
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
