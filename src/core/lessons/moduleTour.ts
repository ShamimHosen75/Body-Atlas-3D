/**
 * Guided visual lessons for every module that has a 3D model.
 *
 * A tour is built from the module's own registry data (systems, structures, facts and sources),
 * so it never states anything the module does not already cite. Each chapter tells the viewer
 * what to show (everything, some systems, or one structure in focus), which structures to pin
 * labels to, and what the inspector says. One motion runs through the whole tour and is driven
 * by the play button and scrubber: taking the model apart where it has parts, otherwise cutting
 * a section through it.
 */
import type { Certainty, Fact, Specimen, StructureDef, ViewId } from '../types';
import { partsForConcepts, titleCase, type Atlas } from '../../data/atlas';
import { SYSTEM_BY_ID, organNote, type SystemId } from '../../data/systems';

export type TourShow =
  /** The module as it normally opens. */
  | { kind: 'all' }
  /** Only these systems. */
  | { kind: 'systems'; ids: string[] }
  /** One structure (or BodyParts3D part, `part:<index>`) selected and isolated. */
  | { kind: 'focus'; target: string };

export type TourCallout = { target: string; label: string };

export type TourInspect = {
  kicker: string;
  title: string;
  blurb: string;
  certainty?: Certainty;
  refIds: string[];
  swatch?: string;
  metrics?: [string, string][];
};

export type TourChapter = {
  id: string;
  tab: string;
  title: string;
  body: string;
  /** Short readout name, upper case. */
  focus: string;
  show: TourShow;
  view?: ViewId;
  callouts: TourCallout[];
  inspect: TourInspect;
};

export type TourMotion = {
  kind: 'explode' | 'section';
  /** Transport label, e.g. "Separation". */
  label: string;
  /** What 0 and 100 mean, for the scale under the scrubber. */
  from: string;
  to: string;
};

export type ModuleTour = {
  specimenId: string;
  subject: string;
  chapters: TourChapter[];
  motion: TourMotion;
};

/** Chapters before the closing motion chapter. */
const MAX_BODY_CHAPTERS = 5;
const MAX_CALLOUTS = 3;
const FACT_VIEWS: ViewId[] = ['front', 'right', 'top', 'iso', 'left'];

const upper = (s: string) => s.toUpperCase();
const firstSentence = (s: string) => {
  const m = s.match(/^.*?[.!?](\s|$)/);
  return (m ? m[0] : s).trim();
};

function motionFor(s: Specimen): TourMotion {
  if (s.model?.format === 'bodyparts3d' || s.structures.length > 1)
    return { kind: 'explode', label: 'Separation', from: 'Assembled', to: 'Every part apart' };
  return { kind: 'section', label: 'Section', from: 'Whole', to: 'Cut through' };
}

function closingChapter(s: Specimen, motion: TourMotion): TourChapter {
  const apart = motion.kind === 'explode';
  return {
    id: 'motion',
    tab: apart ? 'Take it apart' : 'Cut through',
    title: apart ? `Take the ${s.commonName.toLowerCase()} apart` : `Cut through the ${s.commonName.toLowerCase()}`,
    body: apart
      ? 'Press play or drag the slider: the parts move away from the centre so you can see how they fit together, then come back.'
      : 'Press play or drag the slider: a cutting plane sweeps through the model so you can look inside the surface.',
    focus: apart ? 'SEPARATION' : 'SECTION',
    show: { kind: 'all' },
    callouts: [],
    inspect: {
      kicker: 'How to read it',
      title: apart ? 'Exploded view' : 'Section plane',
      blurb: apart
        ? 'Each part moves along a line from the middle of the model. Distances are for clarity, not anatomy.'
        : 'Everything on one side of the plane is hidden. The plane follows the long axis of the specimen.',
      certainty: 'reconstruction',
      refIds: s.refIds.slice(0, 2),
    },
  };
}

function factChapter(f: Fact, i: number): TourChapter {
  return {
    id: `fact-${i}`,
    tab: f.label,
    title: f.label,
    body: f.value,
    focus: upper(f.label),
    show: { kind: 'all' },
    view: FACT_VIEWS[i % FACT_VIEWS.length],
    callouts: [],
    inspect: { kicker: 'Fact', title: f.label, blurb: f.value, certainty: f.certainty, refIds: f.refIds },
  };
}

const visibleStructures = (s: Specimen) => s.structures.filter((st) => st.defaultVisible !== false);
const callout = (st: StructureDef): TourCallout => ({ target: st.id, label: st.name });

