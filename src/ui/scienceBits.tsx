import type { AvailabilityStatus, Certainty, Taxonomy } from '../core/types';
import { REFERENCE_BY_ID } from '../data/references';
import { ArrowIcon } from './icons';

const STATUS_LABEL: Record<AvailabilityStatus, string> = {
  available: '3D model',
  'model-pending': 'Model pending',
  'coming-soon': 'Coming soon',
};

export function StatusBadge({ status }: { status: AvailabilityStatus }) {
  return <span className={`badge badge-${status}`}>{STATUS_LABEL[status]}</span>;
}

const CERTAINTY_LABEL: Record<Certainty, string> = {
  established: 'Established',
  estimate: 'Estimate',
  reconstruction: 'Reconstruction',
};
const CERTAINTY_TITLE: Record<Certainty, string> = {
  established: 'Directly supported by specimens or well-established literature.',
  estimate: 'Published estimate; values differ between studies and methods.',
  reconstruction: 'Scientific or artistic reconstruction, not directly observed.',
};

export function CertaintyBadge({ certainty }: { certainty: Certainty }) {
  return (
    <span className={`badge badge-${certainty}`} title={CERTAINTY_TITLE[certainty]}>
      {CERTAINTY_LABEL[certainty]}
    </span>
  );
}

export function TaxonomyLine({ taxonomy }: { taxonomy: Taxonomy }) {
  const parts = [taxonomy.kingdom, taxonomy.phylum, taxonomy.class, ...(taxonomy.clades ?? []), taxonomy.order, taxonomy.family].filter(Boolean);
  if (!parts.length) return null;
  return <p className="taxonomy">{parts.join(' › ')}</p>;
}

export function ReferenceList({ ids, numbered = false }: { ids: string[]; numbered?: boolean }) {
  const refs = ids.map((id) => REFERENCE_BY_ID[id]).filter(Boolean);
  if (!refs.length) return null;
  return (
    <>
      <h3 className="details-h3">Sources</h3>
      <ol className={`ref-list ${numbered ? 'is-numbered' : ''}`}>
        {refs.map((r) => (
          <li key={r.id}>
            {r.citation}{' '}
            {r.url && (
              <a href={r.url} target="_blank" rel="noreferrer" aria-label="Open source">
                <ArrowIcon size={11} />
              </a>
            )}
          </li>
        ))}
      </ol>
    </>
  );
}
