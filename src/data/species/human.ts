import type { AnatomicalSystemDef, Specimen } from '../../core/types';
import { ORGANS_PRESET, SKELETON_PRESET, SYSTEMS, DEFAULT_SYSTEMS } from '../systems';
import { fact, placeholder } from './helpers';

/** The 15 BodyParts3D display systems, in registry form. Structure counts come from atlas.json at runtime. */
export const HUMAN_SYSTEMS: AnatomicalSystemDef[] = SYSTEMS.map((s) => ({
  id: s.id,
  name: s.name,
  color: s.swatch,
  description: s.summary,
}));

const HUMAN_TAXONOMY = {
  kingdom: 'Animalia',
  phylum: 'Chordata',
  class: 'Mammalia',
  order: 'Primates',
  family: 'Hominidae',
  genus: 'Homo',
  species: 'H. sapiens',
};

const DATASET_LIMITS = [
  'BodyParts3D models one adult male reference body; it does not show individual variation.',
  'Educational use only. Not a substitute for clinical diagnosis or professional medical advice.',
];

type HumanInput = {
  id: string;
  commonName: string;
  description: string;
  systems: string[];
  isolateConcepts?: string[];
  aliases?: string[];
};

function datasetSpecimen(input: HumanInput): Specimen {
  return {
    id: input.id,
    atlasId: 'human',
    commonName: input.commonName,
    scientificName: 'Homo sapiens',
    taxonomy: HUMAN_TAXONOMY,
    description: input.description,
    status: 'available',
    model: { format: 'bodyparts3d', path: 'models/atlas.json', assetIds: ['bodyparts3d-male'], bytes: 34_600_000 },
    humanPreset: { systems: input.systems, isolateConcepts: input.isolateConcepts },
    systems: HUMAN_SYSTEMS,
    // Structures for the human come from atlas.json (2,234 parts / 3,432 concepts), not the registry.
    structures: [],
    defaultView: 'front',
    environment: 'dark-holographic',
    modes: ['original'],
    facts: [
      fact('Dataset', 'BodyParts3D 4.0, adult male reference anatomy', 'established', ['bodyparts3d']),
      fact('Ontology', 'Structures are identified by Foundational Model of Anatomy (FMA) ids', 'established', ['bodyparts3d']),
    ],
    calibration: { kind: 'calibrated', unit: 'm', unitsPerModelUnit: 1, note: 'Geometry is stored in metres by the dataset packager.' },
    refIds: ['bodyparts3d', 'openstax-ap2e'],
    limitations: DATASET_LIMITS,
    aliases: input.aliases,
  };
}

export const HUMAN_SPECIMENS: Specimen[] = [
  datasetSpecimen({
    id: 'human-male',
    commonName: 'Adult Human — Male',
    description:
      'The complete BodyParts3D adult male: every modelled bone, muscle, vessel, nerve and organ as an individually selectable piece.',
    systems: [...DEFAULT_SYSTEMS],
    aliases: ['human', 'body', 'man', 'full body'],
  }),
  placeholder({
    id: 'human-female',
    atlasId: 'human',
    commonName: 'Adult Human — Female',
    scientificName: 'Homo sapiens',
    taxonomy: HUMAN_TAXONOMY,
    statusNote:
      'BodyParts3D models an adult male only. No licence-verified female anatomy dataset has been integrated yet, so no model is shown.',
    aliases: ['woman', 'female body'],
  }),
  datasetSpecimen({
    id: 'human-skeleton',
    commonName: 'Human Skeleton',
    description: 'Bones, cartilage and ligaments of the BodyParts3D body, with everything else hidden.',
    systems: [...SKELETON_PRESET],
    aliases: ['skeleton', 'bones'],
  }),
  datasetSpecimen({
    id: 'human-skull',
    commonName: 'Human Skull',
    description: 'The bones the dataset groups under the FMA concept “skull”, isolated.',
    systems: ['skeletal', 'connective'],
    isolateConcepts: ['skull'],
    aliases: ['skull', 'cranium'],
  }),
  datasetSpecimen({
    id: 'human-brain',
    commonName: 'Human Brain',
    description: 'The parts the dataset groups under the FMA concept “brain”, isolated.',
    systems: ['nervous'],
    isolateConcepts: ['brain'],
    aliases: ['brain'],
  }),
  datasetSpecimen({
    id: 'human-heart',
    commonName: 'Human Heart',
    description: 'The heart and its walls, chambers and valves as modelled in BodyParts3D, isolated.',
    systems: ['cardiac', 'arterial', 'venous'],
    isolateConcepts: ['heart'],
    aliases: ['heart'],
  }),
  datasetSpecimen({
    id: 'human-lungs',
    commonName: 'Human Lungs',
    description: 'Right and left lungs with their lobes and bronchial segments, isolated.',
    systems: ['respiratory'],
    isolateConcepts: ['right lung', 'left lung'],
    aliases: ['lungs', 'lung'],
  }),
  datasetSpecimen({
    id: 'human-eye',
    commonName: 'Human Eye',
    description: 'Right and left eyes as modelled in BodyParts3D, isolated.',
    systems: ['sensory'],
    isolateConcepts: ['right eye', 'left eye'],
    aliases: ['eye', 'eyes'],
  }),
  datasetSpecimen({
    id: 'human-digestive',
    commonName: 'Human Digestive System',
    description: 'The digestive tract and accessory organs, shown on their own.',
    systems: ['digestive'],
    aliases: ['digestive', 'gut', 'stomach', 'intestine'],
  }),
  datasetSpecimen({
    id: 'human-nervous',
    commonName: 'Human Nervous System',
    description:
      'The brain and the orbital and optic nerves, shown on their own. BodyParts3D does not model the spinal cord or the peripheral nerves of the trunk and limbs.',
    systems: ['nervous'],
    aliases: ['nervous', 'nerves'],
  }),
  datasetSpecimen({
    id: 'human-organs',
    commonName: 'Human Internal Organs',
    description: 'Heart, lungs, digestive, urinary, lymphatic, endocrine, reproductive and sensory organs together.',
    systems: [...ORGANS_PRESET],
    aliases: ['organs', 'viscera'],
  }),
];
