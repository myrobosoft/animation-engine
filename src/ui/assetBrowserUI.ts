import type { ProjectStore } from '../core/projectStore';
import { deleteAsset, formatBytes, getAssetUsages, listProjectAssets, type AssetKind } from '../core/assets';

export function setupAssetBrowserUI(getStore: () => ProjectStore, onChanged: () => void): { refresh: () => void } {
  const panelChar = document.getElementById('panelChar') as HTMLDivElement | null;
  if (!panelChar) return { refresh: () => {} };

  const section = document.createElement('div');
  section.className = 'section';
  section.innerHTML = `<h3>🗂 مرور assetها</h3>
<div style="display:flex; gap:4px; margin-bottom:6px">
  <button type="button" id="btnRefreshAssets" style="margin:0">🔄 بروزرسانی</button>
  <span id="assetSummary" style="flex:1; align-self:center; color:#888; font-size:10px"></span>
</div>
<div id="assetList"></div>`;

  const toolsHeading = Array.from(panelChar.querySelectorAll('h3')).find((h) => h.textContent?.includes('ابزار'));
  const toolsSection = toolsHeading?.closest('.section');
  if (toolsSection) panelChar.insertBefore(section, toolsSection);
  else panelChar.appendChild(section);

  const listEl = section.querySelector('#assetList') as HTMLDivElement;
  const summaryEl = section.querySelector('#assetSummary') as HTMLSpanElement;
  const btnRefresh = section.querySelector('#btnRefreshAssets') as HTMLButtonElement;

  const kindIcons: Record<AssetKind, string> = { image: '🖼', audio: '🔊', other: '📄' };

  function previewFor(kind: AssetKind, dataUrl: string, id: string): HTMLElement {
    if (kind === 'image') {
      const img = document.createElement('img');
      img.src = dataUrl;
      img.alt = id;
      img.style.cssText = 'width:28px; height:28px; object-fit:contain; background:#0a0a0a; border-radius:3px;';
      return img;
    }
    const span = document.createElement('span');
    span.textContent = kindIcons[kind];
    span.style.cssText = 'width:28px; text-align:center; font-size:16px;';
    return span;
  }

  function refresh() {
    const store = getStore();
    const project = store.project;
    const entries = listProjectAssets(project);
    listEl.innerHTML = '';
    const totalBytes = entries.reduce((sum, e) => sum + e.bytes, 0);
    summaryEl.textContent = entries.length ? `${entries.length} فایل · ${formatBytes(totalBytes)}` : '';

    if (entries.length === 0) {
      const empty = document.createElement('div');
      empty.style.cssText = 'color:#666; font-size:10px; padding:4px 0';
      empty.textContent = 'هنوز assetی در پروژه نیست (اسپرایت/نقشه/صدا آپلود کنید).';
      listEl.appendChild(empty);
      return;
    }

    for (const entry of entries) {
      const usages = getAssetUsages(project, entry.id);
      const row = document.createElement('div');
      row.className = 'objectItem';
      row.style.cssText = 'gap:6px; cursor:default';

      const left = document.createElement('div');
      left.style.cssText = 'display:flex; align-items:center; gap:6px; min-width:0; flex:1';
      left.appendChild(previewFor(entry.kind, entry.dataUrl, entry.id));
      const meta = document.createElement('div');
      meta.style.cssText = 'min-width:0; line-height:1.3';
      const name = document.createElement('div');
      name.textContent = entry.id;
      name.title = entry.id;
      name.style.cssText = 'font-family:monospace; direction:ltr; font-size:10px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:140px';
      const info = document.createElement('div');
      info.style.cssText = 'color:#888; font-size:9px';
      info.textContent = `${formatBytes(entry.bytes)}${usages.length ? ` · ${usages.length} کاربرد` : ''}`;
      info.title = usages.map((u) => `${u.kind}: ${u.label}`).join('\n') || 'استفاده نشده';
      meta.append(name, info);
      left.appendChild(meta);
      row.appendChild(left);

      const actions = document.createElement('div');
      actions.style.cssText = 'display:flex; gap:2px; flex-shrink:0';
      if (entry.kind === 'audio') {
        const play = document.createElement('button');
        play.type = 'button';
        play.textContent = '▶';
        play.title = 'پخش';
        play.style.cssText = 'width:26px; padding:2px 0; margin:0; font-size:10px';
        play.onclick = () => {
          const audio = new Audio(entry.dataUrl);
          audio.play().catch(() => {});
        };
        actions.appendChild(play);
      }
      const del = document.createElement('button');
      del.type = 'button';
      del.textContent = '✕';
      del.title = 'حذف asset';
      del.style.cssText = 'width:26px; padding:2px 0; margin:0; font-size:10px; color:#e66';
      del.onclick = () => {
        const current = getStore();
        const currentUsages = getAssetUsages(current.project, entry.id);
        if (currentUsages.length > 0) {
          const lines = currentUsages.map((u) => `• ${u.label}`).join('\n');
          if (!confirm(`asset «${entry.id}» در این جاها استفاده شده و ارجاع‌هایش هم حذف می‌شوند:\n${lines}\nادامه می‌دهید؟`)) return;
        }
        current.snapshot('delete asset');
        deleteAsset(current.project, entry.id);
        current.markDirty();
        onChanged();
        refresh();
      };
      actions.appendChild(del);
      row.appendChild(actions);
      listEl.appendChild(row);
    }
  }

  btnRefresh.addEventListener('click', refresh);
  (window as any).__refreshAssetBrowser = refresh;
  refresh();
  return { refresh };
}
