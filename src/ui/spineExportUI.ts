import type { ProjectStore } from '../core/projectStore';
import { exportProjectToSpineJSON } from '../core/spineExporter';

export function setupSpineExportUI(getStore: () => ProjectStore): void {
  const topbar = document.getElementById('topbar')!;
  const btn = document.createElement('button');
  btn.id = 'btnExportSpine';
  btn.textContent = '🦴 Spine JSON';
  btn.title = 'خروجی Spine JSON برای کاراکتر فعال';

  const btnExportGame = document.getElementById('btnExportGame');
  if (btnExportGame && btnExportGame.parentElement) {
    btnExportGame.parentElement.insertBefore(btn, btnExportGame.nextSibling);
  } else {
    topbar.appendChild(btn);
  }

  btn.addEventListener('click', () => {
    try {
      const store = getStore();
      const project = store.project;
      const characterId = project.activeCharacterId;
      const character = project.characters.find((c) => c.id === characterId) ?? project.characters[0];
      if (!character) {
        alert('هیچ کاراکتری برای خروجی Spine وجود ندارد');
        return;
      }
      const json = exportProjectToSpineJSON(project, character.id);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${character.name || 'character'}.spine.json`;
      a.click();
      URL.revokeObjectURL(url);

      const toast = document.getElementById('toast');
      if (toast) {
        toast.textContent = `✓ خروجی Spine JSON برای ${character.name} دانلود شد`;
        toast.className = 'show';
        setTimeout(() => (toast.className = ''), 3000);
      }
    } catch (err) {
      console.error(err);
      alert(`خطا در خروجی Spine: ${(err as Error).message}`);
    }
  });
}
