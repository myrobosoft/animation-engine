const DB_NAME = 'anim-engine';
const DB_VERSION = 2;   // ← bumped
const STORE_PROJECTS = 'projects';
const STORE_ASSETS = 'assets';
const LAST_KEY = 'anim-engine:last-project';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onerror = () => reject(req.error);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
        db.createObjectStore(STORE_PROJECTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_ASSETS)) {
        db.createObjectStore(STORE_ASSETS, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
  });
}

export async function saveProject(id: string, json: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PROJECTS, 'readwrite');
    const req = tx.objectStore(STORE_PROJECTS).put({ id, json, savedAt: Date.now() });
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function loadProject(id: string): Promise<string | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PROJECTS, 'readonly');
    const req = tx.objectStore(STORE_PROJECTS).get(id);
    req.onsuccess = () => resolve(req.result ? req.result.json : null);
    req.onerror = () => reject(req.error);
  });
}

export async function deleteProject(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PROJECTS, 'readwrite');
    tx.objectStore(STORE_PROJECTS).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

let timer: number | null = null;

export function scheduleAutosave(
  projectId: string,
  getJson: () => string,
  delayMs = 1500
): void {
  if (typeof window === 'undefined') return;
  if (timer !== null) clearTimeout(timer);
  timer = window.setTimeout(async () => {
    timer = null;
    try {
      await saveProject(projectId, getJson());
      localStorage.setItem(LAST_KEY, projectId);
    } catch (err) {
      console.error('[autosave] failed', err);
    }
  }, delayMs);
}

export function getLastProjectId(): string | null {
  if (typeof localStorage === 'undefined') return null;
  return localStorage.getItem(LAST_KEY);
}

export function setLastProjectId(id: string): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(LAST_KEY, id);
}