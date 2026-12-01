import { describe, expect, it } from 'vitest';
import {
  MOTION_CYCLE,
  buildFactTour,
  buildSpecimenTour,
  motionAtTime,
  parseMetres,
  parseMyaRange,
  taxonomyRanks,
} from '../core/lessons/moduleTour';
import { ATLAS_BY_ID, SPECIMENS, isRenderable } from '../core/registry';
import { REFERENCE_BY_ID } from '../data/references';

const specimenEngine = SPECIMENS.filter((s) => isRenderable(s) && s.model!.format !== 'bodyparts3d');

describe('module lessons', () => {
  it('every specimen in every atlas has a lesson', () => {
    for (const s of SPECIMENS) {
      const tour = isRenderable(s) && specimenEngine.includes(s) ? buildSpecimenTour(s) : buildFactTour(s, ATLAS_BY_ID[s.atlasId].name);
      expect(tour.chapters.length, s.id).toBeGreaterThanOrEqual(2);
      expect(new Set(tour.chapters.map((c) => c.id)).size, s.id).toBe(tour.chapters.length);
    }
  });

  it('3D tours only point at structures the model has', () => {
    for (const s of specimenEngine) {
      const tour = buildSpecimenTour(s);
      const ids = new Set(s.structures.map((x) => x.id));
      for (const ch of tour.chapters) {
        for (const c of ch.callouts) expect(ids.has(c.target), `${s.id} ${c.target}`).toBe(true);
        for (const r of ch.inspect.refIds) expect(REFERENCE_BY_ID[r], `${s.id} ${r}`).toBeDefined();
      }
      expect(['explode', 'section']).toContain(tour.motion.kind);
    }
  });

  it('fact lessons cite real sources and never claim a model', () => {
    for (const s of SPECIMENS.filter((x) => !isRenderable(x))) {
      const tour = buildFactTour(s, ATLAS_BY_ID[s.atlasId].name);
      for (const ch of tour.chapters) for (const r of ch.refIds ?? []) expect(REFERENCE_BY_ID[r], `${s.id} ${r}`).toBeDefined();
      expect(tour.chapters.at(-1)!.visual.kind).toBe('status');
    }
  });

  it('parses time ranges and sizes', () => {
    expect(parseMyaRange('68–66 million years ago')).toEqual({ fromMa: 68, toMa: 66 });
    expect(parseMyaRange('no dates here')).toBeNull();
    expect(parseMetres('12–13 m long')).toEqual({ min: 12, max: 13 });
  });

  it('builds a classification ladder from taxonomy', () => {
    const rex = SPECIMENS.find((s) => s.id === 'tyrannosaurus-rex')!;
    expect(taxonomyRanks(rex).length).toBeGreaterThan(2);
  });

  it('motion cycle goes out, holds and returns', () => {
    expect(motionAtTime(0)).toBeCloseTo(0);
    expect(motionAtTime(2.5)).toBeCloseTo(100);
    expect(motionAtTime(MOTION_CYCLE - 0.5)).toBeCloseTo(0);
  });
});
