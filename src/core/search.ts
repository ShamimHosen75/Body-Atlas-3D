import type { AtlasCategory, AtlasId, AvailabilityStatus, Specimen } from './types';
import type { SearchEntry } from '../data/atlas';

export type ResultType = 'atlas' | 'specimen' | 'system' | 'structure';

export type GlobalResult = {
  key: string;
  type: ResultType;
  label: string;
  detail: string;
  atlasId: AtlasId;
  specimenId?: string;
  structureId?: string;
  systemId?: string;
  /** Set for BodyParts3D structures (human). */
  human?: SearchEntry;
  status: AvailabilityStatus;
  score: number;
};

type Doc = Omit<GlobalResult, 'score'> & { haystack: string; name: string; partial: boolean };

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[-_/()′,.]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Builds the static part of the universal index: atlases, specimens and the structures/systems
 * declared in the registry. Human BodyParts3D structures are appended at query time because
 * they live in atlas.json (loaded lazily).
 */
export function buildGlobalIndex(atlases: AtlasCategory[], specimens: Specimen[]): Doc[] {
  const docs: Doc[] = [];
  const atlasName = Object.fromEntries(atlases.map((a) => [a.id, a.name])) as Record<AtlasId, string>;
  for (const a of atlases) {
    docs.push({
      key: `atlas:${a.id}`,
      type: 'atlas',
      label: a.name,
      detail: a.description,
      atlasId: a.id,
      status: 'available',
      name: norm(a.name),
      haystack: norm(`${a.name} ${a.shortName} ${a.discipline}`),
      partial: true,
    });
  }
  for (const s of specimens) {
    const specimenText = `${s.commonName} ${s.scientificName ?? ''} ${(s.aliases ?? []).join(' ')}`;
    docs.push({
      key: `specimen:${s.id}`,
      type: 'specimen',
      label: s.commonName,
      detail: [s.scientificName, atlasName[s.atlasId]].filter(Boolean).join(' · '),
      atlasId: s.atlasId,
      specimenId: s.id,
      status: s.status,
      name: norm(s.commonName),
      haystack: norm(`${specimenText} ${atlasName[s.atlasId]} ${Object.values(s.taxonomy).flat().join(' ')}`),
      partial: true,
    });
    for (const sys of s.model?.format === 'bodyparts3d' ? [] : s.systems) {
      docs.push({
        key: `system:${s.id}:${sys.id}`,
        type: 'system',
        label: sys.name,
        detail: `System · ${s.commonName}`,
        atlasId: s.atlasId,
        specimenId: s.id,
        systemId: sys.id,
        status: s.status,
        name: norm(sys.name),
        haystack: norm(`${sys.name} system ${specimenText}`),
        partial: false,
      });
    }
    for (const st of s.structures) {
      docs.push({
        key: `structure:${s.id}:${st.id}`,
        type: 'structure',
        label: st.name,
        detail: `${s.systems.find((x) => x.id === st.systemId)?.name ?? 'Structure'} · ${s.commonName}`,
        atlasId: s.atlasId,
        specimenId: s.id,
        structureId: st.id,
        status: s.status,
        name: norm(st.name),
        haystack: norm(`${st.name} ${st.scientificName ?? ''} ${specimenText}`),
        partial: false,
      });
    }
  }
  return docs;
}

/** Converts the human search entries into universal documents for the human male specimen. */
export function humanDocs(entries: SearchEntry[], specimenId = 'human-male'): Doc[] {
  return entries.map((e) => ({
    key: `human:${e.key}`,
    type: 'structure' as const,
    label: e.label,
    detail: `${e.parts.length > 1 ? `${e.parts.length} pieces · ` : ''}Adult Human — Male`,
    atlasId: 'human' as const,
    specimenId,
    human: e,
    status: 'available' as const,
    name: norm(e.label),
    // "human" is implied for every human structure, so "human heart" finds the heart.
    haystack: `human ${norm(e.haystack)}`,
    partial: false,
  }));
}

const TYPE_BONUS: Record<ResultType, number> = { specimen: 6, atlas: 4, structure: 2, system: 3 };
const STATUS_BONUS: Record<AvailabilityStatus, number> = { available: 4, 'model-pending': 1, 'coming-soon': 0 };

export function searchGlobal(docs: Doc[], query: string, limit = 40): GlobalResult[] {
  const q = norm(query);
  if (!q) return [];
  const terms = q.split(' ');
  const out: GlobalResult[] = [];
  for (const d of docs) {
    let matched = 0;
    for (const t of terms) if (d.haystack.includes(t)) matched++;
    if (!matched) continue;
    // Structures and systems need every term; atlases/specimens may match part of the query
    // (so "shark gills" still finds the shark entry and shows its availability).
    if (!d.partial && matched < terms.length) continue;
    if (d.partial && terms.length > 1 && matched < Math.ceil(terms.length / 2)) continue;
    let score = (matched / terms.length) * 100 + TYPE_BONUS[d.type] + STATUS_BONUS[d.status];
    if (d.name === q) score += 60;
    else if (d.name.startsWith(q)) score += 30;
    else if (terms.some((t) => d.name.split(' ').some((w) => w.startsWith(t)))) score += 12;
    if (terms.every((t) => d.name.includes(t))) score += 15;
    score -= d.name.length * 0.12;
    const { haystack: _h, name: _n, partial: _p, ...result } = d;
    out.push({ ...result, score });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, limit);
}

export type { Doc as SearchDoc };
