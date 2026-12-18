import type { Project, Scene } from './types';
import { getTileRects } from './tileMap';

export function exportToGameHTML(project: Project): string {
  const scene = project.scenes.find((s) => s.id === project.activeSceneId)!;
  const gameData = buildGameData(project, scene);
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
<div id="hud"><div>🎮 ${escapeHtml(project.name)}</div><div style="font-size:10px;color:#888;margin-top:4px" id="hud-pos">x: 0 y: 0</div></div>
<div id="controls"><div><kbd>← →</kbd> حرکت</div><div><kbd>Space</kbd> پرش</div></div>
</div></div>
<script>
const GAME_DATA = ${JSON.stringify(gameData)};
const cv = document.getElementById('c');
const W = 640, H = 360, LW = 480, LH = Math.round(H * LW / W);
cv.width = LW; cv.height = LH;
const ctx = cv.getContext('2d');
const CAM = { x: 0, y: 0 };
const P = { x: GAME_DATA.playerStart.x, y: GAME_DATA.playerStart.y, w: 32, h: 48, dx: 0, dy: 0, ground: false, dir: 1, clipTime: 0, activeClip: 'idle', scale: 1 };
const keys = {};
window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (['ArrowLeft','ArrowRight','ArrowUp','Space'].includes(e.code)) e.preventDefault();
});
window.addEventListener('keyup', e => keys[e.code] = false);
const GY = 280;
const solids = GAME_DATA.solids || [];
function mv(b) {
  b.x += b.dx;
  for (const s of solids) {
    if (b.x < s.x + s.w && b.x + b.w > s.x && b.y < s.y + s.h && b.y + b.h > s.y) {
      if (b.dx > 0) b.x = s.x - b.w; else if (b.dx < 0) b.x = s.x + s.w;
      b.dx = 0;
    }
  }
  b.y += b.dy; b.ground = false;
  for (const s of solids) {
    if (b.x < s.x + s.w && b.x + b.w > s.x && b.y < s.y + s.h && b.y + b.h > s.y) {
      if (b.dy > 0) { b.y = s.y - b.h; b.dy = 0; b.ground = true; }
      else if (b.dy < 0) { b.y = s.y + s.h; b.dy = 0; }
    }
  }
}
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
function drawCharacter(char, x, y, dir, clipTime, clipId) {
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
    const x1 = (x + b.start.x * P.scale * dir) * (LW/W);
    const y1 = (y + b.start.y * P.scale) * (LH/H);
    const x2 = (x + b.end.x * P.scale * dir) * (LW/W);
    const y2 = (y + b.end.y * P.scale) * (LH/H);
    ctx.strokeStyle = '#4a9eff'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.fillStyle = '#ffcc00'; ctx.beginPath(); ctx.arc(x1, y1, 4, 0, Math.PI * 2); ctx.fill();
  }
}
function update() {
  const sp = 4; P.dx = 0;
  if (keys['ArrowLeft'] || keys['KeyA']) { P.dx = -sp; P.dir = -1; }
  if (keys['ArrowRight'] || keys['KeyD']) { P.dx = sp; P.dir = 1; }
  if (keys['Space'] && P.ground) P.dy = -14;
  P.dy = Math.min(16, P.dy + 0.7);
  mv(P);
  if (GAME_DATA.tileMapHeight && P.y > GAME_DATA.tileMapHeight + H) {
    P.x = GAME_DATA.playerStart.x; P.y = GAME_DATA.playerStart.y; P.dx = 0; P.dy = 0;
  }
  if (P.ground && Math.abs(P.dx) > 0.1) P.activeClip = 'walk';
  else if (!P.ground) P.activeClip = 'jump';
  else P.activeClip = 'idle';
  P.clipTime += 1/60;
  CAM.x = P.x - W/2;
  if (GAME_DATA.tileMapHeight) CAM.y = P.y - H/2;
  document.getElementById('hud-pos').textContent = 'x: ' + P.x.toFixed(0) + ' y: ' + P.y.toFixed(0) + ' clip: ' + P.activeClip;
}
function render() {
  const grd = ctx.createLinearGradient(0, 0, 0, LH);
  grd.addColorStop(0, '#87ceeb'); grd.addColorStop(1, '#b0e0e6');
  ctx.fillStyle = grd; ctx.fillRect(0, 0, LW, LH);
  if (!GAME_DATA.tileMapHeight) {
    ctx.fillStyle = '#7cc47c'; ctx.fillRect(0, GY * (LH/H), LW, LH);
  }
  for (const s of solids) {
    const sx = ((s.x - CAM.x) * (LW/W)), sy = (s.y - CAM.y) * (LH/H), sw = s.w * (LW/W), sh = s.h * (LH/H);
    if (sx + sw < 0 || sx > LW) continue;
    ctx.fillStyle = s.color || '#8b6f47'; ctx.fillRect(sx, sy, sw, sh);
    ctx.strokeStyle = '#5d4a30'; ctx.lineWidth = 2; ctx.strokeRect(sx, sy, sw, sh);
  }
  const char = GAME_DATA.characters[0];
  if (char) drawCharacter(char, P.x - CAM.x, P.y - CAM.y, P.dir, P.clipTime, P.activeClip);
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
window.__game = { P, CAM, GAME_DATA };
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
  const first = solids[0];
  if (first && map) {
    return {
      projectName: project.name,
      characters,
      playerStart: { x: first.x, y: first.y - 48 },
      solids,
      camera: scene.camera,
      tileMapHeight: map.rows * map.tileSize,
    };
  }
  solids.push({ x: 0, y: 280, w: 3000, h: 80, color: '#7cc47c' });
  for (let index = 0; index < 5; index++) {
    solids.push({ x: 400 + index * 200, y: 220 - index * 20, w: 100, h: 20, color: '#8b6f47' });
  }
  return { projectName: project.name, characters, playerStart: { x: 100, y: 232 }, solids, camera: scene.camera };
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}
