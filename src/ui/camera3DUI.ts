import {
  CAMERA_3D_LIMITS,
  DEFAULT_CAMERA_3D,
  clampCamera3D,
  type Camera3D,
} from '../core/projection3d';

export interface Camera3DState {
  enabled: boolean;
  camera: Camera3D;
}

/** بخش «🧊 نمای سه‌بعدی» در پنل کاراکتر — پیش‌نمایش اسکلت با دوربین مداری ۳D. */
export function setupCamera3DUI(
  initial: Camera3DState,
  onChange?: () => void
): () => Camera3DState {
  const state: Camera3DState = {
    enabled: initial.enabled,
    camera: clampCamera3D({ ...initial.camera }),
  };
  const panelChar = document.getElementById('panelChar') as HTMLDivElement | null;
  if (!panelChar) return () => state;

  const section = document.createElement('div');
  section.className = 'section';
  section.id = 'camera3DPanel';
  section.innerHTML = `<h3>🧊 نمای سه‌بعدی (3D)</h3>
<label style="display:flex; align-items:center; gap:6px; margin-bottom:6px">
  <input type="checkbox" id="toggle3DView" /> فعال‌سازی نمای ۳بعدی
</label>
<div style="font-size:11px; color:#8b95a7; margin-bottom:4px">چرخش افقی (Yaw): <span id="camera3DYawVal">${state.camera.yawDeg}°</span></div>
<input type="range" id="camera3DYaw" min="${CAMERA_3D_LIMITS.yawMin}" max="${CAMERA_3D_LIMITS.yawMax}" step="1" value="${state.camera.yawDeg}" style="width:100%" />
<div style="font-size:11px; color:#8b95a7; margin:4px 0">چرخش عمودی (Pitch): <span id="camera3DPitchVal">${state.camera.pitchDeg}°</span></div>
<input type="range" id="camera3DPitch" min="${CAMERA_3D_LIMITS.pitchMin}" max="${CAMERA_3D_LIMITS.pitchMax}" step="1" value="${state.camera.pitchDeg}" style="width:100%" />
<div style="font-size:11px; color:#8b95a7; margin:4px 0">فاصلهٔ دوربین: <span id="camera3DDistanceVal">${state.camera.distance}</span></div>
<input type="range" id="camera3DDistance" min="${CAMERA_3D_LIMITS.distanceMin}" max="${CAMERA_3D_LIMITS.distanceMax}" step="10" value="${state.camera.distance}" style="width:100%" />
<button type="button" id="resetCamera3D" style="margin-top:6px">بازگرداندن دوربین پیش‌فرض</button>`;

  const anchor = document.getElementById('characterColorPalette');
  if (anchor && anchor.parentElement) anchor.parentElement.insertBefore(section, anchor.nextSibling);
  else panelChar.appendChild(section);

  const toggle = section.querySelector('#toggle3DView') as HTMLInputElement;
  const yaw = section.querySelector('#camera3DYaw') as HTMLInputElement;
  const pitch = section.querySelector('#camera3DPitch') as HTMLInputElement;
  const distance = section.querySelector('#camera3DDistance') as HTMLInputElement;
  const yawVal = section.querySelector('#camera3DYawVal') as HTMLSpanElement;
  const pitchVal = section.querySelector('#camera3DPitchVal') as HTMLSpanElement;
  const distanceVal = section.querySelector('#camera3DDistanceVal') as HTMLSpanElement;
  const btnReset = section.querySelector('#resetCamera3D') as HTMLButtonElement;

  function sync(): void {
    toggle.checked = state.enabled;
    yaw.value = String(state.camera.yawDeg);
    pitch.value = String(state.camera.pitchDeg);
    distance.value = String(state.camera.distance);
    yawVal.textContent = `${Math.round(state.camera.yawDeg)}°`;
    pitchVal.textContent = `${Math.round(state.camera.pitchDeg)}°`;
    distanceVal.textContent = `${Math.round(state.camera.distance)}`;
  }

  toggle.addEventListener('change', () => {
    state.enabled = toggle.checked;
    onChange?.();
  });
  const onRange = (): void => {
    state.camera = clampCamera3D({
      yawDeg: Number(yaw.value),
      pitchDeg: Number(pitch.value),
      distance: Number(distance.value),
    });
    sync();
    onChange?.();
  };
  yaw.addEventListener('input', onRange);
  pitch.addEventListener('input', onRange);
  distance.addEventListener('input', onRange);
  btnReset.addEventListener('click', () => {
    state.camera = { ...DEFAULT_CAMERA_3D };
    sync();
    onChange?.();
  });

  sync();
  return () => ({ enabled: state.enabled, camera: { ...state.camera } });
}
