const SHORTCUT_GROUPS: { title: string; items: [string, string][] }[] = [
  {
    title: '🎬 انیمیشن',
    items: [
      ['Space', 'پخش / توقف انیمیشن'],
      ['K', 'افزودن کی‌فریم در زمان فعلی'],
      ['H', 'نمایش / مخفی‌کردن اسکلت'],
      ['O', 'روشن / خاموش‌کردن Onion skin'],
      ['Drag', 'جابه‌جایی استخوان‌ها و مفصل‌ها در نمای کاراکتر'],
    ],
  },
  {
    title: '✏️ ویرایش',
    items: [
      ['Ctrl+Z', 'واگرد (Undo)'],
      ['Ctrl+Y / Ctrl+Shift+Z', 'انجام دوباره (Redo)'],
      ['Ctrl+S', 'ذخیرهٔ پروژه'],
      ['F1 / ?', 'باز کردن همین راهنما'],
    ],
  },
  {
    title: '🕹 بازی خروجی HTML',
    items: [
      ['← → / A D', 'حرکت چپ و راست'],
      ['Shift', 'دویدن'],
      ['Space', 'پرش'],
      ['P / Esc', 'توقف / ادامه'],
      ['R / Enter', 'شروع دوباره'],
      ['M', 'قطع / وصل صدا'],
    ],
  },
];

let openOverlay: HTMLDivElement | null = null;

/** مودال راهنمای میانبرها و کنترل‌های بازی. */
export function toggleHelpModal(force?: boolean): void {
  if (openOverlay) {
    openOverlay.remove();
    openOverlay = null;
    return;
  }
  if (force === false) return;

  const overlay = document.createElement('div');
  overlay.id = 'helpModalOverlay';
  overlay.style.cssText =
    'position:fixed; inset:0; background:rgba(0,0,0,0.72); z-index:9999; display:flex; align-items:center; justify-content:center; padding:16px;';
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });

  const panel = document.createElement('div');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'راهنمای میانبرها');
  panel.style.cssText =
    'background:#1b1f27; border:1px solid #303746; border-radius:10px; padding:18px 20px; max-width:720px; width:100%; max-height:88vh; overflow:auto; color:#e6edf3; direction:rtl; text-align:right;';
  panel.innerHTML = `<h3 style="margin:0 0 4px; font-size:16px">⌨️ راهنمای میانبرها</h3>
<p style="margin:0 0 14px; font-size:11px; color:#8b95a7">برای بستن، Esc بزنید یا بیرون کادر کلیک کنید.</p>
<div id="helpGroups" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:12px"></div>
<div style="margin-top:14px; text-align:left">
  <button type="button" id="helpCloseBtn" style="background:#2b3444; color:#e6edf3; border:1px solid #3c475c; border-radius:6px; padding:6px 14px; cursor:pointer">بستن</button>
</div>`;

  const groupsRoot = panel.querySelector('#helpGroups') as HTMLDivElement;
  for (const group of SHORTCUT_GROUPS) {
    const box = document.createElement('div');
    box.style.cssText = 'background:#12161d; border:1px solid #2a3240; border-radius:8px; padding:10px 12px;';
    const heading = document.createElement('div');
    heading.textContent = group.title;
    heading.style.cssText = 'font-size:12px; font-weight:bold; color:#ffd166; margin-bottom:8px;';
    box.appendChild(heading);
    for (const [key, desc] of group.items) {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex; align-items:center; justify-content:space-between; gap:10px; font-size:12px; padding:4px 0; color:#cfd8e3;';
      const kbd = document.createElement('kbd');
      kbd.textContent = key;
      kbd.style.cssText =
        'background:#2a3342; border:1px solid #3c475c; border-radius:4px; padding:2px 7px; font-family:monospace; font-size:11px; color:#fff; white-space:nowrap; direction:ltr;';
      const label = document.createElement('span');
      label.textContent = desc;
      row.append(kbd, label);
      box.appendChild(row);
    }
    groupsRoot.appendChild(box);
  }

  panel.querySelector('#helpCloseBtn')?.addEventListener('click', close);
  overlay.appendChild(panel);
  document.body.appendChild(overlay);
  openOverlay = overlay;

  function onKey(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    }
  }
  function close(): void {
    window.removeEventListener('keydown', onKey);
    overlay.remove();
    openOverlay = null;
  }
  window.addEventListener('keydown', onKey);
}

/** اتصال دکمهٔ «❓ راهنما» و کلیدهای F1 / ? به مودال راهنما. */
export function setupHelpUI(): void {
  const btn = document.getElementById('btnHelp');
  btn?.addEventListener('click', () => toggleHelpModal(true));

  window.addEventListener('keydown', (e) => {
    const target = e.target as HTMLElement | null;
    const typing =
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement ||
      !!target?.isContentEditable;
    if (typing) return;
    if (e.key === 'F1' || (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey)) {
      e.preventDefault();
      toggleHelpModal(true);
    }
  });
}
