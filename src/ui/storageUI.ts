// Storage UI
import { ProjectStore } from '../core/projectStore';
import { buildShareUrl } from '../core/share';
import { buildProjectZip } from '../core/projectBundle';
import { showQrModal } from './qrModal';
import {
  defaultDropboxPath,
  loadProjectFromDropbox,
  saveProjectToDropbox,
} from '../core/dropboxStorage';
import {
  defaultProjectRepoPath,
  loadProjectFromGitHub,
  parseGitHubRepo,
  saveProjectToGitHub,
  type GitHubConfig,
} from '../core/githubStorage';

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
  const toolbar = btnImport.parentElement;
  if (toolbar) {
    const btnShare = document.createElement('button');
    btnShare.id = 'btnShare';
    btnShare.textContent = '🔗 لینک';
    btnShare.title = 'ساخت لینک اشتراک پروژه (base64 در URL)';
    btnImport.parentElement.insertBefore(btnShare, btnImport.nextSibling);

    const btnQr = document.createElement('button');
    btnQr.id = 'btnShareQr';
    btnQr.textContent = '📱 QR';
    btnQr.title = 'نمایش QR Code لینک اشتراک (برای لینک‌های تا ۲۹۵۳ بایت)';
    toolbar.insertBefore(btnQr, btnShare.nextSibling);

    const btnZip = document.createElement('button');
    btnZip.id = 'btnExportZip';
    btnZip.textContent = '📦 Zip';
    btnZip.title = 'دانلود ZIP پروژه همراه با assetهای جداگانه';
    toolbar.insertBefore(btnZip, btnQr.nextSibling);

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

    const btnGhSave = document.createElement('button');
    btnGhSave.id = 'btnGitHubSave';
    btnGhSave.textContent = '☁️ GitHub';
    btnGhSave.title = 'ذخیرهٔ پروژه در مخزن GitHub (نیازمند توکن با دسترسی Contents)';
    toolbar.insertBefore(btnGhSave, btnZip.nextSibling);

    const btnGhLoad = document.createElement('button');
    btnGhLoad.id = 'btnGitHubLoad';
    btnGhLoad.textContent = '📥 GitHub';
    btnGhLoad.title = 'بارگذاری پروژه از مخزن GitHub';
    toolbar.insertBefore(btnGhLoad, btnGhSave.nextSibling);

    btnGhSave.addEventListener('click', async () => {
      try {
        const store = getStore();
        const input = askGitHubConfig(store.project.name, true);
        if (!input) return;
        btnGhSave.disabled = true;
        const result = await saveProjectToGitHub(store.project, input.config, input.token);
        rememberGitHub(input.config);
        flash(btnGhSave, result.created ? '✓ ساخته شد' : '✓ به‌روز شد');
        const toast = document.getElementById('toast');
        if (toast) {
          toast.textContent = `✓ پروژه در ${input.config.owner}/${input.config.repo} ذخیره شد`;
          toast.className = 'show';
          setTimeout(() => (toast.className = ''), 3500);
        }
      } catch (err) {
        console.error(err);
        alert(`ذخیره در GitHub ناموفق:\n${(err as Error).message}`);
        flash(btnGhSave, '✗ خطا', true);
      } finally {
        btnGhSave.disabled = false;
      }
    });

    btnGhLoad.addEventListener('click', async () => {
      try {
        const store = getStore();
        const input = askGitHubConfig(store.project.name, false);
        if (!input) return;
        btnGhLoad.disabled = true;
        const loaded = await loadProjectFromGitHub(input.config, input.token);
        const newStore = new ProjectStore(loaded);
        await (globalThis as any).__replaceStore?.(newStore);
        rememberGitHub(input.config);
        onAfterLoad();
        flash(btnGhLoad, '✓ بارگذاری شد');
        const toast = document.getElementById('toast');
        if (toast) {
          toast.textContent = `✓ پروژه «${loaded.name}» از GitHub بارگذاری شد`;
          toast.className = 'show';
          setTimeout(() => (toast.className = ''), 3500);
        }
      } catch (err) {
        console.error(err);
        alert(`بارگذاری از GitHub ناموفق:\n${(err as Error).message}`);
        flash(btnGhLoad, '✗ خطا', true);
      } finally {
        btnGhLoad.disabled = false;
      }
    });

    btnQr.addEventListener('click', () => {
      try {
        const store = getStore();
        const url = buildShareUrl(store.project, window.location.href);
        showQrModal(url);
      } catch (err) {
        console.error(err);
        alert(`ساخت QR ناموفق بود: ${(err as Error).message}`);
      }
    });

    const btnDbxSave = document.createElement('button');
    btnDbxSave.id = 'btnDropboxSave';
    btnDbxSave.textContent = '☁️ Dropbox';
    btnDbxSave.title = 'ذخیرهٔ پروژه در Dropbox (نیازمند توکن دسترسی به فایل‌ها)';
    toolbar.insertBefore(btnDbxSave, btnGhLoad.nextSibling);

    const btnDbxLoad = document.createElement('button');
    btnDbxLoad.id = 'btnDropboxLoad';
    btnDbxLoad.textContent = '📥 Dropbox';
    btnDbxLoad.title = 'بارگذاری پروژه از Dropbox';
    toolbar.insertBefore(btnDbxLoad, btnDbxSave.nextSibling);

    btnDbxSave.addEventListener('click', async () => {
      try {
        const store = getStore();
        const input = askDropboxConfig(store.project.name, true);
        if (!input) return;
        btnDbxSave.disabled = true;
        const result = await saveProjectToDropbox(store.project, input.path, input.token);
        rememberDropbox(input.path);
        flash(btnDbxSave, '✓ ذخیره شد');
        const toast = document.getElementById('toast');
        if (toast) {
          toast.textContent = `✓ پروژه در Dropbox ذخیره شد (${result.path})`;
          toast.className = 'show';
          setTimeout(() => (toast.className = ''), 3500);
        }
      } catch (err) {
        console.error(err);
        alert(`ذخیره در Dropbox ناموفق:\n${(err as Error).message}`);
        flash(btnDbxSave, '✗ خطا', true);
      } finally {
        btnDbxSave.disabled = false;
      }
    });

    btnDbxLoad.addEventListener('click', async () => {
      try {
        const store = getStore();
        const input = askDropboxConfig(store.project.name, false);
        if (!input) return;
        btnDbxLoad.disabled = true;
        const loaded = await loadProjectFromDropbox(input.path, input.token);
        const newStore = new ProjectStore(loaded);
        await (globalThis as any).__replaceStore?.(newStore);
        rememberDropbox(input.path);
        onAfterLoad();
        flash(btnDbxLoad, '✓ بارگذاری شد');
        const toast = document.getElementById('toast');
        if (toast) {
          toast.textContent = `✓ پروژه «${loaded.name}» از Dropbox بارگذاری شد`;
          toast.className = 'show';
          setTimeout(() => (toast.className = ''), 3500);
        }
      } catch (err) {
        console.error(err);
        alert(`بارگذاری از Dropbox ناموفق:\n${(err as Error).message}`);
        flash(btnDbxLoad, '✗ خطا', true);
      } finally {
        btnDbxLoad.disabled = false;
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

function storedValue(key: string, fallback = ''): string {
  try {
    return window.localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function storeValue(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // localStorage ممکن است در حالت خصوصی در دسترس نباشد
  }
}

function rememberGitHub(config: GitHubConfig): void {
  storeValue('ae_gh_repo', `${config.owner}/${config.repo}`);
  storeValue('ae_gh_branch', config.branch || 'main');
  storeValue('ae_gh_path', config.path);
}

function askGitHubConfig(projectName: string, forSave: boolean): { config: GitHubConfig; token: string } | null {
  const repoInput = window.prompt(
    'مخزن GitHub (owner/repo):',
    storedValue('ae_gh_repo')
  );
  if (repoInput === null || !repoInput.trim()) return null;
  const { owner, repo } = parseGitHubRepo(repoInput);
  const defaultPath = forSave
    ? defaultProjectRepoPath(projectName)
    : storedValue('ae_gh_path') || defaultProjectRepoPath(projectName);
  const pathInput = window.prompt('مسیر فایل در مخزن:', storedValue('ae_gh_path') || defaultPath);
  if (pathInput === null || !pathInput.trim()) return null;
  const branchInput = window.prompt('شاخه (branch):', storedValue('ae_gh_branch', 'main'));
  if (branchInput === null) return null;
  const tokenInput = window.prompt(
    'توکن GitHub (فقط روی همین مرورگر ذخیره می‌شود):',
    storedValue('ae_gh_token')
  );
  if (tokenInput === null || !tokenInput.trim()) return null;
  storeValue('ae_gh_token', tokenInput.trim());
  return {
    config: { owner, repo, branch: branchInput.trim() || 'main', path: pathInput.trim() },
    token: tokenInput.trim(),
  };
}

function rememberDropbox(path: string): void {
  storeValue('ae_dbx_path', path);
  storeValue('ae_dbx_token', storedValue('ae_dbx_token'));
}

function askDropboxConfig(projectName: string, forSave: boolean): { path: string; token: string } | null {
  const defaultPath = forSave
    ? defaultDropboxPath(projectName)
    : storedValue('ae_dbx_path') || defaultDropboxPath(projectName);
  const pathInput = window.prompt('مسیر فایل در Dropbox:', storedValue('ae_dbx_path') || defaultPath);
  if (pathInput === null || !pathInput.trim()) return null;
  const tokenInput = window.prompt(
    'توکن دسترسی Dropbox (فقط روی همین مرورگر ذخیره می‌شود):',
    storedValue('ae_dbx_token')
  );
  if (tokenInput === null || !tokenInput.trim()) return null;
  const token = tokenInput.trim();
  storeValue('ae_dbx_token', token);
  return { path: pathInput.trim(), token };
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