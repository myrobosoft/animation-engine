import { describe, expect, it } from 'vitest';
import { History } from './history';

describe('History', () => {
  it('undoes and redoes snapshots', () => {
    const history = new History();
    history.push('a', 'a');
    history.push('b', 'b');
    expect(history.undo()).toBe('a');
    expect(history.canUndo).toBe(false);
    expect(history.redo()).toBe('b');
  });

  it('drops the redo branch after a new push', () => {
    const history = new History();
    history.push('a', 'a');
    history.push('b', 'b');
    history.undo();
    history.push('c', 'c');
    expect(history.canRedo).toBe(false);
    expect(history.undo()).toBe('a');
  });

  it('caps the stack size', () => {
    const history = new History(3);
    for (const s of ['a', 'b', 'c', 'd']) history.push(s, s);
    expect(history.size).toBe(3);
    expect(history.undo()).toBe('c');
    expect(history.undo()).toBe('b');
    expect(history.undo()).toBeNull();
  });

  it('steps through consecutive edits that both record their starting state', () => {
    const history = new History();
    history.push('blue', 'before first edit');
    history.push('red', 'after first edit');
    history.push('red', 'before second edit');
    history.push('green', 'after second edit');
    expect(history.undo()).toBe('red');
    expect(history.undo()).toBe('blue');
    expect(history.redo()).toBe('red');
    expect(history.redo()).toBe('green');
  });
});
