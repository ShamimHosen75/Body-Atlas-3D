import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { PropertyBinding } from 'three';
import { describe, expect, it } from 'vitest';
import { ATLASES, SPECIMENS, SPECIMEN_BY_ID, atlasCounts, isRenderable, specimenFeatures } from '../core/registry';
import { validateRegistry } from '../core/validation';
import { ASSETS, ASSET_BY_ID } from '../data/assets';
import { REFERENCES } from '../data/references';

describe('registry', () => {
  it('passes validation with no issues', () => {
    expect(validateRegistry({ atlases: ATLASES, specimens: SPECIMENS, assets: ASSETS, references: REFERENCES })).toEqual([]);
  });

  it('has all nine atlases, each with at least one specimen', () => {
    expect(ATLASES.map((a) => a.id)).toHaveLength(9);
    for (const a of ATLASES) expect(atlasCounts(a.id).total, a.id).toBeGreaterThan(0);
  });

  it('only marks specimens available when a licensed asset backs them', () => {
    for (const s of SPECIMENS.filter(isRenderable)) {
      for (const id of s.model!.assetIds) expect(ASSET_BY_ID[id], `${s.id} → ${id}`).toBeDefined();
    }
    for (const s of SPECIMENS.filter((x) => x.status !== 'available')) expect(s.model, s.id).toBeUndefined();
  });

  it('keeps the human male as a BodyParts3D specimen', () => {
    expect(SPECIMEN_BY_ID['human-male'].model?.format).toBe('bodyparts3d');
  });

  it('disables per-structure tools for single-structure models', () => {
    for (const s of SPECIMENS.filter(isRenderable)) {
      if (s.model!.format === 'bodyparts3d') continue;
      const f = specimenFeatures(s);
      if (s.structures.length <= 1) {
        expect(f.explode, s.id).toBe(false);
        expect(f.isolate, s.id).toBe(false);
      }
    }
    const fox = specimenFeatures(SPECIMEN_BY_ID['red-fox']);
    expect(fox.explode).toBe(false);
    expect(fox.calibratedMeasurement).toBe(false);
    expect(fox.animation).toBe(true);
  });

  it('gives unavailable specimens no 3D tools', () => {
    const f = specimenFeatures(SPECIMEN_BY_ID['tyrannosaurus-rex']);
    expect(f.systems || f.explode || f.clipping || f.measurement).toBe(false);
  });

  it('labels every dinosaur fact with a certainty', () => {
    for (const s of SPECIMENS.filter((x) => x.atlasId === 'dinosaur')) {
      for (const fact of s.facts) expect(['established', 'estimate', 'reconstruction']).toContain(fact.certainty);
    }
  });
});

/** Reads the JSON chunk of a binary glTF file. */
function glbJson(path: string): { nodes?: { name?: string }[]; meshes?: { name?: string }[] } {
  const buf = readFileSync(path);
  expect(buf.readUInt32LE(0)).toBe(0x46546c67); // "glTF"
  const len = buf.readUInt32LE(12);
  return JSON.parse(buf.subarray(20, 20 + len).toString('utf8'));
}

describe('GLB assets', () => {
  for (const s of SPECIMENS.filter((x) => x.model?.format === 'glb')) {
    it(`${s.id}: file exists, size matches and every structure maps to a mesh`, () => {
      const path = resolve(__dirname, '../../public', s.model!.path);
      expect(statSync(path).size).toBe(s.model!.bytes);
      const json = glbJson(path);
      const names = new Set([...(json.nodes ?? []), ...(json.meshes ?? [])].map((n) => PropertyBinding.sanitizeNodeName(n.name ?? '')));
      for (const st of s.structures) for (const m of st.meshNames) expect(names.has(PropertyBinding.sanitizeNodeName(m)), `${st.id} → ${m}`).toBe(true);
    });
  }
});
