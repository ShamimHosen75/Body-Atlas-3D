import { SYSTEMS, type SystemId } from './systems';

export type Part = {
  id: string;
  name: string;
  conceptId: string;
  system: SystemId;
  chunk: number;
  positions: number;
  normals: number;
  indices: number;
  vertexCount: number;
  indexCount: number;
  bounds: [number[], number[]];
};

export type Concept = { id: string; name: string; elements: string[] };

export type Chunk = { url: string; bytes: number; gzip?: string; gzipBytes?: number };

export type Atlas = {
  version: string;
  source?: string;
  scope?: string;
  triangles: number;
  parts: Part[];
  concepts: Concept[];
  chunks: Chunk[];
};

const BASE = import.meta.env.BASE_URL;
const resolve = (path: string) => `${BASE}${path.replace(/^\.?\//, '')}`;

export async function fetchAtlas(signal?: AbortSignal): Promise<Atlas> {
  const response = await fetch(resolve('models/atlas.json'), { signal });
  if (!response.ok) throw new Error('The anatomy index could not be loaded.');
  return response.json();
}

let atlasPromise: Promise<Atlas> | null = null;

/** Shared, memoised load of the human index (used by the viewer and by global search). */
export function loadAtlasOnce(): Promise<Atlas> {
  atlasPromise ??= fetchAtlas().catch((error) => {
    atlasPromise = null;
    throw error;
  });
  return atlasPromise;
}

let indexPromise: Promise<SearchEntry[]> | null = null;
export function loadSearchIndexOnce(): Promise<SearchEntry[]> {
  indexPromise ??= loadAtlasOnce()
    .then(buildSearchIndex)
    .catch((error) => {
      indexPromise = null;
      throw error;
    });
  return indexPromise;
}

/** Part indices belonging to the named concepts (case-insensitive exact names). */
export function partsForConcepts(atlas: Atlas, names: string[]): { parts: number[]; conceptId: string | null } {
  const wanted = new Set(names.map((n) => n.toLowerCase()));
  const concepts = atlas.concepts.filter((c) => wanted.has(c.name.toLowerCase()));
  const ids = new Set(concepts.flatMap((c) => c.elements));
  const parts: number[] = [];
  atlas.parts.forEach((p, i) => ids.has(p.id) && parts.push(i));
  return { parts, conceptId: concepts[0]?.id ?? null };
}

/**
 * Download one geometry chunk. Static hosts differ: some serve `.gz` files with
 * `Content-Encoding: gzip` (the browser already inflated it), others as raw gzip
 * bytes. Look at the magic number so we only inflate once.
 */
export async function fetchChunk(chunk: Chunk, signal?: AbortSignal): Promise<ArrayBuffer> {
  const canInflate = typeof DecompressionStream !== 'undefined';
  const useGzip = !!chunk.gzip && canInflate;
  const response = await fetch(resolve(useGzip ? chunk.gzip! : chunk.url), { signal });
  if (!response.ok) throw new Error('A piece of the anatomy could not be downloaded.');
  const payload = await response.arrayBuffer();
  const head = new Uint8Array(payload, 0, Math.min(2, payload.byteLength));
  const isGzip = head[0] === 0x1f && head[1] === 0x8b;
  const buffer = isGzip
    ? await new Response(new Blob([payload]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    : payload;
  if (buffer.byteLength !== chunk.bytes) throw new Error('A piece of the anatomy arrived incomplete. Please reload.');
  return buffer;
}

const SMALL_WORDS = new Set(['of', 'the', 'and', 'to', 'with', 'in', 'for', 'on', 'at', 'by', 'from', 'into']);

export function titleCase(name: string): string {
  return name
    .split(' ')
    .map((word, i) => (i > 0 && SMALL_WORDS.has(word.toLowerCase()) ? word.toLowerCase() : word.charAt(0).toUpperCase() + word.slice(1)))
    .join(' ');
}

export type SearchEntry = {
  key: string;
  label: string;
  conceptId: string;
  system: SystemId;
  parts: number[];
  haystack: string;
};

/** Build a deduplicated search index of named concepts and individual meshes. */
export function buildSearchIndex(atlas: Atlas): SearchEntry[] {
  const indexById = new Map(atlas.parts.map((p, i) => [p.id, i]));
  const byLabel = new Map<string, SearchEntry>();
  const order = new Map(SYSTEMS.map((s, i) => [s.id, i]));

  const add = (label: string, conceptId: string, parts: number[], extraIds: string) => {
    if (!parts.length) return;
    const key = label.toLowerCase();
    const existing = byLabel.get(key);
    if (existing && existing.parts.length >= parts.length) return;
    const tally = new Map<SystemId, number>();
    for (const i of parts) tally.set(atlas.parts[i].system, (tally.get(atlas.parts[i].system) ?? 0) + atlas.parts[i].vertexCount);
    const system = [...tally.entries()].sort((a, b) => b[1] - a[1] || order.get(a[0])! - order.get(b[0])!)[0][0];
    byLabel.set(key, {
      key: `${conceptId}:${key}`,
      label: titleCase(label),
      conceptId,
      system,
      parts,
      haystack: `${key} ${conceptId.toLowerCase()} ${extraIds.toLowerCase()}`,
    });
  };

  atlas.parts.forEach((p, i) => add(p.name, p.conceptId, [i], p.id));
  for (const c of atlas.concepts) {
    const parts = c.elements.map((id) => indexById.get(id)).filter((i): i is number => i !== undefined);
    add(c.name, c.id, parts, '');
  }
  return [...byLabel.values()];
}

export function searchAtlas(index: SearchEntry[], query: string, limit = 40): SearchEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const terms = q.split(/\s+/);
  const scored: { entry: SearchEntry; score: number }[] = [];
  for (const entry of index) {
    if (!terms.every((t) => entry.haystack.includes(t))) continue;
    const name = entry.label.toLowerCase();
    let score = 0;
    if (name === q) score += 100;
    if (name.startsWith(q)) score += 40;
    if (new RegExp(`\\b${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(name)) score += 20;
    score -= name.length * 0.15;
    score += Math.min(entry.parts.length, 20) * 0.3;
    scored.push({ entry, score });
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, limit).map((s) => s.entry);
}

export function sourceLink(conceptId: string): string {
  const fma = conceptId.replace(/^FMA/i, '');
  return `https://bioportal.bioontology.org/ontologies/FMA/?p=classes&conceptid=${encodeURIComponent(`http://purl.org/sig/ont/fma/fma${fma}`)}`;
}
