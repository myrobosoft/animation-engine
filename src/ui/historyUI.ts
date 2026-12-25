import type { ProjectStore } from '../core/projectStore';

export function setupHistoryUI(
  getStore: () => ProjectStore,
  onUndoRedo: () => void
): void {
  const btnUndo = document.getElementById('btnUndo') as HTMLButtonElement;
  const btnRedo = document.getElementById('btnRedo') as HTMLButtonElement;

  function refresh() {
    const store = getStore();
    btnUndo.disabled = !store.canUndo;
    btnRedo.disabled = !store.canRedo;
  }

  btnUndo.addEventListener('click', () => {
    if (getStore().undo()) { onUndoRedo(); refresh(); }
  });

  btnRedo.addEventListener('click', () => {
    if (getStore().redo()) { onUndoRedo(); refresh(); }
  });

  window.addEventListener('keydown', (e) => {
    const target = e.target as HTMLElement | null;
    if (
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement ||
      target?.isContentEditable
    ) {
      return;
    }
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) btnRedo.click();
      else btnUndo.click();
    } else if (mod && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      btnRedo.click();
    }
  });

  // هر frame وضعیت دکمه‌ها رو تازه کن
  function loop() {
    refresh();
    requestAnimationFrame(loop);
  }
  loop();
}