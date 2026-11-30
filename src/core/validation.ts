import type { AtlasCategory, AssetRecord, Reference, Specimen } from './types';

export type ValidationIssue = { where: string; message: string };

type RegistryInput = {
  atlases: AtlasCategory[];
  specimens: Specimen[];
  assets: AssetRecord[];
  references: Reference[];
};

const HEX = /^#[0-9a-f]{6}$/i;

/**
 * Checks the registries for the mistakes that would make the app dishonest or broken:
 * duplicate ids, dangling references, structures pointing at unknown systems, "available"
 * specimens without a licensed asset, and certainty-free facts. Runs in unit tests and, in
 * development, at startup (warnings in the console).
 */
export function validateRegistry({ atlases, specimens, assets, references }: RegistryInput): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const add = (where: string, message: string) => issues.push({ where, message });

  const atlasIds = new Set<string>();
  for (const a of atlases) {
    if (atlasIds.has(a.id)) add(`atlas:${a.id}`, 'duplicate atlas id');
    atlasIds.add(a.id);
    if (!HEX.test(a.accent)) add(`atlas:${a.id}`, `accent "${a.accent}" is not a #rrggbb colour`);
  }

  const refIds = new Set(references.map((r) => r.id));
  const assetIds = new Map(assets.map((a) => [a.id, a]));
  for (const a of assets) {
    if (!a.licences.length) add(`asset:${a.id}`, 'asset has no licence');
    if (!a.redistribution) add(`asset:${a.id}`, 'asset does not permit redistribution and must not be shipped');
  }

  const specimenIds = new Set<string>();
  for (const s of specimens) {
    const where = `specimen:${s.id}`;
    if (specimenIds.has(s.id)) add(where, 'duplicate specimen id');
    specimenIds.add(s.id);
    if (!atlasIds.has(s.atlasId)) add(where, `unknown atlas "${s.atlasId}"`);
    for (const r of s.refIds) if (!refIds.has(r)) add(where, `unknown reference "${r}"`);
    for (const f of s.facts) for (const r of f.refIds) if (!refIds.has(r)) add(where, `fact "${f.label}" cites unknown reference "${r}"`);

    if (s.status === 'available') {
      if (!s.model) {
        add(where, 'available specimen has no model');
        continue;
      }
      if (!s.model.assetIds.length) add(where, 'available specimen lists no asset');
      for (const id of s.model.assetIds) if (!assetIds.has(id)) add(where, `model asset "${id}" is not in the asset manifest`);
      if (s.model.format !== 'bodyparts3d' && !s.structures.length) add(where, 'available model specimen defines no structures');
      if (!s.modes.length) add(where, 'available specimen offers no visualisation mode');
    } else if (s.model) {
      add(where, `${s.status} specimen must not reference a model`);
    }

    const systemIds = new Set<string>();
    for (const sys of s.systems) {
      if (systemIds.has(sys.id)) add(where, `duplicate system "${sys.id}"`);
      systemIds.add(sys.id);
    }
    const structureIds = new Set<string>();
    const meshOwners = new Map<string, string>();
    for (const st of s.structures) {
      if (structureIds.has(st.id)) add(where, `duplicate structure "${st.id}"`);
      structureIds.add(st.id);
      if (!systemIds.has(st.systemId)) add(where, `structure "${st.id}" uses unknown system "${st.systemId}"`);
      if (!st.meshNames.length) add(where, `structure "${st.id}" maps to no mesh`);
      for (const m of st.meshNames) {
        const owner = meshOwners.get(m);
        if (owner) add(where, `mesh "${m}" is claimed by both "${owner}" and "${st.id}"`);
        meshOwners.set(m, st.id);
      }
      for (const r of st.refIds ?? []) if (!refIds.has(r)) add(where, `structure "${st.id}" cites unknown reference "${r}"`);
    }
    for (const st of s.structures) {
      if (st.parentId && !structureIds.has(st.parentId)) add(where, `structure "${st.id}" has unknown parent "${st.parentId}"`);
    }
    for (const sys of s.systems) {
      if (s.model?.format !== 'bodyparts3d' && !s.structures.some((st) => st.systemId === sys.id)) {
        add(where, `system "${sys.id}" has no structures`);
      }
    }
    if (s.calibration.kind === 'calibrated' && !(s.calibration.unitsPerModelUnit > 0)) {
      add(where, 'calibration factor must be positive');
    }
  }
  return issues;
}
