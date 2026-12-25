import type { ProjectStore } from '../core/projectStore';
import {
  CHARACTER_PALETTE_PRESETS,
  normalizeCharacterPalette,
} from '../core/characterPalette';

/** بخش «پالت رنگ کاراکتر» در پنل کاراکتر — رنگ استخوان/مفصل/حاشیه برای کاراکتر فعال. */
export function setupCharacterColorUI(getStore: () => ProjectStore, onColorChanged: () => void): () => void {
  const panelChar = document.getElementById('panelChar') as HTMLDivElement | null;
  if (!panelChar) return () => {};

  const section = document.createElement('div');
  section.className = 'section';
  section.id = 'characterColorPalette';
  section.innerHTML = `<h3>🎨 پالت رنگ کاراکتر</h3>
<label>استخوان <input type="color" id="charColorBone" /></label>
<label>مفصل <input type="color" id="charColorJoint" /></label>
<label>حاشیه <input type="color" id="charColorOutline" /></label>
<select id="charColorPreset" style="width:100%; margin:4px 0"></select>
<button type="button" id="btnResetCharColor">بازگرداندن رنگ‌های پیش‌فرض</button>`;

  const anchor = document.getElementById('pixelHeroPalette');
  if (anchor && anchor.parentElement) anchor.parentElement.insertBefore(section, anchor.nextSibling);
  else panelChar.appendChild(section);

  const fieldBone = section.querySelector('#charColorBone') as HTMLInputElement;
  const fieldJoint = section.querySelector('#charColorJoint') as HTMLInputElement;
  const fieldOutline = section.querySelector('#charColorOutline') as HTMLInputElement;
  const presetSelect = section.querySelector('#charColorPreset') as HTMLSelectElement;
  const btnReset = section.querySelector('#btnResetCharColor') as HTMLButtonElement;

  for (const preset of CHARACTER_PALETTE_PRESETS) {
    const opt = document.createElement('option');
    opt.value = preset.id;
    opt.textContent = preset.label;
    presetSelect.appendChild(opt);
  }
  const customOpt = document.createElement('option');
  customOpt.value = 'custom';
  customOpt.textContent = 'سفارشی';
  presetSelect.appendChild(customOpt);

  function activeCharacter() {
    const store = getStore();
    return (
      store.project.characters.find((c) => c.id === store.project.activeCharacterId) ??
      store.project.characters[0]
    );
  }

  function apply(palette: { bone: string; joint: string; outline: string }, label: string): void {
    const store = getStore();
    const char = activeCharacter();
    if (!char) return;
    store.snapshot('change character palette');
    char.palette = palette;
    store.markDirty();
    onColorChanged();
    refresh();
    const toast = document.getElementById('toast');
    if (toast) {
      toast.textContent = `✓ پالت کاراکتر: ${label}`;
      toast.className = 'show';
      setTimeout(() => (toast.className = ''), 2500);
    }
  }

  function refresh(): void {
    const char = activeCharacter();
    if (!char) return;
    const palette = normalizeCharacterPalette(char.palette);
    fieldBone.value = palette.bone;
    fieldJoint.value = palette.joint;
    fieldOutline.value = palette.outline;
    btnReset.disabled = !char.palette;
    const matched = CHARACTER_PALETTE_PRESETS.find(
      (p) =>
        p.palette.bone === palette.bone &&
        p.palette.joint === palette.joint &&
        p.palette.outline === palette.outline
    );
    presetSelect.value = matched ? matched.id : 'custom';
  }

  const onFieldChange = () =>
    apply(
      {
        bone: fieldBone.value.toLowerCase(),
        joint: fieldJoint.value.toLowerCase(),
        outline: fieldOutline.value.toLowerCase(),
      },
      'سفارشی'
    );
  fieldBone.addEventListener('change', onFieldChange);
  fieldJoint.addEventListener('change', onFieldChange);
  fieldOutline.addEventListener('change', onFieldChange);

  presetSelect.addEventListener('change', () => {
    const preset = CHARACTER_PALETTE_PRESETS.find((p) => p.id === presetSelect.value);
    if (!preset) return;
    apply({ ...preset.palette }, preset.label);
  });

  btnReset.addEventListener('click', () => {
    const store = getStore();
    const char = activeCharacter();
    if (!char) return;
    store.snapshot('reset character palette');
    delete char.palette;
    store.markDirty();
    onColorChanged();
    refresh();
  });

  refresh();
  return refresh;
}
