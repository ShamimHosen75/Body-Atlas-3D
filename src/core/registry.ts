import type { AtlasId, FeatureSet, Specimen } from './types';
import { ATLASES, ATLAS_BY_ID } from '../data/atlases';
import { HUMAN_SPECIMENS } from '../data/species/human';
import { DINOSAUR_SPECIMENS } from '../data/species/dinosaurs';
import { ANIMAL_SPECIMENS } from '../data/species/animals';
import { MARINE_SPECIMENS } from '../data/species/marine';
import { INSECT_SPECIMENS } from '../data/species/insects';
import { AVIAN_SPECIMENS, BOTANICAL_SPECIMENS, HERP_SPECIMENS } from '../data/species/others';
import { MICRO_SPECIMENS } from '../data/species/micro';

export { ATLASES, ATLAS_BY_ID };

/** Every specimen in every atlas. Order within an atlas is display order. */
export const SPECIMENS: Specimen[] = [
  ...HUMAN_SPECIMENS,
  ...DINOSAUR_SPECIMENS,
  ...ANIMAL_SPECIMENS,
  ...MARINE_SPECIMENS,
  ...INSECT_SPECIMENS,
  ...AVIAN_SPECIMENS,
  ...HERP_SPECIMENS,
  ...BOTANICAL_SPECIMENS,
  ...MICRO_SPECIMENS,
];

export const SPECIMEN_BY_ID: Record<string, Specimen> = Object.fromEntries(SPECIMENS.map((s) => [s.id, s]));

export const DEFAULT_SPECIMEN_ID = 'human-male';

export function specimensFor(atlasId: AtlasId): Specimen[] {
  return SPECIMENS.filter((s) => s.atlasId === atlasId);
}

export function atlasCounts(atlasId: AtlasId) {
  const list = specimensFor(atlasId);
  return {
    total: list.length,
    available: list.filter((s) => s.status === 'available').length,
    pending: list.filter((s) => s.status === 'model-pending').length,
  };
}

export const isRenderable = (s: Specimen) => s.status === 'available' && !!s.model;

/**
 * Which controls the UI may show for a specimen. Everything is derived from the data so a
 * single-mesh model never offers per-structure tools it cannot honour.
 */
export function specimenFeatures(s: Specimen): FeatureSet {
  if (!isRenderable(s)) {
    return {
      systems: false,
      structureSelection: false,
      isolate: false,
      explode: false,
      clipping: false,
      measurement: false,
      calibratedMeasurement: false,
      animation: false,
      modes: [],
    };
  }
  if (s.model!.format === 'bodyparts3d') {
    // The human engine has its own, richer feature set (2,234 selectable parts).
    return {
      systems: true,
      structureSelection: true,
      isolate: true,
      explode: true,
      clipping: false,
      measurement: false,
      calibratedMeasurement: false,
      animation: false,
      modes: ['original'],
    };
  }
  const structureCount = s.structures.length;
  return {
    systems: s.systems.length > 0,
    structureSelection: structureCount > 0,
    isolate: structureCount > 1,
    explode: structureCount > 1,
    clipping: true,
    measurement: true,
    calibratedMeasurement: s.calibration.kind === 'calibrated',
    animation: (s.animations?.length ?? 0) > 0,
    modes: s.modes,
  };
}
