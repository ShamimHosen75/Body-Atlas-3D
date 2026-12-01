import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AtlasEngine, type View } from '../engine/AtlasEngine';
import { loadAtlasOnce, partsForConcepts, titleCase, type Atlas, type SearchEntry } from '../data/atlas';
import type { SystemId } from '../data/systems';
import type { Specimen } from '../core/types';
import { buildHumanTour, type TourChapter } from '../core/lessons/moduleTour';
import { ModuleLesson } from './ModuleLesson';
import { DetailsPanel, ExplodeDock, HintBar, HoverTip, Loader, SystemsPanel, ViewRail, type Selection } from './components';

type Props = {
  specimen: Specimen;
  /** A human structure chosen in global search; focused once the atlas is ready. */
  pending: SearchEntry | null;
  onPendingDone: () => void;
  onStats: (stats: { pieces: number; systems: number }) => void;
  overlayOpen: boolean;
  /** Show this module's guided visual lesson over the model. */
  lesson?: boolean;
  onLessonClose?: () => void;
  /** Opens the featured calf-raise lesson. */
  onOpenFeatured?: () => void;
};

/**
 * The original BodyParts3D human viewer, now hosted as one engine of the universal atlas.
 * Behaviour is unchanged; the only additions are specimen presets (skeleton, heart, brain…)
 * that switch systems and isolate concepts on the already-loaded dataset.
 */
