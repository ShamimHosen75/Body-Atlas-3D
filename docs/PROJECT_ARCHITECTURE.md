# Project architecture

BodyAtlas 3D is a static single-page app: Vite 6, React 18, TypeScript 5.6 and raw three.js
0.170. There is no backend, no router and no state library. All scientific content lives in typed
TypeScript registries that are validated by unit tests and, in development, at startup.

## Layers

```
┌───────────────────────── UI (React, src/ui) ─────────────────────────┐
│ App shell: top bar, AtlasSwitcher, AtlasExplorer, GlobalSearch, About │
│   ├─ HumanViewer     → AtlasEngine      (format: bodyparts3d)         │
│   ├─ SpecimenViewer  → SpecimenEngine   (format: glb | procedural)    │
│   └─ UnavailableView (no model: fact sheet only)                      │
├──────────────────── Core (framework-free, src/core) ─────────────────┤
│ types · registry · validation · search · viewerState (reducer)        │
│ explosion · clipping · measurement · environments                     │
│ modelLoader (fetch + progress + abort + LRU) · procedural generators  │
├──────────────────────── Data (src/data) ─────────────────────────────┤
│ atlases · species/* · assets · references · human atlas.json loader   │
└──────────────────────── Static files (public/) ───────────────────────┘
  models/atlas.json + body-*.bin.gz (human) · models/<atlas>/*.glb · thumbnails/
```

Rules that keep it modular:

- **Data never imports UI.** Core modules don't import React, so they can be unit-tested in Node.
- **Engines are chosen by `model.format`**, not by atlas or species. A new species with a GLB
  needs no engine code.
- **Features come from data.** `specimenFeatures(specimen)` derives which tools the UI may show
  (explode needs two or more structures, calibrated measurement needs a calibration, animation
  needs clips). The UI hides tools that are off rather than showing broken ones.
- **Availability is explicit.** `status` is `available`, `model-pending` or `coming-soon`, and
  the validator rejects an `available` specimen without a licensed asset or a non-available one
  with a model.

## Data flow

1. `App` reads `#specimen=<id>` (falls back to `human-male`) and looks the specimen up in
   `SPECIMEN_BY_ID`.
2. It picks an engine: `human`, `specimen` or `none`. Each viewer is a lazily loaded chunk, and
   three.js is its own chunk, so a fact-sheet visit never downloads a renderer.
3. **HumanViewer** loads `atlas.json` once per session (`loadAtlasOnce`) and keeps the engine
   alive while the user switches between human presets. Presets set systems and optionally
   isolate concepts, then the camera frames what is visible.
4. **SpecimenViewer** owns a `ViewerState` reducer. Switching specimen dispatches `specimen`,
   which resets the state to `initialViewerState(specimen)`. The engine loads the model
   (aborting any earlier load), maps meshes to structures and applies the newest state.
5. Search results carry `specimenId` plus `structureId` / `systemId` (or a human search entry).
   `App` switches specimen, then the viewer applies the pending focus once the model is ready.

## Source layout

```
src/
  core/
    types.ts            shared types (Atlas, Specimen, Structure, Asset, Reference, …)
    registry.ts         SPECIMENS, lookups, counts, specimenFeatures()
    validation.ts       validateRegistry(): integrity checks for all registries
    search.ts           universal search index and scoring
    viewerState.ts      reducer for the specimen viewer
    explosion.ts        hierarchy-aware radial explode offsets
    clipping.ts         clip plane per atlas body axis
    measurement.ts      unit conversion, calibrated/uncalibrated formatting
    environments.ts     lighting and backdrop presets
    modelLoader/        fetchModel (progress, abort, HTML-fallback detection), ByteLruCache
    procedural/         DNA and cell generators
    lessons/moduleTour.ts builds a guided tour (3D modules) or a fact lesson (no model) from registry data
    lessons/calfRaise.ts sagittal calf-raise model: kinematics, shapes, lever, tissue sampling
    specimenEngine/     SpecimenEngine (three.js)
  data/
    atlases.ts          the nine atlas categories
    species/*.ts        specimens per atlas (+ helpers: placeholder, fact, uncalibrated)
    assets.ts           licence manifest for every shipped model
    references.ts       bibliography
    lessons.ts          visual lessons: chapters, inspector copy, facts with certainty
    atlas.ts, systems.ts human dataset loader, search entries, system definitions
  engine/               the original human AtlasEngine, shaders and inventory layout
  ui/                   React components
  __tests__/            Vitest unit tests
e2e/                    Playwright smoke tests
public/models/          model files; public/thumbnails/ specimen card images
docs/                   this documentation and copied licence files
```

## Why raw three.js (not React Three Fiber)

The human engine animates 2,234 pieces in about 15 draw calls by keeping per-piece state in
float textures read by a custom shader. Moving it to R3F would be a rewrite with no user-visible
gain. The specimen engine follows the same plain-class pattern so both engines share idioms
(`load`, `apply`, `setView`, `dispose`) and React only pushes state into them.
