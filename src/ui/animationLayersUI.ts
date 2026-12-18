import type { ProjectStore } from '../core/projectStore';
import type { AnimationLayer, Character } from '../core/types';

export function setupAnimationLayersUI(
  getStore: () => ProjectStore,
  getCharacter: () => Character
): () => void {
  const panel = document.getElementById('animationLayersPanel')!;
  const list = document.getElementById('animationLayerList')!;
  const add = document.getElementById('addAnimationLayer') as HTMLButtonElement;

  function edit(update: (layers: AnimationLayer[]) => void): void {
    const store = getStore();
    const character = getCharacter();
    store.snapshot('before animation layer change');
    update(character.animationLayers ??= []);
    store.snapshot('animation layer change');
    store.markDirty();
  }

  function refresh(): void {
    const character = getCharacter();
    const clips = Object.entries(character.clips);
    const layers = character.animationLayers ?? [];
    add.disabled = clips.length === 0;
    list.replaceChildren();
    layers.forEach((layer, index) => {
      const row = document.createElement('fieldset');
      const legend = document.createElement('legend');
      legend.textContent = `لایهٔ ${index + 1}`;
      row.append(legend);

      const clip = document.createElement('select');
      clip.replaceChildren(...clips.map(([id, value]) => new Option(value.name, id)));
      clip.value = layer.clipId;
      clip.addEventListener('change', () => edit(() => { layer.clipId = clip.value; }));
      addLabel(row, 'کلیپ', clip);

      const mask = document.createElement('select');
      mask.add(new Option('همهٔ استخوان‌ها', ''));
      for (const bone of Object.values(character.bones)) mask.add(new Option(bone.name, bone.id));
      mask.value = layer.rootBoneId ?? '';
      mask.addEventListener('change', () => edit(() => { layer.rootBoneId = mask.value || undefined; }));
      addLabel(row, 'محدوده (استخوان و فرزندان)', mask);

      const weight = document.createElement('input');
      weight.type = 'number';
      weight.min = '0';
      weight.max = '100';
      weight.step = '1';
      weight.value = String(Math.round(layer.weight * 100));
      weight.addEventListener('change', () => {
        if (!Number.isFinite(weight.valueAsNumber)) {
          weight.value = String(Math.round(layer.weight * 100));
          return;
        }
        const percent = Math.max(0, Math.min(100, weight.valueAsNumber));
        weight.value = String(percent);
        edit(() => { layer.weight = percent / 100; });
      });
      addLabel(row, 'وزن (درصد)', weight);

      const enabled = document.createElement('input');
      enabled.type = 'checkbox';
      enabled.checked = layer.enabled;
      enabled.addEventListener('change', () => edit(() => { layer.enabled = enabled.checked; }));
      addLabel(row, 'فعال', enabled);

      function move(offset: number): void {
        edit((current) => {
          const target = index + offset;
          [current[index], current[target]] = [current[target], current[index]];
        });
        refresh();
      }

      const actions = document.createElement('div');
      actions.className = 'row';
      actions.append(
        makeButton('بالاتر', () => move(-1), index === 0),
        makeButton('پایین‌تر', () => move(1), index === layers.length - 1),
        makeButton('حذف', () => {
          edit((current) => { current.splice(index, 1); });
          refresh();
        })
      );
      row.append(actions);
      list.append(row);
    });
  }

  add.addEventListener('click', () => {
    const character = getCharacter();
    const clips = Object.keys(character.clips);
    const clipId = clips.find((id) => id !== character.activeClipId) ?? clips[0];
    if (clipId) {
      edit((layers) => { layers.push({ clipId, weight: 0.5, enabled: true }); });
      refresh();
    }
  });

  panel.addEventListener('keydown', (event) => {
    if (!event.ctrlKey && !event.metaKey) event.stopPropagation();
  });
  refresh();
  return refresh;
}

function addLabel(row: HTMLElement, text: string, field: HTMLElement): void {
  const label = document.createElement('label');
  label.append(text, field);
  row.append(label);
}

function makeButton(text: string, action: () => void, disabled = false): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = text;
  button.disabled = disabled;
  button.addEventListener('click', action);
  return button;
}
