import { describe, expect, it } from 'vitest';
import { ProjectStore } from './projectStore';
import { createProject } from './serialization';
import { makePixelHero } from './sampleCharacters';

function makeStore() {
  return new ProjectStore(createProject('History Test', makePixelHero()));
}

describe('ProjectStore undo/redo history', () => {
  it('starts with a baseline and undoes the very first edit', () => {
    const store = makeStore();
    expect(store.canUndo).toBe(false);
    expect(store.canRedo).toBe(false);
    const originalName = store.project.name;

    store.snapshot('rename');
    store.project.name = 'Changed';
    store.markDirty();
    expect(store.canUndo).toBe(true);

    expect(store.undo()).toBe(true);
    expect(store.project.name).toBe(originalName);
    expect(store.canUndo).toBe(false);
    expect(store.canRedo).toBe(true);

    expect(store.redo()).toBe(true);
    expect(store.project.name).toBe('Changed');
    expect(store.canRedo).toBe(false);
  });

  it('records sequential snapshot-before edits as separate undo steps', () => {
    const store = makeStore();
    const base = store.project.name;

    store.snapshot('edit 1');
    store.project.name = 'One';
    store.markDirty();

    store.snapshot('edit 2');
    store.project.name = 'Two';
    store.markDirty();

    store.snapshot('edit 3');
    store.project.name = 'Three';
    store.markDirty();

    expect(store.undo()).toBe(true);
    expect(store.project.name).toBe('Two');
    expect(store.undo()).toBe(true);
    expect(store.project.name).toBe('One');
    expect(store.undo()).toBe(true);
    expect(store.project.name).toBe(base);
    expect(store.canUndo).toBe(false);

    expect(store.redo()).toBe(true);
    expect(store.project.name).toBe('One');
    expect(store.redo()).toBe(true);
    expect(store.project.name).toBe('Two');
    expect(store.redo()).toBe(true);
    expect(store.project.name).toBe('Three');
    expect(store.canRedo).toBe(false);
  });

  it('treats before+after snapshot pairs as one undo step', () => {
    const store = makeStore();
    const original = store.project.characters.length;

    store.snapshot('before add');
    store.project.characters.push({ ...store.project.characters[0], id: 'char_new', name: 'New' });
    store.snapshot('after add');
    store.markDirty();

    expect(store.project.characters.length).toBe(original + 1);
    expect(store.undo()).toBe(true);
    expect(store.project.characters.length).toBe(original);
    expect(store.redo()).toBe(true);
    expect(store.project.characters.length).toBe(original + 1);
  });

  it('coalesces repeated markDirty calls during a drag into one undo step with final state', () => {
    const store = makeStore();
    const original = store.project.name;

    store.snapshot('drag');
    store.project.name = 'Frame 1';
    store.markDirty();
    store.project.name = 'Frame 2';
    store.markDirty();
    store.project.name = 'Final';
    store.markDirty();

    expect(store.undo()).toBe(true);
    expect(store.project.name).toBe(original);
    expect(store.redo()).toBe(true);
    expect(store.project.name).toBe('Final');
  });

  it('records markDirty-only edits and drops the redo branch after a new edit', () => {
    const store = makeStore();
    const base = store.project.name;

    store.project.name = 'First';
    store.markDirty();
    expect(store.canUndo).toBe(true);
    expect(store.undo()).toBe(true);
    expect(store.project.name).toBe(base);
    expect(store.canRedo).toBe(true);

    store.snapshot('new branch');
    store.project.name = 'Second';
    store.markDirty();
    expect(store.canRedo).toBe(false);
    expect(store.undo()).toBe(true);
    expect(store.project.name).toBe(base);
    expect(store.redo()).toBe(true);
    expect(store.project.name).toBe('Second');
  });
});
