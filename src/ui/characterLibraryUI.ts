import type { ProjectStore } from '../core/projectStore';
import { CHARACTER_PRESETS, createLibraryCharacter } from '../core/characterLibrary';
import { makePixelHeroAssets } from '../core/pixelSprites';

export function setupCharacterLibraryUI(getStore: () => ProjectStore, onCharacterAdded: () => void): void {
  const panelChar = document.getElementById('panelChar') as HTMLDivElement | null;
  if (!panelChar) return;

  const section = document.createElement('div');
  section.className = 'section';
  section.innerHTML = `<h3>🧙 کتابخانهٔ کاراکتر</h3>
<select id="characterLibrarySelect" style="margin-bottom:4px"></select>
<button type="button" id="btnAddLibraryCharacter">➕ افزودن کاراکتر آماده</button>`;

  const selectorSection = document.getElementById('characterSelector')?.closest('.section');
  if (selectorSection && selectorSection.parentElement) {
    selectorSection.parentElement.insertBefore(section, selectorSection.nextSibling);
  } else {
    panelChar.appendChild(section);
  }

  const select = section.querySelector('#characterLibrarySelect') as HTMLSelectElement;
  const btn = section.querySelector('#btnAddLibraryCharacter') as HTMLButtonElement;
  for (const preset of CHARACTER_PRESETS) {
    const opt = document.createElement('option');
    opt.value = preset.id;
    opt.textContent = `${preset.name} — ${preset.description}`;
    select.appendChild(opt);
  }

  btn.addEventListener('click', () => {
    try {
      const store = getStore();
      store.snapshot('add library character');
      const character = createLibraryCharacter(select.value);
      if (select.value === 'pixelhero' && !store.project.assets.px_body) {
        Object.assign(store.project.assets, makePixelHeroAssets());
      }
      store.project.characters.push(character);
      store.project.activeCharacterId = character.id;
      store.markDirty();
      onCharacterAdded();
      const toast = document.getElementById('toast');
      if (toast) {
        toast.textContent = `✓ کاراکتر «${character.name}» اضافه شد`;
        toast.className = 'show';
        setTimeout(() => (toast.className = ''), 2500);
      }
    } catch (err) {
      console.error('[character library] failed', err);
      alert(`افزودن کاراکتر ناموفق بود: ${(err as Error).message}`);
    }
  });
}
