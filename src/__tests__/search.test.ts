import { describe, expect, it } from 'vitest';
import { ATLASES } from '../data/atlases';
import { SPECIMENS } from '../core/registry';
import { buildGlobalIndex, humanDocs, searchGlobal } from '../core/search';

const docs = buildGlobalIndex(ATLASES, SPECIMENS);

describe('global search', () => {
  it('finds T. rex from "T-Rex"', () => {
    const r = searchGlobal(docs, 'T-Rex');
    expect(r[0]?.specimenId).toBe('tyrannosaurus-rex');
  });
  it('finds the plant cell nucleus structure', () => {
    const r = searchGlobal(docs, 'plant cell nucleus');
    expect(r.some((x) => x.type === 'structure' && x.specimenId === 'plant-cell' && /nucleus/i.test(x.label))).toBe(true);
  });
  it('shows the shark entry for "shark gills" even without a model', () => {
    const r = searchGlobal(docs, 'shark gills');
    expect(r.some((x) => x.type === 'specimen' && /shark/i.test(x.label))).toBe(true);
  });
  it('matches human structures with an implied "human" prefix', () => {
    const entries = [{ key: 'femur', label: 'Femur', haystack: 'femur thigh bone', parts: [1, 2] }] as never;
    const r = searchGlobal(humanDocs(entries), 'human femur');
    expect(r[0]?.label).toBe('Femur');
  });
});
