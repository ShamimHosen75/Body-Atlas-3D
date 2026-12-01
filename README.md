# BodyAtlas 3D

**Universal Anatomy & Biology Explorer.** An interactive 3D explorer for human anatomy and the
wider living world, organised into nine atlases: Human, Dinosaur, Animal, Marine, Insect, Avian,
Reptile & Amphibian, Botanical and Micro.

Every 3D model shipped here is licence-verified, and every fact carries a source. Species
without a verified model are listed honestly as **Model pending** or **Coming soon** with a fact
sheet instead of a stand-in model.

![BodyAtlas 3D](docs/preview.jpg)

## What is in it today

| Atlas | Interactive 3D | Listed without a model |
| --- | --- | --- |
| Human | Adult male body, 2,234 selectable pieces (BodyParts3D), plus 9 presets: skeleton, skull, brain, heart, lungs, eye, digestive, nervous, internal organs | Adult female |
| Dinosaur | None yet: no licence-verifiable fossil scan was reachable from the build environment | 12 species with sourced fact sheets (`model-pending`) |
| Animal | Red fox (external form, 3 gait clips) | 15 species |
| Marine | Barramundi (external form) | 10 species |
| Insect | Mosquito (3D scan) in an artist-made amber block | 7 species |
| Avian, Reptile & Amphibian, Botanical | None yet | 7, 8 and 7 species |
| Micro | Animal cell, plant cell (schematic), B-DNA double helix (to scale, nm) | 7 entries |

Counts in the app are computed from the registries, never hard-coded.

## Features

- **Atlas explorer** (`A`): nine categories with live counts, search, specimen cards with
  availability badges and previews of unavailable species.
- **Universal search** (`/` or `Ctrl/⌘ K`): atlases, specimens, systems and structures across all
  atlases, including the 3,400+ named human structures. Picking a result opens the specimen and
  focuses the structure.
- **Human engine** (unchanged behaviour): 15 systems, explode-to-inventory, isolate, GPU picking,
  detail panel with FMA references.
- **Universal specimen engine** for GLB and procedural models: 7 camera views, auto-rotate,
  fullscreen, picking, hide/isolate/restore, per-system opacity, x-ray and wireframe modes,
  bounding box, explode (only for models with several structures), clipping planes named for the
  atlas (coronal for humans, dorsal for animals, cross-section for plants), two-point measurement
  labelled *calibrated* or *uncalibrated*, and animation clips when the model has them.
- **Science panel**: taxonomy, facts with certainty labels (*Established*, *Estimate*,
  *Reconstruction*), numbered sources, known limitations and model credits.
- **A visual lesson for every module** ("Visual lesson" in the top bar, the "Lesson" button on any
  Atlas Explorer card, or `#specimen=<id>&lesson=module`). Modules with a 3D model get a guided tour
  over the live model: chapter tabs, labels pinned to structures as you orbit, a docked inspector, and
  a play/scrub transport that takes the model apart (explode) or cuts through it (section plane).
  Modules without a model get a fact lesson built from their cited facts (classification ladder,
  geological timeline, size against a person, fact cards); it never draws a stand-in animal.
- **Visual lesson: Calf raise, cut open** ("Calf raise lesson" in a human module's lesson, or `#lesson=calf-raise`):
  an animated sagittal section of the lower leg in six chapters (overview, calf muscles, Achilles,
  ankle, the lever, tissue map). Scrub or play the heel lift; labels ride on the moving anatomy;
  the inspector reads live values off the drawing (ankle angle, Achilles lever, unit shortening,
  tendon force for a chosen body mass); the lever chapter draws both arms; the tissue map has a
  draggable divider and live shares of bone, tendon and cartilage, muscle, fat and skin.
  The drawing is an original schematic, labelled as such, with sources and certainty labels.
- **Shareable links**: `#specimen=<id>` opens any specimen directly.

![Visual lesson](docs/lesson.jpg)

### Keyboard shortcuts

| Key | Action |
| --- | --- |
| `/`, `Ctrl/⌘ K` | Search |
| `A` | Atlas explorer |
| `1`–`7` | Camera views (specimen engine); `1`–`4` in the human engine |
| `E` | Explode / reassemble |
| `R` | Auto-rotate |
| `I` | Isolate the selection |
| `H` | Hide the selection (specimen engine) |
| `Esc` | Close, leave isolation, clear selection |
| `Space`, `←` `→`, `0`–`5` | In a lesson: play or pause, previous or next chapter, jump to chapter |

## Run locally

Requires Node.js 20 or newer.

```sh
npm ci
npm run dev        # http://localhost:5173
npm test           # unit tests (Vitest)
npm run build      # type-checks and writes the static site to dist/
npm run preview    # serves dist/ on http://localhost:4173
npm run test:e2e   # Playwright smoke tests against the preview build
```

The build is fully static. See [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md).

## Documentation

| Document | Contents |
| --- | --- |
| [PROJECT_ARCHITECTURE](docs/PROJECT_ARCHITECTURE.md) | Layers, data flow, source layout |
| [ATLAS_ENGINE](docs/ATLAS_ENGINE.md) | How both 3D engines work and what each feature depends on |
| [MODEL_INTEGRATION_GUIDE](docs/MODEL_INTEGRATION_GUIDE.md) | Developer guide: add an atlas, species, system, model or metadata |
| [ASSET_LICENSES](docs/ASSET_LICENSES.md) | Every shipped asset, its licence and modifications |
| [SCIENTIFIC_REFERENCES](docs/SCIENTIFIC_REFERENCES.md) | Sources behind the facts and how certainty is labelled |
| [IMPLEMENTATION_PLAN](docs/IMPLEMENTATION_PLAN.md) | Audit, decisions, phase status, next steps |
| [QA_REPORT](docs/QA_REPORT.md) | What was tested, how, and known issues |
| [DEPLOYMENT_GUIDE](docs/DEPLOYMENT_GUIDE.md) | Build, hosting, caching, environment notes |

## Credits

Human anatomy: **BodyParts3D 4.0**, © The Database Center for Life Science, **CC BY 4.0**,
packaged for the browser by the MIT-licensed [Human Atlas](https://github.com/ashemag/human-atlas)
project. Animal, fish and insect models come from the
[Khronos glTF Sample Assets](https://github.com/KhronosGroup/glTF-Sample-Assets) (CC0 and CC BY 4.0).
Full credits: [public/ATTRIBUTION.md](public/ATTRIBUTION.md) and
[docs/ASSET_LICENSES.md](docs/ASSET_LICENSES.md).

## Disclaimer

BodyAtlas 3D is an educational explorer. It is not a medical, veterinary, diagnostic or surgical
tool. Models are simplified; schematic and reconstructed content is labelled as such.
