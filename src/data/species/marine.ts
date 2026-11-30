import type { Specimen } from '../../core/types';
import { fact, placeholder, uncalibrated } from './helpers';

export const MARINE_SPECIMENS: Specimen[] = [
  {
    id: 'barramundi',
    atlasId: 'marine',
    commonName: 'Barramundi',
    scientificName: 'Lates calcarifer (Bloch, 1790)',
    taxonomy: { kingdom: 'Animalia', phylum: 'Chordata', class: 'Actinopterygii', family: 'Latidae', genus: 'Lates', species: 'L. calcarifer' },
    description:
      'A large predatory fish of the Indo-West Pacific that moves between fresh, brackish and coastal water. This specimen is a textured model of the external body.',
    status: 'available',
    statusNote: 'External surface only. Skeleton, gills and organs are not modelled in this asset.',
    model: { format: 'glb', path: 'models/marine/barramundi.glb', assetIds: ['khronos-barramundi'], bytes: 309_788 },
    systems: [
      {
        id: 'external',
        name: 'External body',
        color: '#7dd3fc',
        description: 'Scales, fins, eye and mouth as one textured surface mesh.',
      },
    ],
    structures: [
      {
        id: 'barramundi-body',
        name: 'Body surface',
        systemId: 'external',
        meshNames: ['BarramundiFish'],
        description:
          'The scaled outer body with its fins, large mouth and eye, as a single textured mesh. Fins are part of the same mesh and cannot be selected separately.',
        function: 'Scales protect the body; the fins provide propulsion (caudal fin) and steering and stability (paired and median fins).',
        refIds: ['helfman-2009'],
      },
    ],
    defaultView: 'right',
    environment: 'underwater',
    modes: ['original', 'xray', 'wireframe'],
    facts: [
      fact('Distribution', 'Indo-West Pacific, from the Persian Gulf to China and northern Australia', 'established', ['fishbase-lates']),
      fact('Life history', 'Catadromous: lives in fresh and brackish water and moves to coastal water to spawn', 'established', ['fishbase-lates']),
      fact('Sex change', 'Protandrous: most individuals mature as males and later become females', 'established', ['fishbase-lates']),
      fact('Diet', 'Carnivore: fish and crustaceans', 'established', ['fishbase-lates']),
    ],
    calibration: uncalibrated('No documented real-world scale for this model. Measurements are shown in model units.'),
    refIds: ['fishbase-lates', 'helfman-2009'],
    limitations: ['Single mesh: fins, gills and internal organs cannot be selected, isolated or exploded.'],
    aliases: ['asian sea bass', 'fish'],
  },
  ...(
    [
      ['great-white-shark', 'Great White Shark', 'Carcharodon carcharias', ['shark']],
      ['blue-whale', 'Blue Whale', 'Balaenoptera musculus', ['whale']],
      ['bottlenose-dolphin', 'Common Bottlenose Dolphin', 'Tursiops truncatus', ['dolphin']],
      ['common-octopus', 'Common Octopus', 'Octopus vulgaris', ['octopus']],
      ['green-sea-turtle', 'Green Sea Turtle', 'Chelonia mydas', ['sea turtle', 'turtle']],
      ['manta-ray', 'Giant Oceanic Manta Ray', 'Mobula birostris', ['manta']],
      ['moon-jellyfish', 'Moon Jellyfish', 'Aurelia aurita', ['jellyfish']],
      ['clownfish', 'Ocellaris Clownfish', 'Amphiprion ocellaris', ['clownfish']],
      ['seahorse', 'Seahorse', 'Hippocampus', ['seahorse']],
      ['longfin-squid', 'Longfin Inshore Squid', 'Doryteuthis pealeii', ['squid']],
    ] as const
  ).map(([id, commonName, scientificName, aliases]) =>
    placeholder({ id, atlasId: 'marine', commonName, scientificName, aliases: [...aliases] }),
  ),
];
