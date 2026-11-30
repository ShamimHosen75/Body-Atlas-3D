import type { AnatomicalSystemDef, Specimen, StructureDef } from '../../core/types';
import { fact, placeholder, uncalibrated } from './helpers';

const CELL_REFS = ['openstax-bio2e', 'alberts-2015'];

const s = (def: Omit<StructureDef, 'meshNames' | 'refIds'> & { refIds?: string[] }): StructureDef => ({
  ...def,
  meshNames: [def.id],
  refIds: def.refIds ?? CELL_REFS,
});

// ───────────────────────── Shared organelle notes (OpenStax Biology 2e, ch. 4) ─────────────────────────

const NUCLEUS = s({
  id: 'nucleus',
  name: 'Nucleus',
  systemId: 'nucleus',
  description: 'The largest organelle, bounded by a double-membrane nuclear envelope with pores. It holds the cell’s DNA as chromatin.',
  function: 'Stores the genome and controls the cell by regulating which genes are transcribed into RNA.',
  color: '#818cf8',
});
const NUCLEOLUS = s({
  id: 'nucleolus',
  name: 'Nucleolus',
  parentId: 'nucleus',
  systemId: 'nucleus',
  description: 'A dense region inside the nucleus with no membrane of its own.',
  function: 'Makes ribosomal RNA and assembles the subunits of ribosomes.',
  color: '#c084fc',
});
const RER = s({
  id: 'rough-er',
  name: 'Rough endoplasmic reticulum',
  systemId: 'endomembrane',
  description: 'Flattened membrane sacs continuous with the nuclear envelope, studded with ribosomes on their outer surface.',
  function: 'Synthesises and folds proteins destined for membranes, secretion or other organelles.',
  color: '#38bdf8',
});
const SER = s({
  id: 'smooth-er',
  name: 'Smooth endoplasmic reticulum',
  systemId: 'endomembrane',
  description: 'A network of membrane tubules without ribosomes.',
  function: 'Makes lipids and steroids, metabolises carbohydrates, detoxifies some substances and stores calcium ions.',
  color: '#22d3ee',
});
const GOLGI = s({
  id: 'golgi',
  name: 'Golgi apparatus',
  systemId: 'endomembrane',
  description: 'A stack of flattened membrane sacs (cisternae) with a receiving face and a shipping face.',
  function: 'Modifies, sorts and packages proteins and lipids from the ER into vesicles for their destinations.',
  color: '#fbbf24',
});
const VESICLES = s({
  id: 'vesicles',
  name: 'Transport vesicles',
  systemId: 'endomembrane',
  description: 'Small membrane-bound spheres that bud from one membrane and fuse with another.',
  function: 'Carry cargo between the ER, Golgi apparatus, plasma membrane and other compartments.',
  color: '#fcd34d',
});
const MITO = s({
  id: 'mitochondria',
  name: 'Mitochondria',
  systemId: 'energy',
  description: 'Oval organelles with a smooth outer membrane and a folded inner membrane (cristae). They contain their own DNA and ribosomes.',
  function: 'Carry out aerobic cellular respiration, producing most of the cell’s ATP.',
  color: '#fb7185',
});
const RIBOSOMES = s({
  id: 'ribosomes',
  name: 'Free ribosomes',
  systemId: 'protein',
  description: 'Small particles of RNA and protein without a membrane, floating in the cytosol. Drawn greatly enlarged here.',
  function: 'Translate messenger RNA into protein; free ribosomes mostly make proteins used in the cytosol.',
  color: '#e2e8f0',
});
const PLASMA_MEMBRANE = s({
  id: 'plasma-membrane',
  name: 'Plasma membrane',
  systemId: 'boundary',
  description: 'A phospholipid bilayer with embedded proteins that encloses the cytoplasm.',
  function: 'Controls what enters and leaves the cell and carries receptors for signals.',
  color: '#2dd4bf',
});

