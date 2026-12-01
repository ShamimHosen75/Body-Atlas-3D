import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useState,
  type CSSProperties,
} from "react";
import {
  ATLAS_BY_ID,
  DEFAULT_SPECIMEN_ID,
  SPECIMEN_BY_ID,
  isRenderable,
} from "../core/registry";
import type { GlobalResult } from "../core/search";
import { ENVIRONMENT_BY_ID } from "../core/environments";
import type { SearchEntry } from "../data/atlas";
import { LESSONS, LESSON_BY_ID } from "../data/lessons";
import { AboutDialog } from "./components";
import type { PendingFocus } from "./SpecimenViewer";
import {
  AtlasExplorer,
  AtlasSwitcher,
  GlobalSearch,
  UnavailableView,
} from "./explorer";
import { InfoIcon, PlayIcon, SearchIcon } from "./icons";

// Each engine is its own chunk, so a visitor only downloads the renderer the chosen specimen needs.
const HumanViewer = lazy(() =>
  import("./HumanViewer").then((m) => ({ default: m.HumanViewer })),
);
const LessonViewer = lazy(() =>
  import("./LessonViewer").then((m) => ({ default: m.LessonViewer })),
);
const FactLesson = lazy(() =>
  import("./FactLesson").then((m) => ({ default: m.FactLesson })),
);
const SpecimenViewer = lazy(() =>
  import("./SpecimenViewer").then((m) => ({ default: m.SpecimenViewer })),
);

const fmt = new Intl.NumberFormat("en-US");

function specimenFromHash(): string {
  const id = new URLSearchParams(location.hash.slice(1)).get("specimen");
  return id && SPECIMEN_BY_ID[id] ? id : DEFAULT_SPECIMEN_ID;
}

/** `#lesson=module` opens the guided lesson of the module on screen. */
const MODULE_LESSON = "module";

function lessonFromHash(): string | null {
  const id = new URLSearchParams(location.hash.slice(1)).get("lesson");
  return id && (id === MODULE_LESSON || LESSON_BY_ID[id]) ? id : null;
}

/**
 * Application shell: atlas navigation, universal search and dialogs. It picks the engine for the
 * selected specimen — the BodyParts3D human engine, the universal specimen engine, or a fact
 * sheet when no licensed model exists — without reloading the page.
 */
