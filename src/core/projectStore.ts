import type { Project } from './types';
import { serialize, deserialize } from './serialization';
import { saveProject, loadProject, scheduleAutosave, setLastProjectId } from './storage';
import { History } from './history';

export class ProjectStore {
  project: Project;
  dirty = false;
  history = new History(50);
  private lastJson = '';
  private pendingLabel: string | null = null;
  private coalescing = false;
  private topDirty = false;
  private applyingHistory = false;

  constructor(project: Project) {
    this.project = project;
    this.lastJson = JSON.stringify(project);
    this.history.push(this.lastJson, 'initial');
  }

  markDirty(): void {
    this.dirty = true;
    if (!this.applyingHistory) {
      if (this.pendingLabel !== null) {
        // snapshot(label) قبل از تغییر صدا زده شده؛ اکنون وضعیت جدید را ثبت کن
        const json = JSON.stringify(this.project);
        if (json !== this.lastJson) {
          this.history.push(json, this.pendingLabel);
          this.lastJson = json;
        }
        this.coalescing = true;
        this.pendingLabel = null;
      } else if (this.coalescing) {
        // ویرایش پیوسته (درگ/اسلایدر): فقط آخرین وضعیت را جایگزین کن
        this.topDirty = true;
      } else {
        const json = JSON.stringify(this.project);
        if (json !== this.lastJson) {
          this.history.push(json, 'edit');
          this.lastJson = json;
        }
        this.coalescing = true;
      }
    }
    scheduleAutosave(this.project.id, () => serialize(this.project));
  }

  /** ثبت تغییر: قبل از اعمال تغییر صدا زده می‌شود؛ markDirty وضعیت نهایی را ذخیره می‌کند. */
  snapshot(label: string): void {
    if (this.applyingHistory) return;
    this.flushTop();
    this.coalescing = false;
    this.pendingLabel = label;
    const json = JSON.stringify(this.project);
    if (json !== this.lastJson) {
      this.history.push(json, label);
      this.lastJson = json;
    }
  }

  private flushTop(): void {
    if (!this.topDirty) return;
    this.topDirty = false;
    const json = JSON.stringify(this.project);
    if (json !== this.lastJson) {
      this.history.replaceCurrent(json);
      this.lastJson = json;
    }
  }

  private applyHistorySnapshot(snap: string): void {
    this.project = deserialize(snap);
    this.lastJson = JSON.stringify(this.project);
    this.pendingLabel = null;
    this.coalescing = false;
    this.topDirty = false;
    this.applyingHistory = true;
    this.markDirty();
    this.applyingHistory = false;
  }

  undo(): boolean {
    this.flushTop();
    const snap = this.history.undo();
    if (!snap) return false;
    this.applyHistorySnapshot(snap);
    return true;
  }

  redo(): boolean {
    this.flushTop();
    const snap = this.history.redo();
    if (!snap) return false;
    this.applyHistorySnapshot(snap);
    return true;
  }

  get canUndo(): boolean { return this.history.canUndo; }
  get canRedo(): boolean { return this.history.canRedo; }

  async saveNow(): Promise<void> {
    await saveProject(this.project.id, serialize(this.project));
    setLastProjectId(this.project.id);
    this.dirty = false;
  }

  static async load(id: string): Promise<ProjectStore | null> {
    const json = await loadProject(id);
    if (!json) return null;
    return new ProjectStore(deserialize(json));
  }

  toBlob(): Blob {
    return new Blob([serialize(this.project)], { type: 'application/json' });
  }

  static async fromBlob(blob: Blob): Promise<ProjectStore> {
    const json = await blob.text();
    return new ProjectStore(deserialize(json));
  }

  addAsset(dataUrl: string): string {
    const id = `img_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    this.project.assets[id] = dataUrl;
    this.markDirty();
    return id;
  }

  getAsset(id: string): string | undefined {
    return this.project.assets[id];
  }

  removeAsset(id: string): void {
    delete this.project.assets[id];
    this.markDirty();
  }
}