const CELL_SYSTEMS = {
  boundary: { id: 'boundary', name: 'Membrane & boundary', color: '#2dd4bf', description: 'Structures that enclose and support the cell.' },
  nucleus: { id: 'nucleus', name: 'Nucleus', color: '#818cf8', description: 'The genetic control centre and its sub-structures.' },
  endomembrane: { id: 'endomembrane', name: 'Endomembrane system', color: '#38bdf8', description: 'ER, Golgi apparatus and vesicles that make, modify and ship proteins and lipids.' },
  energy: { id: 'energy', name: 'Energy organelles', color: '#fb7185', description: 'Organelles that capture or release energy.' },
  protein: { id: 'protein', name: 'Ribosomes', color: '#e2e8f0', description: 'Sites of protein synthesis.' },
  storage: { id: 'storage', name: 'Storage & recycling', color: '#a78bfa', description: 'Compartments that store, digest or recycle material.' },
  cytoskeleton: { id: 'cytoskeleton', name: 'Cytoskeleton', color: '#f472b6', description: 'Protein structures that shape the cell and organise division.' },
} satisfies Record<string, AnatomicalSystemDef>;

const SCHEMATIC_LIMITS = [
  'Teaching schematic: organelle shapes, numbers and positions are representative, not measured from a real cell.',
  'Not to scale. Ribosomes in particular are drawn hundreds of times too large so they are visible.',
];

