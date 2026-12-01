/**
 * Calf raise, cut open: a framework-free sagittal model of the lower leg and foot.
 *
 * Everything the lesson shows is read off this model, so the numbers and the picture always
 * agree: the heel lift sets the ankle angle, the angle moves three rigid bodies (shank, foot,
 * toes), and the Achilles line, the lever arms, the tendon force and the tissue shares are all
 * measured on the posed geometry.
 *
 * Units are millimetres. x points forward (towards the toes), y points up, the floor is y = 0 and
 * the first metatarsophalangeal joint sits near x = 0. The drawing is an original schematic with
 * proportions taken from typical adult values; it is not a scan of a real specimen.
 */

export type Vec = { x: number; y: number };
export type Body = 'shank' | 'foot' | 'toes';
export type Tissue = 'skin' | 'muscle' | 'tendon' | 'cartilage' | 'bone' | 'marrow';
/** The five groups the tissue map sorts every sample into. */
export type TissueClass = 'muscle' | 'fat' | 'skin' | 'bone' | 'tendon';

export type Shape = { id: string; tissue: Tissue; points: Vec[] };

export type Pose = {
  /** Vertical rise of the lowest point of the heel, mm. */
  heel: number;
  /** Plantarflexion of the foot from flat standing, radians. */
  theta: number;
  /** Ankle (talocrural) joint centre. */
  ankle: Vec;
  /** How far the shank has been carried up and forward. */
  shankShift: Vec;
  /** Achilles insertion on the calcaneus. */
  insertion: Vec;
  /** Gastrocnemius origin proxy, above the frame. */
  origin: Vec;
  /** Unit vector along the muscle–tendon line, from insertion towards origin. */
  along: Vec;
  /** Unit normal pointing backwards (posterior) from the tendon line. */
  back: Vec;
  /** Muscle–tendon junction of the gastrocnemius. */
  junction: Vec;
  /** Ground contact under the ball of the foot. */
  ball: Vec;
  /** Perpendicular distance from the ankle centre to the Achilles line, mm. */
  momentArm: number;
  /** Horizontal distance from the ankle centre to the ball of the foot, mm. */
  forefootLever: number;
  /** Tendon force in multiples of body weight for a one-legged raise (static moment balance). */
  tendonRatio: number;
  /** Length of the whole muscle–tendon unit, mm. */
  unitLength: number;
  /** Change in unit length from flat standing, mm (negative = shorter). */
  unitDelta: number;
  /** Length of the gastrocnemius belly in the frame, mm. */
  bellyLength: number;
};

/** First metatarsophalangeal joint centre: the foot rolls about this point. */
export const MTP: Vec = { x: 0, y: 20 };
/** Lowest point of the heel when standing flat. */
export const HEEL_CONTACT: Vec = { x: -176, y: 0 };
/** Ankle joint centre when standing flat. */
export const ANKLE_REST: Vec = { x: -134, y: 84 };
/** Achilles insertion on the calcaneal tuberosity when standing flat. */
export const INSERTION_REST: Vec = { x: -190, y: 42 };
/** Gastrocnemius origin proxy (on the femur, well above the frame) when standing flat. */
export const ORIGIN_REST: Vec = { x: -197, y: 640 };
/** Free Achilles tendon from insertion to the gastrocnemius junction, mm. */
export const TENDON_LENGTH = 175;
/** Lowest soleus fibres on the tendon, measured from the insertion, mm. */
export const SOLEUS_LOW = 92;
/** Largest heel lift the model accepts, mm. */
export const HEEL_LIMIT = 80;
/** Heel lift at the top of the animated raise, mm. */
export const RAISE_PEAK = 69;
const TALUS_R = 21.5;
const SKIN_THICKNESS = 2.4;
const GASTROC_WIDTH = 31;

const rad = (deg: number) => (deg * Math.PI) / 180;
export const toDegrees = (r: number) => (r * 180) / Math.PI;
const add = (a: Vec, b: Vec): Vec => ({ x: a.x + b.x, y: a.y + b.y });
const sub = (a: Vec, b: Vec): Vec => ({ x: a.x - b.x, y: a.y - b.y });
const scale = (a: Vec, k: number): Vec => ({ x: a.x * k, y: a.y * k });
const len = (a: Vec) => Math.hypot(a.x, a.y);
const cross = (a: Vec, b: Vec) => a.x * b.y - a.y * b.x;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Rotates a rest-pose foot point about the MTP joint, lifting the heel by `theta`. */
export function rotateFoot(p: Vec, theta: number): Vec {
  const dx = p.x - MTP.x;
  const dy = p.y - MTP.y;
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  return { x: MTP.x + dx * c + dy * s, y: MTP.y - dx * s + dy * c };
}