/** Tour for a GLB or procedural module (specimen engine). */
export function buildSpecimenTour(s: Specimen): ModuleTour {
  const motion = motionFor(s);
  const visible = visibleStructures(s);
  const systemsWithParts = s.systems.filter((sys) => visible.some((st) => st.systemId === sys.id));
  const lead = s.facts[0];

  const overviewCallouts = systemsWithParts
    .map((sys) => visible.find((st) => st.systemId === sys.id)!)
    .slice(0, MAX_CALLOUTS)
    .map(callout);
  const chapters: TourChapter[] = [
    {
      id: 'overview',
      tab: 'Overview',
      title: s.commonName,
      body: s.description,
      focus: 'OVERVIEW',
      show: { kind: 'all' },
      callouts: overviewCallouts.length ? overviewCallouts : visible.slice(0, MAX_CALLOUTS).map(callout),
      inspect: {
        kicker: s.scientificName ?? 'Overview',
        title: s.commonName,
        blurb: firstSentence(s.description),
        certainty: lead?.certainty,
        refIds: s.refIds,
        metrics: [
          ['structures', String(s.structures.length)],
          ['systems', String(s.systems.length)],
        ],
      },
    },
  ];

  if (systemsWithParts.length > 1) {
    for (const sys of systemsWithParts) {
      if (chapters.length >= MAX_BODY_CHAPTERS) break;
      const members = visible.filter((st) => st.systemId === sys.id);
      const described = members.find((st) => st.description);
      chapters.push({
        id: `system-${sys.id}`,
        tab: sys.name,
        title: sys.name,
        body: sys.description,
        focus: upper(sys.name),
        show: { kind: 'systems', ids: [sys.id] },
        callouts: members.slice(0, MAX_CALLOUTS).map(callout),
        inspect: {
          kicker: 'System',
          title: described?.name ?? sys.name,
          blurb: described?.description ?? sys.description,
          refIds: described?.refIds ?? s.refIds,
          swatch: sys.color,
          metrics: [['structures', String(members.length)]],
        },
      });
    }
  }

  // Single-system models: walk through the described structures one by one.
  const used = new Set(chapters.flatMap((c) => c.callouts.map((x) => x.target)));
  if (systemsWithParts.length <= 1) {
    for (const st of visible.filter((x) => x.description)) {
      if (chapters.length >= MAX_BODY_CHAPTERS) break;
      if (visible.length > 1 && used.has(st.id) && chapters.length > 1) continue;
      chapters.push({
        id: `structure-${st.id}`,
        tab: st.name,
        title: st.name,
        body: [st.description, st.function].filter(Boolean).join(' '),
        focus: upper(st.name),
        show: visible.length > 1 ? { kind: 'focus', target: st.id } : { kind: 'all' },
        view: visible.length > 1 ? undefined : 'right',
        callouts: [callout(st)],
        inspect: {
          kicker: st.scientificName ?? 'Structure',
          title: st.name,
          blurb: st.function ?? st.description ?? '',
          refIds: st.refIds ?? s.refIds,
          swatch: s.systems.find((x) => x.id === st.systemId)?.color,
        },
      });
    }
  }

  // Fill the remaining chapters with the module's cited facts.
  s.facts.forEach((f, i) => {
    if (chapters.length < MAX_BODY_CHAPTERS) chapters.push(factChapter(f, i));
  });

  chapters.push(closingChapter(s, motion));
  return { specimenId: s.id, subject: s.commonName, chapters, motion };
}

// ─────────────────────────── Human (BodyParts3D) ───────────────────────────

const sideless = (name: string) => name.replace(/^(left|right)\s+/i, '').toLowerCase();

/** The largest pieces (by vertex count) with distinct names, so labels are not left/right twins. */
export function notableParts(atlas: Atlas, parts: number[], n: number): number[] {
  const seen = new Set<string>();
  const out: number[] = [];
  for (const i of [...parts].sort((a, b) => atlas.parts[b].vertexCount - atlas.parts[a].vertexCount)) {
    const key = sideless(atlas.parts[i].name);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(i);
    if (out.length >= n) break;
  }
  return out;
}

const partCallout = (atlas: Atlas, i: number): TourCallout => ({ target: `part:${i}`, label: titleCase(atlas.parts[i].name) });

