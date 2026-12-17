// Storage UI
import { ProjectStore } from '../core/projectStore';

export function setupStorageUI(
  getStore: () => ProjectStore,
  onAfterLoad: () => void
): void {
  const btnSave = document.getElementById('btnSave') as HTMLButtonElement;
  const btnExport = document.getElementById('btnExport') as HTMLButtonElement;
  const btnImport = document.getElementById('btnImport') as HTMLButtonElement;
  const fileInput = document.getElementById('fileInput') as HTMLInputElement;

  btnSave.addEventListener('click', async () => {
    try {
      await getStore().saveNow();
      flash(btnSave, '✓ ذخیره شد');
    } catch (err) {
      console.error(err);
      flash(btnSave, '✗ خطا', true);
    }
  });

  btnExport.addEventListener('click', () => {
    const store = getStore();
    const blob = store.toBlob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${store.project.name || 'project'}.animproj`;
    a.click();
    URL.revokeObjectURL(url);
  });

  btnImport.addEventListener('click', () => fileInput.click());

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    try {
      const loaded = await ProjectStore.fromBlob(file);
      // جایگزینی store فعلی — از طریق callback
      (globalThis as any).__replaceStore?.(loaded);
      onAfterLoad();
      flash(btnImport, '✓ بارگذاری شد');
    } catch (err) {
      alert(`بارگذاری ناموفق:\n${(err as Error).message}`);
    } finally {
      fileInput.value = '';
    }
  });

  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      btnSave.click();
    }
  });
}

function flash(btn: HTMLButtonElement, text: string, isError = false): void {
  const original = btn.textContent;
  btn.textContent = text;
  btn.style.background = isError ? '#a33' : '#2a7';
  btn.style.borderColor = isError ? '#a33' : '#2a7';
  setTimeout(() => {
    btn.textContent = original;
    btn.style.background = '';
    btn.style.borderColor = '';
  }, 1200);
}