/** Heel rise produced by a plantarflexion angle. */
export function heelLiftFor(theta: number): number {
  return rotateFoot(HEEL_CONTACT, theta).y - HEEL_CONTACT.y;
}

/** Plantarflexion angle that lifts the heel by `heel` mm (bisection; the relation is monotonic). */
export function thetaForHeel(heel: number): number {
  const target = clamp(heel, 0, HEEL_LIMIT);
  if (target === 0) return 0;
  let lo = 0;
  let hi = rad(45);
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (heelLiftFor(mid) < target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

function unitLengthAt(theta: number): number {
  const shift = sub(rotateFoot(ANKLE_REST, theta), ANKLE_REST);
  return len(sub(add(ORIGIN_REST, shift), rotateFoot(INSERTION_REST, theta)));
}
const UNIT_LENGTH_REST = unitLengthAt(0);
const BELLY_REST = UNIT_LENGTH_REST - TENDON_LENGTH;

/** Poses the model for a heel lift in millimetres. */
export function poseAt(heelMm: number): Pose {
  const heel = clamp(heelMm, 0, HEEL_LIMIT);
  const theta = thetaForHeel(heel);
  const ankle = rotateFoot(ANKLE_REST, theta);
  const shankShift = sub(ankle, ANKLE_REST);
  const insertion = rotateFoot(INSERTION_REST, theta);
  const origin = add(ORIGIN_REST, shankShift);
  const line = sub(origin, insertion);
  const unitLength = len(line);
  const along = scale(line, 1 / unitLength);
  const back = { x: -along.y, y: along.x };
  const momentArm = Math.abs(cross(sub(ankle, insertion), along));
  const ball = { x: MTP.x, y: 0 };
  const forefootLever = ball.x - ankle.x;
  return {
    heel,
    theta,
    ankle,
    shankShift,
    insertion,
    origin,
    along,
    back,
    junction: add(insertion, scale(along, TENDON_LENGTH)),
    ball,
    momentArm,
    forefootLever,
    tendonRatio: forefootLever / momentArm,
    unitLength,
    unitDelta: unitLength - UNIT_LENGTH_REST,
    bellyLength: unitLength - TENDON_LENGTH,
  };
}

/** Height of the heel during the looping animation (`t` in seconds). Rise, hold, lower, rest. */
export const RAISE_CYCLE = 4.2;
export function heelAtTime(t: number, peak = RAISE_PEAK): number {
  const p = ((t % RAISE_CYCLE) + RAISE_CYCLE) % RAISE_CYCLE;
  const ease = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * x);
  if (p < 1.5) return peak * ease(p / 1.5);
  if (p < 2.2) return peak;
  if (p < 3.7) return peak * (1 - ease((p - 2.2) / 1.5));
  return 0;
}

// ─────────────────────────── Geometry ───────────────────────────

type Weighted = { body: Body; w: number }[];
type Vertex =
  | { kind: 'rigid'; p: Vec; body: Body }
  | { kind: 'blend'; p: Vec; weights: Weighted }
  /** A point carried by the tendon line: `a` mm along it from the insertion, `o` mm behind it. */
  | { kind: 'tendon'; a: number; o: number };

const r = (body: Body, pts: [number, number][]): Vertex[] =>
  pts.map(([x, y]) => ({ kind: 'rigid', p: { x, y }, body }));
const mix = (x: number, y: number, ...weights: [Body, number][]): Vertex => ({
  kind: 'blend',
  p: { x, y },
  weights: weights.map(([body, w]) => ({ body, w })),
});
const onTendon = (a: number, o: number): Vertex => ({ kind: 'tendon', a, o });

function placeBody(p: Vec, body: Body, pose: Pose): Vec {
  if (body === 'shank') return add(p, pose.shankShift);
  if (body === 'foot') return rotateFoot(p, pose.theta);
  return p;
}
function tendonPoint(a: number, o: number, pose: Pose): Vec {
  return add(pose.insertion, add(scale(pose.along, a), scale(pose.back, o)));
}
function place(v: Vertex, pose: Pose): Vec {
  if (v.kind === 'rigid') return placeBody(v.p, v.body, pose);
  if (v.kind === 'tendon') return tendonPoint(v.a, v.o, pose);
  let x = 0;
  let y = 0;
  for (const { body, w } of v.weights) {
    const q = placeBody(v.p, body, pose);
    x += q.x * w;
    y += q.y * w;
  }
  return { x, y };
}

function arc(c: Vec, radius: number, fromDeg: number, toDeg: number, steps = 10): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const a = rad(fromDeg + ((toDeg - fromDeg) * i) / steps);
    out.push([c.x + radius * Math.cos(a), c.y + radius * Math.sin(a)]);
  }
  return out;
}
function ring(c: Vec, inner: number, outer: number, fromDeg: number, toDeg: number): [number, number][] {
  return [...arc(c, outer, fromDeg, toDeg), ...arc(c, inner, toDeg, fromDeg)];
}

