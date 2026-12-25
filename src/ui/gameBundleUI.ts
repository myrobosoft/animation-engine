import type { ProjectStore } from '../core/projectStore';
import { exportGameBundleZip } from '../core/gameBundle';

export function setupGameBundleUI(getStore: () => ProjectStore): void {
  const topbar = document.getElementById('topbar')!;
  const btn = document.createElement('button');
  btn.id = 'btnExportGameBundle';
  btn.className = 'success';
  btn.textContent = '📦 باندل بازی';
  btn.title = 'دانلود ZIP شامل بازی HTML، پروژهٔ منبع، manifest و راهنما';

  const btnGame = document.getElementById('btnExportGame');
  if (btnGame && btnGame.parentElement) {
    btnGame.parentElement.insertBefore(btn, btnGame.nextSibling);
  } else {
    topbar.appendChild(btn);
  }

  btn.addEventListener('click', () => {
    try {
      const project = getStore().project;
      const zip = exportGameBundleZip(project);
      const blob = new Blob([zip.buffer as ArrayBuffer], { type: 'application/zip' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${project.name || 'game'}-bundle.zip`;
      a.click();
      URL.revokeObjectURL(url);
      const toast = document.getElementById('toast');
      if (toast) {
        toast.textContent = '✓ باندل بازی دانلود شد';
        toast.className = 'show';
        setTimeout(() => (toast.className = ''), 3000);
      }
    } catch (err) {
      console.error(err);
      alert(`خطا در ساخت باندل بازی: ${(err as Error).message}`);
    }
  });
}
