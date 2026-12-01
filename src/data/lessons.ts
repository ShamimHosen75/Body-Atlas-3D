import type { AnchorId, Pose } from '../core/lessons/calfRaise';
import type { Certainty, Fact } from '../core/types';

/**
 * Guided visual lessons. A lesson is a short tour of one movement through chapters; each chapter
 * frames part of the model, pins labels to it and opens an inspector. Copy that quotes a number
 * receives the posed model, so the text always matches the drawing.
 */

export type ChapterId = 'overview' | 'calf' | 'achilles' | 'ankle' | 'lever' | 'tissue';
export type InspectId =
  | 'triceps'
  | 'gastrocnemius'
  | 'soleus'
  | 'achilles'
  | 'ankle'
  | 'lever'
  | 'tissue'
  | 'tibia'
  | 'talus'
  | 'calcaneus'
  | 'heel-pad'
  | 'ball';

/** Model numbers the copy may quote: flat standing and the top of the raise. */
export type LessonStats = { rest: Pose; peak: Pose };

export type Callout = {
  anchor: AnchorId;
  label: string;
  /** Label offset from the anchor, in screen pixels. */
  dx: number;
  dy: number;
  inspect?: InspectId;
};

export type Chapter = {
  id: ChapterId;
  tab: string;
  /** Short name for the readout line, e.g. "ACHILLES TENDON". */
  focus: string;
  title: (s: LessonStats) => string;
  body: (s: LessonStats) => string;
  /** Camera target in model millimetres; `span` is the visible height. */
  camera: { x: number; y: number; span: number };
  callouts: Callout[];
  inspect: InspectId;
  tags: ('heel' | 'ratio')[];
  overlay?: 'lever' | 'tissue';
  highlight?: string[];
};

export type InspectorEntry = {
  title: string;
  blurb: string;
  certainty: Certainty;
  refIds: string[];
};

const cm = (mm: number) => (mm / 10).toFixed(1);
const deg = (rad: number) => ((rad * 180) / Math.PI).toFixed(0);