// Rigid parts, drawn in rest pose. Bones are a medial sagittal cut through the first ray.
const TIBIA = r('shank', [
  [-164, 106],
  [-160, 95],
  ...arc(ANKLE_REST, 25.5, 160, 20),
  [-104, 98],
  [-99, 112],
  [-103, 136],
  [-110, 172],
  [-112, 250],
  [-112, 640],
  [-152, 640],
  [-152, 250],
  [-151, 172],
  [-157, 132],
]);
const TIBIA_MARROW = r('shank', [
  [-124, 205],
  [-121, 260],
  [-121, 640],
  [-143, 640],
  [-143, 260],
  [-140, 205],
  [-132, 188],
]);
const TIBIA_CARTILAGE = r('shank', ring(ANKLE_REST, 23.6, 25.6, 158, 22));
const TALUS = r('foot', [
  ...arc(ANKLE_REST, TALUS_R, 168, 12),
  [-104, 84],
  [-94, 80],
  [-86, 74],
  [-84, 66],
  [-90, 60],
  [-104, 59],
  [-122, 61],
  [-140, 63],
  [-152, 69],
  [-156, 78],
]);
const TALUS_CARTILAGE = r('foot', ring(ANKLE_REST, TALUS_R - 0.2, 23.4, 172, 8));
const CALCANEUS = r('foot', [
  [-152, 64],
  [-140, 60],
  [-122, 58],
  [-106, 56],
  [-97, 50],
  [-93, 40],
  [-98, 31],
  [-112, 25],
  [-140, 17],
  [-164, 12],
  [-180, 12],
  [-190, 19],
  [-195, 31],
  [-193, 44],
  [-186, 56],
  [-176, 64],
  [-164, 67],
]);
const NAVICULAR = r('foot', [
  [-88, 62],
  [-82, 67],
  [-72, 67],
  [-65, 60],
  [-65, 49],
  [-75, 45],
  [-88, 49],
]);
const CUNEIFORM = r('foot', [
  [-62, 61],
  [-50, 61],
  [-44, 53],
  [-45, 41],
  [-60, 42],
  [-63, 51],
]);
const METATARSAL = r('foot', [
  [-41, 58],
  [-40, 45],
  [-30, 38],
  [-15, 24],
  [-9, 12],
  [1, 8.6],
  [10, 13],
  [12, 22],
  [8, 30],
  [-2, 33],
  [-14, 37],
  [-29, 48],
]);
const MTP_CARTILAGE = r('toes', ring(MTP, 12.4, 14.4, 110, -40));
const PHALANX_PROXIMAL = r('toes', [
  [15, 24],
  [16, 14],
  [24, 12.5],
  [44, 11.5],
  [50, 14.5],
  [50, 21],
  [44, 23],
  [24, 25],
]);
const PHALANX_DISTAL = r('toes', [
  [54, 20],
  [54, 12.5],
  [70, 10],
  [76, 11.5],
  [75, 16.5],
  [64, 19],
]);
const PLANTAR_MUSCLE = r('foot', [
  [-160, 13],
  [-130, 17],
  [-100, 25],
  [-80, 35],
  [-56, 37],
  [-32, 30],
  [-16, 17],
  [-20, 10.5],
  [-50, 12],
  [-90, 10],
  [-130, 9],
  [-160, 9],
]);
const PLANTAR_FASCIA = r('foot', [
  [-176, 12],
  [-120, 8.5],
  [-60, 7.5],
  [-12, 6.8],
  [-12, 4.6],
  [-60, 5.2],
  [-120, 6],
  [-176, 9.4],
]);
const FHL_MUSCLE = r('shank', [
  [-152, 158],
  [-152, 640],
  [-172, 640],
  [-175, 420],
  [-177, 260],
  [-173, 190],
  [-163, 160],
]);
const FHL_TENDON: Vertex[] = [
  ...r('shank', [
    [-164, 168],
    [-157, 168],
  ]),
  mix(-154, 112, ['shank', 0.5], ['foot', 0.5]),
  ...r('foot', [
    [-150, 70],
    [-156, 68],
  ]),
  mix(-161, 112, ['shank', 0.5], ['foot', 0.5]),
];
const TA_TENDON: Vertex[] = [
  ...r('shank', [
    [-108, 190],
    [-103, 190],
  ]),
  mix(-94, 114, ['shank', 0.55], ['foot', 0.45]),
  ...r('foot', [
    [-64, 66],
    [-70, 64],
  ]),
  mix(-100, 113, ['shank', 0.55], ['foot', 0.45]),
];

