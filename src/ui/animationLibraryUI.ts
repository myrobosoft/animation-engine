import type { ProjectStore } from '../core/projectStore';
import { EXTRA_CLIP_SPECS, buildClipFromSpec } from '../core/animationLibrary';

/** بخش «🎬 کتابخانهٔ انیمیشن» — افزودن کلیپ‌های آماده (۵۰+ کلیپ) به کاراکتر فعال. */
export function setupAnimationLibraryUI(getStore: () => ProjectStore, onClipsChanged: () => void): void {
  const panelChar = document.getElementById('panelChar') as HTMLDivElement | null;
  if (!panelChar) return;

  const section = document.createElement('div');
  section.className = 'section';
  section.innerHTML = `<h3>🎬 کتابخانهٔ انیمیشن</h3>
<select id="animationLibrarySelect" style="width:100%; margin-bottom:4px"></select>
<button type="button" id="btnAddLibraryAnimation">➕ افزودن انیمیشن</button>`;

  const layerPanel = document.getElementById('animationLayersPanel');
  if (layerPanel && layerPanel.parentElement) {
    layerPanel.parentElement.insertBefore(section, layerPanel.nextSibling);
  } else {
    panelChar.appendChild(section);
  }

  const select = section.querySelector('#animationLibrarySelect') as HTMLSelectElement;
  const btn = section.querySelector('#btnAddLibraryAnimation') as HTMLButtonElement;
  for (const spec of EXTRA_CLIP_SPECS) {
    const opt = document.createElement('option');
    opt.value = spec.id;
    opt.textContent = `${spec.name} — ${spec.duration.toFixed(1)}s${spec.loop ? ' (loop)' : ''}`;
    select.appendChild(opt);
  }

  function activeCharacter() {
    const store = getStore();
    return (
      store.project.characters.find((c) => c.id === store.project.activeCharacterId) ??
      store.project.characters[0]
    );
  }

  btn.addEventListener('click', () => {
    const store = getStore();
    const character = activeCharacter();
    const spec = EXTRA_CLIP_SPECS.find((s) => s.id === select.value);
    if (!character || !spec) return;
    if (character.clips[spec.id]) {
      const toast = document.getElementById('toast');
      if (toast) {
        toast.textContent = `کلیپ «${spec.name}» از قبل وجود دارد`;
        toast.className = 'show';
        setTimeout(() => (toast.className = ''), 2000);
      }
      return;
    }
    store.snapshot('add library animation');
    character.clips[spec.id] = buildClipFromSpec(character, spec);
    store.markDirty();
    onClipsChanged();
    const toast = document.getElementById('toast');
    if (toast) {
      toast.textContent = `✓ انیمیشن «${spec.name}» اضافه شد`;
      toast.className = 'show';
      setTimeout(() => (toast.className = ''), 2500);
    }
  });
}
