# Atlas engines

Two three.js engines render specimens. `App` picks one from `specimen.model.format`:

| Format | Engine | Used by |
| --- | --- | --- |
| `bodyparts3d` | `src/engine/AtlasEngine.ts` (original, behaviour preserved) | All human presets |
| `glb` | `src/core/specimenEngine/SpecimenEngine.ts` | Fox, barramundi, mosquito |
| `procedural` | `SpecimenEngine` with a generator from `src/core/procedural/` | Cells, DNA |
| none | no engine, `UnavailableView` fact sheet | `model-pending` and `coming-soon` specimens |

Both engines expose the same shape: construct with a container, `load`, push state, `setView`,
`resetCamera`, `dispose`. React owns state and pushes it in; engines never call React.

## Human engine (AtlasEngine)

Unchanged from the original app apart from two additions: `frameVisible()` and a refactored
`fitParts()` used by both selection focus and preset framing.

- **Geometry**: 15 gzip chunks streamed and inflated with `DecompressionStream`, merged into one
  mesh per chunk. Each vertex stores its part index.
- **Per-part state** (offset, visibility, selection, colour) lives in float textures read by a
  custom shader, so thousands of parts animate without thousands of draw calls.
- **Picking**: an id pass renders part indices into a 1×1 target under the cursor.
- **Explode**: a staggered wave into a packed inventory wall (`src/engine/layout.ts`).
- **Presets**: `HumanViewer` sets systems and, for organ presets, isolates exact BodyParts3D
  concept names (`humanPreset.isolateConcepts`). Presets that only show a small region are
  framed with `frameVisible()`; ones that span most of the body keep the standard full view.
  The atlas is loaded once per session, so switching between presets is instant.

## Universal specimen engine (SpecimenEngine)

### Loading

1. `fetchModel(path, signal, onProgress)` streams the file with progress. A `text/html`
   response (an SPA fallback for a missing file) raises `ModelUnavailableError` instead of a
   parser error.
2. Raw bytes are kept in a 48 MB `ByteLruCache`, so returning to a recent specimen skips the
   download. GPU resources are always released on switch.
3. `GLTFLoader` with the meshopt decoder parses the file. Every load has a token; a stale load
   that finishes after a newer request is disposed and ignored. The previous model stays on
   screen until the new one is ready.
4. `prepare()` applies `model.rotation`, scales the model to a unit bounding sphere, rests it on
   the floor ring, and maps meshes to structures by name (`PropertyBinding.sanitizeNodeName` on
   both sides, because GLTFLoader strips characters such as `.`). Unmapped meshes become
   `mesh:<name>` structures and are reported in the load info, so nothing is silently hidden.

### State → scene

`apply(state)` is idempotent and is called with the whole `ViewerState`:

| State | Effect |
| --- | --- |
| `systemsOn`, `hidden`, `isolate`, `selected` | Visibility via `visibleStructureIds()`; non-selected structures dim while something is selected |
| `opacity[systemId]` | Per-system transparency |
| `mode` | `original`, `xray` (additive translucent) or `wireframe`, with materials cached per mesh |
| `explode` | `explosionOffsets()`: each structure moves away from its parent's centre (or the model centre); children travel with their parent. Only offered with two or more structures |
| `clip` | A world clip plane from `clipPlane()`; the axis is vertical for upright subjects (human, micro, botanical) and horizontal for animals, so "dorsal" and "transverse" mean the right thing |
| `measuring` | Two clicks place points; `measuredDistance()` returns model units, which `formatMeasurement()` converts only when the specimen is calibrated |
| `animation` | Plays a named clip through an `AnimationMixer` |
| `boundingBox` | Box helper around visible structures |

### Camera and environment

- Seven views (front, back, left, right, top, bottom, iso) fly the camera with easing. The
  target is lifted slightly so the tool dock never covers the subject; fit distance accounts for
  aspect ratio and narrow screens.
- Environment presets (`src/core/environments.ts`) set lights, exposure and optional fog, and
  the CSS backdrop via `data-backdrop` on `.app`.
- Adaptive device-pixel-ratio on low-power devices, `prefers-reduced-motion` respected, and
  WebGL context loss is recovered by reloading the current specimen.

### Picking

A raycaster against visible meshes that ignores hits on the clipped side of the plane. A click
selects the structure; empty space clears the selection.

## Feature gating

`specimenFeatures(specimen)` in `src/core/registry.ts` is the single source of truth:

| Feature | Requires |
| --- | --- |
| Systems panel, picking | A renderable model |
| Isolate, explode | Two or more structures |
| Clipping, measurement | A renderable model (`glb`/`procedural`) |
| Calibrated measurement | `calibration.kind === 'calibrated'` |
| Animation | At least one entry in `animations` |
| Modes | `specimen.modes` |

Unavailable specimens get every feature off and no canvas at all.