function tendonHalfWidth(a: number): number {
  if (a < 18) return 5.2 - (a / 18) * 1.6;
  if (a < 70) return 3.6 - ((a - 18) / 52) * 0.4;
  if (a < TENDON_LENGTH) return 3.2 + ((a - 70) / (TENDON_LENGTH - 70)) * 0.6;
  return 1.6;
}

/** Posterior offset of the gastrocnemius surface at fraction `s` of its belly. */
function gastrocBulge(s: number, pose: Pose): number {
  const k = Math.sqrt(BELLY_REST / pose.bellyLength);
  const profile = s < 0.45 ? Math.pow(Math.sin((Math.PI / 2) * (s / 0.45)), 0.75) : 1 - 0.5 * ((s - 0.45) / 0.55);
  return 2 + GASTROC_WIDTH * k * profile;
}

function gastrocnemius(pose: Pose): Vec[] {
  const pts: Vec[] = [];
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const s = i / steps;
    pts.push(tendonPoint(TENDON_LENGTH + s * pose.bellyLength, gastrocBulge(s, pose), pose));
  }
  pts.push(tendonPoint(pose.unitLength, -2, pose));
  pts.push(tendonPoint(TENDON_LENGTH + 120, -2.4, pose));
  pts.push(tendonPoint(TENDON_LENGTH + 40, -2, pose));
  pts.push(tendonPoint(TENDON_LENGTH + 10, 0.2, pose));
  return pts;
}

function soleus(pose: Pose): Vec[] {
  const side = [SOLEUS_LOW, 120, 160, 210, 280, 380, pose.unitLength].map((a, i) =>
    tendonPoint(a, i === 0 ? -4.4 : -3.6, pose),
  );
  const front = r('shank', [
    [-175, 640],
    [-177, 420],
    [-179, 290],
  ]).map((v) => place(v, pose));
  // The lower edge rides on the tendon, so it tapers onto it whatever the pose.
  const taper = [
    tendonPoint(SOLEUS_LOW + 110, -19, pose),
    tendonPoint(SOLEUS_LOW + 60, -13, pose),
    tendonPoint(SOLEUS_LOW + 22, -7.5, pose),
  ];
  return [...side, ...front, ...taper];
}

function achilles(pose: Pose): Vec[] {
  const stations = [0, 8, 18, 40, 70, 110, 150, TENDON_LENGTH, TENDON_LENGTH + 30, pose.unitLength];
  const front = stations.map((a) => tendonPoint(a, -tendonHalfWidth(a), pose));
  const rear = [...stations].reverse().map((a) => tendonPoint(a, tendonHalfWidth(a), pose));
  return [...front, ...rear];
}

