import { describe, expect, it } from 'vitest';
import { explosionOffsets } from '../core/explosion';
import { convertLength, formatMeasurement } from '../core/measurement';
import { ByteLruCache } from '../core/modelLoader/cache';
import { SPECIMEN_BY_ID } from '../core/registry';
import { initialViewerState, viewerReducer, visibleStructureIds } from '../core/viewerState';

describe('explosionOffsets', () => {
  const nodes = [
    { center: [1, 0, 0] as [number, number, number], parent: -1 },
    { center: [0, 0, 0] as [number, number, number], parent: -1 },
    { center: [1, 1, 0] as [number, number, number], parent: 0 },
  ];
  it('is zero when assembled', () => {
    expect(explosionOffsets(nodes, [0, 0, 0], 2, 0)).toEqual([[0, 0, 0], [0, 0, 0], [0, 0, 0]]);
  });
  it('moves structures away from the centre and children with their parent', () => {
    const o = explosionOffsets(nodes, [0, 0, 0], 2, 1);
    expect(o[0][0]).toBeGreaterThan(0);
    expect(o[1]).toEqual([0, 0, 0]);
    expect(o[2][0]).toBeCloseTo(o[0][0]);
    expect(o[2][1]).toBeGreaterThan(0);
  });
});

describe('measurement', () => {
  it('converts units', () => {
    expect(convertLength(1, 'm', 'mm')).toBe(1000);
    expect(convertLength(340, 'nm', 'µm')).toBeCloseTo(0.34);
  });
  it('reports calibrated values in real units', () => {
    const m = formatMeasurement(3.4, { kind: 'calibrated', unit: 'nm', unitsPerModelUnit: 1, note: 'x' }, 'nm');
    expect(m).toMatchObject({ calibrated: true, value: 3.4, unit: 'nm' });
  });
  it('never invents units for uncalibrated models', () => {
    const m = formatMeasurement(12.3456, { kind: 'uncalibrated', note: 'no scale' });
    expect(m.calibrated).toBe(false);
    expect(m.unit).toBe('model units');
  });
});

describe('viewer state', () => {
  const mosquito = SPECIMEN_BY_ID['mosquito-in-amber'];
  const cell = SPECIMEN_BY_ID['animal-cell'];
  it('respects defaultVisible: false', () => {
    const s = initialViewerState(mosquito);
    expect(visibleStructureIds(mosquito, s)).toEqual(['mosquito-body']);
  });
  it('resets when the specimen changes', () => {
    let s = initialViewerState(cell);
    s = viewerReducer(s, { type: 'explode', value: 0.8 });
    s = viewerReducer(s, { type: 'select', id: cell.structures[0].id });
    s = viewerReducer(s, { type: 'specimen', specimen: mosquito });
    expect(s).toEqual(initialViewerState(mosquito));
  });
  it('hides and restores the selected structure', () => {
    let s = initialViewerState(cell);
    const all = visibleStructureIds(cell, s).length;
    s = viewerReducer(s, { type: 'select', id: cell.structures[0].id });
    s = viewerReducer(s, { type: 'hideSelected' });
    expect(visibleStructureIds(cell, s)).toHaveLength(all - 1);
    s = viewerReducer(s, { type: 'restoreHidden' });
    expect(visibleStructureIds(cell, s)).toHaveLength(all);
  });
});

describe('ByteLruCache', () => {
  it('evicts least recently used entries past its budget', () => {
    const c = new ByteLruCache(10);
    c.set('a', new ArrayBuffer(4));
    c.set('b', new ArrayBuffer(4));
    c.get('a');
    c.set('c', new ArrayBuffer(4));
    expect(c.get('b')).toBeUndefined();
    expect(c.get('a')).toBeDefined();
    expect(c.size).toBe(8);
  });
  it('skips entries larger than the budget', () => {
    const c = new ByteLruCache(10);
    c.set('x', new ArrayBuffer(20));
    expect(c.size).toBe(0);
  });
});
