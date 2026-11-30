import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/**
 * Schematic eukaryotic cells in the style of textbook diagrams. Positions use a seeded random
 * generator so the model is identical on every load. Sizes are representative, not to scale.
 */

type Colors = Record<string, string>;

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function material(color: string, opts: { opacity?: number; side?: THREE.Side } = {}) {
  const translucent = (opts.opacity ?? 1) < 1;
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.55,
    metalness: 0.02,
    transparent: translucent,
    opacity: opts.opacity ?? 1,
    depthWrite: !translucent,
    side: opts.side ?? THREE.FrontSide,
  });
}

function mesh(name: string, geometry: THREE.BufferGeometry, mat: THREE.Material) {
  const m = new THREE.Mesh(geometry, mat);
  m.name = name;
  if ((mat as THREE.MeshStandardMaterial).transparent) m.renderOrder = 2;
  return m;
}

const merge = (geos: THREE.BufferGeometry[]) => {
  const merged = mergeGeometries(geos.map((g) => (g.index ? g.toNonIndexed() : g)));
  merged.computeVertexNormals();
  return merged;
};

/** Random point inside an ellipsoid shell, avoiding a central exclusion sphere. */
function scatter(r: () => number, radii: THREE.Vector3, minR: number, maxR: number, avoid?: { c: THREE.Vector3; r: number }) {
  for (let tries = 0; tries < 200; tries++) {
    const v = new THREE.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1);
    const l = v.length();
    if (l > 1 || l < 1e-3) continue;
    const k = minR + (maxR - minR) * r();
    const p = v.normalize().multiplyScalar(k).multiply(radii);
    if (avoid && p.distanceTo(avoid.c) < avoid.r) continue;
    return p;
  }
  return new THREE.Vector3(maxR * radii.x, 0, 0);
}

const randomQuat = (r: () => number) => new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * Math.PI * 2, r() * Math.PI * 2, r() * Math.PI * 2));

function mitochondria(r: () => number, count: number, radii: THREE.Vector3, avoid: { c: THREE.Vector3; r: number }) {
  const geos: THREE.BufferGeometry[] = [];
  for (let i = 0; i < count; i++) {
    const g = new THREE.CapsuleGeometry(0.055, 0.16 + r() * 0.08, 6, 12);
    // Inner ridges hint at cristae.
    const ridge = new THREE.TorusGeometry(0.056, 0.01, 6, 16);
    const parts = [g, ...[-0.05, 0, 0.05].map((y) => ridge.clone().rotateX(Math.PI / 2).translate(0, y, 0))];
    const geo = merge(parts);
    geo.applyQuaternion(randomQuat(r));
    geo.translate(...scatter(r, radii, 0.5, 0.82, avoid).toArray());
    geos.push(geo);
  }
  return merge(geos);
}

function ribosomes(r: () => number, count: number, radii: THREE.Vector3, avoid: { c: THREE.Vector3; r: number }) {
  const geos: THREE.BufferGeometry[] = [];
  for (let i = 0; i < count; i++) {
    geos.push(new THREE.IcosahedronGeometry(0.014, 0).translate(...scatter(r, radii, 0.35, 0.92, avoid).toArray()));
  }
  return merge(geos);
}

function roughEr(r: () => number, nucleus: THREE.Vector3, nucleusR: number) {
  const geos: THREE.BufferGeometry[] = [];
  for (let layer = 0; layer < 4; layer++) {
    const radius = nucleusR + 0.07 + layer * 0.05;
    for (let k = 0; k < 2; k++) {
      const arc = Math.PI * (0.55 + r() * 0.3);
      const sheet = new THREE.TorusGeometry(radius, 0.012, 6, 48, arc);
      sheet.scale(1, 1, 3.2);
      sheet.rotateZ(r() * Math.PI * 2);
      sheet.rotateX((r() - 0.5) * 0.8);
      geos.push(sheet);
      // Ribosomes stud the outer face of rough ER.
      for (let j = 0; j < 18; j++) {
        const a = (j / 18) * arc;
        const p = new THREE.Vector3(Math.cos(a) * (radius + 0.018), Math.sin(a) * (radius + 0.018), (r() - 0.5) * 0.06);
        geos.push(new THREE.IcosahedronGeometry(0.011, 0).translate(p.x, p.y, p.z));
      }
    }
  }
  const g = merge(geos);
  g.translate(nucleus.x, nucleus.y, nucleus.z);
  return g;
}