function skin(pose: Pose): Vec[] {
  const lowerFront: Vertex[] = [
    ...r('shank', [
      [-104, 640],
      [-104, 300],
      [-101, 205],
      [-94, 152],
    ]),
    mix(-88, 120, ['shank', 0.62], ['foot', 0.38]),
    mix(-83, 101, ['shank', 0.3], ['foot', 0.7]),
    ...r('foot', [
      [-72, 86],
      [-50, 73],
      [-26, 59],
      [-8, 46],
    ]),
    mix(8, 38, ['foot', 0.5], ['toes', 0.5]),
    ...r('toes', [
      [24, 32],
      [50, 28],
      [72, 24],
      [84, 18],
      [87, 10],
      [81, 3],
      [60, 0],
      [30, 0],
    ]),
    mix(12, 0, ['foot', 0.5], ['toes', 0.5]),
    ...r('foot', [
      [-10, 0],
      [-40, 2.4],
      [-80, 5],
      [-112, 5],
      [-140, 2],
      [-162, 0],
      [-184, 2],
      [-199, 10],
      [-206, 24],
      [-207, 40],
    ]),
    onTendon(14, 13.5),
    onTendon(45, 12.5),
    onTendon(90, 12.5),
    onTendon(TENDON_LENGTH - 25, 13),
  ];
  const lower = lowerFront.map((v) => place(v, pose));
  const calf: Vec[] = [];
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const s = i / steps;
    calf.push(tendonPoint(TENDON_LENGTH + s * pose.bellyLength, Math.max(13, gastrocBulge(s, pose) + 7.5), pose));
  }
  return [...lower, ...calf];
}

/** All shapes in draw order (back to front). The first shape is the skin envelope. */
export function buildScene(pose: Pose): Shape[] {
  const rigid = (id: string, tissue: Tissue, verts: Vertex[]): Shape => ({
    id,
    tissue,
    points: verts.map((v) => place(v, pose)),
  });
  return [
    { id: 'skin', tissue: 'skin', points: skin(pose) },
    rigid('fhl', 'muscle', FHL_MUSCLE),
    { id: 'soleus', tissue: 'muscle', points: soleus(pose) },
    rigid('plantar-muscle', 'muscle', PLANTAR_MUSCLE),
    rigid('plantar-fascia', 'tendon', PLANTAR_FASCIA),
    rigid('fhl-tendon', 'tendon', FHL_TENDON),
    rigid('ta-tendon', 'tendon', TA_TENDON),
    { id: 'achilles', tissue: 'tendon', points: achilles(pose) },
    { id: 'gastrocnemius', tissue: 'muscle', points: gastrocnemius(pose) },
    rigid('tibia', 'bone', TIBIA),
    rigid('tibia-marrow', 'marrow', TIBIA_MARROW),
    rigid('calcaneus', 'bone', CALCANEUS),
    rigid('talus', 'bone', TALUS),
    rigid('navicular', 'bone', NAVICULAR),
    rigid('cuneiform', 'bone', CUNEIFORM),
    rigid('metatarsal', 'bone', METATARSAL),
    rigid('phalanx-proximal', 'bone', PHALANX_PROXIMAL),
    rigid('phalanx-distal', 'bone', PHALANX_DISTAL),
    rigid('tibia-cartilage', 'cartilage', TIBIA_CARTILAGE),
    rigid('talus-cartilage', 'cartilage', TALUS_CARTILAGE),
    rigid('mtp-cartilage', 'cartilage', MTP_CARTILAGE),
  ];
}

/** Named points the lesson pins labels and hotspots to. */
export type AnchorId =
  | 'calf'
  | 'gastrocnemius'
  | 'soleus'
  | 'achilles'
  | 'ankle'
  | 'tibia'
  | 'talus'
  | 'calcaneus'
  | 'heel-pad'
  | 'ball'
  | 'tendon-pull';

export function anchor(id: AnchorId, pose: Pose): Vec {
  switch (id) {
    case 'calf':
      return tendonPoint(TENDON_LENGTH + 0.55 * pose.bellyLength, 15, pose);
    case 'gastrocnemius':
      return tendonPoint(TENDON_LENGTH + 0.3 * pose.bellyLength, 15, pose);
    case 'soleus':
      return tendonPoint(SOLEUS_LOW + 90, -13, pose);
    case 'achilles':
      return tendonPoint(95, 0, pose);
    case 'tendon-pull':
      return tendonPoint(20, 0, pose);
    case 'ankle':
      return pose.ankle;
    case 'tibia':
      return placeBody({ x: -132, y: 250 }, 'shank', pose);
    case 'talus':
      return placeBody({ x: -112, y: 72 }, 'foot', pose);
    case 'calcaneus':
      return placeBody({ x: -150, y: 36 }, 'foot', pose);
    case 'heel-pad':
      return placeBody({ x: -168, y: 5 }, 'foot', pose);
    case 'ball':
      return placeBody({ x: 0, y: 4 }, 'foot', pose);
  }
}

