import type { ProjectStore } from '../core/projectStore';
import { LIGHTING_PRESETS, getLightingPreset } from '../core/lightingPresets';

export function setupLightingUI(getStore: () => ProjectStore): void {
  const panelScene = document.getElementById('panelScene') as HTMLDivElement | null;
  if (!panelScene) return;

  const section = document.createElement('div');
  section.className = 'section';
  section.innerHTML = `<h3>💡 نورپردازی بازی</h3>
<select id="gameLightingSelect" style="width:100%; margin-bottom:4px"></select>
<div id="gameLightingDesc" style="font-size:10px; color:#888"></div>`;

  const cameraSection = Array.from(panelScene.querySelectorAll('.section')).find((el) =>
    el.querySelector('h3')?.textContent?.includes('دوربین')
  );
  if (cameraSection) panelScene.insertBefore(section, cameraSection);
  else panelScene.appendChild(section);

  const select = section.querySelector('#gameLightingSelect') as HTMLSelectElement;
  const desc = section.querySelector('#gameLightingDesc') as HTMLDivElement;
  for (const preset of LIGHTING_PRESETS) {
    const opt = document.createElement('option');
    opt.value = preset.id;
    opt.textContent = preset.label;
    opt.title = preset.description;
    select.appendChild(opt);
  }
  const current = getLightingPreset(getStore().project.gameLighting);
  select.value = current.id;
  desc.textContent = current.description;

  select.addEventListener('change', () => {
    const preset = getLightingPreset(select.value);
    const store = getStore();
    store.snapshot('change game lighting');
    store.project.gameLighting = preset.id;
    store.markDirty();
    desc.textContent = preset.description;
    const toast = document.getElementById('toast');
    if (toast) {
      toast.textContent = `✓ نورپردازی بازی: ${preset.label}`;
      toast.className = 'show';
      setTimeout(() => (toast.className = ''), 2500);
    }
  });
}