function smoothEr(r: () => number, center: THREE.Vector3) {
  const geos: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 6; k++) {
    const pts = [center.clone()];
    for (let i = 0; i < 5; i++) pts.push(pts[pts.length - 1].clone().add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.12)));
    geos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.016, 6, false));
  }
  return merge(geos);
}

function golgi(center: THREE.Vector3, facing: number) {
  const geos: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 5; i++) {
    const radius = 0.16 - Math.abs(i - 2) * 0.018;
    const g = new THREE.TorusGeometry(0.3, 0.014, 6, 32, radius / 0.3 * 2.2);
    g.scale(1, 1, 3.5);
    g.rotateZ(-radius / 0.3 * 1.1);
    g.translate(-0.3 + i * 0.035, 0, 0);
    geos.push(g);
  }
  const g = merge(geos);
  g.rotateY(facing);
  g.translate(center.x, center.y, center.z);
  return g;
}

function vesicles(r: () => number, center: THREE.Vector3, count: number) {
  const geos: THREE.BufferGeometry[] = [];
  for (let i = 0; i < count; i++) {
    const p = center.clone().add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.35));
    geos.push(new THREE.SphereGeometry(0.022 + r() * 0.012, 10, 8).translate(p.x, p.y, p.z));
  }
  return merge(geos);
}

function nucleusMeshes(c: Colors, center: THREE.Vector3, radius: number) {
  const env = new THREE.SphereGeometry(radius, 48, 32);
  // Shallow dimples suggest nuclear pores without modelling each pore.
  const pos = env.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = Math.sin(v.x * 60) * Math.sin(v.y * 60) * Math.sin(v.z * 60);
    v.multiplyScalar(1 - Math.max(0, n) * 0.035);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  env.computeVertexNormals();
  env.translate(center.x, center.y, center.z);
  const nucleolus = new THREE.SphereGeometry(radius * 0.36, 24, 16).translate(center.x + radius * 0.2, center.y + radius * 0.1, center.z);
  return [
    mesh('nucleus', env, material(c['nucleus'], { opacity: 0.55, side: THREE.DoubleSide })),
    mesh('nucleolus', nucleolus, material(c['nucleolus'])),
  ];
}

export function buildAnimalCell(c: Colors): THREE.Group {
  const r = rng(7);
  const group = new THREE.Group();
  const radii = new THREE.Vector3(1, 0.82, 0.92);
  const nucleusC = new THREE.Vector3(-0.08, 0.04, 0);
  const nucleusR = 0.3;
  const avoid = { c: nucleusC, r: nucleusR + 0.3 };

  const membrane = new THREE.SphereGeometry(1, 64, 40);
  membrane.scale(radii.x, radii.y, radii.z);
  group.add(mesh('plasma-membrane', membrane, material(c['plasma-membrane'], { opacity: 0.16, side: THREE.DoubleSide })));
  group.add(...nucleusMeshes(c, nucleusC, nucleusR));
  group.add(mesh('rough-er', roughEr(r, nucleusC, nucleusR), material(c['rough-er'])));
  group.add(mesh('smooth-er', smoothEr(r, new THREE.Vector3(-0.15, -0.45, 0.25)), material(c['smooth-er'])));
  const golgiC = new THREE.Vector3(0.48, -0.08, 0.15);
  group.add(mesh('golgi', golgi(golgiC, 0.4), material(c['golgi'])));
  group.add(mesh('vesicles', vesicles(r, golgiC.clone().add(new THREE.Vector3(0.14, 0.05, 0)), 9), material(c['vesicles'])));
  group.add(mesh('mitochondria', mitochondria(r, 9, radii, avoid), material(c['mitochondria'])));
  group.add(mesh('ribosomes', ribosomes(r, 140, radii, avoid), material(c['ribosomes'])));
  const lyso: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 6; i++) lyso.push(new THREE.SphereGeometry(0.045, 16, 12).translate(...scatter(r, radii, 0.45, 0.8, avoid).toArray()));
  group.add(mesh('lysosomes', merge(lyso), material(c['lysosomes'])));
  const centriole = new THREE.CylinderGeometry(0.025, 0.025, 0.09, 9, 1, true);
  const centrosome = merge([
    centriole.clone().translate(0, 0, 0),
    centriole.clone().rotateZ(Math.PI / 2).translate(0.06, 0.03, 0),
  ]).translate(0.22, 0.3, 0.1);
  group.add(mesh('centrosome', centrosome, material(c['centrosome'], { side: THREE.DoubleSide })));
  return group;
}

