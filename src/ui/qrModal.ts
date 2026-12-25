import { QrCapacityError, encodeQr, qrToSvg, type QrMatrix } from '../core/qr';

/** مودال نمایش QR برای یک متن/لینک با امکان دانلود PNG و SVG. */
export function showQrModal(text: string): void {
  let matrix: QrMatrix;
  try {
    matrix = encodeQr(text, { errorLevel: 'L' });
  } catch (err) {
    if (err instanceof QrCapacityError) {
      alert(
        `این لینک برای QR Code بیش از حد طولانی است (${new TextEncoder().encode(text).length} بایت؛ حداکثر ۲۹۵۳ بایت).\n` +
          'لطفاً از دکمهٔ «🔗 لینک» یا «📦 Zip» برای اشتراک‌گذاری استفاده کنید.'
      );
      return;
    }
    throw err;
  }

  const overlay = document.createElement('div');
  overlay.id = 'qrModalOverlay';
  overlay.style.cssText =
    'position:fixed; inset:0; background:rgba(0,0,0,0.72); z-index:9999; display:flex; align-items:center; justify-content:center;';

  const panel = document.createElement('div');
  panel.style.cssText =
    'background:#1b1f27; border:1px solid #303746; border-radius:10px; padding:16px; max-width:92vw; max-height:92vh; overflow:auto; text-align:center; color:#e6edf3;';

  const moduleSize = 6;
  const quiet = 4;
  const canvasSize = (matrix.size + quiet * 2) * moduleSize;
  const canvas = document.createElement('canvas');
  canvas.width = canvasSize;
  canvas.height = canvasSize;
  canvas.style.width = `${Math.min(canvasSize, 420)}px`;
  canvas.style.height = `${Math.min(canvasSize, 420)}px`;
  canvas.style.background = '#fff';
  canvas.style.borderRadius = '6px';
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvasSize, canvasSize);
    ctx.fillStyle = '#000000';
    for (let row = 0; row < matrix.size; row++) {
      for (let col = 0; col < matrix.size; col++) {
        if (!matrix.modules[row][col]) continue;
        ctx.fillRect((col + quiet) * moduleSize, (row + quiet) * moduleSize, moduleSize, moduleSize);
      }
    }
  }

  const title = document.createElement('h3');
  title.textContent = '📱 QR Code لینک اشتراک';
  title.style.margin = '0 0 8px';
  const meta = document.createElement('div');
  meta.textContent = `نسخهٔ ${matrix.version} · ${matrix.size}×${matrix.size} · سطح خطا L`;
  meta.style.cssText = 'font-size:11px; color:#8b95a7; margin-bottom:10px;';

  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex; gap:8px; justify-content:center; flex-wrap:wrap; margin-top:10px;';

  const btnPng = document.createElement('button');
  btnPng.textContent = '⬇ دانلود PNG';
  btnPng.addEventListener('click', () => {
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'share-qr.png';
      a.click();
      URL.revokeObjectURL(url);
    });
  });

  const btnSvg = document.createElement('button');
  btnSvg.textContent = '⬇ دانلود SVG';
  btnSvg.addEventListener('click', () => {
    const svg = qrToSvg(matrix, { moduleSize: 8, quietZone: 4 });
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'share-qr.svg';
    a.click();
    URL.revokeObjectURL(url);
  });

  const btnClose = document.createElement('button');
  btnClose.textContent = 'بستن';
  btnClose.addEventListener('click', close);

  actions.append(btnPng, btnSvg, btnClose);
  panel.append(title, meta, canvas, actions);
  overlay.appendChild(panel);
  document.body.appendChild(overlay);

  function onKey(e: KeyboardEvent): void {
    if (e.key === 'Escape') close();
  }
  function close(): void {
    window.removeEventListener('keydown', onKey);
    overlay.remove();
  }
  window.addEventListener('keydown', onKey);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });
}
