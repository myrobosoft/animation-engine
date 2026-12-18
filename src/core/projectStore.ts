import type { Project } from './types';
import { serialize, deserialize } from './serialization';
import { saveProject, loadProject, scheduleAutosave, setLastProjectId } from './storage';
import { History } from './history';

export class ProjectStore {
  project: Project;
  dirty = false;
  history = new History(50);

  constructor(project: Project) {
    this.project = project;
  }

  markDirty(): void {
    this.dirty = true;
    scheduleAutosave(this.project.id, () => serialize(this.project));
  }

  snapshot(label: string): void {
    this.history.push(JSON.stringify(this.project), label);
  }

  undo(): boolean {
    const snap = this.history.undo();
    if (!snap) return false;
    this.project = deserialize(snap);
    this.markDirty();
    return true;
  }

  redo(): boolean {
    const snap = this.history.redo();
    if (!snap) return false;
    this.project = deserialize(snap);
    this.markDirty();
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