/** Tour for a human module, built from the loaded BodyParts3D atlas and the module's preset. */
export function buildHumanTour(s: Specimen, atlas: Atlas): ModuleTour {
  const motion = motionFor(s);
  const preset = s.humanPreset ?? { systems: [] };
  const presetSystems = preset.systems as SystemId[];
  const isolated = preset.isolateConcepts?.length ? partsForConcepts(atlas, preset.isolateConcepts).parts : null;
  const inPreset = isolated ?? atlas.parts.map((_, i) => i).filter((i) => presetSystems.includes(atlas.parts[i].system));
  const refIds = ['bodyparts3d', 'openstax-ap2e'];

  const chapters: TourChapter[] = [
    {
      id: 'overview',
      tab: 'Overview',
      title: s.commonName,
      body: s.description,
      focus: 'OVERVIEW',
      show: { kind: 'all' },
      callouts: notableParts(atlas, inPreset, MAX_CALLOUTS).map((i) => partCallout(atlas, i)),
      inspect: {
        kicker: 'Homo sapiens',
        title: s.commonName,
        blurb: firstSentence(s.description),
        certainty: 'established',
        refIds,
        metrics: [
          ['pieces', inPreset.length.toLocaleString('en-US')],
          ['systems', String(new Set(inPreset.map((i) => atlas.parts[i].system)).size)],
        ],
      },
    },
  ];

  if (isolated) {
    // An organ: tour its largest named pieces one at a time.
    for (const i of notableParts(atlas, isolated, MAX_BODY_CHAPTERS - 1)) {
      const part = atlas.parts[i];
      const name = titleCase(part.name);
      const sys = SYSTEM_BY_ID[part.system];
      chapters.push({
        id: `part-${i}`,
        tab: name,
        title: name,
        body: organNote(part.name) ?? sys.summary,
        focus: upper(name),
        show: { kind: 'focus', target: `part:${i}` },
        callouts: [partCallout(atlas, i)],
        inspect: {
          kicker: sys.name,
          title: name,
          blurb: organNote(part.name) ?? firstSentence(sys.summary),
          certainty: 'established',
          refIds,
          swatch: sys.swatch,
          metrics: [['FMA', part.conceptId]],
        },
      });
    }
  } else {
    // A body-wide preset: one chapter per system, largest systems first.
    const bySize = [...new Set(inPreset.map((i) => atlas.parts[i].system))]
      .map((id) => ({ id, parts: inPreset.filter((i) => atlas.parts[i].system === id) }))
      .sort((a, b) => b.parts.length - a.parts.length);
    for (const { id, parts } of bySize.slice(0, MAX_BODY_CHAPTERS - 1)) {
      const sys = SYSTEM_BY_ID[id];
      chapters.push({
        id: `system-${id}`,
        tab: sys.name,
        title: sys.name,
        body: sys.summary,
        focus: upper(sys.name),
        show: { kind: 'systems', ids: [id] },
        callouts: notableParts(atlas, parts, MAX_CALLOUTS).map((i) => partCallout(atlas, i)),
        inspect: {
          kicker: 'System',
          title: sys.name,
          blurb: firstSentence(sys.summary),
          certainty: 'established',
          refIds,
          swatch: sys.swatch,
          metrics: [['pieces', parts.length.toLocaleString('en-US')]],
        },
      });
    }
  }

  chapters.push(closingChapter(s, motion));
  return { specimenId: s.id, subject: s.commonName, chapters, motion };
}

/** Value of the looping motion at time `t` seconds (0–100): out, hold, back, rest. */
export const MOTION_CYCLE = 6;
export function motionAtTime(t: number): number {
  const p = ((t % MOTION_CYCLE) + MOTION_CYCLE) % MOTION_CYCLE;
  const ease = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * x);
  if (p < 2) return 100 * ease(p / 2);
  if (p < 3) return 100;
  if (p < 5) return 100 * (1 - ease((p - 3) / 2));
  return 0;
}

// ─────────────────────────── Modules without a model ───────────────────────────

export type FactVisual =
  | { kind: 'intro' }
  | { kind: 'taxonomy'; ranks: { rank: string; name: string }[] }
  /** A span in millions of years ago, drawn on the Mesozoic timeline. */
  | { kind: 'timeline'; fromMa: number; toMa: number }
  /** A length range in metres, drawn next to an adult person for scale. */
  | { kind: 'size'; min: number; max: number }
  | { kind: 'card' }
  | { kind: 'list'; facts: Fact[] }
  | { kind: 'status' };

export type FactChapter = {
  id: string;
  tab: string;
  title: string;
  body: string;
  focus: string;
  visual: FactVisual;
  certainty?: Certainty;
  refIds: string[];
};

export type FactTour = { specimenId: string; subject: string; chapters: FactChapter[] };

const MAX_FACT_CHAPTERS = 5;
const RANKS: [keyof Specimen['taxonomy'], string][] = [
  ['kingdom', 'Kingdom'],
  ['phylum', 'Phylum'],
  ['class', 'Class'],
  ['order', 'Order'],
  ['family', 'Family'],
  ['genus', 'Genus'],
  ['species', 'Species'],
];

