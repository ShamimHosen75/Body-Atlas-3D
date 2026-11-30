# Implementation plan — Universal Atlas upgrade

Status: Phases 1–5 and the core of 6–7 are implemented in this branch. Later phases are listed
with what is still open. See `docs/QA_REPORT.md` for what was actually verified.

## Phase 1 — Audit of the existing app (done)

| Area | What exists |
| --- | --- |
| Framework | Vite 6 + React 18 + TypeScript 5.6, static build, Vercel (`vercel.json`). No router, no state library. |
| Rendering | Raw three.js 0.170 (no React Three Fiber). One class, `src/engine/AtlasEngine.ts`, owns renderer, camera, OrbitControls, frame loop. |
| Human data | `public/models/atlas.json` (2,234 parts, 3,432 concepts, 2.29 M triangles) + 15 gzip chunks (~33 MB). BodyParts3D 4.0, CC BY 4.0, packaged by ashemag/human-atlas (MIT). |
| Geometry path | Chunks streamed with `fetch` + `DecompressionStream`, merged into ~15 draw calls. Every vertex carries a part id; per-part offset/visibility/selection/colour live in float textures read by a custom shader. |
| Picking | GPU id pass into a 1×1 render target (exact for tiny parts). |
| Systems | 15 display systems in `src/data/systems.ts` (assigned by the human-atlas packager). Counts come from real part data. |
| Search | Client-side scored substring search over part and concept names + FMA ids (`src/data/atlas.ts`). |
| Explode | Staggered wave from the chest into a packed "inventory wall" (`src/engine/layout.ts`). |
| Descriptions | Regex-matched plain-language notes for well-known organs, otherwise the system summary — clearly labelled in the UI. |
| UI | Hand-written CSS glass panels: brand block, systems panel with presets, view rail (¾/F/S/B, rotate, reset), explode dock, details drawer, ⌘K search palette, about dialog, loader. |
| Tests | None. No linter configured. `npm run build` = `tsc --noEmit && vite build`. |
| Limitations | Human-only and hard-wired (camera constants assume a 1.9 m body). No GLB loader. No clipping, measurement, comparison or learning features. ~33 MB first load. |

Screenshot features that **do** exist: systems, visibility, search, orbit/zoom, views, inspection,
explode, reset, credits. The "2,200+ pieces" claim is accurate (2,234).

## Key decisions

1. **Keep raw three.js; do not add React Three Fiber.** The human engine's texture-driven
   per-part shader is the reason 2,234 pieces animate at ~15 draw calls. Porting it to R3F would
   be a rewrite with no user-visible gain. The new universal engine is also plain three.js so both
   engines share idioms.
2. **Two engines behind one specimen registry.**
   - `bodyparts3d` format → existing `AtlasEngine`, untouched in behaviour.
   - `glb` and `procedural` formats → new `SpecimenEngine` (`src/core/specimenEngine`), which is
     fully data-driven: systems, structures, views, modes, explode and clipping all come from the
     specimen manifest. Adding a species never touches engine code.
3. **Human sub-specimens are views of the real dataset.** Skeleton, skull, heart, brain, lungs, eye,
   digestive, nervous and organ specimens are presets (system set + concept isolation) on the same
   BodyParts3D load, so switching between them is instant and uses only real geometry.
4. **Honest availability.** Every specimen has `status`: `available`, `model-pending`
   (scientific info written, no licensed model yet) or `coming-soon`. No stand-in geometry is ever
   shown under a species name.
5. **Static, local data.** Registries are TypeScript modules validated at test time and in dev.
   No backend. A future API can implement the same `Specimen` type.
6. **Assets limited to what could be licence-verified from this environment.** Network access was
   limited to GitHub and npm, so Smithsonian 3D, MorphoSource, Sketchfab, NIH 3D and Wikimedia were
   unreachable. Licence-verified models came from the Khronos glTF Sample Assets repository (each
   folder ships a machine-generated LICENSE.md). See `docs/ASSET_LICENSES.md`.
7. **Meshopt over Draco, WebP over KTX2 (for now).** Meshopt's decoder ships inside three.js as a
   JS module, so it needs no extra hosted wasm. KTX2 needs a hosted Basis transcoder; noted as a
   follow-up.

## Phases

| # | Phase | State |
| --- | --- | --- |
| 1 | Audit | Done (above). |
| 2 | Universal architecture: types, atlas/specimen/asset/reference registries, validation, loader with progress, abort and LRU cache | Done. |
| 3 | Atlas Explorer drawer (9 categories, counts, search, availability), global search, dynamic info panels | Done. |
| 4 | Dinosaur Atlas | Fact sheets with references and certainty labels for 12 species. **No model integrated**: no licence-verifiable fossil scan was reachable. Marked `model-pending`. |
| 5 | Animal Atlas | Red fox (CC0 model, CC BY rig) integrated: external form + 3 artist gait clips. Other 14 species `coming-soon`. |
| 6 | Other atlases | Marine: barramundi (CC0). Insect: mosquito in amber (CC BY 4.0 scan). Micro: B-DNA, animal cell, plant cell (original procedural, schematic). Avian, Reptile & Amphibian, Botanical: `coming-soon`. Human: 10 presets on the BodyParts3D dataset (full body, skeleton, skull, brain, heart, lungs, eye, digestive, nervous, internal organs); female body `coming-soon`. |
| 7 | Universal tools | Done for the specimen engine: 7 camera views, auto-rotate, fullscreen, picking, hide/isolate/restore, per-system opacity, wireframe, x-ray, bounding box, explode (only with ≥2 structures), clipping planes with atlas-specific names, 2-point measurement with calibration labels, animation clips. Comparison mode: **not started**. |
| 8 | Learning mode | **Not started.** |
| 9 | Performance & mobile | Lazy models, LRU byte-budget cache, adaptive DPR, reduced-motion, mobile bottom sheet. PWA manifest added; no service worker (by design — models are not auto-cached). |
| 10 | Tests & docs | Vitest unit tests for registry, features, search, explosion, calibration, state reset; Playwright smoke test. Docs in `docs/`. |

## Next steps (recommended order)

1. Allow `3d-api.si.edu` / `3d.si.edu` in the cloud environment and integrate CC0 Smithsonian
   fossil scans (T. rex USNM PAL 555000, Triceratops "Hatcher") — engine and fact sheets are ready.
2. Species comparison (split view of two `SpecimenEngine` instances; true-scale mode only when
   both specimens carry calibrated dimensions).
3. Learning mode backed by validated JSON question files.
4. KTX2 textures once a transcoder is hosted with the site.
