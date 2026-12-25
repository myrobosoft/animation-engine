import type { ProjectStore } from '../core/projectStore';
import type { Easing, BezierHandle } from '../core/types';

/**
 * Curve editor ساده در timeline — یک canvas کوچک برای هر کی‌فریم انتخاب‌شده
 * که easing رو با درگ دو نقطه کنترل تنظیم می‌کنه.
 */
export interface CurveEditor {
  show: (kf: any, onChange: (easing: Easing) => void) => void;
  hide: () => void;
}

const PRESETS: Record<string, Easing> = {
  linear: { type: 'linear' },
  easeInOut: { type: 'easeInOut' },
  easeIn: { type: 'easeIn' },
  easeOut: { type: 'easeOut' },
  custom: { type: 'bezier', bezier: { x1: 0.25, y1: 0.1, x2: 0.25, y2: 1 } },
};

export function setupCurveEditor(getStore: () => ProjectStore): CurveEditor {
  // پنل کوچک در گوشه‌ی timeline
  const timeline = document.getElementById('timeline')!;
  const wrap = document.createElement('div');
  wrap.id = 'curveEditorWrap';
  wrap.style.cssText = `
    position: absolute; bottom: 8px; left: 8px; background: #0a0a0a;
    border: 1px solid #333; border-radius: 6px; padding: 8px; display: none;
    z-index: 200;
  `;
  timeline.style.position = 'relative';
  timeline.appendChild(wrap);

  wrap.innerHTML = `
    <div style="font-size:10px;color:#888;margin-bottom:4px;direction:rtl">Easing</div>
    <canvas id="curveCanvas" width="120" height="120" style="background:#111;border-radius:4px;display:block;cursor:crosshair"></canvas>
    <select id="curvePreset" style="width:100%;margin-top:4px;background:#1a1a1a;color:#eee;border:1px solid #333;font-size:10px;padding:2px">
      <option value="linear">Linear</option>
      <option value="easeInOut">Ease In Out</option>
      <option value="easeIn">Ease In</option>
      <option value="easeOut">Ease Out</option>
      <option value="custom">Custom Bezier</option>
    </select>
  `;

  const canvas = wrap.querySelector('#curveCanvas') as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const presetSel = wrap.querySelector('#curvePreset') as HTMLSelectElement;

  let currentKf: any = null;
  let currentBezier: BezierHandle = { x1: 0.25, y1: 0.1, x2: 0.25, y2: 1 };
  let onChange: ((easing: Easing) => void) | null = null;
  let dragHandle: 'p1' | 'p2' | null = null;

  function draw() {
    ctx.clearRect(0, 0, 120, 120);
    // grid
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(0, i * 30); ctx.lineTo(120, i * 30); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i * 30, 0); ctx.lineTo(i * 30, 120); ctx.stroke();
    }
    // curve
    ctx.strokeStyle = '#4a9eff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 100; i++) {
      const t = i / 100;
      const y = cubicBezierY(t, currentBezier);
      const px = t * 120;
      const py = (1 - y) * 120;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    // handles
    drawHandle(currentBezier.x1, currentBezier.y1, '#ffcc00', 'p1');
    drawHandle(currentBezier.x2, currentBezier.y2, '#ff9a4a', 'p2');
    // corner points
    ctx.fillStyle = '#666';
    ctx.beginPath(); ctx.arc(0, 120, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(120, 0, 3, 0, Math.PI * 2); ctx.fill();
  }

  function drawHandle(x: number, y: number, color: string, id: string) {
    const px = x * 120;
    const py = (1 - y) * 120;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#000'; ctx.lineWidth = 1; ctx.stroke();
  }

  function cubicBezierY(t: number, b: BezierHandle): number {
    // solve x(t) = target, return y
    let lo = 0, hi = 1, mid = t;
    for (let i = 0; i < 20; i++) {
      mid = (lo + hi) / 2;
      const x = bezierPoint(mid, b.x1, b.x2);
      if (x < t) lo = mid; else hi = mid;
    }
    return bezierPoint(mid, b.y1, b.y2);
  }
  function bezierPoint(t: number, p1: number, p2: number): number {
    const inv = 1 - t;
    return 3 * inv * inv * t * p1 + 3 * inv * t * t * p2 + t * t * t;
  }

  // درگ روی canvas
  canvas.addEventListener('pointerdown', (e) => {
    getStore().snapshot('curve edit');
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width);
    const y = 1 - ((e.clientY - rect.top) / rect.height);
    const d1 = Math.hypot(x - currentBezier.x1, y - currentBezier.y1);
    const d2 = Math.hypot(x - currentBezier.x2, y - currentBezier.y2);
    dragHandle = d1 < d2 ? 'p1' : 'p2';
    updateFromPoint(x, y);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!dragHandle) return;
    const rect = canvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, 1 - (e.clientY - rect.top) / rect.height));
    updateFromPoint(x, y);
  });

  canvas.addEventListener('pointerup', () => { dragHandle = null; });
  canvas.addEventListener('pointerleave', () => { dragHandle = null; });

  function updateFromPoint(x: number, y: number) {
    if (dragHandle === 'p1') { currentBezier.x1 = x; currentBezier.y1 = y; }
    else if (dragHandle === 'p2') { currentBezier.x2 = x; currentBezier.y2 = y; }
    presetSel.value = 'custom';
    apply();
  }

  function apply() {
    if (!currentKf) return;
    const easing: Easing = presetSel.value === 'custom'
      ? { type: 'bezier', bezier: { ...currentBezier } }
      : PRESETS[presetSel.value];
    currentKf.easing = easing;
    draw();
    onChange?.(easing);
    getStore().markDirty();
  }

  presetSel.addEventListener('change', () => {
    getStore().snapshot('curve preset');
    if (presetSel.value === 'custom') {
      const b = PRESETS.custom.bezier!;
      currentBezier = { ...b };
    } else {
      const e = PRESETS[presetSel.value];
      if (e.type === 'bezier' && e.bezier) currentBezier = { ...e.bezier };
    }
    apply();
  });

  draw();

  return {
    show(kf, cb) {
      currentKf = kf;
      onChange = cb;
      const e = kf.easing as Easing;
      if (e.type === 'bezier' && e.bezier) {
        currentBezier = { ...e.bezier };
        presetSel.value = 'custom';
      } else {
        presetSel.value = e.type;
      }
      wrap.style.display = 'block';
      draw();
    },
    hide() {
      wrap.style.display = 'none';
      currentKf = null;
    },
  };
}