import type { Project, Scene } from './types';
import { getTileRects } from './tileMap';
import { buildMusicTrack } from './musicPresets';
import { buildPostFxConfig } from './postFxPresets';
import { BAYER_4X4, applyDitherToImageData } from './dither';
import { buildLightingConfig } from './lightingPresets';
import {
  DEFAULT_GAME_TUNING,
  buildGameEntities,
  buildGameTriggers,
  buildLevelEntities,
  createGameState,
  mapSoundEvents,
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
  #touch { position:absolute; inset:0; pointer-events:none; user-select:none; touch-action:none; display:none; z-index:9; }
  #touch .pad { position:absolute; bottom:14px; display:flex; gap:10px; pointer-events:auto; }
  #touch .left { left:14px; }
  #touch .right { right:14px; }
  #touch button { width:58px; height:58px; border-radius:50%; border:2px solid rgba(255,255,255,.35); background:rgba(0,0,0,.45); color:#fff; font-size:22px; touch-action:none; user-select:none; -webkit-user-select:none; }
  #touch button.active { background:rgba(255,209,102,.55); transform:scale(.94); }
  #hud-actions { position:absolute; top:12px; right:12px; display:flex; gap:6px; z-index:12; }
  #hud-actions button, #overlay-restart { background:rgba(0,0,0,.6); border:1px solid rgba(255,255,255,.25); color:#fff; border-radius:8px; padding:8px 12px; font-size:15px; cursor:pointer; font-family:inherit; }
  #hud-actions button:hover, #overlay-restart:hover { background:rgba(0,0,0,.8); }
  #overlay-restart { position:absolute; left:50%; bottom:20%; transform:translateX(-50%); display:none; z-index:12; font-size:14px; padding:10px 18px; }
  @media (pointer: coarse), (max-width: 720px) {
    #touch { display:block; }
    #controls { display:none; }
  }
</style>
</head>
<body>
<div id="game"><div id="viewport"><canvas id="c"></canvas>
<div id="hud"><div>🎮 ${escapeHtml(project.name)}</div><div id="hud-stats" style="font-size:11px;color:#ffd166;margin-top:4px">❤️ 3 · ⭐ 0</div><div id="hud-time" style="font-size:10px;color:#8fd3ff;margin-top:2px">⏱ 0.0s · 🏆 0</div><div style="font-size:10px;color:#888;margin-top:4px" id="hud-pos">x: 0 y: 0</div></div>
<div id="hud-actions">
  <button type="button" id="btn-game-pause" title="توقف (P)" aria-label="توقف">⏸</button>
  <button type="button" id="btn-game-mute" title="صدا (M)" aria-label="صدا">🔊</button>
  <button type="button" id="btn-game-restart" title="شروع دوباره (R)" aria-label="شروع دوباره">🔄</button>
</div>
<button type="button" id="overlay-restart">🔄 شروع دوباره</button>
<div id="controls"><div><kbd>← →</kbd> حرکت</div><div><kbd>Shift</kbd> دویدن</div><div><kbd>Space</kbd> پرش</div><div><kbd>P</kbd> توقف</div><div><kbd>R</kbd> شروع دوباره</div><div><kbd>Enter</kbd> شروع دوباره</div><div><kbd>M</kbd> قطع/وصل صدا</div></div>
<div id="touch">
  <div class="pad left">
    <button type="button" data-touch="left" aria-label="چپ">◀</button>
    <button type="button" data-touch="right" aria-label="راست">▶</button>
  </div>
  <div class="pad right">
    <button type="button" data-touch="run" aria-label="دویدن">🏃</button>
    <button type="button" data-touch="jump" aria-label="پرش">⤒</button>
  </div>
</div>
</div></div>
<script>
const GAME_DATA = ${dataJson};
const GAME_TUNING = ${JSON.stringify(tuning)};
const BAYER_4X4 = ${JSON.stringify(BAYER_4X4)};
const applyDitherToImageData = ${applyDitherToImageData.toString()};
const cv = document.getElementById('c');
const W = 640, H = 360, LW = 480, LH = Math.round(H * LW / W);
cv.width = LW; cv.height = LH;
const ctx = cv.getContext('2d');
const CAM = { x: 0, y: 0 };
const keys = {};
const touchState = { left: false, right: false, run: false };
let jumpPressed = false;
let restartPressed = false;
let muted = false;
let paused = false;
let audioCtx = null;
let musicTimer = null;
let firedTriggers = {};
let particles = [];
let bestScore = 0;
const BEST_KEY = 'ae_game_best_' + String(GAME_DATA.projectName || 'game');
try { bestScore = Number(localStorage.getItem(BEST_KEY)) || 0; } catch (e) {}
const overlayRestartBtn = document.getElementById('overlay-restart');
const fx = { flashUntil: 0, flashStart: 0, flashColor: '#ffffff', flashAlpha: 0.5, shakeUntil: 0, shakeMag: 0, fadeUntil: 0, fadeStart: 0, fadeDur: 0 };
const MUSIC = GAME_DATA.music || { notes: [330, 392, 440, 392, 523, 440, 392, 294], stepMs: 180, wave: 'triangle', volume: 0.018 };
const offCanvas = document.createElement('canvas');
offCanvas.width = LW; offCanvas.height = LH;
const offCtx = offCanvas.getContext('2d');
function applyLighting() {
  const L = GAME_DATA.lighting || {};
  if (!L.id || L.id === 'none') return;
  const fog = Array.isArray(L.fogRgb) ? L.fogRgb : [255, 255, 255];
  const rgb = (a) => 'rgba(' + fog[0] + ',' + fog[1] + ',' + fog[2] + ',' + a + ')';
  ctx.save();
  if (L.ambient && L.ambient !== '#ffffff') {
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = L.ambient;
    ctx.fillRect(0, 0, LW, LH);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (L.flatShading) {
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(LW * 0.72, 0, LW * 0.28, LH);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(0, 0, LW * 0.28, LH);
  }
  if (L.fogDensity > 0) {
    const density = Math.max(0, Math.min(1, L.fogDensity));
    ctx.fillStyle = rgb(Math.min(0.3, density * 0.35));
    ctx.fillRect(0, 0, LW, LH);
    const g = ctx.createLinearGradient(0, LH * 0.35, 0, LH);
    g.addColorStop(0, rgb(0));
    g.addColorStop(1, rgb(density));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, LW, LH);
  }
  ctx.restore();
}
function applyPostFx() {
  const fx = GAME_DATA.postFx || {};
  if (fx.bloom) {
    offCtx.clearRect(0, 0, LW, LH);
    offCtx.drawImage(cv, 0, 0);
    ctx.save();
    ctx.globalAlpha = 0.38;
    ctx.globalCompositeOperation = 'lighter';
    ctx.filter = 'blur(5px)';
    ctx.drawImage(offCanvas, 0, 0);
    ctx.restore();
  }
  if (fx.vignette) {
    const g = ctx.createRadialGradient(LW / 2, LH / 2, LH * 0.28, LW / 2, LH / 2, LW * 0.62);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, LW, LH);
  }
  if (fx.scanlines) {
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    for (let y = 0; y < LH; y += 3) ctx.fillRect(0, y, LW, 1);
  }
  if (fx.grain) {
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    for (let i = 0; i < 90; i++) {
      ctx.fillRect(Math.random() * LW, Math.random() * LH, 1.5, 1.5);
    }
  }
  if (fx.dithering) {
    const img = ctx.getImageData(0, 0, LW, LH);
    applyDitherToImageData(img.data, LW, LH, 4);
    ctx.putImageData(img, 0, 0);
  }
}

