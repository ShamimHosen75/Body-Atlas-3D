import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type CSSProperties } from 'react';
import { SpecimenEngine, type LoadedInfo } from '../core/specimenEngine/SpecimenEngine';
import { initialViewerState, structureCounts, viewerReducer, visibleStructureIds } from '../core/viewerState';
import { specimenFeatures } from '../core/registry';
import { ATLAS_BY_ID } from '../data/atlases';
import type { Specimen, ViewId } from '../core/types';
import { ENVIRONMENTS } from '../core/environments';
import { formatMeasurement } from '../core/measurement';
import { InspectorPanel, SpecimenSystemsPanel, ToolDock, ViewRailUniversal } from './specimenPanels';
import { useCountUp } from './useCountUp';
import { buildSpecimenTour, type TourChapter } from '../core/lessons/moduleTour';
import { ModuleLesson } from './ModuleLesson';

export type PendingFocus = { structureId?: string; systemId?: string } | null;

type Props = {
  specimen: Specimen;
  pending: PendingFocus;
  onPendingDone: () => void;
  onReady: () => void;
  overlayOpen: boolean;
  onEnvironment: (backdrop: string) => void;
  /** Show this module's guided visual lesson over the model. */
  lesson?: boolean;
  onLessonClose?: () => void;
};

/**
 * Hosts one SpecimenEngine for every GLB / procedural specimen. The engine instance survives
 * specimen switches, so the previous model stays visible until the next is ready.
 */
