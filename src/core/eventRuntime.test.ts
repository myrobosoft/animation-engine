import { describe, expect, it } from 'vitest';
import { EventRuntime } from './eventRuntime';
import type { SceneEvent } from './events';

const effect: SceneEvent = {
  id: 'e1',
  type: 'effect',
  name: 'flash',
  time: 0.1,
  effectKind: 'flash',
  duration: 0.5,
  intensity: 1,
};

describe('EventRuntime', () => {
  it('fires an effect when playback crosses its time and expires it after its duration', () => {
    const runtime = new EventRuntime(() => undefined);
    runtime.update(0, 0.05, [effect], true);
    expect(runtime.getActiveEffects()).toHaveLength(0);

    runtime.update(0.05, 0.11, [effect], true);
    expect(runtime.getActiveEffects()).toHaveLength(1);
    expect(runtime.getActiveEffects()[0].elapsed).toBeCloseTo(0.06);

    runtime.update(0.11, 0.6, [effect], true);
    expect(runtime.getActiveEffects()).toHaveLength(0);
  });

  it('does not fire events while paused', () => {
    const runtime = new EventRuntime(() => undefined);
    runtime.update(0, 1, [effect], false);
    expect(runtime.getActiveEffects()).toHaveLength(0);
  });

  it('handles scene loop wrap for active effect elapsed time', () => {
    const runtime = new EventRuntime(() => undefined);
    runtime.update(0.05, 0.11, [effect], true, 10);
    expect(runtime.getActiveEffects()[0].elapsed).toBeCloseTo(0.06);

    // جهش از ۹٫۹ ثانیه به ۰٫۱ ثانیه در صحنهٔ ۱۰ ثانیه‌ای = ۰٫۲ ثانیه
    runtime.update(9.9, 0.1, [], true, 10);
    expect(runtime.getActiveEffects()[0].elapsed).toBeCloseTo(0.26);
  });

  it('ignores missing sound assets without throwing', () => {
    const runtime = new EventRuntime(() => undefined);
    const sound: SceneEvent = {
      id: 's1', type: 'sound', name: 'jump', time: 0.1, assetId: 'missing',
    };
    expect(() => runtime.update(0, 0.2, [sound], true)).not.toThrow();
  });
});
