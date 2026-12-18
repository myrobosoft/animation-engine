import {
  DEFAULT_PIXEL_HERO_PALETTE,
  getPixelHeroPalette,
  makePixelHeroAssets,
  usesPixelHeroSprites,
} from '../core/pixelSprites';
import type { ProjectStore } from '../core/projectStore';
import type { PixelHeroPalette } from '../core/types';

export function setupCharacterPaletteUI(
  getStore: () => ProjectStore,
  onCharacterChanged: () => void,
  onPaletteChanged: () => void
): () => void {
  const selector = document.getElementById('characterSelector') as HTMLSelectElement;
  const panel = document.getElementById('pixelHeroPalette')!;
  const reset = document.getElementById('resetPixelHeroPalette') as HTMLButtonElement;
  const fields = {
    skin: document.getElementById('paletteSkin') as HTMLInputElement,
    shirt: document.getElementById('paletteShirt') as HTMLInputElement,
    pants: document.getElementById('palettePants') as HTMLInputElement,
    boots: document.getElementById('paletteBoots') as HTMLInputElement,
    hair: document.getElementById('paletteHair') as HTMLInputElement,
  };
  const keys = Object.keys(fields) as (keyof PixelHeroPalette)[];

  function refresh(): void {
    const { characters, activeCharacterId, assets, pixelHeroPalette } = getStore().project;
    selector.replaceChildren(...characters.map(({ name, id }) => new Option(name, id)));
    selector.value = activeCharacterId;
    const active = characters.find(({ id }) => id === activeCharacterId);
    panel.hidden = !active || !usesPixelHeroSprites(active, assets);
    const colors = getPixelHeroPalette(pixelHeroPalette);
    for (const key of keys) fields[key].value = colors[key];
    reset.disabled = keys.every((key) => colors[key] === DEFAULT_PIXEL_HERO_PALETTE[key]);
  }

  function apply(colors: PixelHeroPalette): void {
    const store = getStore();
    const current = getPixelHeroPalette(store.project.pixelHeroPalette);
    if (panel.hidden || keys.every((key) => colors[key] === current[key])) return;
    store.snapshot('before pixel hero palette change');
    store.project.pixelHeroPalette = colors;
    Object.assign(store.project.assets, makePixelHeroAssets(colors));
    store.snapshot('pixel hero palette change');
    store.markDirty();
    onPaletteChanged();
    refresh();
  }

  selector.addEventListener('change', () => {
    const store = getStore();
    store.project.activeCharacterId = selector.value;
    store.markDirty();
    onCharacterChanged();
  });
  for (const key of keys) {
    fields[key].addEventListener('change', () => {
      apply({ ...getPixelHeroPalette(getStore().project.pixelHeroPalette), [key]: fields[key].value });
    });
  }
  reset.addEventListener('click', () => apply({ ...DEFAULT_PIXEL_HERO_PALETTE }));
  refresh();
  return refresh;
}
