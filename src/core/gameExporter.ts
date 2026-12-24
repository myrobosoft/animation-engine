import type { Project, Scene } from './types';
import { getTileRects } from './tileMap';
import {
  DEFAULT_GAME_TUNING,
  buildGameEntities,
  createGameState,
  moveBody,
  overlaps,
  updateGame,
} from './gameLogic';

export function exportToGameHTML(project: Project): string {
  const scene = project.scenes.find((s) => s.id === project.activeSceneId)!;
  const gameData = buildGameData(project, scene);
  const tuning = {
    ...DEFAULT_GAME_TUNING,
    fallY: gameData.tileMapHeight ? gameData.tileMapHeight + 240 : 0,
  };
  const dataJson = JSON.stringify(gameData).replace(/<\//g, '<\\/');
  return `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(project.name)} — Game</title>
<style>
  body { margin:0; background:#0a0a0a; color:#eee; font-family:Tahoma,monospace; overflow:hidden; }
  #game { display:flex; flex-direction:column; height:100vh; }
  #viewport { flex:1; position:relative; background:#87ceeb; }
  canvas { display:block; width:100%; height:100%; image-rendering:pixelated; }
  #hud { position:absolute; top:12px; left:12px; background:rgba(0,0,0,.6); padding:8px 14px; border-radius:8px; font-size:13px; z-index:10; color:#fff; }
  #controls { position:absolute; bottom:12px; right:12px; background:rgba(0,0,0,.6); padding:8px 14px; border-radius:8px; font-size:11px; color:#aaa; line-height:1.6; z-index:10; }
  #controls kbd { background:#333; padding:1px 6px; border-radius:3px; color:#fff; }
</style>
</head>
<body>
<div id="game"><div id="viewport"><canvas id="c"></canvas>
<div id="hud"><div>🎮 ${escapeHtml(project.name)}</div><div id="hud-stats" style="font-size:11px;color:#ffd166;margin-top:4px">❤️ 3 · ⭐ 0</div><div style="font-size:10px;color:#888;margin-top:4px" id="hud-pos">x: 0 y: 0</div></div>
<div id="controls"><div><kbd>← →</kbd> حرکت</div><div><kbd>Shift</kbd> دویدن</div><div><kbd>Space</kbd> پرش</div><div><kbd>Enter</kbd> شروع دوباره</div></div>
</div></div>
<script>
const GAME_DATA = ${dataJson};
const GAME_TUNING = ${JSON.stringify(tuning)};
const cv = document.getElementById('c');
const W = 640, H = 360, LW = 480, LH = Math.round(H * LW / W);
cv.width = LW; cv.height = LH;
const ctx = cv.getContext('2d');
const CAM = { x: 0, y: 0 };
const keys = {};
let jumpPressed = false;
let restartPressed = false;

// توابع فیزیک/منطق بازی از core/gameLogic تزریق می‌شوند تا تست‌پذیر بمانند.
const overlaps = ${overlaps.toString()};
const moveBody = ${moveBody.toString()};
const createGameState = ${createGameState.toString()};
const updateGame = ${updateGame.toString()};

let state = createGameState(GAME_DATA.playerStart, GAME_DATA.coins || [], GAME_DATA.enemies || []);

window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code)) e.preventDefault();
  if (e.code === 'Space' && !e.repeat) jumpPressed = true;
  if (e.code === 'Enter' && !e.repeat) restartPressed = true;
});
window.addEventListener('keyup', e => keys[e.code] = false);
window.addEventListener('blur', () => { for (const k of Object.keys(keys)) keys[k] = false; });

function samplePose(clips, clipId, time) {
  const clip = clips[clipId];
  if (!clip) return {};
  const kfs = clip.keyframes;
  if (kfs.length === 0) return {};
  if (kfs.length === 1) return kfs[0].poses;
  const t = time % clip.duration;
  for (let i = 0; i < kfs.length - 1; i++) {
    const a = kfs[i], b = kfs[i+1];
    if (t >= a.time && t <= b.time) {
      const span = b.time - a.time || 1;
      const alpha = (t - a.time) / span;
      const out = {};
      for (const id of Object.keys(a.poses)) {
        const p1 = a.poses[id], p2 = b.poses[id];
        if (!p1 || !p2) continue;
        out[id] = {
          angle: p1.angle + (p2.angle - p1.angle) * alpha,
          position: { x: p1.position.x + (p2.position.x - p1.position.x) * alpha, y: p1.position.y + (p2.position.y - p1.position.y) * alpha }
        };
      }
      return out;
    }
  }
  return kfs[kfs.length-1].poses;
}
function drawCharacter(char, x, y, dir, clipTime, clipId, scale) {
  const pose = samplePose(char.clips, clipId, clipTime);
  const world = {};
  const visit = (boneId, parentAngle, parentEnd) => {
    const b = char.bones[boneId];
    if (!b) return;
    const p = pose[boneId];
    const angle = p?.angle ?? b.angle;
    const pos = p?.position ?? b.position;
    let start, aw;
    if (b.parentId === null) { start = { x: pos.x, y: pos.y }; aw = angle; }
    else { start = { x: parentEnd.x + pos.x, y: parentEnd.y + pos.y }; aw = parentAngle + angle; }
    const end = { x: start.x + Math.cos(aw) * b.length, y: start.y + Math.sin(aw) * b.length };
    world[boneId] = { start, end, aw, len: b.length };
    for (const childId of Object.keys(char.bones)) {
      if (char.bones[childId].parentId === boneId) visit(childId, aw, end);
    }
  };
  visit(char.rootBoneId, 0, { x: 0, y: 0 });
  for (const b of Object.values(world)) {
    if (b.len === 0) continue;
    const x1 = (x + b.start.x * scale * dir) * (LW/W);
    const y1 = (y + b.start.y * scale) * (LH/H);
    const x2 = (x + b.end.x * scale * dir) * (LW/W);
    const y2 = (y + b.end.y * scale) * (LH/H);
    ctx.strokeStyle = '#4a9eff'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.fillStyle = '#ffcc00'; ctx.beginPath(); ctx.arc(x1, y1, 4, 0, Math.PI * 2); ctx.fill();
  }
}
function update() {
  if (state.status !== 'playing') {
    if (restartPressed) {
      state = createGameState(GAME_DATA.playerStart, GAME_DATA.coins || [], GAME_DATA.enemies || []);
    }
    jumpPressed = false;
    restartPressed = false;
    return;
  }
  const input = {
    left: !!(keys['ArrowLeft'] || keys['KeyA']),
    right: !!(keys['ArrowRight'] || keys['KeyD']),
    run: !!(keys['ShiftLeft'] || keys['ShiftRight']),
    jumpPressed,
  };
  jumpPressed = false;
  restartPressed = false;
  state = updateGame(state, input, GAME_DATA.solids || [], GAME_TUNING, 1);
}
function drawEnemy(e) {
  const x = (e.x - CAM.x) * (LW/W), y = (e.y - CAM.y) * (LH/H);
  const w = e.w * (LW/W), h = e.h * (LH/H);
  ctx.fillStyle = '#c93b3b';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#7a1f1f';
  ctx.fillRect(x, y + h - 5, w, 5);
  ctx.fillStyle = '#fff';
  const eyeY = y + h * 0.28;
  ctx.fillRect(x + w * 0.2, eyeY, w * 0.2, h * 0.18);
  ctx.fillRect(x + w * 0.6, eyeY, w * 0.2, h * 0.18);
  ctx.fillStyle = '#111';
  const eyeShift = e.dx >= 0 ? 0.05 : -0.05;
  ctx.fillRect(x + w * (0.2 + eyeShift), eyeY + h * 0.05, w * 0.1, h * 0.1);
  ctx.fillRect(x + w * (0.6 + eyeShift), eyeY + h * 0.05, w * 0.1, h * 0.1);
}
function drawCoin(c) {
  if (c.collected) return;
  const bob = Math.sin(state.time * 6 + c.x * 0.04) * 3;
  const x = (c.x - CAM.x) * (LW/W), y = (c.y + bob - CAM.y) * (LH/H);
  const r = c.r * (LW/W);
  const pulse = 1 + Math.sin(state.time * 8 + c.y * 0.05) * 0.12;
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath(); ctx.arc(x, y, r * pulse, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#fff6c2';
  ctx.beginPath(); ctx.arc(x - r * 0.25, y - r * 0.25, r * 0.3, 0, Math.PI * 2); ctx.fill();
}
function drawOverlay() {
  if (state.status === 'playing') return;
  ctx.fillStyle = 'rgba(0,0,0,.6)';
  ctx.fillRect(0, 0, LW, LH);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 28px Tahoma, sans-serif';
  ctx.fillText(state.status === 'won' ? '🏆 بردی!' : '💀 بازی تمام شد', LW/2, LH/2 - 14);
  ctx.font = '15px Tahoma, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('امتیاز: ' + state.score + ' — Enter برای شروع دوباره', LW/2, LH/2 + 26);
  ctx.textAlign = 'start';
}
function updateHud() {
  const p = state.player;
  const collected = state.coins.filter(c => c.collected).length;
  document.getElementById('hud-stats').textContent = '❤️ ' + state.lives + ' · ⭐ ' + state.score + ' · 🪙 ' + collected + '/' + state.coins.length;
  document.getElementById('hud-pos').textContent = 'x: ' + p.x.toFixed(0) + ' y: ' + p.y.toFixed(0) + ' clip: ' + p.activeClip;
}
function render() {
  const p = state.player;
  CAM.x = p.x - W/2;
  if (GAME_DATA.tileMapHeight) CAM.y = p.y - H/2;
  const grd = ctx.createLinearGradient(0, 0, 0, LH);
  grd.addColorStop(0, '#87ceeb'); grd.addColorStop(1, '#b0e0e6');
  ctx.fillStyle = grd; ctx.fillRect(0, 0, LW, LH);
  if (!GAME_DATA.tileMapHeight) {
    ctx.fillStyle = '#7cc47c'; ctx.fillRect(0, 280 * (LH/H), LW, LH);
  }
  for (const s of GAME_DATA.solids || []) {
    const sx = ((s.x - CAM.x) * (LW/W)), sy = (s.y - CAM.y) * (LH/H), sw = s.w * (LW/W), sh = s.h * (LH/H);
    if (sx + sw < 0 || sx > LW) continue;
    ctx.fillStyle = s.color || '#8b6f47'; ctx.fillRect(sx, sy, sw, sh);
    ctx.strokeStyle = '#5d4a30'; ctx.lineWidth = 2; ctx.strokeRect(sx, sy, sw, sh);
  }
  for (const c of state.coins) drawCoin(c);
  for (const e of state.enemies) if (e.alive) drawEnemy(e);
  const char = GAME_DATA.characters[0];
  const blink = p.invuln > 0 && Math.floor(p.invuln / 5) % 2 === 0;
  if (char && !blink) drawCharacter(char, p.x - CAM.x, p.y - CAM.y, p.dir, p.clipTime, p.activeClip, p.scale);
  drawOverlay();
  updateHud();
}
let last = null, acc = 0;
const step = 1000/60;
function loop(t) {
  requestAnimationFrame(loop);
  if (last === null) last = t;
  acc += Math.min(100, t - last); last = t;
  let n = 0;
  while (acc >= step && n < 5) { acc -= step; n++; update(); }
  render();
}
requestAnimationFrame(loop);
window.__game = { get state() { return state; }, CAM, GAME_DATA };
</script>
</body>
</html>`;
}

function buildGameData(project: Project, scene: Scene) {
  const characters = project.characters
    .filter((c) => scene.objects.some((o) => o.type === 'character' && o.characterId === c.id))
    .map((c) => ({ id: c.id, name: c.name, bones: c.bones, rootBoneId: c.rootBoneId, clips: c.clips, activeClipId: c.activeClipId }));
  const map = scene.tileMap;
  const solids = map
    ? getTileRects(map, 'collision').map(({ x, y, size }) => ({ x, y, w: size, h: size, color: '#8b6f47' }))
    : [];
  let playerStart: { x: number; y: number };
  let tileMapHeight: number | undefined;
  const first = solids[0];
  if (first && map) {
    playerStart = { x: first.x, y: first.y - 48 };
    tileMapHeight = map.rows * map.tileSize;
  } else {
    solids.push({ x: 0, y: 280, w: 3000, h: 80, color: '#7cc47c' });
    for (let index = 0; index < 5; index++) {
      solids.push({ x: 400 + index * 200, y: 220 - index * 20, w: 100, h: 20, color: '#8b6f47' });
    }
    playerStart = { x: 100, y: 232 };
  }
  const { coins, enemies } = buildGameEntities(solids);
  return {
    projectName: project.name,
    characters,
    playerStart,
    solids,
    coins,
    enemies,
    camera: scene.camera,
    tileMapHeight,
  };
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}
