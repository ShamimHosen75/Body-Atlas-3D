import { describe, expect, it } from 'vitest';
import {
  HEEL_LIMIT,
  RAISE_PEAK,
  TISSUE_CLASSES,
  buildScene,
  classify,
  heelAtTime,
  heelLiftFor,
  poseAt,
  thetaForHeel,
  tissueShares,
  toDegrees,
} from '../core/lessons/calfRaise';
import { LESSONS } from '../data/lessons';
import { REFERENCE_BY_ID } from '../data/references';

describe('calf raise model', () => {
  it('inverts heel lift to ankle angle', () => {
    for (const h of [0, 12.5, 35, RAISE_PEAK, HEEL_LIMIT]) expect(heelLiftFor(thetaForHeel(h))).toBeCloseTo(h, 3);
    expect(poseAt(-10).heel).toBe(0);
    expect(poseAt(500).heel).toBe(HEEL_LIMIT);
  });

  it('stands flat with an Achilles lever of about 5 cm and a multiplier above 2', () => {
    const rest = poseAt(0);
    expect(rest.theta).toBe(0);
    expect(rest.unitDelta).toBeCloseTo(0, 6);
    // Maganaris et al. (1998) measured roughly 4.5–6 cm at rest.
    expect(rest.momentArm).toBeGreaterThan(45);
    expect(rest.momentArm).toBeLessThan(65);
    expect(rest.tendonRatio).toBeGreaterThan(2);
    expect(rest.tendonRatio).toBeCloseTo(rest.forefootLever / rest.momentArm, 10);
  });

  it('shortens the calf and lifts the shin as the heel rises', () => {
    let prev = poseAt(0);
    for (let h = 5; h <= HEEL_LIMIT; h += 5) {
      const p = poseAt(h);
      expect(p.theta).toBeGreaterThan(prev.theta);
      expect(p.unitDelta).toBeLessThan(prev.unitDelta);
      expect(p.ankle.y).toBeGreaterThan(prev.ankle.y);
      expect(p.forefootLever).toBeLessThan(prev.forefootLever);
      prev = p;
    }
    const peak = poseAt(RAISE_PEAK);
    // Unit shortening ≈ moment arm × angle (small-angle check on the model itself).
    const avgArm = (poseAt(0).momentArm + peak.momentArm) / 2;
    expect(Math.abs(peak.unitDelta)).toBeCloseTo(avgArm * peak.theta, -1);
    expect(toDegrees(peak.theta)).toBeGreaterThan(15);
    expect(toDegrees(peak.theta)).toBeLessThan(30);
  });

  it('loops the raise between flat and the peak', () => {
    expect(heelAtTime(0)).toBe(0);
    let max = 0;
    for (let t = 0; t < 10; t += 0.05) {
      const h = heelAtTime(t);
      expect(h).toBeGreaterThanOrEqual(0);
      expect(h).toBeLessThanOrEqual(RAISE_PEAK + 1e-9);
      max = Math.max(max, h);
    }
    expect(max).toBeCloseTo(RAISE_PEAK, 5);
  });

  it('sorts the cut surface into five tissues that sum to one', () => {
    for (const h of [0, RAISE_PEAK]) {
      const scene = buildScene(poseAt(h));
      const shares = tissueShares(scene, { x: -260, y: -10, width: 370, height: 480 }, 60);
      const sum = TISSUE_CLASSES.reduce((a, k) => a + shares[k], 0);
      expect(sum).toBeCloseTo(1, 6);
      for (const k of TISSUE_CLASSES) expect(shares[k], k).toBeGreaterThan(0);
    }
  });

  it('classifies known points', () => {
    const scene = buildScene(poseAt(0));
    expect(classify({ x: -132, y: 300 }, scene)).toBe('bone'); // tibial marrow
    expect(classify({ x: -150, y: 40 }, scene)).toBe('bone'); // calcaneus
    expect(classify({ x: -190, y: 120 }, scene)).toBe('tendon'); // Achilles
    expect(classify({ x: -215, y: 380 }, scene)).toBe('muscle'); // gastrocnemius
    expect(classify({ x: -168, y: 3 }, scene)).toBe('fat'); // heel pad
    expect(classify({ x: 0, y: 200 }, scene)).toBeNull(); // in front of the shin
  });
});

describe('lessons data', () => {
  it('cites known references with a certainty on every fact and inspector entry', () => {
    for (const lesson of LESSONS) {
      for (const f of lesson.facts) {
        expect(f.certainty).toBeTruthy();
        for (const r of f.refIds) expect(REFERENCE_BY_ID[r], `${lesson.id}: ${r}`).toBeDefined();
      }
      for (const [id, e] of Object.entries(lesson.inspector)) {
        expect(e.refIds.length, id).toBeGreaterThan(0);
        for (const r of e.refIds) expect(REFERENCE_BY_ID[r], `${id}: ${r}`).toBeDefined();
      }
    }
  });

  it('gives every chapter an inspector entry and every callout a known target', () => {
    const stats = { rest: poseAt(0), peak: poseAt(RAISE_PEAK) };
    for (const lesson of LESSONS) {
      for (const ch of lesson.chapters) {
        expect(lesson.inspector[ch.inspect], ch.id).toBeDefined();
        expect(ch.title(stats)).not.toMatch(/NaN|undefined/);
        expect(ch.body(stats)).not.toMatch(/NaN|undefined/);
        for (const c of ch.callouts) if (c.inspect) expect(lesson.inspector[c.inspect], c.label).toBeDefined();
      }
    }
  });
});
