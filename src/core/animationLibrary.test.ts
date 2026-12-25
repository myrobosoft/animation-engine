import { describe, expect, it } from 'vitest';
import { EXTRA_CLIP_SPECS, buildClipFromSpec, buildExtraClips } from './animationLibrary';
import { buildSampleProject } from './sampleLoader';
import { makePixelHero } from './sampleCharacters';
import { AnimationEngine } from './engine';
import { getAllSampleClips } from './sampleAnimations';

describe('animation library', () => {
  it('provides 50+ unique extra clip specs', () => {
    expect(EXTRA_CLIP_SPECS.length).toBeGreaterThanOrEqual(50);
    const ids = new Set(EXTRA_CLIP_SPECS.map((s) => s.id));
    expect(ids.size).toBe(EXTRA_CLIP_SPECS.length);
    for (const spec of EXTRA_CLIP_SPECS) {
      expect(spec.name.length).toBeGreaterThan(0);
      expect(spec.duration).toBeGreaterThan(0.2);
    }
    const base = new Set(Object.keys(getAllSampleClips(makePixelHero())));
    for (const id of ids) expect(base.has(id)).toBe(false);
  });

  it('builds valid clips for every spec with all bones posed and increasing times', () => {
    const character = makePixelHero();
    for (const spec of EXTRA_CLIP_SPECS) {
      const clip = buildClipFromSpec(character, spec);
      expect(clip.id).toBe(spec.id);
      expect(clip.duration).toBe(spec.duration);
      expect(clip.loop).toBe(spec.loop);
      expect(clip.keyframes.length).toBeGreaterThanOrEqual(3);
      let last = -1;
      for (const kf of clip.keyframes) {
        expect(kf.time).toBeGreaterThan(last);
        last = kf.time;
        expect(Object.keys(kf.poses).sort()).toEqual(Object.keys(character.bones).sort());
        for (const pose of Object.values(kf.poses)) {
          expect(Number.isFinite(pose.angle)).toBe(true);
          expect(Number.isFinite(pose.position.x)).toBe(true);
          expect(Number.isFinite(pose.position.y)).toBe(true);
        }
      }
      expect(clip.keyframes[clip.keyframes.length - 1].time).toBeCloseTo(spec.duration, 6);
    }
  });

  it('produces distinct motion for clips and can merge extra clips into a character', () => {
    const character = makePixelHero();
    const signatures = new Set(
      EXTRA_CLIP_SPECS.map((spec) => JSON.stringify(buildClipFromSpec(character, spec).keyframes.map((k) => k.poses)))
    );
    expect(signatures.size).toBeGreaterThanOrEqual(45);

    character.clips = getAllSampleClips(character);
    const extra = buildExtraClips(character);
    expect(Object.keys(extra).length).toBe(EXTRA_CLIP_SPECS.length);
    expect(extra.walk_slow).toBeDefined();
    expect(extra.dance_fast).toBeDefined();
    const merged = { ...character.clips, ...extra };
    expect(Object.keys(merged).length).toBeGreaterThanOrEqual(50);
    const engine = new AnimationEngine({ ...character, clips: merged, activeClipId: 'dance' });
    const pose = engine.getPoseAt(0.25, 'dance_fast');
    expect(Object.keys(pose).length).toBeGreaterThan(0);
    expect(Number.isFinite(pose[character.rootBoneId]?.angle ?? 0)).toBe(true);

    // اگر شناسه‌ای از قبل باشد و includeExisting=false، دوباره اضافه نمی‌شود
    character.clips.walk_slow = buildClipFromSpec(character, EXTRA_CLIP_SPECS.find((s) => s.id === 'walk_slow')!);
    const withoutDup = buildExtraClips(character);
    expect(Object.keys(withoutDup).length).toBe(EXTRA_CLIP_SPECS.length - 1);
    const withDup = buildExtraClips(character, true);
    expect(Object.keys(withDup).length).toBe(EXTRA_CLIP_SPECS.length);
  });

  it('works with sample project characters too', () => {
    const project = buildSampleProject();
    for (const character of project.characters) {
      const extra = buildExtraClips(character);
      expect(Object.keys(extra).length).toBe(EXTRA_CLIP_SPECS.length);
      for (const clip of Object.values(extra)) {
        expect(clip.keyframes[0].poses[character.rootBoneId]).toBeDefined();
      }
    }
  });
});
