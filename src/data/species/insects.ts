import type { Specimen } from '../../core/types';
import { fact, placeholder, uncalibrated } from './helpers';

const INSECT = { kingdom: 'Animalia', phylum: 'Arthropoda', class: 'Insecta' };

export const INSECT_SPECIMENS: Specimen[] = [
  {
    id: 'mosquito-in-amber',
    atlasId: 'insect',
    commonName: 'Mosquito (3D scan, amber display)',
    scientificName: 'Culicidae — species not identified',
    taxonomy: { ...INSECT, order: 'Diptera', family: 'Culicidae' },
    description:
      'A 3D scan of a real mosquito, which the source displays inside an artist-made amber block (switch on “Amber setting” to see it). The scan shows the head with long proboscis, thorax, slender abdomen, wings and six long legs as one surface.',
    status: 'available',
    statusNote: 'The mosquito is a surface scan; internal anatomy is not modelled. The amber is an artistic setting, not a fossil.',
    model: { format: 'glb', path: 'models/insects/mosquito-in-amber.glb', assetIds: ['khronos-mosquito-amber'], bytes: 873_020 },
    systems: [
      {
        id: 'insect',
        name: 'Insect (scan)',
        color: '#a3e635',
        description: 'External anatomy of the scanned mosquito as one mesh.',
      },
      {
        id: 'setting',
        name: 'Amber setting',
        color: '#fbbf24',
        description: 'Artist-made amber block and inclusions. Not a scientific specimen.',
      },
    ],
    structures: [
      {
        id: 'mosquito-body',
        name: 'Mosquito body',
        scientificName: 'Culicidae',
        systemId: 'insect',
        meshNames: ['2_mosquito_lr_original.o_material_0_0'],
        description:
          'Surface scan of the whole insect. Like all insects, the body is divided into head, thorax and abdomen, with three pairs of legs on the thorax. As true flies (Diptera), mosquitoes have one pair of flying wings; the hind pair is reduced to small balancing organs (halteres).',
        function:
          'The long proboscis pierces and sucks: females of many species feed on blood for egg production, while both sexes feed on plant sugars.',
        refIds: ['gullan-cranston-2014', 'mosquito-taxonomic-inventory'],
      },
      {
        id: 'amber-block',
        name: 'Amber block',
        systemId: 'setting',
        meshNames: ['5_amber_lr_PBR_0'],
        defaultVisible: false,
        description: 'An artist-made block of amber used for display. It is not a scan of a real fossil.',
      },
      {
        id: 'amber-flakes',
        name: 'Amber inclusions',
        systemId: 'setting',
        meshNames: ['6_eclats_eclats_0'],
        defaultVisible: false,
        description: 'Artist-made flakes inside the amber block, for visual effect.',
      },
    ],
    defaultView: 'iso',
    environment: 'scientific-lab',
    modes: ['original', 'xray', 'wireframe'],
    facts: [
      fact('Body plan', 'Head, thorax and abdomen; three pairs of jointed legs; one pair of wings plus halteres', 'established', ['gullan-cranston-2014']),
      fact('Family', 'Culicidae, with more than 3,500 described species', 'established', ['mosquito-taxonomic-inventory']),
      fact('Display setting', 'The amber is an artistic setting, not a fossil specimen', 'reconstruction', []),
    ],
    calibration: uncalibrated('The scan has no documented scale. Shown greatly magnified; measurements are in model units.'),
    refIds: ['gullan-cranston-2014', 'mosquito-taxonomic-inventory'],
    limitations: [
      'Head, thorax, abdomen, wings and legs are one mesh in the scan and cannot be selected separately.',
      'Species is not identified by the source.',
    ],
    aliases: ['mosquito', 'amber', 'fly'],
  },
  ...(
    [
      ['honey-bee', 'Western Honey Bee', 'Apis mellifera', 'Hymenoptera', ['bee', 'honey bee']],
      ['monarch-butterfly', 'Monarch Butterfly', 'Danaus plexippus', 'Lepidoptera', ['butterfly']],
      ['ant', 'Ant', 'Formicidae', 'Hymenoptera', ['ant']],
      ['dragonfly', 'Dragonfly', 'Anisoptera', 'Odonata', ['dragonfly']],
      ['beetle', 'Beetle', 'Coleoptera', 'Coleoptera', ['beetle']],
      ['grasshopper', 'Grasshopper', 'Caelifera', 'Orthoptera', ['grasshopper']],
      ['praying-mantis', 'European Mantis', 'Mantis religiosa', 'Mantodea', ['mantis', 'praying mantis']],
    ] as const
  ).map(([id, commonName, scientificName, order, aliases]) =>
    placeholder({ id, atlasId: 'insect', commonName, scientificName, taxonomy: { ...INSECT, order }, aliases: [...aliases] }),
  ),
];