export const MICRO_SPECIMENS: Specimen[] = [
  {
    id: 'animal-cell',
    atlasId: 'micro',
    subcategory: 'cells',
    commonName: 'Animal Cell',
    scientificName: 'Generalised eukaryotic animal cell',
    taxonomy: { kingdom: 'Animalia' },
    description:
      'A schematic animal cell with the organelles found in most animal cells. Use a section plane to look inside.',
    status: 'available',
    statusNote: 'Original procedural teaching schematic. Not a reconstruction of a specific cell.',
    model: { format: 'procedural', path: 'animal-cell', assetIds: ['procedural-cells'] },
    systems: [CELL_SYSTEMS.boundary, CELL_SYSTEMS.nucleus, CELL_SYSTEMS.endomembrane, CELL_SYSTEMS.energy, CELL_SYSTEMS.protein, CELL_SYSTEMS.storage, CELL_SYSTEMS.cytoskeleton],
    structures: [
      PLASMA_MEMBRANE,
      NUCLEUS,
      NUCLEOLUS,
      RER,
      SER,
      GOLGI,
      VESICLES,
      MITO,
      RIBOSOMES,
      s({
        id: 'lysosomes',
        name: 'Lysosomes',
        systemId: 'storage',
        description: 'Small membrane-bound sacs containing digestive enzymes that work at acidic pH.',
        function: 'Break down worn-out organelles, engulfed particles and macromolecules for recycling.',
        color: '#a78bfa',
      }),
      s({
        id: 'centrosome',
        name: 'Centrosome (pair of centrioles)',
        systemId: 'cytoskeleton',
        description: 'Two centrioles at right angles to each other, each a cylinder of nine triplets of microtubules.',
        function: 'Organises microtubules and the spindle that separates chromosomes during cell division.',
        color: '#f472b6',
      }),
    ],
    defaultView: 'iso',
    environment: 'microscopic',
    modes: ['original', 'xray', 'wireframe'],
    facts: [
      fact('Cell type', 'Eukaryotic: DNA enclosed in a nucleus, with membrane-bound organelles', 'established', CELL_REFS),
      fact('Typical size', 'Most eukaryotic cells are about 10–100 µm across', 'established', ['openstax-bio2e']),
      fact('Compared with plant cells', 'Has centrosomes and lysosomes; lacks a cell wall, chloroplasts and a large central vacuole', 'established', ['openstax-bio2e']),
      fact('Model', 'Schematic layout, not to scale', 'reconstruction', []),
    ],
    calibration: uncalibrated('Schematic, not to scale. Measurements are shown in model units only.'),
    refIds: CELL_REFS,
    limitations: SCHEMATIC_LIMITS,
    aliases: ['cell', 'animal cell', 'eukaryote'],
  },
  {
    id: 'plant-cell',
    atlasId: 'micro',
    subcategory: 'cells',
    commonName: 'Plant Cell',
    scientificName: 'Generalised eukaryotic plant cell (leaf mesophyll type)',
    taxonomy: { kingdom: 'Plantae' },
    description:
      'A schematic plant cell with a rigid cell wall, a large central vacuole and chloroplasts. Use a section plane to look inside.',
    status: 'available',
    statusNote: 'Original procedural teaching schematic. Not a reconstruction of a specific cell.',
    model: { format: 'procedural', path: 'plant-cell', assetIds: ['procedural-cells'] },
    systems: [CELL_SYSTEMS.boundary, CELL_SYSTEMS.nucleus, CELL_SYSTEMS.endomembrane, CELL_SYSTEMS.energy, CELL_SYSTEMS.protein, CELL_SYSTEMS.storage],
    structures: [
      s({
        id: 'cell-wall',
        name: 'Cell wall',
        systemId: 'boundary',
        description: 'A rigid layer outside the plasma membrane, made mainly of cellulose.',
        function: 'Gives the cell its shape, resists the pressure of water taken up by the vacuole and protects against damage.',
        color: '#84cc16',
      }),
      PLASMA_MEMBRANE,
      s({
        id: 'central-vacuole',
        name: 'Central vacuole',
        systemId: 'storage',
        description: 'A large compartment bounded by a membrane (the tonoplast) that can fill much of a mature plant cell.',
        function: 'Stores water, ions and other substances; its turgor pressure against the cell wall keeps the plant upright.',
        color: '#a78bfa',
      }),
      s({
        id: 'chloroplasts',
        name: 'Chloroplasts',
        systemId: 'energy',
        description: 'Double-membrane organelles containing stacks of thylakoids (grana) with chlorophyll. Like mitochondria, they have their own DNA.',
        function: 'Carry out photosynthesis, converting light energy, water and carbon dioxide into sugars and oxygen.',
        color: '#22c55e',
      }),
      NUCLEUS,
      NUCLEOLUS,
      MITO,
      RER,
      GOLGI,
      RIBOSOMES,
    ],
    defaultView: 'iso',
    environment: 'microscopic',
    modes: ['original', 'xray', 'wireframe'],
    facts: [
      fact('Cell type', 'Eukaryotic: DNA enclosed in a nucleus, with membrane-bound organelles', 'established', CELL_REFS),
      fact('Compared with animal cells', 'Has a cell wall, chloroplasts and a large central vacuole; usually lacks centrosomes and lysosomes', 'established', ['openstax-bio2e']),
      fact('Model', 'Schematic layout, not to scale', 'reconstruction', []),
    ],
    calibration: uncalibrated('Schematic, not to scale. Measurements are shown in model units only.'),
    refIds: CELL_REFS,
    limitations: SCHEMATIC_LIMITS,
    aliases: ['plant cell', 'chloroplast'],
  },
  {
    id: 'dna-double-helix',
    atlasId: 'micro',
    subcategory: 'molecules',
    commonName: 'DNA Double Helix',
    scientificName: 'B-form deoxyribonucleic acid',
    taxonomy: {},
    description:
      'Twenty-four base pairs of B-form DNA, built from measured helix parameters. The two sugar-phosphate backbones run in opposite directions and are joined by paired bases.',
    status: 'available',
    statusNote: 'Original procedural model built from published B-DNA geometry. The base sequence is illustrative.',
    model: { format: 'procedural', path: 'dna-double-helix', assetIds: ['procedural-bdna'] },
    systems: [
      { id: 'backbone', name: 'Sugar-phosphate backbone', color: '#94a3b8', description: 'Alternating deoxyribose sugars and phosphate groups.' },
      { id: 'bases', name: 'Nitrogenous bases', color: '#f472b6', description: 'Purines (A, G) and pyrimidines (T, C) that pair across the helix.' },
    ],
    structures: [
      {
        id: 'strand-a',
        name: 'Strand 1 (5′→3′)',
        systemId: 'backbone',
        meshNames: ['strand-a'],
        description: 'One sugar-phosphate backbone, drawn as a tube through the phosphate positions.',
        function: 'Carries the sequence of bases; the phosphodiester links give the strand a 5′→3′ direction.',
        color: '#94a3b8',
        refIds: ['openstax-bio2e', 'watson-crick-1953'],
      },
      {
        id: 'strand-b',
        name: 'Strand 2 (3′→5′)',
        systemId: 'backbone',
        meshNames: ['strand-b'],
        description: 'The complementary backbone, running antiparallel to strand 1.',
        function: 'Holds the complementary base sequence, which allows each strand to template the other during replication.',
        color: '#cbd5e1',
        refIds: ['openstax-bio2e', 'watson-crick-1953'],
      },
      ...(
        [
          ['adenine', 'Adenine (A)', 'Purine. Pairs with thymine by two hydrogen bonds.', '#f87171'],
          ['thymine', 'Thymine (T)', 'Pyrimidine. Pairs with adenine by two hydrogen bonds.', '#facc15'],
          ['guanine', 'Guanine (G)', 'Purine. Pairs with cytosine by three hydrogen bonds.', '#4ade80'],
          ['cytosine', 'Cytosine (C)', 'Pyrimidine. Pairs with guanine by three hydrogen bonds.', '#60a5fa'],
        ] as const
      ).map(
        ([id, name, description, color]): StructureDef => ({
          id: `base-${id}`,
          name,
          systemId: 'bases',
          meshNames: [`base-${id}`],
          description,
          function: 'The order of bases along a strand encodes genetic information.',
          color,
          refIds: ['openstax-bio2e'],
        }),
      ),
    ],
    defaultView: 'front',
    environment: 'microscopic',
    modes: ['original', 'xray', 'wireframe'],
    facts: [
      fact('Diameter', 'About 2 nm', 'established', ['openstax-bio2e']),
      fact('Rise per base pair', 'About 0.34 nm', 'established', ['openstax-bio2e']),
      fact('Base pairs per turn', 'About 10.5 in solution', 'established', ['wang-1979']),
      fact('Strands', 'Two antiparallel strands; A pairs with T, G pairs with C', 'established', ['watson-crick-1953', 'openstax-bio2e']),
      fact('Sequence shown', 'Illustrative, not from a real gene', 'reconstruction', []),
    ],
    calibration: {
      kind: 'calibrated',
      unit: 'nm',
      unitsPerModelUnit: 1,
      note: 'Model built in nanometres from the B-DNA rise (0.34 nm/bp) and diameter (~2 nm).',
    },
    refIds: ['watson-crick-1953', 'wang-1979', 'openstax-bio2e'],
    limitations: [
      'Atoms are not modelled. Bases are simplified rods; hydrogen bonds are not drawn individually.',
      'Real DNA in cells is wrapped around histones and far longer than shown.',
    ],
    aliases: ['dna', 'double helix', 'genetic material'],
  },
  ...(
    [
      ['bacterial-cell', 'Bacterial Cell', 'Generalised prokaryotic cell', 'cells', 'Prokaryotic: no nucleus or membrane-bound organelles. Will not reuse animal-cell parts.'],
      ['virus', 'Virus Structures', 'Selected virions', 'viruses', 'Viruses are not cells; they will be modelled as capsid, envelope and genome only.'],
      ['neuron', 'Neuron', 'Nerve cell', 'cells', undefined],
      ['red-blood-cell', 'Red Blood Cell', 'Erythrocyte', 'cells', undefined],
      ['white-blood-cell', 'White Blood Cell', 'Leukocyte', 'cells', undefined],
      ['mitochondrion', 'Mitochondrion', 'Mitochondrion (organelle)', 'cells', undefined],
      ['cell-membrane', 'Cell Membrane', 'Phospholipid bilayer', 'molecules', undefined],
    ] as const
  ).map(([id, commonName, scientificName, subcategory, note]) =>
    placeholder({
      id,
      atlasId: 'micro',
      commonName,
      scientificName,
      subcategory,
      statusNote: note ? `Planned. ${note}` : undefined,
    }),
  ),
];
