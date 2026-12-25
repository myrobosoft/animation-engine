// Storage UI
import { ProjectStore } from '../core/projectStore';
import { buildShareUrl } from '../core/share';
import { buildProjectZip } from '../core/projectBundle';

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

  // دکمه‌های اشتراک‌گذاری با لینک و خروجی ZIP (به‌صورت پویا در نوار بالا)
  if (btnImport.parentElement) {
    const btnShare = document.createElement('button');
    btnShare.id = 'btnShare';
    btnShare.textContent = '🔗 لینک';
    btnShare.title = 'ساخت لینک اشتراک پروژه (base64 در URL)';
    btnImport.parentElement.insertBefore(btnShare, btnImport.nextSibling);

    const btnZip = document.createElement('button');
    btnZip.id = 'btnExportZip';
    btnZip.textContent = '📦 Zip';
    btnZip.title = 'دانلود ZIP پروژه همراه با assetهای جداگانه';
    btnImport.parentElement.insertBefore(btnZip, btnShare.nextSibling);

    btnShare.addEventListener('click', async () => {
      try {
        const store = getStore();
        const url = buildShareUrl(store.project, window.location.href);
        let copied = false;
        if (navigator.clipboard?.writeText) {
          try {
            await navigator.clipboard.writeText(url);
            copied = true;
          } catch {
            copied = false;
          }
        }
        if (copied) {
          flash(btnShare, '✓ کپی شد');
          const toast = document.getElementById('toast');
          if (toast) {
            toast.textContent = `✓ لینک اشتراک کپی شد (${Math.round(url.length / 1024)} KB)`;
            toast.className = 'show';
            setTimeout(() => (toast.className = ''), 3000);
          }
        } else {
          window.prompt('لینک اشتراک را کپی کنید:', url);
        }
      } catch (err) {
        console.error(err);
        alert(`ساخت لینک ناموفق: ${(err as Error).message}`);
      }
    });

    btnZip.addEventListener('click', () => {
      try {
        const store = getStore();
        const zip = buildProjectZip(store.project);
        const blob = new Blob([zip.buffer as ArrayBuffer], { type: 'application/zip' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${store.project.name || 'project'}.zip`;
        a.click();
        URL.revokeObjectURL(url);
        flash(btnZip, '✓ دانلود شد');
      } catch (err) {
        console.error(err);
        alert(`خروجی ZIP ناموفق: ${(err as Error).message}`);
      }
    });
  }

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