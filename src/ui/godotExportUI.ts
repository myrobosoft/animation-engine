import type { ProjectStore } from '../core/projectStore';
import { exportGodotZip } from '../core/godotExporter';

export function setupGodotExportUI(getStore: () => ProjectStore): void {
  const topbar = document.getElementById('topbar')!;
  const btn = document.createElement('button');
  btn.id = 'btnExportGodot';
  btn.textContent = '🤖 Godot';
  btn.title = 'خروجی پروژهٔ Godot 4 (zip شامل project.godot، main.tscn و game.gd)';

  const btnSpine = document.getElementById('btnExportSpine');
  if (btnSpine && btnSpine.parentElement) {
    btnSpine.parentElement.insertBefore(btn, btnSpine.nextSibling);
  } else {
    topbar.appendChild(btn);
  }

  btn.addEventListener('click', () => {
    try {
      const store = getStore();
      const project = store.project;
      const zip = exportGodotZip(project);
      const blob = new Blob([zip.buffer as ArrayBuffer], { type: 'application/zip' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${project.name || 'game'}-godot.zip`;
      a.click();
      URL.revokeObjectURL(url);

      const toast = document.getElementById('toast');
      if (toast) {
        toast.textContent = '✓ پروژهٔ Godot 4 دانلود شد';
        toast.className = 'show';
        setTimeout(() => (toast.className = ''), 3000);
      }
    } catch (err) {
      console.error(err);
      alert(`خطا در خروجی Godot: ${(err as Error).message}`);
    }
  });
}
