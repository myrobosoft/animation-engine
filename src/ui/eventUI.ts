import type { ProjectStore } from '../core/projectStore';
import type { Scene } from '../core/types';
import type { SceneEvent, EffectKind } from '../core/events';
import { createSoundEvent, createEffectEvent, sortEvents } from '../core/events';

export interface EventUIOptions {
  getStore: () => ProjectStore;
  getScene: () => Scene;
  getTime: () => number;
  onEventsChanged: () => void;
  onSelectEvent: (eventId: string | null) => void;
  getSelectedEvent: () => string | null;
}

export interface EventUI {
  refresh: () => void;
  getEvents: () => SceneEvent[];
}

export function setupEventUI(opts: EventUIOptions): EventUI {
  const {
    getStore, getScene, getTime, onEventsChanged,
    onSelectEvent, getSelectedEvent
  } = opts;

  // ─── پنل در scene mode ───
  const panelScene = document.getElementById('panelScene')!;
  const section = document.createElement('div');
  section.className = 'section';
  section.innerHTML = `
    <h3>🔔 Eventها</h3>
    <input type="file" id="soundUpload" accept="audio/*" style="display:none" />
    <button id="btnAddSound">🔊 افزودن صدا @ زمان فعلی</button>
    <button id="btnAddFlash">⚡ Flash</button>
    <button id="btnAddShake">📳 Shake</button>
    <button id="btnAddFade">🌑 Fade</button>
    <button id="btnAddParticles">✨ Particles</button>
    <div id="eventList" style="margin-top:6px"></div>
  `;
  panelScene.appendChild(section);

  const soundUpload = section.querySelector('#soundUpload') as HTMLInputElement;
  const btnAddSound = section.querySelector('#btnAddSound') as HTMLButtonElement;
  const btnAddFlash = section.querySelector('#btnAddFlash') as HTMLButtonElement;
  const btnAddShake = section.querySelector('#btnAddShake') as HTMLButtonElement;
  const btnAddFade = section.querySelector('#btnAddFade') as HTMLButtonElement;
  const btnAddParticles = section.querySelector('#btnAddParticles') as HTMLButtonElement;
  const eventList = section.querySelector('#eventList') as HTMLDivElement;

  // events در scene.events ذخیره می‌شن
  function getEvents(): SceneEvent[] {
    return getScene().events ?? [];
  }

  function ensureEvents(): SceneEvent[] {
    const scene = getScene();
    if (!scene.events) scene.events = [];
    return scene.events;
  }

  function sortSceneEvents(): void {
    const scene = getScene();
    scene.events = sortEvents(scene.events ?? []);
  }

  // ─── افزودن صدا ───
  btnAddSound.addEventListener('click', () => soundUpload.click());
  soundUpload.addEventListener('change', async () => {
    const file = soundUpload.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToDataUrl(file);
      const store = getStore();
      store.snapshot('add sound event');
      const assetId = store.addAsset(dataUrl);
      const evt = createSoundEvent(file.name.replace(/\.[^.]+$/, ''), getTime(), assetId);
      ensureEvents().push(evt);
      sortSceneEvents();
      store.markDirty();
      refresh();
      onEventsChanged();
      toast(`صدا اضافه شد @ ${getTime().toFixed(2)}s`);
    } catch (err) {
      console.error('[event] sound upload failed', err);
      toast('خواندن فایل صوتی ناموفق بود', true);
    } finally {
      soundUpload.value = '';
    }
  });

  // ─── افزودن افکت‌ها ───
  function addEffect(kind: EffectKind, name: string, dur = 0.5, intensity = 0.8, color = 0xffffff) {
    const store = getStore();
    store.snapshot(`add ${kind} event`);
    const evt = createEffectEvent(name, getTime(), kind, dur, intensity, color);
    ensureEvents().push(evt);
    sortSceneEvents();
    store.markDirty();
    refresh();
    onEventsChanged();
    toast(`${kind} @ ${getTime().toFixed(2)}s`);
  }

  btnAddFlash.addEventListener('click', () => addEffect('flash', 'Flash', 0.3, 0.8, 0xffffff));
  btnAddShake.addEventListener('click', () => addEffect('shake', 'Shake', 0.5, 0.8, 0xffffff));
  btnAddFade.addEventListener('click', () => addEffect('fade', 'Fade', 1.0, 0.8, 0x000000));
  btnAddParticles.addEventListener('click', () => addEffect('particles', 'Particles', 1.5, 0.9, 0xffcc44));

  // ─── لیست eventها ───
  function refresh() {
    const events = getEvents();
    eventList.innerHTML = '';
    if (events.length === 0) {
      eventList.innerHTML = `<div style="color:#555;font-size:10px;padding:4px">هیچ eventی نیست</div>`;
      return;
    }
    const selectedId = getSelectedEvent();
    for (const evt of events) {
      const div = document.createElement('div');
      div.className = 'objectItem' + (evt.id === selectedId ? ' selected' : '');
      const icon = evt.type === 'sound' ? '🔊' : (
        evt.effectKind === 'flash' ? '⚡' :
        evt.effectKind === 'shake' ? '📳' :
        evt.effectKind === 'fade' ? '🌑' : '✨'
      );
      div.innerHTML = `<span>${icon} ${evt.name} <span style="color:#666">@${evt.time.toFixed(2)}s</span></span>`;
      const del = document.createElement('span');
      del.className = 'del';
      del.textContent = '✕';
      del.onclick = (e) => {
        e.stopPropagation();
        const store = getStore();
        store.snapshot('delete event');
        const idx = ensureEvents().findIndex((x) => x.id === evt.id);
        if (idx >= 0) ensureEvents().splice(idx, 1);
        store.markDirty();
        refresh();
        onEventsChanged();
      };
      div.appendChild(del);
      div.onclick = () => {
        onSelectEvent(evt.id);
        refresh();
      };
      eventList.appendChild(div);
    }
  }

  refresh();

  return { refresh, getEvents };
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function toast(msg: string, isError = false) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.className = 'show' + (isError ? ' error' : '');
  setTimeout(() => (el.className = ''), 2000);
}