export function buildPlantCell(c: Colors): THREE.Group {
  const r = rng(11);
  const group = new THREE.Group();
  const size = new THREE.Vector3(2.2, 1.3, 1.3);
  const wall = new RoundedBoxGeometry(size.x, size.y, size.z, 4, 0.16);
  group.add(mesh('cell-wall', wall, material(c['cell-wall'], { opacity: 0.22, side: THREE.DoubleSide })));
  const membrane = new RoundedBoxGeometry(size.x - 0.08, size.y - 0.08, size.z - 0.08, 4, 0.13);
  group.add(mesh('plasma-membrane', membrane, material(c['plasma-membrane'], { opacity: 0.14, side: THREE.DoubleSide })));

  const vacuole = new THREE.SphereGeometry(1, 48, 32);
  vacuole.scale(0.72, 0.42, 0.42).translate(0.12, 0, 0);
  group.add(mesh('central-vacuole', vacuole, material(c['central-vacuole'], { opacity: 0.35, side: THREE.DoubleSide })));

  // Nucleus and cytoplasm are pushed to the edge by the vacuole.
  const nucleusC = new THREE.Vector3(-0.78, 0.2, 0.1);
  group.add(...nucleusMeshes(c, nucleusC, 0.2));

  const half = size.clone().multiplyScalar(0.5).subScalar(0.1);
  const edgePoint = () => {
    for (let tries = 0; tries < 200; tries++) {
      const p = new THREE.Vector3((r() * 2 - 1) * half.x, (r() * 2 - 1) * half.y, (r() * 2 - 1) * half.z);
      const v = p.clone().sub(new THREE.Vector3(0.12, 0, 0)).divide(new THREE.Vector3(0.78, 0.48, 0.48));
      if (v.length() > 1 && p.distanceTo(nucleusC) > 0.3) return p;
    }
    return new THREE.Vector3(half.x * 0.9, 0, 0);
  };

  const chloro: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 16; i++) {
    const body = new THREE.SphereGeometry(1, 20, 14).scale(0.13, 0.06, 0.08);
    const grana = [-0.06, -0.02, 0.02, 0.06].map((x) => new THREE.CylinderGeometry(0.03, 0.03, 0.03, 12).translate(x, 0, 0));
    const g = merge([body, ...grana]);
    g.applyQuaternion(randomQuat(r));
    g.translate(...edgePoint().toArray());
    chloro.push(g);
  }
  group.add(mesh('chloroplasts', merge(chloro), material(c['chloroplasts'])));

  const mito: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.CapsuleGeometry(0.04, 0.12, 6, 12);
    g.applyQuaternion(randomQuat(r));
    g.translate(...edgePoint().toArray());
    mito.push(g);
  }
  group.add(mesh('mitochondria', merge(mito), material(c['mitochondria'])));
  group.add(mesh('rough-er', roughEr(r, nucleusC, 0.2), material(c['rough-er'])));
  group.add(mesh('golgi', golgi(new THREE.Vector3(-0.62, -0.32, 0.25), 0.9).scale(1, 1, 1), material(c['golgi'])));
  const ribo: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 90; i++) ribo.push(new THREE.IcosahedronGeometry(0.012, 0).translate(...edgePoint().toArray()));
  group.add(mesh('ribosomes', merge(ribo), material(c['ribosomes'])));
  return group;
}
