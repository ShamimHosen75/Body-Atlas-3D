# QA report

Date: 1 December 2026. Branch: `claude/project-thread-xmdmx7` (visual lesson). Earlier pass: 30 November 2026, `claude/project-thread-riw6gg`.

## Automated checks

| Check | Command | Result |
| --- | --- | --- |
| Type check | `npx tsc --noEmit` | Pass |
| Production build | `npm run build` | Pass. Chunks: app 263 kB (84 kB gzip), three.js 562 kB (144 kB gzip), human viewer 21 kB, specimen viewer 109 kB, lesson viewer 28 kB (10 kB gzip, no three.js), CSS 56 kB |
| Unit tests | `npm test` | 32 of 32 pass (4 files) |
| Smoke tests | `npm run test:e2e` | 5 of 5 pass (headless Chromium, production build) |

Unit tests cover:

- Registry validation returns no issues. All nine atlases have specimens. Available specimens are
  backed by licensed assets; unavailable ones have no model. Human male stays on BodyParts3D.
- Feature gating: single-structure models get no explode or isolate; the fox has animation but
  no calibrated measurement; T. rex (no model) gets no 3D tools.
- Every dinosaur fact has a certainty label.
- Every GLB in `public/models` exists, matches its declared byte size, and contains every mesh name
  its structures reference (parsed from the GLB JSON chunk).
- Search: "T-Rex" finds T. rex; "plant cell nucleus" finds the plant cell nucleus; "shark gills"
  still surfaces the shark entry; human structures match with an implied "human" prefix.
- Explosion offsets (zero when assembled, children move with parents), unit conversion,
  calibrated vs uncalibrated measurement, viewer-state reset on specimen switch,
  hide/restore, `defaultVisible: false`, LRU cache eviction.

Lesson unit tests (`lesson.test.ts`): heel lift and ankle angle invert each other; flat standing
gives an Achilles lever between 4.5 and 6.5 cm and a multiplier above 2; as the heel rises the angle
grows, the unit shortens, the shin rises and the forefoot lever shrinks; unit shortening matches
moment arm × angle; the animation loops between flat and the peak; tissue shares sum to one with
all five tissues present; known points classify as bone, tendon, muscle, fat or outside; every
lesson fact and inspector entry cites a known reference; every chapter's copy renders without NaN.

Smoke tests: a licensed specimen loads with a canvas and updates the page title; a `model-pending`
specimen shows a fact sheet with no canvas; global search finds a structure in another atlas; the
explorer lists all nine atlases; the visual lesson opens from the top bar, plays, switches to the
tissue map, scrubs to 69 mm and closes with Esc (clearing `#lesson=` from the URL); a module
lesson opens from the top bar over the live animal cell, changes chapter, scrubs to 60% and closes
back to the untouched viewer; T. rex opens a fact lesson with no canvas; every explorer card has a
Lesson button and it opens that module's lesson.

Module lesson unit tests (`moduleTour.test.ts`): every specimen in all nine atlases builds a lesson
with unique chapters; 3D tours only label structures the model has; every cited id exists; fact
lessons end on the model-status chapter; time-range and size parsing; the motion cycle.

## Manual browser verification

Run in headless Chromium (software WebGL) at 1440×900 against the production build, using
screenshots:

| Area | Verified |
| --- | --- |
| Human full body | Loads in the new shell with 2,234 pieces and 15 systems; existing panels, explode and search work |
| Human presets | Skeleton, skull, brain, heart, lungs, eye, digestive, nervous, organs. Fixed during QA: small presets (brain, digestive) opened at full-body framing and looked tiny or hidden under the top bar. They now frame to fit, including when opened by link |
| Search → human | "human heart" opens the Human Heart preset with the heart isolated |
| Search → other atlases | "plant cell nucleus" lists the nucleus system, nucleus structure and plant cell |
| Red fox | Loads, gait clips play, single-mesh tools hidden |
| Animal and plant cells, DNA | Load, explode, structure selection, DNA calibrated in nm |
| Mosquito | Amber hidden by default so the scan is visible; switch on "Amber setting" to show it |
| T. rex | Fact sheet with certainty badges and sources, no 3D canvas |
| Mobile (390×844) | Specimen viewer, view rail and tool dock fit; explorer opens as a bottom sheet |
| Visual lesson (1440×900) | All six chapters checked by screenshot at 35 mm and 69 mm: camera framing per chapter, labels and leaders on the moving anatomy, inspector docked right with a leader to its structure, lever arms and tags, tissue-map split and shares. Fixed during QA: inspector covering the ankle and the ball of the foot (now docked), labels clipped at narrow widths (now clamped), a notch where the soleus met the tendon |
| Visual lesson (390×844) | Header, chapter tabs (scrolling), transport and labels fit; the inspector opens on tap so it does not cover the model |
| Module lessons (1440×900, 390×844) | Human male, human heart, animal cell, red fox (3D tours), T. rex (fact lesson), lion (coming soon), explorer Lesson buttons. Home page compared with the previous screenshot: unchanged apart from the existing Visual lesson button. Fixed during QA: scrubber track unstyled, overlapping labels on close structures, a left label clipped on phones |
| Explorer drawer | Nine categories with counts, availability badges, previews for unavailable species, thumbnails for the 16 renderable specimens |

## Performance notes

- First load of the human atlas downloads about 33 MB of geometry (unchanged from before). A
  non-human specimen loads only its own model: fox 73 kB, barramundi 310 kB, mosquito 873 kB;
  procedural models download nothing.
- The renderer is code-split, so the fact-sheet view never downloads three.js.
- Software WebGL in the test container runs at about 1 frame per second, so frame rates and load
  times measured here do not represent real devices and are not reported. Real-device profiling
  is still to do.

## Known issues and gaps

- No dinosaur, avian, reptile, amphibian or botanical 3D model yet (no licence-verifiable source
  was reachable). These atlases show fact sheets or "Coming soon" entries.
- Comparison mode is not implemented. Every module has a lesson. 62 coming-soon entries have no facts yet,
  so their lessons show name, classification and status only. The calf-raise
  drawing is a 2D schematic, not one of the licensed 3D models.
- Mobile layout was checked in an emulated 390×844 viewport (fox viewer with tool dock, explorer
  bottom sheet). QA on real phones and tablets is still to do.
- The `atlas.json` preload in `index.html` is fetched even when a link opens a non-human
  specimen. It is kept because the human body is the default view.
