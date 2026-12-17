import type { ProjectStore } from '../core/projectStore';
import type { AnimationEngine } from '../core/engine';
import type { IKChain } from '../core/types';

export interface IKTarget {
  chainId: string;
  x: number;
  y: number;
}

/** IK targetهای زنده — در حافظه */
const ikTargets = new WeakMap<AnimationEngine, IKTarget[]>();

export function getIKTargets(engine: AnimationEngine): IKTarget[] {
  return ikTargets.get(engine) ?? [];
}

export function setIKTargets(engine: AnimationEngine, targets: IKTarget[]): void {
  ikTargets.set(engine, targets);
}

export function clearIKTargets(engine: AnimationEngine): void {
  ikTargets.delete(engine);
}

export interface IKUI {
  refresh: () => void;
  isEnabled: () => boolean;
  toggleEnabled: () => void;
}

export function setupIKUI(
  getStore: () => ProjectStore,
  getEngine: () => AnimationEngine
): IKUI {
  let enabled = false;

  const panel = document.getElementById('sidePanel')!;
  const section = document.createElement('div');
  section.className = 'section';
  section.innerHTML = `
    <h3>🦿 IK (Inverse Kinematics)</h3>
    <button id="btnToggleIK">فعال‌سازی IK</button>
    <button id="btnClearIK">پاک کردن targetها</button>
    <button id="btnSnapIKToFeet">Target روی پا</button>
    <div id="ikInfo" class="boneInfo">غیرفعال</div>
  `;
  // اضافه به پنل کاراکتر
  const charPanel = document.getElementById('panelChar');
  if (charPanel) charPanel.appendChild(section);

  const btnToggle = section.querySelector('#btnToggleIK') as HTMLButtonElement;
  const btnClear = section.querySelector('#btnClearIK') as HTMLButtonElement;
  const btnSnap = section.querySelector('#btnSnapIKToFeet') as HTMLButtonElement;
  const info = section.querySelector('#ikInfo') as HTMLDivElement;

  btnToggle.addEventListener('click', () => {
    enabled = !enabled;
    btnToggle.textContent = enabled ? 'غیرفعال‌سازی IK' : 'فعال‌سازی IK';
    btnToggle.style.background = enabled ? '#4a9eff' : '';
    info.textContent = enabled ? 'فعال — targetها را در صحنه بکش' : 'غیرفعال';
    refresh();
  });

  btnClear.addEventListener('click', () => {
    clearIKTargets(getEngine());
    getStore().markDirty();
    refresh();
  });

  btnSnap.addEventListener('click', () => {
    const engine = getEngine();
    const world = engine.getWorldBones();
    const targets: IKTarget[] = [];
    for (const chain of engine.character.ikChains) {
      if (!chain.enabled) continue;
      const endBone = world[chain.endBoneId];
      if (!endBone) continue;
      targets.push({ chainId: chain.id, x: endBone.end.x, y: endBone.end.y });
    }
    setIKTargets(engine, targets);
    getStore().markDirty();
    refresh();
  });

  function refresh() {
    const engine = getEngine();
    const targets = getIKTargets(engine);
    if (!enabled) { info.textContent = 'غیرفعال'; return; }
    info.textContent = `${targets.length} target — ${engine.character.ikChains.length} chain`;
  }

  return {
    refresh,
    isEnabled: () => enabled,
    toggleEnabled: () => btnToggle.click(),
  };
}

/**
 * درگ targetهای IK — در main.ts با pointermove صدا زده می‌شه
 */
export function handleIKDrag(
  engine: AnimationEngine,
  worldPoint: { x: number; y: number },
  radius: number,
  onChanged: () => void
): boolean {
  const targets = getIKTargets(engine);
  if (targets.length === 0) return false;

  // نزدیک‌ترین target
  for (const t of targets) {
    if (Math.hypot(t.x - worldPoint.x, t.y - worldPoint.y) < radius) {
      t.x = worldPoint.x;
      t.y = worldPoint.y;
      onChanged();
      return true;
    }
  }
  return false;
}