export const CALF_RAISE_CHAPTERS: Chapter[] = [
  {
    id: 'overview',
    tab: 'Overview',
    focus: 'OVERVIEW',
    title: () => 'Calf raise, cut open',
    body: () =>
      'The heel lifts, the calf shortens and the Achilles pulls. Every angle and millimetre on screen is measured on the drawing as it moves.',
    camera: { x: -70, y: 245, span: 560 },
    callouts: [
      { anchor: 'calf', label: 'Calf', dx: -120, dy: -24, inspect: 'triceps' },
      { anchor: 'achilles', label: 'Achilles tendon', dx: -150, dy: 26, inspect: 'achilles' },
      { anchor: 'ankle', label: 'Ankle', dx: 130, dy: -34, inspect: 'ankle' },
    ],
    inspect: 'triceps',
    tags: ['heel', 'ratio'],
  },
  {
    id: 'calf',
    tab: 'Calf muscles',
    focus: 'TRICEPS SURAE',
    title: () => 'Two muscles, one tendon',
    body: () =>
      'The gastrocnemius on top and the soleus under it both end in the Achilles. Together they lift the heel.',
    camera: { x: -150, y: 300, span: 330 },
    callouts: [
      { anchor: 'gastrocnemius', label: 'Gastrocnemius', dx: -140, dy: -30, inspect: 'gastrocnemius' },
      { anchor: 'soleus', label: 'Soleus', dx: 120, dy: 40, inspect: 'soleus' },
      { anchor: 'tibia', label: 'Tibia', dx: 120, dy: 70, inspect: 'tibia' },
    ],
    inspect: 'triceps',
    tags: [],
    highlight: ['gastrocnemius', 'soleus'],
  },
  {
    id: 'achilles',
    tab: 'Achilles',
    focus: 'ACHILLES TENDON',
    title: () => 'The thickest tendon in the body',
    body: ({ rest, peak }) =>
      `It ties both calf muscles to the heel bone, ${cm(rest.momentArm)} cm behind the ankle. At the top of the raise the muscle–tendon unit is ${Math.abs(peak.unitDelta).toFixed(0)} mm shorter.`,
    camera: { x: -140, y: 118, span: 270 },
    callouts: [
      { anchor: 'achilles', label: 'Achilles tendon', dx: -150, dy: -40, inspect: 'achilles' },
      { anchor: 'calcaneus', label: 'Heel bone', dx: 120, dy: 40, inspect: 'calcaneus' },
      { anchor: 'heel-pad', label: 'Heel fat pad', dx: -130, dy: 40, inspect: 'heel-pad' },
    ],
    inspect: 'achilles',
    tags: ['heel'],
    highlight: ['achilles'],
  },
  {
    id: 'ankle',
    tab: 'Ankle',
    focus: 'TALOCRURAL JOINT',
    title: () => 'One hinge under the shin',
    body: ({ peak }) =>
      `The talus turns under the tibia on cartilage: ${deg(peak.theta)}° of plantarflexion lifts the heel ${peak.heel.toFixed(0)} mm.`,
    camera: { x: -110, y: 95, span: 250 },
    callouts: [
      { anchor: 'ankle', label: 'Ankle joint', dx: 150, dy: -90, inspect: 'ankle' },
      { anchor: 'talus', label: 'Talus · cartilage', dx: -150, dy: -60, inspect: 'talus' },
      { anchor: 'heel-pad', label: 'Heel', dx: -120, dy: 40, inspect: 'heel-pad' },
    ],
    inspect: 'ankle',
    tags: ['heel'],
    highlight: ['talus-cartilage', 'tibia-cartilage'],
  },
  {
    id: 'lever',
    tab: 'The lever',
    focus: 'LEVER',
    title: ({ rest }) => `Your tendon pulls ${rest.tendonRatio.toFixed(1)}× your weight`,
    body: ({ rest }) =>
      `On one foot, the ball of the foot is ${cm(rest.forefootLever)} cm in front of the ankle and the Achilles ${cm(rest.momentArm)} cm behind it. That ratio is the multiplier.`,
    camera: { x: -85, y: 110, span: 300 },
    callouts: [
      { anchor: 'ankle', label: 'Pivot', dx: 90, dy: -60, inspect: 'ankle' },
      { anchor: 'tendon-pull', label: 'Achilles pulls here', dx: -150, dy: 10, inspect: 'achilles' },
      { anchor: 'ball', label: 'Ball of the foot', dx: 40, dy: -70, inspect: 'ball' },
    ],
    inspect: 'lever',
    tags: [],
    overlay: 'lever',
  },
  {
    id: 'tissue',
    tab: 'Tissue map',
    focus: 'TISSUE MAP',
    title: () => 'Split by tissue',
    body: () =>
      'Drag the divider. Every point of the cut surface in view is sorted into bone, tendon and cartilage, muscle, fat or skin, and recounted as the leg moves.',
    camera: { x: -70, y: 245, span: 560 },
    callouts: [],
    inspect: 'tissue',
    tags: [],
    overlay: 'tissue',
  },
];

