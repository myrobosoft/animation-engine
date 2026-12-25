import type { ProjectStore } from '../core/projectStore';
import { exportUnityZip } from '../core/unityExporter';

export function setupUnityExportUI(getStore: () => ProjectStore): void {
  const topbar = document.getElementById('topbar')!;
  const btn = document.createElement('button');
  btn.id = 'btnExportUnity';
  btn.textContent = '🎮 Unity';
  btn.title = 'خروجی پروژهٔ Unity 2D (zip شامل GameBootstrap.cs و راهنمای نصب)';

  const btnGodot = document.getElementById('btnExportGodot');
  if (btnGodot && btnGodot.parentElement) {
    btnGodot.parentElement.insertBefore(btn, btnGodot.nextSibling);
  } else {
    topbar.appendChild(btn);
  }

  btn.addEventListener('click', () => {
    try {
      const project = getStore().project;
      const zip = exportUnityZip(project);
      const blob = new Blob([zip.buffer as ArrayBuffer], { type: 'application/zip' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${project.name || 'game'}-unity.zip`;
      a.click();
      URL.revokeObjectURL(url);
      const toast = document.getElementById('toast');
      if (toast) {
        toast.textContent = '✓ پروژهٔ Unity دانلود شد';
        toast.className = 'show';
        setTimeout(() => (toast.className = ''), 3000);
      }
    } catch (err) {
      console.error(err);
      alert(`خطا در خروجی Unity: ${(err as Error).message}`);
    }
  });
}
