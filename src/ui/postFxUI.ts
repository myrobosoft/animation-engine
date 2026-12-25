import type { ProjectStore } from '../core/projectStore';
import { POST_FX_PRESETS, getPostFxPreset } from '../core/postFxPresets';

export function setupPostFxUI(getStore: () => ProjectStore): void {
  const panelScene = document.getElementById('panelScene') as HTMLDivElement | null;
  if (!panelScene) return;

  const section = document.createElement('div');
  section.className = 'section';
  section.innerHTML = `<h3>✨ Post-processing بازی</h3>
<select id="gamePostFxSelect" style="width:100%; margin-bottom:4px"></select>
<div id="gamePostFxDesc" style="font-size:10px; color:#888"></div>`;

  const cameraSection = Array.from(panelScene.querySelectorAll('.section')).find((el) =>
    el.querySelector('h3')?.textContent?.includes('دوربین')
  );
  if (cameraSection) panelScene.insertBefore(section, cameraSection);
  else panelScene.appendChild(section);

  const select = section.querySelector('#gamePostFxSelect') as HTMLSelectElement;
  const desc = section.querySelector('#gamePostFxDesc') as HTMLDivElement;
  for (const preset of POST_FX_PRESETS) {
    const opt = document.createElement('option');
    opt.value = preset.id;
    opt.textContent = preset.label;
    opt.title = preset.description;
    select.appendChild(opt);
  }
  const current = getPostFxPreset(getStore().project.gamePostFx);
  select.value = current.id;
  desc.textContent = current.description;

  select.addEventListener('change', () => {
    const preset = getPostFxPreset(select.value);
    const store = getStore();
    store.snapshot('change game post-processing');
    store.project.gamePostFx = preset.id;
    store.markDirty();
    desc.textContent = preset.description;
    const toast = document.getElementById('toast');
    if (toast) {
      toast.textContent = `✓ Post-processing: ${preset.label}`;
      toast.className = 'show';
      setTimeout(() => (toast.className = ''), 2500);
    }
  });
}