export function taxonomyRanks(s: Specimen): { rank: string; name: string }[] {
  const t = s.taxonomy;
  const out: { rank: string; name: string }[] = [];
  for (const [key, rank] of RANKS) {
    if (key === 'order') for (const c of t.clades ?? []) out.push({ rank: 'Clade', name: c });
    const v = t[key];
    if (typeof v === 'string' && v) out.push({ rank, name: v });
  }
  if (!t.order && t.clades?.length && !out.some((r) => r.rank === 'Clade')) for (const c of t.clades) out.push({ rank: 'Clade', name: c });
  return out;
}

/** Reads "About 68–66 million years ago" style values. Returns null when the text has no range. */
export function parseMyaRange(value: string): { fromMa: number; toMa: number } | null {
  const m = value.match(/(\d+(?:\.\d+)?)\s*(?:[–-]\s*(\d+(?:\.\d+)?))?\s*million years ago/i);
  if (!m) return null;
  const a = Number(m[1]);
  const b = m[2] ? Number(m[2]) : a;
  return { fromMa: Math.max(a, b), toMa: Math.min(a, b) };
}

/** Reads "About 8–9 m" or "About 12 m" style lengths in metres. Returns null otherwise. */
export function parseMetres(value: string): { min: number; max: number } | null {
  const m = value.match(/(\d+(?:\.\d+)?)\s*(?:[–-]\s*(\d+(?:\.\d+)?))?\s*m\b/);
  if (!m) return null;
  const a = Number(m[1]);
  const b = m[2] ? Number(m[2]) : a;
  return { min: Math.min(a, b), max: Math.max(a, b) };
}

function visualForFact(f: Fact): FactVisual {
  if (/time|age|lived/i.test(f.label)) {
    const r = parseMyaRange(f.value);
    if (r) return { kind: 'timeline', ...r };
  }
  if (/length|size|height|wingspan/i.test(f.label)) {
    const r = parseMetres(f.value);
    if (r) return { kind: 'size', ...r };
  }
  return { kind: 'card' };
}

/**
 * Lesson for a module with no licensed model. It never draws the animal: it animates what the
 * module actually holds (classification, cited facts, time range, length against a person) and
 * says plainly that no model is shown.
 */
export function buildFactTour(s: Specimen, atlasName: string): FactTour {
  const chapters: FactChapter[] = [
    {
      id: 'overview',
      tab: 'Overview',
      title: s.commonName,
      body: s.description || `${s.commonName}${s.scientificName ? ` (${s.scientificName})` : ''} is listed in the ${atlasName}.`,
      focus: 'OVERVIEW',
      visual: { kind: 'intro' },
      refIds: s.refIds,
    },
  ];
  const ranks = taxonomyRanks(s);
  if (ranks.length) {
    chapters.push({
      id: 'taxonomy',
      tab: 'Classification',
      title: 'Where it sits on the tree of life',
      body: ranks.map((r) => r.name).join(' › '),
      focus: 'CLASSIFICATION',
      visual: { kind: 'taxonomy', ranks },
      refIds: s.refIds,
    });
  }
  const facts = s.facts;
  const shown = facts.length > MAX_FACT_CHAPTERS ? facts.slice(0, MAX_FACT_CHAPTERS - 1) : facts;
  shown.forEach((f, i) =>
    chapters.push({
      id: `fact-${i}`,
      tab: f.label,
      title: f.label,
      body: f.value,
      focus: upper(f.label),
      visual: visualForFact(f),
      certainty: f.certainty,
      refIds: f.refIds,
    }),
  );
  const rest = facts.slice(shown.length);
  if (rest.length) {
    chapters.push({
      id: 'more',
      tab: 'More facts',
      title: 'More facts',
      body: rest.map((f) => f.label).join(' · '),
      focus: 'MORE FACTS',
      visual: { kind: 'list', facts: rest },
      refIds: [...new Set(rest.flatMap((f) => f.refIds))],
    });
  }
  chapters.push({
    id: 'status',
    tab: s.status === 'model-pending' ? 'Model pending' : 'Coming soon',
    title: s.status === 'model-pending' ? 'Model pending' : 'Coming soon',
    body: `${s.statusNote ?? ''} No 3D model of ${s.commonName} is shown, and a different species is never substituted.`.trim(),
    focus: 'MODEL STATUS',
    visual: { kind: 'status' },
    refIds: [],
  });
  return { specimenId: s.id, subject: s.commonName, chapters };
}

/** Geological periods of the Mesozoic (Ma), from the International Chronostratigraphic Chart. */
export const MESOZOIC = [
  { name: 'Triassic', from: 251.9, to: 201.4 },
  { name: 'Jurassic', from: 201.4, to: 145 },
  { name: 'Cretaceous', from: 145, to: 66 },
];