export function App() {
  const [specimenId, setSpecimenId] = useState(specimenFromHash);
  const [lessonId, setLessonId] = useState(lessonFromHash);
  const [explorerOpen, setExplorerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [booted, setBooted] = useState(false);
  const [humanStats, setHumanStats] = useState<{
    pieces: number;
    systems: number;
  } | null>(null);
  const [pendingHuman, setPendingHuman] = useState<SearchEntry | null>(null);
  const [pendingFocus, setPendingFocus] = useState<PendingFocus>(null);
  const [backdrop, setBackdrop] = useState("holo");

  const specimen = SPECIMEN_BY_ID[specimenId];
  const [explorerAtlas, setExplorerAtlas] = useState(specimen.atlasId);
  const clearPendingHuman = useCallback(() => setPendingHuman(null), []);
  const clearPendingFocus = useCallback(() => setPendingFocus(null), []);
  const markBooted = useCallback(() => setBooted(true), []);
  const onHumanStats = useCallback((s: { pieces: number; systems: number }) => {
    setHumanStats(s);
    setBooted(true);
  }, []);
  const atlas = ATLAS_BY_ID[specimen.atlasId];
  const engine = !isRenderable(specimen)
    ? "none"
    : specimen.model!.format === "bodyparts3d"
      ? "human"
      : "specimen";
  const moduleLesson = lessonId === MODULE_LESSON && engine !== "none";
  const factLesson = lessonId === MODULE_LESSON && engine === "none";
  const overlayOpen = explorerOpen || searchOpen || aboutOpen || !!lessonId;
  const closeLesson = useCallback(() => setLessonId(null), []);

  useEffect(() => {
    const onHash = () => {
      setSpecimenId(specimenFromHash());
      setLessonId(lessonFromHash());
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  useEffect(() => {
    const params = new URLSearchParams();
    if (specimenId !== DEFAULT_SPECIMEN_ID) params.set("specimen", specimenId);
    if (lessonId) params.set("lesson", lessonId);
    const query = params.toString();
    const next = query ? `#${query}` : "";
    if (location.hash !== next)
      history.replaceState(
        null,
        "",
        next || location.pathname + location.search,
      );
    document.title = lessonId && LESSON_BY_ID[lessonId]
      ? `${LESSON_BY_ID[lessonId].title} · BodyAtlas 3D`
      : `${specimen.commonName} · BodyAtlas 3D`;
  }, [specimenId, specimen, lessonId]);
  useEffect(() => {
    if (engine === "none") setBooted(true);
    if (engine === "human") setBackdrop("holo");
  }, [engine]);

  const selectSpecimen = useCallback((id: string) => {
    setSpecimenId(id);
    setExplorerOpen(false);
  }, []);

  const pickResult = (r: GlobalResult) => {
    setSearchOpen(false);
    if (r.type === "atlas") {
      setExplorerAtlas(r.atlasId);
      setExplorerOpen(true);
      return;
    }
    if (!r.specimenId) return;
    if (r.human) {
      // Human structures are always shown in the full male body for context.
      setSpecimenId(r.specimenId);
      setPendingHuman(r.human);
      return;
    }
    setSpecimenId(r.specimenId);
    if (r.structureId || r.systemId)
      setPendingFocus({ structureId: r.structureId, systemId: r.systemId });
  };
  // Global shortcuts.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // The lesson owns the keyboard while it is open.
      if (lessonId) return;
      const typing =
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement;
      if (e.key === "/" && !typing) {
        e.preventDefault();
        setSearchOpen(true);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((o) => !o);
      } else if (
        e.key.toLowerCase() === "a" &&
        !typing &&
        !e.metaKey &&
        !e.ctrlKey &&
        !overlayOpen
      ) {
        setExplorerAtlas(atlas.id);
        setExplorerOpen(true);
      } else if (e.key === "Escape") {
        if (searchOpen) setSearchOpen(false);
        else if (explorerOpen) setExplorerOpen(false);
        else if (aboutOpen) setAboutOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [searchOpen, explorerOpen, aboutOpen, overlayOpen, atlas.id, lessonId]);

  const meta =
    engine === "human"
      ? [
          `${fmt.format(humanStats?.pieces ?? 2234)} modeled pieces`,
          `${humanStats?.systems ?? 15} systems`,
          "BodyParts3D",
        ]
      : engine === "specimen"
        ? [
            `${specimen.structures.length} structure${specimen.structures.length === 1 ? "" : "s"}`,
            `${specimen.systems.length} system${specimen.systems.length === 1 ? "" : "s"}`,
            specimen.model!.format === "procedural"
              ? "Procedural model"
              : "Licensed 3D model",
          ]
        : [
            "Fact sheet",
            specimen.status === "model-pending"
              ? "Model pending"
              : "Coming soon",
          ];

  return (
    <div
      className={`app ${booted ? "is-ready" : ""} ${moduleLesson ? "is-touring" : ""}`}
      data-backdrop={
        engine === "specimen"
          ? backdrop
          : engine === "human"
            ? "holo"
            : ENVIRONMENT_BY_ID[atlas.environment].backdrop
      }
      style={{ "--atlas": atlas.accent } as CSSProperties}
    >
      <div className="backdrop" aria-hidden>
        <div className="backdrop-aurora" />
        <div className="backdrop-grid" />
        <div className="backdrop-vignette" />
      </div>

      <Suspense fallback={null}>
        {engine === "human" && (
          <HumanViewer
            key="human"
            specimen={specimen}
            pending={pendingHuman}
            onPendingDone={clearPendingHuman}
            onStats={onHumanStats}
            overlayOpen={overlayOpen}
            lesson={moduleLesson}
            onLessonClose={closeLesson}
            onOpenFeatured={() => setLessonId(LESSONS[0].id)}
          />
        )}
        {engine === "specimen" && (
          <SpecimenViewer
            key="specimen"
            specimen={specimen}
            pending={pendingFocus}
            onPendingDone={clearPendingFocus}
            onReady={markBooted}
            overlayOpen={overlayOpen}
            onEnvironment={setBackdrop}
            lesson={moduleLesson}
            onLessonClose={closeLesson}
          />
        )}
      </Suspense>
      {engine === "none" && (
        <UnavailableView
          specimen={specimen}
          onExplore={() => {
            setExplorerAtlas(atlas.id);
            setExplorerOpen(true);
          }}
        />
      )}

      <header className="topbar">
        <div className="brand reveal" style={{ "--d": "0ms" } as CSSProperties}>
          <div className="eyebrow">
            <span className="pulse-dot" />
            Explore life · beyond the surface
          </div>
          <h1 className="brand-title">
            BodyAtlas <span className="badge-3d">3D</span>
          </h1>
          <div className="brand-meta">
            {meta.map((m, i) => (
              <span key={m} className="brand-meta-item">
                {i > 0 && <span className="dot-sep" />}
                <span>{m}</span>
              </span>
            ))}
          </div>
        </div>
        <div
          className="topbar-center reveal"
          style={{ "--d": "60ms" } as CSSProperties}
        >
          <AtlasSwitcher
            specimen={specimen}
            onOpen={() => {
              setExplorerAtlas(atlas.id);
              setExplorerOpen(true);
            }}
          />
        </div>
        <div
          className="topbar-actions reveal"
          style={{ "--d": "120ms" } as CSSProperties}
        >
          <button
            className="lesson-trigger glass"
            onClick={() => setLessonId(MODULE_LESSON)}
            title={`Visual lesson: ${specimen.commonName}`}
          >
            <span className="lesson-trigger-icon">
              <PlayIcon size={12} />
            </span>
            <span>Visual lesson</span>
          </button>
          <button
            className="search-trigger glass"
            onClick={() => setSearchOpen(true)}
          >
            <SearchIcon size={15} />
            <span>Search the atlas</span>
            <kbd>/</kbd>
          </button>
          <button
            className="icon-btn glass"
            aria-label="About, sources and credits"
            onClick={() => setAboutOpen(true)}
          >
            <InfoIcon size={17} />
          </button>
        </div>
      </header>

      <button className="credits-link" onClick={() => setAboutOpen(true)}>
        Educational use only · Sources &amp; credits <span aria-hidden>↗</span>
      </button>

      <AtlasExplorer
        open={explorerOpen}
        initialAtlas={explorerAtlas}
        currentSpecimenId={specimenId}
        onClose={() => setExplorerOpen(false)}
        onSelect={selectSpecimen}
        onLesson={(id) => {
          selectSpecimen(id);
          setLessonId(MODULE_LESSON);
        }}
      />
      <GlobalSearch
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onPick={pickResult}
      />
      <AboutDialog open={aboutOpen} onClose={() => setAboutOpen(false)} />
      {factLesson && (
        <Suspense fallback={null}>
          <FactLesson specimen={specimen} onClose={closeLesson} />
        </Suspense>
      )}
      {lessonId && LESSON_BY_ID[lessonId] && (
        <Suspense fallback={null}>
          <LessonViewer lessonId={lessonId} onClose={closeLesson} />
        </Suspense>
      )}
    </div>
  );
}
