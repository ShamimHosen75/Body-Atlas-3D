import type { Specimen } from '../../core/types';
import { fact, placeholder, uncalibrated } from './helpers';

const MAMMAL = { kingdom: 'Animalia', phylum: 'Chordata', class: 'Mammalia' };

export const ANIMAL_SPECIMENS: Specimen[] = [
  {
    id: 'red-fox',
    atlasId: 'animal',
    commonName: 'Red Fox',
    scientificName: 'Vulpes vulpes (Linnaeus, 1758)',
    taxonomy: { ...MAMMAL, order: 'Carnivora', family: 'Canidae', genus: 'Vulpes', species: 'V. vulpes' },
    description:
      'A small wild canid found across much of the Northern Hemisphere. This specimen is a stylised low-poly model of the external form, with three artist-made gait cycles.',
    status: 'available',
    statusNote: 'External form only. Skeleton, muscles and organs are not modelled in this asset.',
    model: { format: 'glb', path: 'models/animals/fox.glb', assetIds: ['khronos-fox'], bytes: 73_460 },
    systems: [
      {
        id: 'external',
        name: 'External form',
        color: '#fb923c',
        description: 'The outer body surface (fur-covered skin) as one artist-made mesh.',
      },
    ],
    structures: [
      {
        id: 'fox-body',
        name: 'Body surface',
        systemId: 'external',
        meshNames: ['fox'],
        description:
          'The whole external outline of the fox as a single low-poly mesh: head with large pointed ears, long muzzle, slender legs and a long bushy tail.',
        function: 'Fur insulates the body; the long tail helps balance and is wrapped around the body for warmth when resting.',
        refIds: ['lariviere-1996'],
      },
    ],
    defaultView: 'iso',
    environment: 'scientific-lab',
    modes: ['original', 'xray', 'wireframe'],
    animations: [
      { clip: 'Survey', label: 'Survey', note: 'Artist animation of an alert, looking-around pose.' },
      { clip: 'Walk', label: 'Walk', note: 'Artist animation of a walking gait. Not motion-captured.' },
      { clip: 'Run', label: 'Run', note: 'Artist animation of a running gait. Not motion-captured.' },
    ],
    facts: [
      fact('Distribution', 'The most widespread wild carnivore: across Eurasia, North America and North Africa; introduced to Australia', 'established', ['lariviere-1996']),
      fact('Diet', 'Omnivorous opportunist: small mammals, birds, invertebrates and fruit', 'established', ['lariviere-1996']),
      fact('Locomotion', 'Quadrupedal, digitigrade (walks on its toes)', 'established', ['konig-liebich']),
      fact('Model', 'Stylised low-poly game model; proportions are approximate', 'reconstruction', []),
    ],
    calibration: uncalibrated('Artist model with no documented real-world scale. Measurements are shown in model units.'),
    refIds: ['lariviere-1996', 'konig-liebich'],
    limitations: [
      'Single mesh: individual anatomical structures cannot be selected or exploded.',
      'Gait animations are artistic and should not be used to study canid locomotion.',
    ],
    aliases: ['fox', 'canid'],
  },
  ...(
    [
      ['lion', 'Lion', 'Panthera leo', 'Felidae'],
      ['tiger', 'Tiger', 'Panthera tigris', 'Felidae'],
      ['african-elephant', 'African Bush Elephant', 'Loxodonta africana', 'Elephantidae'],
      ['horse', 'Horse', 'Equus caballus', 'Equidae'],
      ['dog', 'Dog', 'Canis familiaris', 'Canidae'],
      ['cat', 'Domestic Cat', 'Felis catus', 'Felidae'],
      ['cow', 'Cattle', 'Bos taurus', 'Bovidae'],
      ['goat', 'Goat', 'Capra hircus', 'Bovidae'],
      ['giraffe', 'Giraffe', 'Giraffa camelopardalis', 'Giraffidae'],
      ['zebra', 'Plains Zebra', 'Equus quagga', 'Equidae'],
      ['brown-bear', 'Brown Bear', 'Ursus arctos', 'Ursidae'],
      ['rabbit', 'European Rabbit', 'Oryctolagus cuniculus', 'Leporidae'],
      ['red-deer', 'Red Deer', 'Cervus elaphus', 'Cervidae'],
      ['gorilla', 'Western Gorilla', 'Gorilla gorilla', 'Hominidae'],
      ['wolf', 'Grey Wolf', 'Canis lupus', 'Canidae'],
    ] as const
  ).map(([id, commonName, scientificName, family]) =>
    placeholder({ id, atlasId: 'animal', commonName, scientificName, taxonomy: { ...MAMMAL, family } }),
  ),
];