// افکت‌های صوتی با WebAudio ساخته می‌شوند (بدون فایل خارجی)
function ensureAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!audioCtx) audioCtx = new AC();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}
function playTone(freq, endFreq, duration, type, volume) {
  const ac = ensureAudio();
  if (!ac) return;
  const now = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain); gain.connect(ac.destination);
  osc.start(now); osc.stop(now + duration + 0.02);
}
function synthSfx(name) {
  if (name === 'jump') playTone(420, 880, 0.14, 'square', 0.05);
  else if (name === 'coin') playTone(990, 1480, 0.09, 'sine', 0.07);
  else if (name === 'hurt') playTone(190, 80, 0.2, 'sawtooth', 0.06);
  else if (name === 'stomp') playTone(520, 240, 0.11, 'triangle', 0.06);
  else if (name === 'win') { playTone(660, 1320, 0.35, 'square', 0.05); playTone(880, 1760, 0.35, 'sine', 0.04); }
  else if (name === 'over') playTone(300, 65, 0.5, 'sawtooth', 0.06);
}
function playSfx(name) {
  if (muted) return;
  const src = GAME_DATA.sounds && GAME_DATA.sounds[name];
  if (src) {
    // صدای واقعی Event صحنه (فاز ۱) از asset پروژه
    const audio = new Audio(src);
    audio.volume = 0.45;
    const played = audio.play();
    if (played && played.catch) played.catch(() => synthSfx(name));
    return;
  }
  synthSfx(name);
}
function startMusic() {
  if (musicTimer) return;
  if (!MUSIC.notes || !MUSIC.notes.length) return;
  ensureAudio();
  let step = 0;
  musicTimer = setInterval(() => {
    if (muted || paused || state.status !== 'playing') return;
    const freq = MUSIC.notes[step % MUSIC.notes.length];
    playTone(freq, freq, MUSIC.stepMs / 1000 * 0.9, MUSIC.wave || 'triangle', MUSIC.volume || 0.018);
    step++;
  }, MUSIC.stepMs || 180);
}
function resetRunState() {
  firedTriggers = {};
  particles = [];
  fx.flashUntil = 0; fx.shakeUntil = 0; fx.fadeUntil = 0;
}
function updateHudButtons() {
  const bp = document.getElementById('btn-game-pause');
  const bm = document.getElementById('btn-game-mute');
  if (bp) bp.textContent = paused ? '▶' : '⏸';
  if (bm) bm.textContent = muted ? '🔇' : '🔊';
}
function resetGame() {
  state = createGameState(GAME_DATA.playerStart, GAME_DATA.coins || [], GAME_DATA.enemies || []);
  resetRunState();
  paused = false;
  jumpPressed = false;
  restartPressed = false;
  for (const k of Object.keys(keys)) keys[k] = false;
  touchState.left = false; touchState.right = false; touchState.run = false;
  document.querySelectorAll('[data-touch]').forEach(b => b.classList.remove('active'));
  updateHudButtons();
}
function updateBest() {
  if ((state.status === 'won' || state.status === 'over') && state.score > bestScore) {
    bestScore = state.score;
    try { localStorage.setItem(BEST_KEY, String(bestScore)); } catch (e) {}
  }
}
function fireTrigger(t) {
  ensureAudio();
  if (t.type === 'sound' && t.src) {
    if (muted) return;
    const audio = new Audio(t.src);
    audio.volume = 0.45;
    const played = audio.play();
    if (played && played.catch) played.catch(() => {});
    return;
  }
  const dur = t.duration || 0.5;
  const intensity = t.intensity == null ? 1 : t.intensity;
  if (t.effectKind === 'flash') {
    fx.flashStart = state.time;
    fx.flashUntil = state.time + dur;
    fx.flashColor = '#' + (t.color == null ? 0xffffff : t.color).toString(16).padStart(6, '0');
    fx.flashAlpha = Math.min(0.9, 0.45 * intensity);
  } else if (t.effectKind === 'shake') {
    fx.shakeUntil = state.time + dur;
    fx.shakeMag = 5 * intensity;
  } else if (t.effectKind === 'fade') {
    fx.fadeStart = state.time;
    fx.fadeDur = dur;
    fx.fadeUntil = state.time + dur;
  } else if (t.effectKind === 'particles') {
    const style = t.particleStyle || 'burst';
    const count = Math.max(6, Math.round((style === 'sparkle' ? 18 : 12) * intensity));
    const palette = [0xff4fa3, 0xffe066, 0x4fc3f7, 0x5ce68a, 0xb388ff, 0xff8c2a];
    const baseColor = t.color == null ? 0xffd166 : t.color;
    for (let i = 0; i < count; i++) {
      let vx = 0, vy = 0, gravity = 340, life = 0.6 + Math.random() * 0.4, x = state.player.x + 16, y = state.player.y + 24;
      if (style === 'rise') {
        vx = (Math.random() - 0.5) * 70;
        vy = -60 - Math.random() * 120;
        gravity = 60;
        life = 0.7 + Math.random() * 0.5;
      } else if (style === 'fall') {
        x += (Math.random() - 0.5) * 180;
        y -= 120 + Math.random() * 60;
        vx = (Math.random() - 0.5) * 60;
        vy = -20 + Math.random() * 50;
        life = 1.1 + Math.random() * 0.7;
      } else if (style === 'sparkle') {
        vx = (Math.random() - 0.5) * 90;
        vy = -40 - Math.random() * 90;
        gravity = 20;
        life = 0.8 + Math.random() * 0.6;
      } else {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.5;
        const speed = 60 + Math.random() * 120;
        vx = Math.cos(ang) * speed;
        vy = Math.sin(ang) * speed - 60;
      }
      const color = style === 'fall' ? palette[i % palette.length] : baseColor;
      particles.push({
        x, y, vx, vy, gravity, life, maxLife: life,
        color: '#' + color.toString(16).padStart(6, '0'),
      });
    }
  }
}
function processTriggers() {
  const triggers = GAME_DATA.triggers || [];
  for (const t of triggers) {
    if (firedTriggers[t.id]) continue;
    if (state.time >= t.time) {
      firedTriggers[t.id] = true;
      fireTrigger(t);
    }
  }
}

