/**
 * Core data model for the universal atlas. Every atlas category, specimen, anatomical system and
 * structure is described by these types; the rendering engines read them and never hard-code a
 * species. See docs/ATLAS_ENGINE.md.
 */

export type AtlasId =
  | 'human'
  | 'dinosaur'
  | 'animal'
  | 'marine'
  | 'insect'
  | 'avian'
  | 'herp'
  | 'botanical'
  | 'micro';

export type IconName =
  | 'human'
  | 'dinosaur'
  | 'paw'
  | 'wave'
  | 'insect'
  | 'feather'
  | 'scales'
  | 'leaf'
  | 'cell';

/** Scene presets. Environments never recolour the specimen itself. */
export type EnvironmentId =
  | 'dark-holographic'
  | 'scientific-lab'
  | 'clinical-white'
  | 'museum'
  | 'underwater'
  | 'prehistoric'
  | 'microscopic'
  | 'neutral-studio';

/** Words used for the three standard section planes in this group of organisms. */
export type PlaneTerms = { sagittal: string; frontal: string; transverse: string };

export type AtlasCategory = {
  id: AtlasId;
  name: string;
  shortName: string;
  description: string;
  icon: IconName;
  /** Category accent, used for chips, glows and the explorer card. */
  accent: string;
  environment: EnvironmentId;
  subcategories?: { id: string; name: string }[];
  planeTerms: PlaneTerms;
  /** Learning-mode topic this atlas belongs to. */
  discipline: string;
};

/**
 * - available: a licence-verified model (or real dataset) is integrated and tested.
 * - model-pending: scientific information is written but no licensed model is integrated yet.
 * - coming-soon: listed for the roadmap only.
 */
export type AvailabilityStatus = 'available' | 'model-pending' | 'coming-soon';

export type ModelFormat = 'bodyparts3d' | 'glb' | 'procedural';

/** Rendering modes the specimen engine supports. */
export type VisualizationMode = 'original' | 'xray' | 'wireframe';

export type Certainty =
  /** Directly supported by specimens, measurements or well-established literature. */
  | 'established'
  /** Published estimate; values differ between studies and methods. */
  | 'estimate'
  /** Scientific or artistic reconstruction (soft tissue, colour, pose, schematic layout). */
  | 'reconstruction';

export type Fact = {
  label: string;
  value: string;
  certainty: Certainty;
  refIds: string[];
};

export type Taxonomy = {
  kingdom?: string;
  phylum?: string;
  class?: string;
  order?: string;
  family?: string;
  genus?: string;
  species?: string;
  /** Extra clade ranks shown in order, e.g. ['Dinosauria', 'Theropoda']. */
  clades?: string[];
};

export type Reference = {
  id: string;
  citation: string;
  url?: string;
};

export type LicenceId = 'CC0-1.0' | 'CC-BY-4.0' | 'MIT' | 'original';

export type AssetRecord = {
  id: string;
  name: string;
  species: string;
  creators: string[];
  sourceUrl: string;
  licences: LicenceId[];
  attribution: string;
  commercialUse: boolean;
  modification: boolean;
  redistribution: boolean;
  /** Path under public/ (or 'src/…' for procedural generators). */
  localPath: string;
  modifications: string;
  accuracyNotes: string;
};

export type AnatomicalSystemDef = {
  id: string;
  name: string;
  /** Interface swatch. Display colour for tinted structures. */
  color: string;
  description: string;
};

export type StructureDef = {
  id: string;
  name: string;
  scientificName?: string;
  parentId?: string;
  systemId: string;
  /** Object/mesh names in the model that belong to this structure. */
  meshNames: string[];
  description?: string;
  function?: string;
  /** Overrides the model material colour in 'original' mode (procedural models). */
  color?: string;
  defaultVisible?: boolean;
  refIds?: string[];
};

/** How model units relate to real-world size. */
export type Calibration =
  | { kind: 'calibrated'; unit: LengthUnit; unitsPerModelUnit: number; note: string }
  | { kind: 'uncalibrated'; note: string };

export type LengthUnit = 'nm' | 'µm' | 'mm' | 'cm' | 'm';

export type ViewId = 'front' | 'back' | 'left' | 'right' | 'top' | 'bottom' | 'iso';

export type AnimationClipDef = { clip: string; label: string; note: string };

export type ModelSpec = {
  format: ModelFormat;
  /** Path relative to the site root for glb, generator id for procedural. */
  path: string;
  assetIds: string[];
  /** Euler rotation in degrees applied before normalisation (orientation correction). */
  rotation?: [number, number, number];
  /** Approximate download size, shown before loading. */
  bytes?: number;
};

/** Human-only: which BodyParts3D systems and concept to show for a sub-specimen. */
export type HumanPreset = {
  systems: string[];
  /** Exact BodyParts3D concept names (case-insensitive) whose parts are isolated. */
  isolateConcepts?: string[];
};

export type Specimen = {
  id: string;
  atlasId: AtlasId;
  commonName: string;
  scientificName?: string;
  subcategory?: string;
  taxonomy: Taxonomy;
  description: string;
  status: AvailabilityStatus;
  statusNote?: string;
  model?: ModelSpec;
  humanPreset?: HumanPreset;
  systems: AnatomicalSystemDef[];
  structures: StructureDef[];
  defaultView?: ViewId;
  environment?: EnvironmentId;
  modes: VisualizationMode[];
  animations?: AnimationClipDef[];
  facts: Fact[];
  calibration: Calibration;
  refIds: string[];
  limitations: string[];
  /** Search aliases such as 'T-Rex' or 'bee'. */
  aliases?: string[];
};

/** Interaction features the UI may show for a specimen, derived from its data. */
export type FeatureSet = {
  systems: boolean;
  structureSelection: boolean;
  isolate: boolean;
  explode: boolean;
  clipping: boolean;
  measurement: boolean;
  calibratedMeasurement: boolean;
  animation: boolean;
  modes: VisualizationMode[];
};