/** The perpendicular foot of the ankle centre on the Achilles line: where the lever arm meets it. */
export function momentArmFoot(pose: Pose): Vec {
  const t = (pose.ankle.x - pose.insertion.x) * pose.along.x + (pose.ankle.y - pose.insertion.y) * pose.along.y;
  return add(pose.insertion, scale(pose.along, t));
}

// ─────────────────────────── Rendering helpers ───────────────────────────

/** Closed Catmull–Rom spline through the points, as an SVG path in a y-down frame. */
export function smoothPath(points: Vec[], flipY = true): string {
  const n = points.length;
  if (n < 3) return '';
  const P = (i: number) => {
    const p = points[((i % n) + n) % n];
    return flipY ? { x: p.x, y: -p.y } : p;
  };
  const f = (v: number) => Math.round(v * 100) / 100;
  let d = `M${f(P(0).x)} ${f(P(0).y)}`;
  for (let i = 0; i < n; i++) {
    const p0 = P(i - 1);
    const p1 = P(i);
    const p2 = P(i + 1);
    const p3 = P(i + 2);
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += `C${f(c1.x)} ${f(c1.y)} ${f(c2.x)} ${f(c2.y)} ${f(p2.x)} ${f(p2.y)}`;
  }
  return `${d}Z`;
}

export function pointInPolygon(p: Vec, poly: Vec[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

function distanceToEdges(p: Vec, poly: Vec[]): number {
  let best = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[j];
    const ab = sub(poly[i], a);
    const t = clamp(((p.x - a.x) * ab.x + (p.y - a.y) * ab.y) / (ab.x * ab.x + ab.y * ab.y || 1), 0, 1);
    best = Math.min(best, len(sub(p, add(a, scale(ab, t)))));
  }
  return best;
}

const CLASS_OF: Record<Exclude<Tissue, 'skin'>, TissueClass> = {
  muscle: 'muscle',
  tendon: 'tendon',
  cartilage: 'tendon',
  bone: 'bone',
  marrow: 'bone',
};

/** Which tissue group a point falls in, or null outside the limb. */
export function classify(p: Vec, scene: Shape[]): TissueClass | null {
  const [envelope, ...rest] = scene;
  for (let i = rest.length - 1; i >= 0; i--) {
    const s = rest[i];
    if (pointInPolygon(p, s.points)) return CLASS_OF[s.tissue as Exclude<Tissue, 'skin'>];
  }
  if (!pointInPolygon(p, envelope.points)) return null;
  return distanceToEdges(p, envelope.points) <= SKIN_THICKNESS ? 'skin' : 'fat';
}

export type Rect = { x: number; y: number; width: number; height: number };
export type TissueShares = Record<TissueClass, number>;
export const TISSUE_CLASSES: TissueClass[] = ['muscle', 'bone', 'fat', 'tendon', 'skin'];

/**
 * Share of the cut surface inside `frame` that each tissue group covers, sampled on a regular grid
 * (about `samples` points along the longer side). Shares sum to 1 when any tissue is in frame.
 */
export function tissueShares(scene: Shape[], frame: Rect, samples = 90): TissueShares {
  const counts: TissueShares = { muscle: 0, bone: 0, fat: 0, tendon: 0, skin: 0 };
  const step = Math.max(frame.width, frame.height) / samples;
  let total = 0;
  for (let y = frame.y + step / 2; y < frame.y + frame.height; y += step) {
    for (let x = frame.x + step / 2; x < frame.x + frame.width; x += step) {
      const c = classify({ x, y }, scene);
      if (!c) continue;
      counts[c]++;
      total++;
    }
  }
  if (total > 0) for (const k of TISSUE_CLASSES) counts[k] /= total;
  return counts;
}
