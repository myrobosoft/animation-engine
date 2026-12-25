import type { ProjectStore } from '../core/projectStore';
import { MUSIC_STYLES, getMusicStyle } from '../core/musicPresets';

export function setupMusicUI(getStore: () => ProjectStore): void {
  const panelScene = document.getElementById('panelScene') as HTMLDivElement | null;
  if (!panelScene) return;

  const section = document.createElement('div');
  section.className = 'section';
  section.innerHTML = `<h3>🎵 موسیقی بازی</h3>
<select id="gameMusicStyleSelect" style="width:100%; margin-bottom:4px"></select>
<div id="gameMusicStyleDesc" style="font-size:10px; color:#888; margin-bottom:4px"></div>`;

  const cameraSection = Array.from(panelScene.querySelectorAll('.section')).find((el) =>
    el.querySelector('h3')?.textContent?.includes('دوربین')
  );
  if (cameraSection) panelScene.insertBefore(section, cameraSection);
  else panelScene.appendChild(section);

  const select = section.querySelector('#gameMusicStyleSelect') as HTMLSelectElement;
  const desc = section.querySelector('#gameMusicStyleDesc') as HTMLDivElement;
  for (const style of MUSIC_STYLES) {
    const opt = document.createElement('option');
    opt.value = style.id;
    opt.textContent = `${style.label} (${style.name})`;
    select.appendChild(opt);
  }
  const current = getMusicStyle(getStore().project.gameMusicStyle);
  select.value = current.id;
  desc.textContent = current.description;

  select.addEventListener('change', () => {
    const style = getMusicStyle(select.value);
    const store = getStore();
    store.snapshot('change game music style');
    store.project.gameMusicStyle = style.id;
    store.markDirty();
    desc.textContent = style.description;
    const toast = document.getElementById('toast');
    if (toast) {
      toast.textContent = `✓ موسیقی بازی: ${style.label}`;
      toast.className = 'show';
      setTimeout(() => (toast.className = ''), 2500);
    }
  });
}
