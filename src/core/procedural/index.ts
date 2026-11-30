import type * as THREE from 'three';
import { buildAnimalCell, buildPlantCell } from './cells';
import { buildDna } from './dna';

/** Procedural generators by `model.path`. Each returns meshes named after structure ids. */
export const PROCEDURAL_BUILDERS: Record<string, (colors: Record<string, string>) => THREE.Group> = {
  'animal-cell': buildAnimalCell,
  'plant-cell': buildPlantCell,
  'dna-double-helix': buildDna,
};