// توابع فیزیک/منطق بازی از core/gameLogic تزریق می‌شوند تا تست‌پذیر بمانند.
const overlaps = ${overlaps.toString()};
const moveBody = ${moveBody.toString()};
const createGameState = ${createGameState.toString()};
const updateGame = ${updateGame.toString()};

let state = createGameState(GAME_DATA.playerStart, GAME_DATA.coins || [], GAME_DATA.enemies || []);

window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code)) e.preventDefault();
  if (['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter'].includes(e.code)) {
    ensureAudio();
    startMusic();
  }
  if (e.code === 'Space' && !e.repeat) jumpPressed = true;
  if (e.code === 'Enter' && !e.repeat) restartPressed = true;
  if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat && state.status === 'playing') {
    paused = !paused;
    updateHudButtons();
  }
  if (e.code === 'KeyM' && !e.repeat) {
    muted = !muted;
    if (!muted) startMusic();
    updateHudButtons();
  }
  if (e.code === 'KeyR' && !e.repeat) resetGame();
});
window.addEventListener('keyup', e => keys[e.code] = false);
window.addEventListener('blur', () => {
  for (const k of Object.keys(keys)) keys[k] = false;
  touchState.left = false; touchState.right = false; touchState.run = false;
  document.querySelectorAll('[data-touch]').forEach(b => b.classList.remove('active'));
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && state.status === 'playing' && !paused) {
    paused = true;
    updateHudButtons();
  }
});
// دکمه‌های HUD و شروع دوباره روی لمس/ماوس
function bindHudButton(id, action) {
  const btn = document.getElementById(id);
  if (!btn) return;
  btn.addEventListener('mousedown', e => e.preventDefault());
  btn.addEventListener('click', () => {
    ensureAudio();
    startMusic();
    action();
    btn.blur();
  });
}
bindHudButton('btn-game-pause', () => {
  if (state.status === 'playing') paused = !paused;
  updateHudButtons();
});
bindHudButton('btn-game-mute', () => {
  muted = !muted;
  if (!muted) startMusic();
  updateHudButtons();
});
bindHudButton('btn-game-restart', () => resetGame());
bindHudButton('overlay-restart', () => resetGame());

