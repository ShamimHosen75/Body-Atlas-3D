# CLAUDE.md

Guidance for AI coding agents working in this repository.

## Project

BodyAtlas 3D: a static Vite + React 18 + TypeScript + raw three.js app that explores anatomy across
nine atlases. No backend. `main` auto-deploys to production on Vercel, so work on a branch and
open a pull request.

## Commands

```sh
npm run dev        # dev server on :5173 (logs registry issues in the console)
npm test           # Vitest unit tests (src/**/*.test.ts)
npm run build      # tsc --noEmit + vite build
npm run preview    # serve dist/ on :4173
npm run test:e2e   # Playwright smoke tests (needs a build; reuses a running preview)
```

## Where things live

- `src/core/`: framework-free logic (types, registry, validation, search, viewer reducer, explode,
  clipping, measurement, model loader, procedural generators, `SpecimenEngine`).
- `src/data/`: atlases, `species/*.ts`, asset manifest, references, and the human dataset loader.
- `src/engine/`: the original human `AtlasEngine` (BodyParts3D). Change only with care.
- `src/ui/`: React. `App.tsx` is the shell; `HumanViewer` and `SpecimenViewer` are lazy chunks.
- Docs: `docs/` (start with `PROJECT_ARCHITECTURE.md` and `MODEL_INTEGRATION_GUIDE.md`).

## Non-negotiable rules

1. **Licences.** Ship no model, texture or dataset unless its licence was read at the source and
   allows redistribution. Record it in `src/data/assets.ts`, `docs/ASSET_LICENSES.md`,
   `public/ATTRIBUTION.md`, and copy the licence file to `docs/asset-licenses/`. Never invent
   download URLs.
2. **Honesty.** Never show a model under the wrong species name. A species without a verified
   model is `model-pending` or `coming-soon` and renders a fact sheet only.
3. **Sources.** Every fact cites `src/data/references.ts` and carries a certainty
   (`established`, `estimate`, `reconstruction`). Dinosaur soft tissue and colour are always
   `reconstruction`.
4. **No hard-coded counts.** Use `atlasCounts()`, `structureCounts()` and dataset values.
5. **Feature gating.** UI tools come from `specimenFeatures()`. Don't show a tool a model can't
   support (for example explode on a single mesh).
6. **Preserve the human atlas.** Keep BodyParts3D identifiers, FMA references and attribution.
7. **No destructive git operations and no production deploys** without the owner's explicit
   approval.

## Before you finish

- `npm test` and `npm run build` pass.
- New GLBs: `bytes` matches the file size and every `meshNames` entry exists (the tests check both).
- Update `docs/QA_REPORT.md` with what you verified and how.
