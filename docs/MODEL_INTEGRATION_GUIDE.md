# Developer guide: adding atlases, species, systems, models and metadata

Everything a user sees comes from typed registries. You should not need to touch engine or UI
code to add content. After any change, run:

```sh
npm test        # registry validation, mesh-name checks, search, state
npm run build
```

`validateRegistry()` (`src/core/validation.ts`) fails the tests for duplicate ids, unknown
atlas/asset/reference ids, structures pointing at unknown systems or parents, meshes claimed by
two structures, systems with no structures, `available` specimens without a licensed asset, and
non-available specimens that carry a model. In `npm run dev` the same issues are logged to the
console.

## Ground rules

1. **No asset without a verified licence.** Read the licence at the source, copy it to
   `docs/asset-licenses/`, add an `AssetRecord`, and update `docs/ASSET_LICENSES.md` and
   `public/ATTRIBUTION.md`. Never invent download URLs. No commercial anatomy datasets.
2. **No fact without a source.** Add the source to `src/data/references.ts` and label each fact's
   certainty: `established`, `estimate` (published values differ) or `reconstruction`
   (scientific or artistic inference, such as dinosaur soft tissue or colour).
3. **Never show a model under the wrong name.** If you don't have the right species, leave it
   `model-pending` or `coming-soon`.
4. **Never hard-code counts.** Counts come from the registries and the model data.

## Add a species without a model

Append a `placeholder()` entry to the atlas file in `src/data/species/`:

```ts
placeholder({
  id: 'snow-leopard',
  atlasId: 'animal',
  commonName: 'Snow Leopard',
  scientificName: 'Panthera uncia',
  taxonomy: { kingdom: 'Animalia', phylum: 'Chordata', class: 'Mammalia', family: 'Felidae' },
  status: 'model-pending',           // or omit for 'coming-soon'
  facts: [fact('Range', 'Mountains of Central and South Asia', 'established', ['some-ref'])],
  refIds: ['some-ref'],
  aliases: ['ounce'],
}),
```

It appears in the explorer, search and counts immediately, with an honest fact sheet.

## Add a 3D model (GLB)

1. **Verify the licence** (CC0, CC BY, or another licence that allows redistribution and
   modification). Note the creators and any required attribution text.
2. **Optimise** with glTF-Transform (the existing assets used 4.1.1):

   ```sh
   npx @gltf-transform/cli@4.1.1 optimize in.glb out.glb \
     --compress meshopt --texture-compress webp --texture-size 1024
   ```

   Keep mesh names unless you have a reason to merge. Meshopt is decoded by the decoder bundled
   with three.js. Don't use Draco or KTX2 unless you also host their decoders.
3. **Inspect mesh names** so you can map them to structures:

   ```sh
   npx @gltf-transform/cli@4.1.1 inspect out.glb
   ```

4. **Place the file** at `public/models/<atlas>/<name>.glb`.
5. **Register the asset** in `src/data/assets.ts` with source URL, licences, attribution,
   permissions, local path, your modifications and accuracy notes.
6. **Write the specimen** with `status: 'available'` and a `model`:

   ```ts
   model: { format: 'glb', path: 'models/animals/fox.glb', assetIds: ['khronos-fox'], bytes: 73_460 },
   ```

   `bytes` must equal the file size (a test checks it). Use `rotation: [x, y, z]` in degrees if
   the model isn't Y-up and facing +Z.
7. **Map structures to meshes.** Each `StructureDef.meshNames` lists node or mesh names from the
   file. A test parses every GLB in `public/` and fails if a name is missing. A model that is one
   mesh gets one structure, and the UI then hides explode and isolate automatically.
8. **Calibration.** Use `uncalibrated(note)` unless the source documents real-world scale. With
   a documented scale, use `{ kind: 'calibrated', unit, unitsPerModelUnit, note }`.
9. **Thumbnail (optional).** Add `public/thumbnails/<id>.webp` (320×240) and its id to `THUMBS`
   in `src/ui/explorer.tsx`.

## Add a system or structure

Systems and structures are plain data on the specimen:

```ts
systems: [{ id: 'skeletal', name: 'Skeleton', color: '#e7e5e4', description: '…' }],
structures: [
  { id: 'skull', name: 'Skull', systemId: 'skeletal', meshNames: ['Skull_0'] },
  { id: 'mandible', name: 'Mandible', systemId: 'skeletal', parentId: 'skull', meshNames: ['Jaw_0'] },
],
```

- `parentId` makes the explode hierarchical: the child moves with its parent, then away from it.
- `defaultVisible: false` hides a structure at start (for example, the amber block around the
  mosquito).
- `color` overrides the material colour in `original` mode (useful for procedural models).
- `description`, `function` and `refIds` fill the inspector panel.

## Add a procedural model

Write a builder in `src/core/procedural/` that returns a `THREE.Group` whose meshes are named
after structure ids, register it in `PROCEDURAL_BUILDERS`, and use
`model: { format: 'procedural', path: '<builder-id>', assetIds: ['<asset-id>'] }`. Add an
`AssetRecord` with licence `original` that states what is schematic and what is to scale.

## Add an atlas

1. Add the id to `AtlasId` (and an icon to `IconName` if needed) in `src/core/types.ts`.
2. Add an entry to `ATLASES` in `src/data/atlases.ts`: name, description, accent colour,
   environment preset, plane terms (what the three clip planes are called in that discipline) and
   optional subcategories.
3. Add an icon in `src/ui/icons.tsx` and map it in `src/ui/atlasIcon.tsx`.
4. Create `src/data/species/<atlas>.ts` and spread it into `SPECIMENS` in `src/core/registry.ts`.
5. If the subject stands upright, add the id to `bodyAxisFor()` in `src/core/clipping.ts`.

## Add metadata (facts, references, aliases)

- `facts`: `fact(label, value, certainty, refIds)`. Keep values short; the panel shows them as a
  list with certainty badges and numbered sources.
- `limitations`: plain sentences on what the model can't show. Always fill this for available
  specimens.
- `aliases`: extra search terms such as `'T-Rex'` or `'bee'`.
- `references.ts`: `{ id, citation, url? }`. Prefer DOIs and open sources.

## Human presets

Human specimens use `datasetSpecimen()` in `src/data/species/human.ts` with a `humanPreset`:
the BodyParts3D systems to show and, optionally, exact concept names to isolate (for example
`['heart']`). Check names against `public/models/atlas.json`. Do not rename BodyParts3D ids or
FMA references.
