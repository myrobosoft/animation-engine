import type { AnimationEngine } from '../core/engine';
import type { ProjectStore } from '../core/projectStore';
import {
  buildKeyframeRows,
  clampTime,
  pixelsPerSecondToFit,
  snapTime,
  timeToX,
  xToTime,
} from '../core/timeline';

export interface DopeSheetOptions {
  getStore: () => ProjectStore;
  getEngine: () => AnimationEngine;
  getSelectedKeyframe: () => number | null;
  setSelectedKeyframe: (index: number | null) => void;
  onScrub: (time: number) => void;
  onKeyframesChanged: () => void;
  onAddKeyframe: () => void;
  onDeleteKeyframe: () => void;
}

const ROW_HEIGHT = 22;
const SNAP_STEPS = [0.01, 0.05, 0.1, 0.25];
const MIN_PPS = 8;
const MAX_PPS = 600;

export function setupDopeSheetUI(options: DopeSheetOptions): { refresh: () => void } {
  const {
    getStore, getEngine, getSelectedKeyframe, setSelectedKeyframe,
    onScrub, onKeyframesChanged, onAddKeyframe, onDeleteKeyframe,
  } = options;

  const dialog = document.getElementById('dopeSheetDialog') as HTMLDialogElement;
  const scroll = document.getElementById('dopeScroll')!;
  const ruler = document.getElementById('dopeRuler')!;
  const rows = document.getElementById('dopeRows')!;
  const playhead = document.getElementById('dopePlayhead')!;
  const info = document.getElementById('dopeInfo')!;
  const status = document.getElementById('dopeStatus')!;
  const zoom = document.getElementById('dopeZoom') as HTMLInputElement;
  const snapToggle = document.getElementById('dopeSnap') as HTMLInputElement;
  const snapStep = document.getElementById('dopeSnapStep') as HTMLSelectElement;

  snapStep.replaceChildren(...SNAP_STEPS.map((step) => new Option(`${step}s`, String(step))));
  snapStep.value = '0.05';

  let pixelsPerSecond = 120;
  let dragging: { keyframeIndex: number; moved: boolean } | null = null;
  let frameRequest = 0;

  const clip = () => getEngine().currentClip;

  function snap(time: number): number {
    const value = snapToggle.checked ? snapTime(time, Number(snapStep.value)) : time;
    return clampTime(Number(value.toFixed(4)), clip().duration);
  }

  function render(): void {
    const activeClip = clip();
    const laneWidth = Math.max(1, timeToX(activeClip.duration, pixelsPerSecond));
    const selected = getSelectedKeyframe();
    const boneRows = buildKeyframeRows(activeClip);
    const step = niceStep();

    ruler.style.width = `${laneWidth}px`;
    ruler.replaceChildren();
    for (let time = 0; time <= activeClip.duration + 1e-6; time += step) {
      const tick = document.createElement('div');
      tick.className = 'dopeTick';
      tick.style.left = `${timeToX(time, pixelsPerSecond)}px`;
      tick.textContent = `${time.toFixed(step < 0.5 ? 2 : 1)}s`;
      ruler.append(tick);
    }

    rows.replaceChildren();
    rows.append(
      rowLine('کی‌فریم‌ها', laneWidth, (lane) => {
        activeClip.keyframes.forEach((keyframe, keyframeIndex) => {
          lane.append(cell(keyframeIndex, keyframe.time, true, keyframeIndex === selected));
        });
      }, true)
    );
    for (const row of boneRows) {
      rows.append(
        rowLine(row.boneId, laneWidth, (lane) => {
          for (const cellData of row.cells) {
            lane.append(
              cell(cellData.keyframeIndex, cellData.time, cellData.changed, cellData.keyframeIndex === selected)
            );
          }
        })
      );
    }

    updatePlayhead();
    info.textContent =
      `کی‌فریم‌ها: ${activeClip.keyframes.length} · استخوان‌ها: ${boneRows.length} · ${pixelsPerSecond.toFixed(0)} px/s`;
  }

  function rowLine(
    label: string,
    laneWidth: number,
    fill: (lane: HTMLElement) => void,
    isSummary = false
  ): HTMLElement {
    const line = document.createElement('div');
    line.className = 'dopeLine';
    const name = document.createElement('div');
    name.className = 'dopeName';
    name.style.height = `${ROW_HEIGHT}px`;
    name.textContent = label;
    const lane = document.createElement('div');
    lane.className = 'dopeRow' + (isSummary ? ' summary' : '');
    lane.style.width = `${laneWidth}px`;
    lane.style.height = `${ROW_HEIGHT}px`;
    fill(lane);
    line.append(name, lane);
    return line;
  }

  function cell(keyframeIndex: number, time: number, changed: boolean, selected: boolean): HTMLElement {
    const dot = document.createElement('div');
    dot.className = `dopeCell ${changed ? 'changed' : 'unchanged'}${selected ? ' selected' : ''}`;
    dot.style.left = `${timeToX(time, pixelsPerSecond)}px`;
    dot.dataset.keyframeIndex = String(keyframeIndex);
    dot.title = `کی‌فریم ${keyframeIndex + 1} @ ${time.toFixed(2)}s`;
    return dot;
  }

  function niceStep(): number {
    for (const candidate of [0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10]) {
      if (candidate * pixelsPerSecond >= 48) return candidate;
    }
    return 10;
  }

  function updatePlayhead(): void {
    const activeClip = clip();
    const time = clampTime(getEngine().currentTime, activeClip.duration);
    playhead.style.left = `calc(var(--dope-name-width) + ${timeToX(time, pixelsPerSecond)}px)`;
    playhead.style.height = `${(buildKeyframeRows(activeClip).length + 1) * ROW_HEIGHT}px`;
  }

  function laneFrom(target: EventTarget | null): HTMLElement | null {
    return target instanceof HTMLElement ? target.closest<HTMLElement>('.dopeRow') : null;
  }

  function timeFromEvent(event: PointerEvent, lane: HTMLElement): number {
    const bounds = lane.getBoundingClientRect();
    return snap(xToTime(event.clientX - bounds.left, pixelsPerSecond));
  }

  rows.addEventListener('pointerdown', (event) => {
    const lane = laneFrom(event.target);
    if (!lane) return;
    const target = event.target instanceof HTMLElement
      ? event.target.closest<HTMLElement>('.dopeCell')
      : null;
    if (!target) {
      onScrub(timeFromEvent(event, lane));
      render();
      return;
    }
    const keyframeIndex = Number(target.dataset.keyframeIndex);
    const keyframe = clip().keyframes[keyframeIndex];
    if (!keyframe) return;
    setSelectedKeyframe(keyframeIndex);
    onScrub(keyframe.time);
    getStore().snapshot('before move keyframe');
    dragging = { keyframeIndex, moved: false };
    rows.setPointerCapture(event.pointerId);
    render();
  });

  rows.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const lane = rows.querySelector<HTMLElement>('.dopeRow');
    const keyframe = clip().keyframes[dragging.keyframeIndex];
    if (!lane || !keyframe) return;
    keyframe.time = timeFromEvent(event, lane);
    dragging.moved = true;
    onScrub(keyframe.time);
    render();
  });

  function endDrag(): void {
    if (!dragging) return;
    const finished = dragging;
    dragging = null;
    if (!finished.moved) return;
    const activeClip = clip();
    activeClip.keyframes.sort((a, b) => a.time - b.time);
    getStore().snapshot('move keyframe');
    onKeyframesChanged();
    render();
  }
  rows.addEventListener('pointerup', endDrag);
  rows.addEventListener('pointercancel', endDrag);

  document.getElementById('dopeAddKey')!.addEventListener('click', () => {
    onAddKeyframe();
    render();
  });
  document.getElementById('dopeDeleteKey')!.addEventListener('click', () => {
    if (getSelectedKeyframe() === null) {
      setStatus('اول یک کی‌فریم انتخاب کن', true);
      return;
    }
    onDeleteKeyframe();
    render();
  });
  document.getElementById('dopeZoomIn')!.addEventListener('click', () => setZoom(pixelsPerSecond * 1.5));
  document.getElementById('dopeZoomOut')!.addEventListener('click', () => setZoom(pixelsPerSecond / 1.5));
  document.getElementById('dopeFit')!.addEventListener('click', () => setZoom(fitZoom()));
  zoom.addEventListener('input', () => setZoom(Number(zoom.value)));

  function fitZoom(): number {
    return pixelsPerSecondToFit(clip().duration, Math.max(200, scroll.clientWidth - 120));
  }

  function setZoom(next: number): void {
    pixelsPerSecond = clampZoom(next);
    zoom.value = String(Math.round(pixelsPerSecond));
    render();
  }

  function clampZoom(next: number): number {
    return Math.min(MAX_PPS, Math.max(MIN_PPS, next));
  }

  dialog.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      onDeleteKeyframe();
      render();
    }
  });
  dialog.addEventListener('close', () => {
    cancelAnimationFrame(frameRequest);
    frameRequest = 0;
    dragging = null;
  });

  document.getElementById('openDopeSheet')!.addEventListener('click', () => {
    pixelsPerSecond = clampZoom(fitZoom());
    zoom.value = String(Math.round(pixelsPerSecond));
    setStatus('');
    render();
    dialog.showModal();
    tick();
  });

  function tick(): void {
    if (!dialog.open) return;
    updatePlayhead();
    frameRequest = requestAnimationFrame(tick);
  }

  function setStatus(message: string, isError = false): void {
    status.textContent = message;
    status.className = isError ? 'dopeStatus error' : 'dopeStatus';
  }

  return { refresh: render };
}