// کنترل لمسی (روی موبایل/تبلت یا عرض کم نمایش داده می‌شود)
document.querySelectorAll('[data-touch]').forEach(btn => {
  const action = btn.getAttribute('data-touch');
  const release = () => {
    btn.classList.remove('active');
    if (action !== 'jump') touchState[action] = false;
  };
  btn.addEventListener('pointerdown', e => {
    e.preventDefault();
    ensureAudio();
    startMusic();
    btn.classList.add('active');
    if (btn.setPointerCapture) btn.setPointerCapture(e.pointerId);
    if (action === 'jump') jumpPressed = true;
    else touchState[action] = true;
  });
  btn.addEventListener('pointerup', e => { e.preventDefault(); release(); });
  btn.addEventListener('pointercancel', release);
  btn.addEventListener('lostpointercapture', release);
});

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
  const boneColor = (char.palette && char.palette.bone) || '#4a9eff';
  const jointColor = (char.palette && char.palette.joint) || '#ffcc00';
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
    ctx.strokeStyle = boneColor; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.fillStyle = jointColor; ctx.beginPath(); ctx.arc(x1, y1, 4, 0, Math.PI * 2); ctx.fill();
  }
}
function update() {
  if (paused) {
    jumpPressed = false;
    restartPressed = false;
    return;
  }
  if (state.status !== 'playing') {
    if (restartPressed || jumpPressed) resetGame();
    jumpPressed = false;
    restartPressed = false;
    return;
  }
  const input = {
    left: !!(keys['ArrowLeft'] || keys['KeyA'] || touchState.left),
    right: !!(keys['ArrowRight'] || keys['KeyD'] || touchState.right),
    run: !!(keys['ShiftLeft'] || keys['ShiftRight'] || touchState.run),
    jumpPressed,
  };
  jumpPressed = false;
  restartPressed = false;
  state = updateGame(state, input, GAME_DATA.solids || [], GAME_TUNING, 1);
  updateBest();
  for (const name of state.sfx) playSfx(name);
  state.sfx = [];
  processTriggers();
  for (const p of particles) {
    p.life -= 1 / 60;
    p.x += p.vx / 60;
    p.y += p.vy / 60;
    p.vy += (p.gravity == null ? 340 : p.gravity) / 60;
  }
  particles = particles.filter(p => p.life > 0);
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
  if (state.status === 'playing' && paused) {
    if (overlayRestartBtn) overlayRestartBtn.style.display = 'none';
    ctx.fillStyle = 'rgba(0,0,0,.45)';
    ctx.fillRect(0, 0, LW, LH);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px Tahoma, sans-serif';
    ctx.fillText('⏸ توقف', LW/2, LH/2 - 6);
    ctx.font = '14px Tahoma, sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText('P یا Esc برای ادامه', LW/2, LH/2 + 26);
    ctx.textAlign = 'start';
    return;
  }
  if (overlayRestartBtn) overlayRestartBtn.style.display = state.status === 'playing' ? 'none' : 'block';
  if (state.status === 'playing') return;
  ctx.fillStyle = 'rgba(0,0,0,.6)';
  ctx.fillRect(0, 0, LW, LH);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 28px Tahoma, sans-serif';
  ctx.fillText(state.status === 'won' ? '🏆 بردی!' : '💀 بازی تمام شد', LW/2, LH/2 - 24);
  ctx.font = '15px Tahoma, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('امتیاز: ' + state.score + ' · ⏱ ' + state.time.toFixed(1) + 's · 🏆 ' + Math.max(bestScore, state.score), LW/2, LH/2 + 12);
  ctx.font = '12px Tahoma, sans-serif';
  ctx.fillStyle = '#cfd8e3';
  ctx.fillText('Enter / Space / R یا دکمهٔ 🔄 برای شروع دوباره', LW/2, LH/2 + 40);
  ctx.textAlign = 'start';
}
function updateHud() {
  const p = state.player;
  const collected = state.coins.filter(c => c.collected).length;
  document.getElementById('hud-stats').textContent = '❤️ ' + state.lives + ' · ⭐ ' + state.score + ' · 🪙 ' + collected + '/' + state.coins.length;
  const hudTime = document.getElementById('hud-time');
  if (hudTime) hudTime.textContent = '⏱ ' + state.time.toFixed(1) + 's · 🏆 ' + Math.max(bestScore, state.score);
  document.getElementById('hud-pos').textContent = 'x: ' + p.x.toFixed(0) + ' y: ' + p.y.toFixed(0) + ' clip: ' + p.activeClip;
  updateHudButtons();
}
function render() {
  const p = state.player;
  let camX = p.x - W/2;
  const worldW = GAME_DATA.tileMapWidth;
  if (worldW) camX = Math.min(Math.max(0, camX), Math.max(0, worldW - W));
  CAM.x = camX;
  if (GAME_DATA.tileMapHeight) {
    let camY = p.y - H/2;
    camY = Math.min(Math.max(0, camY), Math.max(0, GAME_DATA.tileMapHeight - H));
    CAM.y = camY;
  }
  if (state.time < fx.shakeUntil) {
    const left = fx.shakeUntil - state.time;
    CAM.x += Math.sin(state.time * 90) * fx.shakeMag * Math.min(1, left * 4);
    CAM.y += Math.cos(state.time * 73) * fx.shakeMag * 0.6 * Math.min(1, left * 4);
  }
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
  for (const pt of particles) {
    const px = (pt.x - CAM.x) * (LW/W), py = (pt.y - CAM.y) * (LH/H);
    ctx.globalAlpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
    ctx.fillStyle = pt.color;
    const psize = pt.gravity < 100 ? 5 : 4;
    ctx.fillRect(px - psize / 2, py - psize / 2, psize, psize);
  }
  ctx.globalAlpha = 1;
  if (state.time < fx.flashUntil) {
    const left = fx.flashUntil - fx.flashStart;
    const alpha = fx.flashAlpha * Math.max(0, Math.min(1, (fx.flashUntil - state.time) / Math.max(0.01, left)));
    ctx.fillStyle = fx.flashColor;
    ctx.globalAlpha = alpha;
    ctx.fillRect(0, 0, LW, LH);
    ctx.globalAlpha = 1;
  }
  if (state.time < fx.fadeUntil) {
    const progress = 1 - (fx.fadeUntil - state.time) / Math.max(0.01, fx.fadeDur);
    ctx.fillStyle = '#000';
    ctx.globalAlpha = Math.max(0, Math.min(0.85, progress * 0.85));
    ctx.fillRect(0, 0, LW, LH);
    ctx.globalAlpha = 1;
  }
  applyLighting();
  applyPostFx();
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

export function buildGameData(project: Project, scene: Scene) {
  const characters = project.characters
    .filter((c) => scene.objects.some((o) => o.type === 'character' && o.characterId === c.id))
    .map((c) => ({ id: c.id, name: c.name, bones: c.bones, rootBoneId: c.rootBoneId, clips: c.clips, activeClipId: c.activeClipId, palette: c.palette }));
  const map = scene.tileMap;
  const solids = map
    ? getTileRects(map, 'collision').map(({ x, y, size }) => ({ x, y, w: size, h: size, color: '#8b6f47' }))
    : [];
  let playerStart: { x: number; y: number };
  let tileMapHeight: number | undefined;
  let tileMapWidth: number | undefined;
  const first = solids[0];
  if (first && map) {
    playerStart = { x: first.x, y: first.y - 48 };
    tileMapHeight = map.rows * map.tileSize;
    tileMapWidth = map.columns * map.tileSize;
  } else {
    solids.push({ x: 0, y: 280, w: 3000, h: 80, color: '#7cc47c' });
    for (let index = 0; index < 5; index++) {
      solids.push({ x: 400 + index * 200, y: 220 - index * 20, w: 100, h: 20, color: '#8b6f47' });
    }
    playerStart = { x: 100, y: 232 };
  }
  const levelObjects = (scene.objects ?? []).filter((o) => o.type === 'level');
  const explicitEntities = levelObjects.some((o) => o.type === 'level' && (o.kind === 'enemy' || o.kind === 'coin'));
  let coins;
  let enemies;
  let spawnOverride: { x: number; y: number } | undefined;
  if (explicitEntities || levelObjects.length > 0) {
    const built = buildLevelEntities(
      levelObjects.map((o) => (o.type === 'level' ? { kind: o.kind, x: o.x, y: o.y } : { kind: 'coin' as const, x: 0, y: 0 })),
      solids
    );
    spawnOverride = built.spawn;
    if (explicitEntities) {
      coins = built.coins;
      enemies = built.enemies;
    } else {
      const auto = buildGameEntities(solids);
      coins = auto.coins;
      enemies = auto.enemies;
    }
  } else {
    const auto = buildGameEntities(solids);
    coins = auto.coins;
    enemies = auto.enemies;
  }
  if (spawnOverride) playerStart = spawnOverride;
  const sounds = mapSoundEvents(scene.events ?? [], project.assets ?? {});
  const triggers = buildGameTriggers(scene.events ?? [], project.assets ?? {});
  return {
    projectName: project.name,
    characters,
    playerStart,
    solids,
    coins,
    enemies,
    sounds,
    triggers,
    music: buildMusicTrack(project.gameMusicStyle),
    postFx: buildPostFxConfig(project.gamePostFx),
    lighting: buildLightingConfig(project.gameLighting),
    camera: scene.camera,
    tileMapWidth,
    tileMapHeight,
  };
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}
