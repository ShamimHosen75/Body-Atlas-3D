export type Vec3 = [number, number, number];

export type ExplodeNode = {
  center: Vec3;
  /** Index of the parent node, or -1. Children move with their parent, then apart from it. */
  parent: number;
};

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (a: Vec3) => Math.hypot(a[0], a[1], a[2]);

/**
 * Radial explosion offsets for a set of structures. Each structure moves away from its parent's
 * centre (or the specimen centre) along the line joining them, so the layout stays spatially
 * meaningful and reassembles exactly at amount 0. Structures that sit at the centre stay put.
 *
 * @param amount 0 = assembled, 1 = fully separated
 * @param radius bounding radius of the specimen, sets the scale of the separation
 */
export function explosionOffsets(nodes: ExplodeNode[], modelCenter: Vec3, radius: number, amount: number, intensity = 1): Vec3[] {
  const k = Math.max(0, Math.min(1, amount)) * intensity;
  const out: Vec3[] = nodes.map(() => [0, 0, 0]);
  if (k === 0 || radius <= 0) return out;
  const order = topologicalOrder(nodes);
  for (const i of order) {
    const node = nodes[i];
    const origin = node.parent >= 0 ? nodes[node.parent].center : modelCenter;
    const d = sub(node.center, origin);
    const l = len(d);
    const base: Vec3 = node.parent >= 0 ? out[node.parent] : [0, 0, 0];
    if (l < radius * 1e-3) {
      out[i] = [...base];
      continue;
    }
    // Farther structures travel a little further so the outer ones clear the inner ones.
    const travel = radius * k * (0.55 + 0.75 * Math.min(1, l / radius));
    out[i] = [base[0] + (d[0] / l) * travel, base[1] + (d[1] / l) * travel, base[2] + (d[2] / l) * travel];
  }
  return out;
}

function topologicalOrder(nodes: ExplodeNode[]): number[] {
  const order: number[] = [];
  const state = new Uint8Array(nodes.length);
  const visit = (i: number) => {
    if (state[i] === 2) return;
    if (state[i] === 1) throw new Error('Structure hierarchy contains a cycle.');
    state[i] = 1;
    const p = nodes[i].parent;
    if (p >= 0) visit(p);
    state[i] = 2;
    order.push(i);
  };
  nodes.forEach((_, i) => visit(i));
  return order;
}
