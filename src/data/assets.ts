import type { AssetRecord } from '../core/types';

/**
 * Asset manifest: every model or dataset shipped with the site. A specimen can only be
 * `available` if each of its `model.assetIds` is listed here (enforced by the validator).
 * The human-readable version is docs/ASSET_LICENSES.md; the licence files copied from each source
 * are in docs/asset-licenses/.
 */
export const ASSETS: AssetRecord[] = [
  {
    id: 'bodyparts3d-male',
    name: 'BodyParts3D 4.0 adult male (browser package)',
    species: 'Homo sapiens',
    creators: ['The Database Center for Life Science (BodyParts3D)', 'ashemag (Human Atlas packaging, MIT)'],
    sourceUrl: 'https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html',
    licences: ['CC-BY-4.0', 'MIT'],
    attribution:
      'BodyParts3D, © The Database Center for Life Science, licensed under CC BY 4.0. Browser package by Human Atlas (MIT).',
    commercialUse: true,
    modification: true,
    redistribution: true,
    localPath: 'public/models/atlas.json, public/models/body-*.bin.gz',
    modifications: 'Packaged by Human Atlas (simplified, quantised, chunked). Chunk URLs made relative in this project.',
    accuracyNotes: 'Single adult male reference anatomy. Not every structure or variation is modelled.',
  },
  {
    id: 'khronos-fox',
    name: 'Fox (glTF Sample Assets)',
    species: 'Vulpes vulpes (artist depiction)',
    creators: ['PixelMannen (model, CC0)', 'tomkranis (rigging and animation, CC BY 4.0)', '@AsoboStudio and @scurest (glTF conversion, CC BY 4.0)'],
    sourceUrl: 'https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/Fox',
    licences: ['CC0-1.0', 'CC-BY-4.0'],
    attribution:
      'Fox model by PixelMannen (CC0). Rigging and animation by tomkranis (CC BY 4.0). glTF conversion by @AsoboStudio and @scurest (CC BY 4.0).',
    commercialUse: true,
    modification: true,
    redistribution: true,
    localPath: 'public/models/animals/fox.glb',
    modifications: 'Optimised with glTF-Transform 4.1.1: meshopt compression, WebP textures (max 1024 px).',
    accuracyNotes:
      'Low-poly stylised game model of the external form only. No skeleton, muscles or organs. Gait clips are artist-made, not motion-captured.',
  },
  {
    id: 'khronos-barramundi',
    name: 'Barramundi Fish (glTF Sample Assets)',
    species: 'Lates calcarifer',
    creators: ['Microsoft'],
    sourceUrl: 'https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/BarramundiFish',
    licences: ['CC0-1.0'],
    attribution: 'Barramundi Fish by Microsoft, CC0 1.0 (no attribution required; credited for provenance).',
    commercialUse: true,
    modification: true,
    redistribution: true,
    localPath: 'public/models/marine/barramundi.glb',
    modifications: 'Optimised with glTF-Transform 4.1.1: meshopt compression, WebP textures (max 1024 px, from 2048 px).',
    accuracyNotes: 'Textured external surface only (one mesh). No skeleton, fins as separate parts, gills or organs.',
  },
  {
    id: 'khronos-mosquito-amber',
    name: 'Real-time Refraction Demo: Mosquito in Amber',
    species: 'Culicidae (species not identified by the source)',
    creators: ['Loïc Norgeot (model)', 'Geoffrey Marchal (mosquito scan)', 'Sketchfab'],
    sourceUrl: 'https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/MosquitoInAmber',
    licences: ['CC-BY-4.0'],
    attribution:
      '"Real-time Refraction Demo: Mosquito in Amber" — model by Loïc Norgeot, mosquito scan by Geoffrey Marchal, for Sketchfab. CC BY 4.0. https://sketchfab.com/3d-models/real-time-refraction-demo-mosquito-in-amber-37233d6ed84844fea1ebe88069ea58d1',
    commercialUse: true,
    modification: true,
    redistribution: true,
    localPath: 'public/models/insects/mosquito-in-amber.glb',
    modifications: 'Optimised with glTF-Transform 4.1.1: meshopt compression, WebP textures (max 1024 px, from 4096 px). Mesh names kept.',
    accuracyNotes:
      'The mosquito is a 3D scan of a real insect; the amber block is an artistic setting, not a fossil. Internal anatomy is not modelled.',
  },
  {
    id: 'procedural-bdna',
    name: 'B-DNA double helix (procedural)',
    species: 'Deoxyribonucleic acid (molecule)',
    creators: ['Body Atlas 3D (original code)'],
    sourceUrl: 'src/core/procedural/dna.ts',
    licences: ['original'],
    attribution: 'Original procedural model, part of this project.',
    commercialUse: true,
    modification: true,
    redistribution: true,
    localPath: 'src/core/procedural/dna.ts',
    modifications: 'Generated at runtime.',
    accuracyNotes:
      'Uses textbook B-form parameters (≈2 nm diameter, 0.34 nm rise, 10.5 bp per turn, minor/major groove offset). Atoms are not modelled; base pairs are simplified rods.',
  },
  {
    id: 'procedural-cells',
    name: 'Schematic eukaryotic cells (procedural)',
    species: 'Generalised animal and plant cells',
    creators: ['Body Atlas 3D (original code)'],
    sourceUrl: 'src/core/procedural/cells.ts',
    licences: ['original'],
    attribution: 'Original procedural model, part of this project.',
    commercialUse: true,
    modification: true,
    redistribution: true,
    localPath: 'src/core/procedural/cells.ts',
    modifications: 'Generated at runtime.',
    accuracyNotes:
      'Teaching schematic in the style of textbook cell diagrams. Organelle shapes, counts and positions are representative, not measured from a real cell, and not to scale.',
  },
];

export const ASSET_BY_ID: Record<string, AssetRecord> = Object.fromEntries(ASSETS.map((a) => [a.id, a]));
