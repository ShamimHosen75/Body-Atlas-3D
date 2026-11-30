import type { AtlasId, AvailabilityStatus, Calibration, Fact, Specimen, Taxonomy } from '../../core/types';

export const uncalibrated = (note: string): Calibration => ({ kind: 'uncalibrated', note });

type PlaceholderInput = {
  id: string;
  atlasId: AtlasId;
  commonName: string;
  scientificName?: string;
  subcategory?: string;
  taxonomy?: Taxonomy;
  description?: string;
  status?: Exclude<AvailabilityStatus, 'available'>;
  statusNote?: string;
  facts?: Fact[];
  refIds?: string[];
  aliases?: string[];
};

/** A specimen with no model. It is listed in the explorer but never rendered. */
export function placeholder(input: PlaceholderInput): Specimen {
  const status = input.status ?? 'coming-soon';
  return {
    id: input.id,
    atlasId: input.atlasId,
    commonName: input.commonName,
    scientificName: input.scientificName,
    subcategory: input.subcategory,
    taxonomy: input.taxonomy ?? {},
    description: input.description ?? '',
    status,
    statusNote:
      input.statusNote ??
      (status === 'model-pending'
        ? 'Scientific information is ready. No licence-verified 3D model has been integrated yet.'
        : 'Planned. No licence-verified 3D model or anatomical metadata has been integrated yet.'),
    systems: [],
    structures: [],
    modes: [],
    facts: input.facts ?? [],
    calibration: uncalibrated('No model.'),
    refIds: input.refIds ?? [],
    limitations: [],
    aliases: input.aliases,
  };
}

export const fact = (label: string, value: string, certainty: Fact['certainty'], refIds: string[]): Fact => ({
  label,
  value,
  certainty,
  refIds,
});