export function HumanViewer({ specimen, pending, onPendingDone, onStats, overlayOpen, lesson = false, onLessonClose, onOpenFeatured }: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<AtlasEngine | null>(null);
  const [atlas, setAtlas] = useState<Atlas | null>(null);
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [systems, setSystems] = useState<Set<SystemId>>(() => new Set((specimen.humanPreset?.systems ?? []) as SystemId[]));
  const [selection, setSelection] = useState<Selection | null>(null);
  const [isolate, setIsolate] = useState(false);
  const [explode, setExplode] = useState(0);
  const [view, setView] = useState<View>('front');
  const [autoRotate, setAutoRotate] = useState(false);
  const [hover, setHover] = useState<{ part: number; x: number; y: number } | null>(null);
  const [systemsOpen, setSystemsOpen] = useState(() => window.innerWidth > 760);

  const atlasRef = useRef<Atlas | null>(null);
  atlasRef.current = atlas;

  const selectParts = useCallback((parts: number[], label?: string, conceptId?: string, focus = false) => {
    const a = atlasRef.current;
    if (!a || !parts.length) {
      setSelection(null);
      setIsolate(false);
      return;
    }
    const first = a.parts[parts[0]];
    setSelection({
      parts,
      label: label ?? titleCase(first.name),
      conceptId: conceptId ?? first.conceptId,
      system: first.system,
      focus,
      stamp: performance.now(),
    });
  }, []);

  // Boot the engine once per mount.
  useEffect(() => {
    const engine = new AtlasEngine(stageRef.current!, {
      onProgress: (loaded, total) => setProgress(total ? loaded / total : 0),
      onReady: () => setReady(true),
      onError: setError,
      onHover: (part, x, y) => setHover(part === null ? null : { part, x, y }),
      onPick: (part) => {
        if (part === null) return;
        selectParts([part]);
      },
    });
    engineRef.current = engine;
    let cancelled = false;
    loadAtlasOnce()
      .then((a) => {
        if (cancelled) return;
        setAtlas(a);
        engine.setSystems((specimen.humanPreset?.systems ?? []) as SystemId[]);
        return engine.load(a);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'The anatomy could not be loaded.');
      });
    return () => {
      cancelled = true;
      engine.dispose();
      engineRef.current = null;
    };
    // The engine lives for the whole time a human specimen is shown.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectParts]);

  const frameAfterSystems = useRef(false);

  // Apply the specimen preset whenever the human specimen changes (no reload).
  useEffect(() => {
    if (!atlas) return;
    const preset = specimen.humanPreset;
    setExplode(0);
    setSystems(new Set((preset?.systems ?? []) as SystemId[]));
    if (preset?.isolateConcepts?.length) {
      const { parts, conceptId } = partsForConcepts(atlas, preset.isolateConcepts);
      selectParts(parts, specimen.commonName, conceptId ?? undefined, true);
      setIsolate(parts.length > 0);
    } else {
      setSelection(null);
      setIsolate(false);
      // Frame the preset once its systems have reached the engine (see the systems effect).
      frameAfterSystems.current = true;
    }
  }, [atlas, specimen, selectParts]);

  // A preset opened by link is applied before the model has streamed in, so frame it again
  // once the engine is ready.
  useEffect(() => {
    const engine = engineRef.current;
    if (!ready || !engine) return;
    if (selection?.focus) engine.setSelection(selection.parts, { focus: true });
    else engine.frameVisible();
    // Only on the transition to ready.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  // Focus a structure picked in global search.
  useEffect(() => {
    if (!atlas || !pending) return;
    setExplode(0);
    setIsolate(false);
    setSystems((s) => (s.has(pending.system) ? s : new Set([...s, pending.system])));
    selectParts(pending.parts, pending.label, pending.conceptId, true);
    onPendingDone();
  }, [atlas, pending, selectParts, onPendingDone]);

  // Push React state into the engine.
  useEffect(() => {
    engineRef.current?.setSystems(systems);
    if (frameAfterSystems.current) {
      frameAfterSystems.current = false;
      engineRef.current?.frameVisible();
    }
  }, [systems]);
  useEffect(() => {
    engineRef.current?.setSelection(selection?.parts ?? [], { focus: selection?.focus });
    if (!selection) setIsolate(false);
  }, [selection]);
  useEffect(() => engineRef.current?.setIsolate(isolate), [isolate]);
  useEffect(() => engineRef.current?.setExplode(explode / 100), [explode]);
  useEffect(() => engineRef.current?.setAutoRotate(autoRotate), [autoRotate, explode]);

  // ── Visual lesson: chapters drive the same React state the panels use. ──
  const tour = useMemo(() => (atlas ? buildHumanTour(specimen, atlas) : null), [atlas, specimen]);
  const [chapter, setChapter] = useState(0);
  const [motion, setMotion] = useState(0);
  const [playing, setPlaying] = useState(false);

  /** Puts the module back the way its preset opens it. */
  const restorePreset = useCallback(() => {
    const a = atlasRef.current;
    if (!a) return;
    const preset = specimen.humanPreset;
    setSystems(new Set((preset?.systems ?? []) as SystemId[]));
    if (preset?.isolateConcepts?.length) {
      const { parts, conceptId } = partsForConcepts(a, preset.isolateConcepts);
      selectParts(parts, specimen.commonName, conceptId ?? undefined, true);
      setIsolate(parts.length > 0);
    } else {
      setSelection(null);
      setIsolate(false);
      frameAfterSystems.current = true;
    }
  }, [specimen, selectParts]);

  const applyChapter = useCallback(
    (ch: TourChapter) => {
      const a = atlasRef.current;
      if (!a) return;
      if (ch.show.kind === 'all') restorePreset();
      else if (ch.show.kind === 'systems') {
        setSelection(null);
        setIsolate(false);
        setSystems(new Set(ch.show.ids as SystemId[]));
        frameAfterSystems.current = true;
      } else {
        const i = Number(ch.show.target.replace('part:', ''));
        const part = a.parts[i];
        setSystems((s) => (s.has(part.system) ? s : new Set([...s, part.system])));
        selectParts([i], titleCase(part.name), part.conceptId, true);
        setIsolate(true);
      }
    },
    [restorePreset, selectParts],
  );
  useEffect(() => {
    setChapter(0);
    setMotion(0);
    setPlaying(false);
  }, [specimen, lesson]);
  useEffect(() => {
    if (!lesson || !ready || !tour) return;
    applyChapter(tour.chapters[Math.min(chapter, tour.chapters.length - 1)]);
  }, [lesson, ready, chapter, tour, applyChapter]);
  useEffect(() => {
    if (lesson && ready) setExplode(motion);
  }, [lesson, ready, motion]);
  const wasLesson = useRef(false);
  useEffect(() => {
    if (wasLesson.current && !lesson) {
      setExplode(0);
      restorePreset();
    }
    wasLesson.current = lesson;
  }, [lesson, restorePreset]);
  const screenPos = useCallback((target: string) => {
    const i = Number(target.replace('part:', ''));
    return Number.isFinite(i) ? (engineRef.current?.partScreenPosition(i) ?? null) : null;
  }, []);
  const goToChapter = useCallback(
    (i: number) => {
      setChapter(i);
      if (tour && i === tour.chapters.length - 1) setPlaying(true);
    },
    [tour],
  );

  const counts = useMemo(() => {
    const map = new Map<SystemId, number>();
    atlas?.parts.forEach((p) => map.set(p.system, (map.get(p.system) ?? 0) + 1));
    return map;
  }, [atlas]);
  useEffect(() => {
    if (atlas) onStats({ pieces: atlas.parts.length, systems: counts.size });
  }, [atlas, counts, onStats]);
  const visibleCount = useMemo(() => {
    if (isolate && selection) return selection.parts.length;
    let n = 0;
    systems.forEach((s) => (n += counts.get(s) ?? 0));
    return n;
  }, [systems, counts, isolate, selection]);

  const changeView = (v: View) => {
    setView(v);
    if (explode > 0) setExplode(0);
    engineRef.current?.setView(v);
  };

  // Keyboard shortcuts (search and dialogs are handled by the shell).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (overlayOpen) return;
      const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
      if (e.key === 'Escape') {
        if (isolate) setIsolate(false);
        else if (selection) setSelection(null);
      } else if (!typing && !e.metaKey && !e.ctrlKey) {
        const views: Record<string, View> = { '1': 'three-quarter', '2': 'front', '3': 'side', '4': 'back' };
        if (views[e.key]) changeView(views[e.key]);
        else if (e.key.toLowerCase() === 'e') setExplode((x) => (x > 50 ? 0 : 100));
        else if (e.key.toLowerCase() === 'r') setAutoRotate((r) => !r);
        else if (e.key.toLowerCase() === 'i' && selection) setIsolate((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const stageLabel = isolate
    ? selection?.label ?? 'Selected structure'
    : explode >= 95
      ? 'Anatomical inventory'
      : explode > 4
        ? 'Separating structures'
        : specimen.commonName;

  const hoverPart = hover && atlas ? atlas.parts[hover.part] : null;

  return (
    <div className={`viewer human-viewer ${ready ? 'is-ready' : ''} ${selection ? 'has-selection' : ''} ${explode >= 50 ? 'is-exploded' : ''} ${lesson ? 'is-touring' : ''}`}>
      <div ref={stageRef} className="stage" />

      <div className={`stage-label ${explode > 4 ? 'is-lifted' : ''}`} aria-live="polite">
        <span className="stage-label-line" />
        <span key={stageLabel} className="stage-label-text">{stageLabel}</span>
        <span className="stage-label-line" />
      </div>

      <SystemsPanel
        open={systemsOpen}
        onToggleOpen={() => setSystemsOpen((o) => !o)}
        systems={systems}
        counts={counts}
        visibleCount={visibleCount}
        onChange={(next) => {
          setIsolate(false);
          setSystems(new Set(next));
        }}
      />

      <ViewRail
        view={view}
        exploded={explode > 2}
        autoRotate={autoRotate}
        onView={changeView}
        onToggleRotate={() => setAutoRotate((r) => !r)}
        onReset={() => engineRef.current?.resetCamera()}
      />

      <ExplodeDock value={explode} onChange={setExplode} />

      <HintBar exploded={explode >= 50} />

      <DetailsPanel
        selection={selection}
        isolate={isolate}
        onIsolate={() => setIsolate((v) => !v)}
        onClear={() => setSelection(null)}
      />

      {hoverPart && !overlayOpen && (
        <HoverTip x={hover!.x} y={hover!.y} name={titleCase(hoverPart.name)} system={hoverPart.system} />
      )}

      {lesson && ready && tour && (
        <ModuleLesson
          tour={tour}
          chapter={Math.min(chapter, tour.chapters.length - 1)}
          onChapter={goToChapter}
          motion={motion}
          onMotion={setMotion}
          playing={playing}
          onPlaying={setPlaying}
          screenPos={screenPos}
          onClose={() => onLessonClose?.()}
          extra={
            onOpenFeatured && (
              <button className="lesson-featured glass" onClick={onOpenFeatured} title="Featured lesson: Calf raise, cut open">
                Calf raise lesson
              </button>
            )
          }
        />
      )}

      <Loader progress={progress} ready={ready} error={error} />
    </div>
  );
}
