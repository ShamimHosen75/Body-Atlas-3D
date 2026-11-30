# Asset licences

Every model or dataset shipped with BodyAtlas 3D is listed here and in the machine-readable
manifest `src/data/assets.ts`. A specimen can only be `available` when all of its assets appear in
that manifest (enforced by tests). The licence files copied from each source are in
[`docs/asset-licenses/`](asset-licenses/).

| Asset | Used by | Licence | Commercial use | Modify | Redistribute |
| --- | --- | --- | --- | --- | --- |
| BodyParts3D 4.0 adult male (Human Atlas browser package) | All human specimens | CC BY 4.0 (data) + MIT (packaging) | Yes | Yes | Yes, with attribution |
| Fox | Red Fox | CC0 1.0 (model) + CC BY 4.0 (rig, animation, conversion) | Yes | Yes | Yes, with attribution |
| Barramundi Fish | Barramundi | CC0 1.0 | Yes | Yes | Yes |
| Real-time Refraction Demo: Mosquito in Amber | Mosquito | CC BY 4.0 | Yes | Yes | Yes, with attribution |
| B-DNA double helix (procedural) | DNA Double Helix | Original code (this repository) | Yes | Yes | Yes |
| Schematic eukaryotic cells (procedural) | Animal Cell, Plant Cell | Original code (this repository) | Yes | Yes | Yes |

## Details

### BodyParts3D 4.0 (human)

- **Source**: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html
- **Licence**: CC BY 4.0, https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html
- **Attribution**: BodyParts3D, © The Database Center for Life Science, licensed under CC BY 4.0.
- **Packaging**: [Human Atlas](https://github.com/ashemag/human-atlas) (MIT, © 2026 ashemag):
  converted to metres / Y-up, simplified with meshoptimizer, normals quantised, chunked, display
  systems assigned.
- **Changes here**: chunk URLs in `atlas.json` made relative. Identifiers and FMA references are
  unchanged.
- **Files**: `public/models/atlas.json`, `public/models/body-*.bin.gz` (about 33 MB).
- **Accuracy**: one adult male reference anatomy. Not every structure or variation is modelled;
  the spinal cord and peripheral nerves of the trunk and limbs are absent.

### Fox

- **Source**: https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/Fox
- **Credits**: model by PixelMannen (CC0); rigging and animation by tomkranis (CC BY 4.0); glTF
  conversion by @AsoboStudio and @scurest (CC BY 4.0).
- **Changes**: glTF-Transform 4.1.1 optimise: meshopt compression, WebP textures at 1024 px.
- **File**: `public/models/animals/fox.glb` (73 KB).
- **Accuracy**: stylised low-poly external form only. Gait clips are artist-made.

### Barramundi Fish

- **Source**: https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/BarramundiFish
- **Credits**: Microsoft, CC0 1.0 (credited for provenance).
- **Changes**: meshopt compression, WebP textures reduced from 2048 px to 1024 px.
- **File**: `public/models/marine/barramundi.glb` (310 KB).
- **Accuracy**: textured external surface only, one mesh.

### Mosquito in Amber

- **Source**: https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/MosquitoInAmber
  (original: https://sketchfab.com/3d-models/real-time-refraction-demo-mosquito-in-amber-37233d6ed84844fea1ebe88069ea58d1)
- **Credits**: model by Loïc Norgeot, mosquito scan by Geoffrey Marchal, for Sketchfab. CC BY 4.0.
- **Changes**: meshopt compression, WebP textures reduced from 4096 px to 1024 px. Mesh names kept.
- **File**: `public/models/insects/mosquito-in-amber.glb` (873 KB).
- **Accuracy**: the mosquito is a scan of a real insect (species not identified). The amber block
  and flakes are an artistic setting, hidden by default and labelled as not a fossil.

### Procedural models

- **DNA** (`src/core/procedural/dna.ts`): textbook B-form parameters (about 2 nm diameter,
  0.34 nm rise per base pair, 10.5 bp per turn, offset strands forming major and minor grooves).
  Atoms are not modelled. Calibrated in nanometres.
- **Cells** (`src/core/procedural/cells.ts`): teaching schematics in the style of textbook
  diagrams. Organelle shapes, counts and positions are representative and not to scale.

## Thumbnails

`public/thumbnails/*.webp` are renders of the models above made with this app, so each inherits
the licence and attribution of its model.

## Sources considered but not used

Smithsonian 3D (CC0 fossil scans), MorphoSource, Sketchfab, NIH 3D and Wikimedia Commons were not
reachable from the build environment, so no licence could be verified and nothing from them is
included. The Khronos `ScatteringSkull` (CC0) was evaluated and dropped in favour of the skull
from BodyParts3D, which keeps every human view on one dataset.