export function SpecimenViewer({ specimen, pending, onPendingDone, onReady, overlayOpen, onEnvironment, lesson = false, onLessonClose }: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<SpecimenEngine | null>(null);
  const [state, dispatch] = useReducer(viewerReducer, specimen, initialViewerState);
  const [loading, setLoading] = useState<{ fraction: number | null } | null>({ fraction: 0 });
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<LoadedInfo | null>(null);
  const [hover, setHover] = useState<{ id: string; x: number; y: number } | null>(null);
  const [measure, setMeasure] = useState<{ points: number; distance: number | null }>({ points: 0, distance: null });
  const [autoRotate, setAutoRotate] = useState(false);
  const [view, setView] = useState<ViewId>(specimen.defaultView ?? 'iso');
  const [systemsOpen, setSystemsOpen] = useState(() => window.innerWidth > 760);
  const [envId, setEnvId] = useState(specimen.environment ?? 'dark-holographic');
  const [retry, setRetry] = useState(0);
  const stateRef = useRef(state);
  stateRef.current = state;

  const features = useMemo(() => specimenFeatures(specimen), [specimen]);
  const atlas = ATLAS_BY_ID[specimen.atlasId];

  useEffect(() => {
    const engine = new SpecimenEngine(stageRef.current!, {
      onProgress: (fraction) => setLoading({ fraction }),
      onLoaded: (i) => {
        setInfo(i);
        setLoading(null);
        setError(null);
        onReady();
      },
      onError: (message) => {
        setError(message);
        setLoading(null);
        onReady();
      },
      onHover: (id, x, y) => setHover(id ? { id, x, y } : null),
      onPick: (id) => dispatch({ type: 'select', id }),
      onMeasure: (points, distance) => setMeasure({ points, distance }),
      onContextLost: (lost) => setError(lost ? 'The graphics context was lost. Trying to recover…' : null),
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switch specimen: reset all specimen-specific state, then load.
  useEffect(() => {
    const fresh = initialViewerState(specimen);
    dispatch({ type: 'specimen', specimen });
    setInfo(null);
    setError(null);
    setHover(null);
    setLoading({ fraction: 0 });
    setView(specimen.defaultView ?? 'iso');
    const env = specimen.environment ?? 'dark-holographic';
    setEnvId(env);
    void engineRef.current?.load(specimen, fresh);
  }, [specimen, retry]);

  useEffect(() => {
    engineRef.current?.apply(state);
  }, [state]);
  useEffect(() => engineRef.current?.setAutoRotate(autoRotate), [autoRotate]);
  useEffect(() => {
    engineRef.current?.setEnvironment(envId);
    onEnvironment(ENVIRONMENTS.find((e) => e.id === envId)?.backdrop ?? 'holo');
  }, [envId, onEnvironment]);

  // Focus a structure or system chosen from global search once the model is in.
  useEffect(() => {
    if (!pending || !info || info.specimenId !== specimen.id) return;
    if (pending.structureId) {
      const st = specimen.structures.find((s) => s.id === pending.structureId);
      if (st && !state.systemsOn.includes(st.systemId)) dispatch({ type: 'toggleSystem', id: st.systemId });
      dispatch({ type: 'select', id: pending.structureId });
    } else if (pending.systemId) {
      dispatch({ type: 'isolateSystem', id: pending.systemId });
    }
    onPendingDone();
  }, [pending, info, specimen, state.systemsOn, onPendingDone]);

  // Keyboard shortcuts shared with the human viewer where they make sense.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (overlayOpen) return;
      const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement;
      if (typing || e.metaKey || e.ctrlKey) return;
      const s = stateRef.current;
      if (e.key === 'Escape') {
        if (s.measuring) dispatch({ type: 'measuring', on: false });
        else if (s.isolate) dispatch({ type: 'isolate', on: false });
        else if (s.selected) dispatch({ type: 'select', id: null });
        return;
      }
      const views: Record<string, ViewId> = { '1': 'iso', '2': 'front', '3': 'right', '4': 'back', '5': 'left', '6': 'top', '7': 'bottom' };
      if (views[e.key]) {
        setView(views[e.key]);
        engineRef.current?.setView(views[e.key]);
      } else if (e.key.toLowerCase() === 'e' && features.explode) dispatch({ type: 'explode', value: s.explode > 50 ? 0 : 100 });
      else if (e.key.toLowerCase() === 'r') setAutoRotate((r) => !r);
      else if (e.key.toLowerCase() === 'i' && s.selected && features.isolate) dispatch({ type: 'isolate', on: !s.isolate });
      else if (e.key.toLowerCase() === 'h' && s.selected) dispatch({ type: 'hideSelected' });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [overlayOpen, features]);

  // ── Visual lesson: chapters drive the same viewer state the panels use. ──
  const tour = useMemo(() => buildSpecimenTour(specimen), [specimen]);
  const [chapter, setChapter] = useState(0);
  const [motion, setMotion] = useState(0);
  const [playing, setPlaying] = useState(false);
  const ready = !!info && info.specimenId === specimen.id;

  const applyMotion = useCallback(
    (v: number) => {
      if (tour.motion.kind === 'explode') dispatch({ type: 'explode', value: v });
      else dispatch({ type: 'clip', clip: v > 0.5 ? { axis: 'sagittal', position: -1 + v / 100, inverted: false } : { axis: 'none' } });
    },
    [tour],
  );
  const applyChapter = useCallback(
    (ch: TourChapter) => {
      dispatch({ type: 'select', id: null });
      dispatch({ type: 'resetVisibility', specimen });
      if (ch.show.kind === 'systems') dispatch({ type: 'setSystems', ids: ch.show.ids });
      if (ch.show.kind === 'focus') {
        dispatch({ type: 'select', id: ch.show.target });
        dispatch({ type: 'isolate', on: true });
      } else {
        const v = ch.view ?? specimen.defaultView ?? 'iso';
        setView(v);
        engineRef.current?.setView(v);
      }
    },
    [specimen],
  );
  useEffect(() => {
    setChapter(0);
    setMotion(0);
    setPlaying(false);
  }, [specimen, lesson]);
  useEffect(() => {
    if (!lesson || !ready) return;
    applyChapter(tour.chapters[Math.min(chapter, tour.chapters.length - 1)]);
  }, [lesson, ready, chapter, tour, applyChapter]);
  useEffect(() => {
    if (lesson && ready) applyMotion(motion);
  }, [lesson, ready, motion, applyMotion]);
  // Animated modules move while the lesson is open.
  useEffect(() => {
    if (!ready || !specimen.animations?.length) return;
    dispatch({ type: 'animation', clip: lesson ? specimen.animations[0].clip : null });
  }, [lesson, ready, specimen]);
  const wasLesson = useRef(false);
  useEffect(() => {
    // Closing the lesson hands the module back exactly as it opens.
    if (wasLesson.current && !lesson) {
      dispatch({ type: 'select', id: null });
      dispatch({ type: 'resetVisibility', specimen });
      dispatch({ type: 'explode', value: 0 });
      dispatch({ type: 'clip', clip: { axis: 'none', position: 0, inverted: false } });
      const v = specimen.defaultView ?? 'iso';
      setView(v);
      engineRef.current?.setView(v);
    }
    wasLesson.current = lesson;
  }, [lesson, specimen]);
  const screenPos = useCallback((id: string) => engineRef.current?.structureScreenPosition(id) ?? null, []);
  const goToChapter = useCallback(
    (i: number) => {
      setChapter(i);
      // The closing chapter is about the motion, so it starts playing.
      if (i === tour.chapters.length - 1) setPlaying(true);
    },
    [tour],
  );

  const counts = useMemo(() => structureCounts(specimen), [specimen]);
  const visible = useMemo(() => visibleStructureIds(specimen, state), [specimen, state]);
  const shownVisible = useCountUp(visible.length, 400);
  const measurement = measure.distance !== null ? formatMeasurement(measure.distance, specimen.calibration) : null;

  const hoverName = hover ? (specimen.structures.find((s) => s.id === hover.id)?.name ?? `Unidentified mesh “${hover.id.replace(/^mesh:/, '')}”`) : null;
  const hoverColor = hover
    ? specimen.systems.find((sys) => sys.id === specimen.structures.find((s) => s.id === hover.id)?.systemId)?.color ?? '#94a3b8'
    : '';

  const stageLabel = state.isolate && state.selected
    ? (specimen.structures.find((s) => s.id === state.selected)?.name ?? 'Selected structure')
    : state.explode > 4
      ? 'Separated model components'
      : specimen.commonName;

  return (
    <div
      className={`viewer specimen-viewer ${loading ? '' : 'is-ready'} has-inspector ${lesson ? 'is-touring' : ''}`}
      style={{ '--atlas': atlas.accent } as CSSProperties}
    >
      <div ref={stageRef} className="stage" />

      <div className="stage-label is-raised" aria-live="polite">
        <span className="stage-label-line" />
        <span key={stageLabel} className="stage-label-text">{stageLabel}</span>
        <span className="stage-label-line" />
      </div>

      {features.systems && (
        <SpecimenSystemsPanel
          specimen={specimen}
          state={state}
          dispatch={dispatch}
          counts={counts}
          visibleCount={shownVisible}
          open={systemsOpen}
          onToggleOpen={() => setSystemsOpen((o) => !o)}
          singleMesh={specimen.structures.length <= 1}
        />
      )}

      <ViewRailUniversal
        view={view}
        autoRotate={autoRotate}
        boundingBox={state.boundingBox}
        onView={(v) => {
          setView(v);
          engineRef.current?.setView(v);
        }}
        onToggleRotate={() => setAutoRotate((r) => !r)}
        onReset={() => engineRef.current?.resetCamera()}
        onToggleBox={() => dispatch({ type: 'boundingBox', on: !state.boundingBox })}
      />

      <ToolDock
        specimen={specimen}
        features={features}
        state={state}
        dispatch={dispatch}
        planeTerms={atlas.planeTerms}
        measurement={measurement}
        measurePoints={measure.points}
        envId={envId}
        onEnv={setEnvId}
        onExplodeIntensity={(k) => engineRef.current?.setExplodeIntensity(k)}
      />

      <InspectorPanel
        specimen={specimen}
        state={state}
        dispatch={dispatch}
        features={features}
        info={info}
      />

      {hover && hoverName && !overlayOpen && (
        <div
          className={`hover-tip ${hover.x > window.innerWidth - 260 ? 'is-flipped' : ''}`}
          style={{ transform: `translate(${hover.x}px, ${hover.y}px)`, '--c': hoverColor } as CSSProperties}
          role="tooltip"
        >
          <span className="swatch" />
          {hoverName}
        </div>
      )}

      {lesson && ready && (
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
        />
      )}

      {(loading || error) && (
        <div className={`specimen-loader ${error ? 'has-error' : ''}`} role="status" aria-live="polite">
          {error ? (
            <>
              <p className="specimen-loader-title">Model unavailable</p>
              <p className="specimen-loader-sub">{error}</p>
              <button className="primary-btn" onClick={() => setRetry((n) => n + 1)}>
                Try again
              </button>
            </>
          ) : (
            <>
              <div className="specimen-loader-bar">
                <span style={{ width: `${Math.round((loading?.fraction ?? 0.15) * 100)}%` }} className={loading?.fraction == null ? 'is-indeterminate' : ''} />
              </div>
              <p className="specimen-loader-title">Loading {specimen.commonName}</p>
              <p className="specimen-loader-sub">
                {loading?.fraction != null ? `${Math.round(loading.fraction * 100)}%` : 'Preparing'}
                {specimen.model?.bytes ? ` · ${(specimen.model.bytes / 1024 / 1024).toFixed(1)} MB` : ' · generated in your browser'}
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
