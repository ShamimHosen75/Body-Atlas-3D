# Deployment guide

BodyAtlas 3D builds to a fully static site in `dist/`. It needs no server code, database,
environment variables or paid API.

## Build

```sh
npm ci
npm test            # unit tests
npm run build       # tsc --noEmit && vite build → dist/
npm run preview     # check the build at http://localhost:4173
npm run test:e2e    # optional: Playwright smoke tests against the preview server
```

Node.js 20 or newer. Asset paths are relative (`base: './'`), so the site also works from a
sub-path (GitHub Pages project sites, for example).

## Vercel (current host)

`vercel.json` sets `npm ci`, `npm run build` and the `dist` output. The production site deploys
automatically from `main`; pull requests get preview deployments. Merging to `main` publishes
publicly, so review the preview first.

## Other static hosts

Netlify, Cloudflare Pages, GitHub Pages and S3 + CloudFront all work. Upload `dist/` as is.
There is no client-side router, so no rewrite rules are needed. Specimen links use the URL hash
(`#specimen=<id>`).

## Caching and headers

| Path | Suggested cache |
| --- | --- |
| `assets/*` (hashed JS and CSS) | `public, max-age=31536000, immutable` |
| `models/**`, `thumbnails/**` | `public, max-age=604800` (change the file name when a model changes) |
| `index.html`, `manifest.webmanifest` | `no-cache` |

Serve `*.glb` as `model/gltf-binary`. The human `body-*.bin.gz` chunks must be served as
**binary, without** `Content-Encoding: gzip`, because the app inflates them itself with
`DecompressionStream`. Most hosts do this by default for `.gz` files. If a host adds
`Content-Encoding`, the human model will fail to load.

If a model URL returns the SPA's `index.html` (a fallback rule on some hosts), the app shows
"Model unavailable" instead of a parser error.

## Size budget

| Item | Size |
| --- | --- |
| App JS + CSS (gzip) | about 240 kB, plus 144 kB three.js when a 3D view opens |
| Human geometry | about 33 MB, loaded only for human specimens |
| Other models | 73 kB to 873 kB each |
| Thumbnails | 72 kB total |

## PWA

`manifest.webmanifest` makes the site installable. There is deliberately no service worker, so
large models are never cached without the user knowing. Add one only with an explicit
offline-download feature.

## Pre-release checklist

1. `npm test` and `npm run build` pass.
2. Every new asset is in `src/data/assets.ts`, `docs/ASSET_LICENSES.md` and
   `public/ATTRIBUTION.md`, with its licence file in `docs/asset-licenses/`.
3. Check a Vercel preview on desktop and on a phone: the human body, one GLB specimen, one fact
   sheet, search, and the explorer.
