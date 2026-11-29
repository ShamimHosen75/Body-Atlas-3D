# Body Atlas 3D

An interactive 3D human anatomy explorer with a dark, holographic "anatomy lab" look.
Take an adult male reference body apart into **2,234 individually selectable pieces**,
switch **15 body systems** on and off, and search **3,400+ named structures**.

![Body Atlas 3D](docs/preview.jpg)

| Explode to inventory | Focus on a structure |
| --- | --- |
| ![Exploded inventory](docs/explode.jpg) | ![Heart in focus](docs/focus.jpg) |

## Features

- **Orbit, zoom and inspect.** Hover any piece for its name, click it to open a detail
  panel with a plain-language description, its FMA reference and a link to the source ontology.
- **Systems panel.** Toggle skeleton, muscles, heart, arteries, veins, nerves, organs and more,
  or jump to the *All*, *Skeleton* and *Organs* presets. Pieces pop in and out with a staggered animation.
- **Explode anatomy.** A slider pulls the body apart in a wave that starts at the chest,
  arcs every piece toward you and settles it into a colour-banded inventory wall. At full
  explode the camera switches to panning.
- **Isolate.** Show a selected structure on its own and fly the camera to it. Outside
  isolation, everything that is not selected fades into a dim ghost so the selection glows.
- **Search.** Command-palette search (`/` or `Ctrl/⌘ K`) across mesh and concept names and
  IDs, with keyboard navigation; picking a result flies the camera to it.
- **Camera views.** Three-quarter, front, side and back, auto-rotate and reset.
- **Intro.** A loading ring tracks the 33 MB geometry stream, then the body is scanned in
  from the feet up while the camera glides into place.
- **Responsive.** Collapsible systems panel and bottom-sheet details on phones.

### Keyboard shortcuts

| Key | Action |
| --- | --- |
| `/`, `Ctrl/⌘ K` | Search |
| `1`–`4` | Three-quarter, front, side, back view |
| `E` | Explode / reassemble |
| `R` | Auto-rotate |
| `I` | Isolate the selection |
| `Esc` | Close, leave isolation, clear selection |

## Run locally

Requires Node.js 20 or newer.

```sh
npm ci
npm run dev      # http://localhost:5173
npm run build    # type-checks and writes the static site to dist/
npm run preview  # serves dist/ on http://localhost:4173
```

The build is fully static, so it can be deployed to Vercel (see `vercel.json`), Netlify,
GitHub Pages or any static host. Asset paths are relative, so it also works from a sub-path.

## How it works

- **Stack:** React 18, TypeScript, Vite and three.js, with hand-written CSS (no UI kit).
- **Rendering:** geometry chunks are streamed as gzip and inflated in the browser with
  `DecompressionStream`. Each chunk becomes one merged mesh, so the whole body is ~15 draw
  calls. Every vertex carries its piece index; per-piece offset, visibility, selection and
  colour live in small float textures that a custom shader reads. That lets thousands of
  pieces animate independently without thousands of draw calls.
- **Picking:** a second pass renders piece IDs into a 1×1 render target under the cursor,
  which is exact even for tiny or overlapping pieces.
- **Look:** a custom shader adds wrap lighting, a fresnel rim in the accent colours, a
  pulsing selection glow and a ghosted focus mode. A shader-drawn holographic floor and
  drifting dust particles sit behind the body.

Source layout:

```
src/
  data/      atlas loading, search index, system definitions and descriptions
  engine/    three.js scene (AtlasEngine), shaders, inventory layout packing
  ui/        React app, panels, search palette, dialogs, icons
  styles.css design tokens, glass panels and all UI animation
```

## Credits

Anatomy data: **BodyParts3D 4.0**, © The Database Center for Life Science, licensed
**CC BY 4.0**. The browser-ready geometry package comes from the MIT-licensed
[Human Atlas](https://github.com/ashemag/human-atlas) project, which also inspired the
feature set. Full details are in [public/ATTRIBUTION.md](public/ATTRIBUTION.md).

This is an educational explorer, not a diagnostic or surgical tool.
