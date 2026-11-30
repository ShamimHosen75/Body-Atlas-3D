import type { AtlasId } from './types';
import type { ClipAxis } from './viewerState';

export type BodyAxis = 'vertical' | 'horizontal';

/** Upright humans and microscopic subjects use a vertical long axis; animals are horizontal, head toward +Z. */
export const bodyAxisFor = (atlasId: AtlasId): BodyAxis => (atlasId === 'human' || atlasId === 'micro' || atlasId === 'botanical' ? 'vertical' : 'horizontal');

export function planeNormal(axis: Exclude<ClipAxis, 'none'>, body: BodyAxis): [number, number, number] {
  if (axis === 'sagittal') return [1, 0, 0];
  if (axis === 'frontal') return body === 'vertical' ? [0, 0, 1] : [0, 1, 0];
  return body === 'vertical' ? [0, 1, 0] : [0, 0, 1];
}

/**
 * Plane (normal, constant) in three.js convention: points with normal·p + constant < 0 are cut
 * away. `position` runs from -1 (min of the bounds) to 1 (max).
 */
export function clipPlane(
  axis: Exclude<ClipAxis, 'none'>,
  body: BodyAxis,
  position: number,
  inverted: boolean,
  min: [number, number, number],
  max: [number, number, number],
): { normal: [number, number, number]; constant: number } {
  const n = planeNormal(axis, body);
  const k = n.findIndex((x) => x !== 0);
  const mid = (min[k] + max[k]) / 2;
  const half = (max[k] - min[k]) / 2;
  const along = mid + Math.max(-1, Math.min(1, position)) * half;
  return inverted ? { normal: [-n[0], -n[1], -n[2]], constant: along } : { normal: n, constant: -along };
}