export const CALF_RAISE_INSPECTOR: Record<InspectId, InspectorEntry> = {
  triceps: {
    title: 'Triceps surae',
    blurb: 'Gastrocnemius and soleus share one tendon. They lift the heel and hold you on tiptoe.',
    certainty: 'established',
    refIds: ['openstax-ap2e'],
  },
  gastrocnemius: {
    title: 'Gastrocnemius',
    blurb: 'The superficial calf muscle. It crosses the knee as well as the ankle, so it shortens most in a raise with straight knees.',
    certainty: 'established',
    refIds: ['openstax-ap2e'],
  },
  soleus: {
    title: 'Soleus',
    blurb: 'The flat, deep calf muscle. Its fibres reach low on the tendon, and it crosses only the ankle.',
    certainty: 'established',
    refIds: ['openstax-ap2e'],
  },
  achilles: {
    title: 'Achilles tendon',
    blurb: 'Both calf muscles end here, on the back of the heel bone. Its lever is read off the frame.',
    certainty: 'estimate',
    refIds: ['openstax-ap2e', 'maganaris-1998'],
  },
  ankle: {
    title: 'Ankle joint',
    blurb: 'The talus turns under the tibia on cartilage: a hinge that points the foot.',
    certainty: 'established',
    refIds: ['openstax-ap2e'],
  },
  lever: {
    title: 'A lever on the ankle',
    blurb: 'Your weight presses at the ball, the tendon pulls at the heel. The ratio of the two arms is the multiplier.',
    certainty: 'estimate',
    refIds: ['openstax-ap2e', 'maganaris-1998'],
  },
  tissue: {
    title: 'Tissue map',
    blurb: 'Every point of the cut surface in view, sorted into five tissues and counted again each frame.',
    certainty: 'reconstruction',
    refIds: ['openstax-ap2e'],
  },
  tibia: {
    title: 'Tibia',
    blurb: 'The shin bone carries body weight down to the talus. In a raise the whole shin rides up with the ankle.',
    certainty: 'established',
    refIds: ['openstax-ap2e'],
  },
  talus: {
    title: 'Talus',
    blurb: 'Its cartilage-covered dome sits in the socket formed by the tibia. No muscle attaches to it.',
    certainty: 'established',
    refIds: ['openstax-ap2e'],
  },
  calcaneus: {
    title: 'Calcaneus',
    blurb: 'The heel bone, the largest in the foot. The Achilles inserts on its back surface.',
    certainty: 'established',
    refIds: ['openstax-ap2e'],
  },
  'heel-pad': {
    title: 'Heel fat pad',
    blurb: 'A cushion of fat under the heel bone that takes the impact of every step.',
    certainty: 'established',
    refIds: ['openstax-ap2e'],
  },
  ball: {
    title: 'Ball of the foot',
    blurb: 'On tiptoe your whole weight rests here, under the metatarsal heads.',
    certainty: 'established',
    refIds: ['openstax-ap2e'],
  },
};

/** Statements the lesson relies on, with their certainty and sources. */
export const CALF_RAISE_FACTS: Fact[] = [
  {
    label: 'Achilles tendon',
    value: 'The thickest and strongest tendon in the body, shared by gastrocnemius and soleus',
    certainty: 'established',
    refIds: ['openstax-ap2e'],
  },
  {
    label: 'Achilles moment arm',
    value: 'About 5 cm at rest in adults, and longer during a strong contraction',
    certainty: 'estimate',
    refIds: ['maganaris-1998'],
  },
  {
    label: 'Tendon force',
    value: 'Static moment balance about the ankle on this drawing; real values vary with foot size and posture',
    certainty: 'estimate',
    refIds: ['openstax-ap2e', 'maganaris-1998'],
  },
  {
    label: 'Drawing',
    value: 'Original schematic sagittal section with typical adult proportions, not a scan of a specimen',
    certainty: 'reconstruction',
    refIds: ['openstax-ap2e'],
  },
];

export type Lesson = {
  id: string;
  title: string;
  subject: string;
  chapters: Chapter[];
  inspector: Record<InspectId, InspectorEntry>;
  facts: Fact[];
};

export const LESSONS: Lesson[] = [
  {
    id: 'calf-raise',
    title: 'Calf raise, cut open',
    subject: 'Calf raise',
    chapters: CALF_RAISE_CHAPTERS,
    inspector: CALF_RAISE_INSPECTOR,
    facts: CALF_RAISE_FACTS,
  },
];
export const LESSON_BY_ID: Record<string, Lesson> = Object.fromEntries(LESSONS.map((l) => [l.id, l]));
