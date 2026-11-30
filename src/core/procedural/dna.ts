import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * B-form DNA built in nanometres from textbook parameters:
 *  - rise 0.34 nm per base pair, ~10.5 bp per turn (twist ≈ 34.3°)
 *  - phosphate radius ≈ 0.9 nm (overall diameter ≈ 2 nm)
 *  - the two backbones are offset by ~150° around the axis, which opens a wide major groove and
 *    a narrow minor groove.
 * Bases are simplified rods; atoms are not modelled.
 */
export const B_DNA = {
  risePerBp: 0.34,
  bpPerTurn: 10.5,
  backboneRadius: 0.9,
  strandOffsetDeg: 150,
};

/** Illustrative sequence for strand 1 (5'→3'). */
const SEQUENCE = 'ATGCGTACCTGAGCTTAAGCGATC';
const PARTNER: Record<string, string> = { A: 'T', T: 'A', G: 'C', C: 'G' };
const BASE_ID: Record<string, string> = { A: 'base-adenine', T: 'base-thymine', G: 'base-guanine', C: 'base-cytosine' };

export function buildDna(colors: Record<string, string>): THREE.Group {
  const group = new THREE.Group();
  const n = SEQUENCE.length;
  const twist = (Math.PI * 2) / B_DNA.bpPerTurn;
  const offset = THREE.MathUtils.degToRad(B_DNA.strandOffsetDeg);
  const height = (n - 1) * B_DNA.risePerBp;
  const at = (i: number, strand: 0 | 1) => {
    const a = i * twist + (strand ? offset : 0);
    return new THREE.Vector3(Math.cos(a) * B_DNA.backboneRadius, i * B_DNA.risePerBp - height / 2, Math.sin(a) * B_DNA.backboneRadius);
  };

  for (const strand of [0, 1] as const) {
    const pts: THREE.Vector3[] = [];
    // Sample between base pairs so the tube follows the helix smoothly.
    for (let i = -0.4; i <= n - 0.6; i += 0.2) pts.push(at(i, strand));
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.TubeGeometry(curve, n * 10, 0.12, 10, false);
    const phosphates = Array.from({ length: n }, (_, i) => new THREE.SphereGeometry(0.17, 12, 8).translate(...at(i, strand).toArray()));
    const geo = mergeGeometries([tube.toNonIndexed(), ...phosphates.map((g) => g.toNonIndexed())]);
    const id = strand ? 'strand-b' : 'strand-a';
    group.add(mesh(id, geo, colors[id]));
  }

  // Each base reaches from its backbone to just short of the helix axis; the gap is where the
  // hydrogen bonds sit.
  const byBase: Record<string, THREE.BufferGeometry[]> = {};
  for (let i = 0; i < n; i++) {
    const b1 = SEQUENCE[i];
    const b2 = PARTNER[b1];
    const p1 = at(i, 0);
    const p2 = at(i, 1);
    const mid = p1.clone().lerp(p2, 0.5);
    for (const [base, from] of [[b1, p1], [b2, p2]] as const) {
      const to = from.clone().lerp(mid, 0.92);
      const purine = base === 'A' || base === 'G';
      const g = rod(from, to, purine ? 0.13 : 0.1);
      (byBase[base] ??= []).push(g);
    }
  }
  for (const [base, geos] of Object.entries(byBase)) {
    const id = BASE_ID[base];
    group.add(mesh(id, mergeGeometries(geos.map((g) => g.toNonIndexed())), colors[id]));
  }
  return group;
}

function rod(from: THREE.Vector3, to: THREE.Vector3, radius: number) {
  const dir = to.clone().sub(from);
  const g = new THREE.CylinderGeometry(radius, radius, dir.length(), 10, 1);
  g.translate(0, dir.length() / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
  g.translate(from.x, from.y, from.z);
  return g;
}

function mesh(name: string, geometry: THREE.BufferGeometry, color = '#cccccc') {
  geometry.computeVertexNormals();
  const m = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.05 }));
  m.name = name;
  return m;
}
