import { describe, expect, it } from 'vitest';
import { PARTICLE_PRESETS, buildParticlePreset, getParticlePreset } from './particlePresets';
import { createEffectEvent } from './events';
import { buildGameTriggers } from './gameLogic';

describe('particle presets', () => {
  it('provides 8+ distinct particle effects with valid colors and styles', () => {
    expect(PARTICLE_PRESETS.length).toBeGreaterThanOrEqual(8);
    const ids = new Set(PARTICLE_PRESETS.map((p) => p.id));
    expect(ids.size).toBe(PARTICLE_PRESETS.length);
    const styles = new Set(PARTICLE_PRESETS.map((p) => p.style));
    expect([...styles].sort()).toEqual(['burst', 'fall', 'rise', 'sparkle']);
    for (const preset of PARTICLE_PRESETS) {
      expect(preset.label.length).toBeGreaterThan(0);
      expect(preset.description.length).toBeGreaterThan(0);
      expect(preset.duration).toBeGreaterThan(0);
      expect(preset.intensity).toBeGreaterThan(0);
      expect(preset.intensity).toBeLessThanOrEqual(1);
      expect(preset.color).toBeGreaterThanOrEqual(0);
      expect(preset.color).toBeLessThanOrEqual(0xffffff);
    }
    expect(buildParticlePreset('explosion').label).toBe('انفجار');
    expect(getParticlePreset('nope')).toBeUndefined();
    expect(() => buildParticlePreset('nope')).toThrow();
  });

  it('creates effect events carrying particleStyle and maps them into game triggers', () => {
    const preset = buildParticlePreset('confetti');
    const evt = createEffectEvent(preset.name, 1.5, 'particles', preset.duration, preset.intensity, preset.color, preset.style);
    expect(evt.effectKind).toBe('particles');
    expect(evt.particleStyle).toBe('fall');
    expect(evt.color).toBe(preset.color);

    const triggers = buildGameTriggers([evt], {});
    expect(triggers).toHaveLength(1);
    expect(triggers[0].effectKind).toBe('particles');
    expect(triggers[0].particleStyle).toBe('fall');
    expect(triggers[0].duration).toBe(preset.duration);
    expect(triggers[0].intensity).toBe(preset.intensity);
    expect(triggers[0].color).toBe(preset.color);

    const plain = createEffectEvent('Flash', 0, 'flash', 0.3, 0.8);
    expect(plain.particleStyle).toBeUndefined();
  });
});
