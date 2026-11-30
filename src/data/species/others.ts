import type { Specimen } from '../../core/types';
import { placeholder } from './helpers';

export const AVIAN_SPECIMENS: Specimen[] = (
  [
    ['bald-eagle', 'Bald Eagle', 'Haliaeetus leucocephalus', ['eagle']],
    ['barn-owl', 'Barn Owl', 'Tyto alba', ['owl']],
    ['rock-dove', 'Rock Dove', 'Columba livia', ['pigeon']],
    ['scarlet-macaw', 'Scarlet Macaw', 'Ara macao', ['parrot']],
    ['ostrich', 'Common Ostrich', 'Struthio camelus', ['ostrich']],
    ['peregrine-falcon', 'Peregrine Falcon', 'Falco peregrinus', ['falcon']],
    ['emperor-penguin', 'Emperor Penguin', 'Aptenodytes forsteri', ['penguin']],
  ] as const
).map(([id, commonName, scientificName, aliases]) =>
  placeholder({ id, atlasId: 'avian', commonName, scientificName, taxonomy: { class: 'Aves' }, aliases: [...aliases] }),
);

export const HERP_SPECIMENS: Specimen[] = (
  [
    ['nile-crocodile', 'Nile Crocodile', 'Crocodylus niloticus', 'reptiles', ['crocodile']],
    ['snake', 'Snake', 'Serpentes', 'reptiles', ['snake']],
    ['chameleon', 'Chameleon', 'Chamaeleonidae', 'reptiles', ['chameleon']],
    ['green-iguana', 'Green Iguana', 'Iguana iguana', 'reptiles', ['iguana']],
    ['komodo-dragon', 'Komodo Dragon', 'Varanus komodoensis', 'reptiles', ['komodo']],
    ['tortoise', 'Tortoise', 'Testudinidae', 'reptiles', ['tortoise']],
    ['frog', 'Frog', 'Anura', 'amphibians', ['frog', 'toad']],
    ['salamander', 'Salamander', 'Caudata', 'amphibians', ['salamander', 'newt']],
  ] as const
).map(([id, commonName, scientificName, subcategory, aliases]) =>
  placeholder({
    id,
    atlasId: 'herp',
    commonName,
    scientificName,
    subcategory,
    taxonomy: { class: subcategory === 'reptiles' ? 'Reptilia' : 'Amphibia' },
    aliases: [...aliases],
  }),
);

export const BOTANICAL_SPECIMENS: Specimen[] = (
  [
    ['flowering-plant', 'Flowering Plant', 'Angiospermae'],
    ['tree', 'Tree', undefined],
    ['leaf-structure', 'Leaf Structure', undefined],
    ['root-system', 'Root System', undefined],
    ['flower-anatomy', 'Flower Anatomy', undefined],
    ['seed-anatomy', 'Seed Anatomy', undefined],
    ['stem-cross-section', 'Stem Cross-section', undefined],
  ] as const
).map(([id, commonName, scientificName]) =>
  placeholder({ id, atlasId: 'botanical', commonName, scientificName, taxonomy: { kingdom: 'Plantae' } }),
);
