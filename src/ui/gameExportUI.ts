import type { ProjectStore } from '../core/projectStore';
import { exportToGameHTML } from '../core/gameExporter';

export function setupGameExportUI(getStore: () => ProjectStore): void {
  const topbar = document.getElementById('topbar')!;
  const btn = document.createElement('button');
  btn.id = 'btnExportGame';
  btn.className = 'success';
  btn.textContent = '🎮 خروجی بازی';
  btn.title = 'خروجی HTML قابل بازی';
  
  const btnExportVideo = document.getElementById('btnExportVideo');
  if (btnExportVideo && btnExportVideo.parentElement) {
    btnExportVideo.parentElement.insertBefore(btn, btnExportVideo.nextSibling);
  } else {
    topbar.appendChild(btn);
  }
  
  btn.addEventListener('click', () => {
    try {
      const store = getStore();
      const html = exportToGameHTML(store.project);
      const blob = new Blob([html], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${store.project.name || 'game'}.html`;
      a.click();
      URL.revokeObjectURL(url);
      
      const toast = document.getElementById('toast');
      if (toast) {
        toast.textContent = '✓ بازی خروجی گرفته شد — فایل HTML دانلود شد';
        toast.className = 'show';
        setTimeout(() => toast.className = '', 3000);
      }
    } catch (err) {
      console.error(err);
      alert(`خطا در خروجی بازی: ${(err as Error).message}`);
    }
  });
}
