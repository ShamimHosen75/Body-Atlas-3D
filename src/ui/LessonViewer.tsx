import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import {
  HEEL_LIMIT,
  RAISE_CYCLE,
  RAISE_PEAK,
  TISSUE_CLASSES,
  anchor,
  buildScene,
  heelAtTime,
  momentArmFoot,
  poseAt,
  smoothPath,
  tissueShares,
  toDegrees,
  type Pose,
  type Shape,
  type TissueClass,
  type TissueShares,
  type Vec,
} from '../core/lessons/calfRaise';
import { LESSON_BY_ID, type Chapter, type InspectId, type Lesson, type LessonStats } from '../data/lessons';
import { CloseIcon, InfoIcon, PauseIcon, PlayIcon } from './icons';
import { CertaintyBadge, ReferenceList } from './scienceBits';

type Camera = { x: number; y: number; span: number };
type Size = { w: number; h: number };

const TISSUE_LABEL: Record<TissueClass, string> = {
  muscle: 'Muscle',
  bone: 'Bone',
  fat: 'Fat',
  tendon: 'Tendon & cartilage',
  skin: 'Skin',
};
const TISSUE_COLOR: Record<TissueClass, string> = {
  muscle: '#f43f5e',
  bone: '#f1f5f9',
  fat: '#facc15',
  tendon: '#22d3ee',
  skin: '#c084fc',
};
const MAP_FILL: Record<Shape['tissue'], string> = {
  skin: TISSUE_COLOR.fat,
  muscle: TISSUE_COLOR.muscle,
  tendon: TISSUE_COLOR.tendon,
  cartilage: TISSUE_COLOR.tendon,
  bone: TISSUE_COLOR.bone,
  marrow: TISSUE_COLOR.bone,
};
const HIGHLIGHT_OF: Partial<Record<InspectId, string[]>> = {
  triceps: ['gastrocnemius', 'soleus'],
  gastrocnemius: ['gastrocnemius'],
  soleus: ['soleus'],
  achilles: ['achilles'],
  ankle: ['talus-cartilage', 'tibia-cartilage'],
  tibia: ['tibia'],
  talus: ['talus'],
  calcaneus: ['calcaneus'],
};
/** Where an inspector opened from a chapter (not a hotspot) points. */
const INSPECT_ANCHOR: Partial<Record<InspectId, Parameters<typeof anchor>[0]>> = {
  triceps: 'calf',
  gastrocnemius: 'gastrocnemius',
  soleus: 'soleus',
  achilles: 'achilles',
  ankle: 'ankle',
  tibia: 'tibia',
  talus: 'talus',
  calcaneus: 'calcaneus',
  'heel-pad': 'heel-pad',
  ball: 'ball',
};
const TICKS = [0, 20, 40, 60, 80];
const fmt1 = (v: number) => v.toFixed(1);

function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState<Size>({ w: 1280, h: 800 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

/** Screen layout: the band between the header and the transport where the model is framed. */
function frameBand({ w, h }: Size) {
  const compact = w < 760;
  return { top: compact ? 150 : 128, bottom: h - (compact ? 178 : 168) };
}

function makeProjector(cam: Camera, size: Size) {
  const band = frameBand(size);
  const s = Math.min((band.bottom - band.top) / cam.span, size.w / (cam.span * 0.7));
  const ox = size.w / 2;
  const oy = (band.top + band.bottom) / 2;
  return {
    s,
    toScreen: (p: Vec) => ({ x: ox + (p.x - cam.x) * s, y: oy - (p.y - cam.y) * s }),
    toModelX: (sx: number) => cam.x + (sx - ox) / s,
    viewBox: `${cam.x - ox / s} ${-(cam.y + oy / s)} ${size.w / s} ${size.h / s}`,
    frame: { x: cam.x - ox / s, y: cam.y - (size.h - oy) / s, width: size.w / s, height: size.h / s },
  };
}

function cameraFor(ch: Chapter, pose: Pose): Camera {
  const follow = ch.camera.span < 420 ? 0.6 : 0.3;
  return { x: ch.camera.x + pose.shankShift.x * follow, y: ch.camera.y + pose.shankShift.y * follow, span: ch.camera.span };
}

type Props = { lessonId: string; onClose: () => void };

/**
 * A guided, scrubbable lesson: the sagittal calf-raise model animates under chapter tabs, with
 * labels pinned to the moving anatomy, an inspector that reads live values off the model, a lever
 * overlay and a draggable tissue-map split.
 */
export function LessonViewer({ lessonId, onClose }: Props) {
  const lesson: Lesson = LESSON_BY_ID[lessonId];
  const stats: LessonStats = useMemo(() => ({ rest: poseAt(0), peak: poseAt(RAISE_PEAK) }), []);
  const reduced = useMemo(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false, []);
  const [stageRef, size] = useSize<HTMLDivElement>();
  const [chapterIdx, setChapterIdx] = useState(0);
  const chapter = lesson.chapters[chapterIdx];
  const compactRef = useRef(false);
  const [selected, setSelected] = useState<InspectId | null>(() => (window.innerWidth < 760 ? null : chapter.inspect));
  const [playing, setPlaying] = useState(!reduced);
  const [scrubbing, setScrubbing] = useState(false);
  const [heel, setHeel] = useState(reduced ? RAISE_PEAK : 0);
  const [live, setLive] = useState(0);
  // Divider position in model millimetres, so it stays on the same anatomy as the camera moves.
  const [splitX, setSplitX] = useState(-112);
  const [mass, setMass] = useState(70);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const pose = useMemo(() => poseAt(heel), [heel]);
  const scene = useMemo(() => buildScene(pose), [pose]);
  const [cam, setCam] = useState<Camera>(() => cameraFor(chapter, pose));

  // One clock drives the raise, the live timer and the camera glide.
  const clock = useRef({ t: 0, last: 0, playing, chapter, pose });
  clock.current.playing = playing;
  clock.current.chapter = chapter;
  clock.current.pose = pose;
  useEffect(() => {
    let raf = 0;
    const tick = (now: number) => {
      const c = clock.current;
      const dt = c.last ? Math.min(0.05, (now - c.last) / 1000) : 0;
      c.last = now;
      if (c.playing) {
        c.t += dt;
        setHeel(heelAtTime(c.t));
        setLive((v) => v + dt);
      }
      const target = cameraFor(c.chapter, c.pose);
      const k = reduced ? 1 : 1 - Math.exp(-dt * 5);
      setCam((prev) => {
        const next = { x: prev.x + (target.x - prev.x) * k, y: prev.y + (target.y - prev.y) * k, span: prev.span + (target.span - prev.span) * k };
        const settled = Math.abs(next.x - prev.x) + Math.abs(next.y - prev.y) + Math.abs(next.span - prev.span) < 0.01;
        return settled ? prev : next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduced]);

  const goTo = useCallback(
    (i: number) => {
      const n = lesson.chapters.length;
      const idx = ((i % n) + n) % n;
      setChapterIdx(idx);
      // On small screens the inspector would hide the model, so it waits for a tap.
      setSelected(compactRef.current && lesson.chapters[idx].overlay !== 'tissue' ? null : lesson.chapters[idx].inspect);
    },
    [lesson],
  );
  const togglePlay = useCallback(() => {
    setPlaying((p) => {
      if (!p) {
        // Resume the cycle from the current heel height on the rising half.
        const frac = Math.min(1, heelRef.current / RAISE_PEAK);
        clock.current.t = (Math.acos(1 - 2 * frac) / Math.PI) * 1.5;
      }
      return !p;
    });
  }, []);
  const heelRef = useRef(heel);
  heelRef.current = heel;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement && e.target.type !== 'range') return;
      if (e.key === 'Escape') {
        if (sourcesOpen) setSourcesOpen(false);
        else onClose();
      } else if (e.key === ' ') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowRight' && !(e.target instanceof HTMLInputElement)) goTo(chapterIdx + 1);
      else if (e.key === 'ArrowLeft' && !(e.target instanceof HTMLInputElement)) goTo(chapterIdx - 1);
      else if (/^[0-9]$/.test(e.key) && Number(e.key) < lesson.chapters.length) goTo(Number(e.key));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [chapterIdx, goTo, lesson, onClose, sourcesOpen, togglePlay]);

  const proj = makeProjector(cam, size);
  compactRef.current = size.w < 760;
  const band = frameBand(size);
  const isTissue = chapter.overlay === 'tissue';
  const splitScreen = proj.toScreen({ x: splitX, y: 0 }).x;
  const projRef = useRef(proj);
  projRef.current = proj;
  const highlight = new Set((selected && HIGHLIGHT_OF[selected]) || chapter.highlight || []);

  // The tissue count only runs in its chapter, on whole millimetres, so it stays cheap.
  const heelKey = Math.round(heel);
  const camKey = `${Math.round(cam.x)}:${Math.round(cam.y)}:${Math.round(cam.span)}:${size.w}:${size.h}`;
  const shares = useMemo<TissueShares | null>(
    () => (isTissue ? tissueShares(buildScene(poseAt(heelKey)), proj.frame, 70) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isTissue, heelKey, camKey],
  );

  const callouts = chapter.callouts.map((c) => {
    const at = proj.toScreen(anchor(c.anchor, pose));
    // Keep labels on screen: a label extends away from its anchor, so clamp its inner edge.
    const reach = 140;
    const x = c.dx < 0 ? Math.max(reach, at.x + c.dx) : Math.min(size.w - reach, at.x + c.dx);
    return { ...c, at, labelAt: { x, y: at.y + c.dy } };
  });
  const selectedAt = (() => {
    if (!selected) return null;
    const fromCallout = callouts.find((c) => c.inspect === selected);
    if (fromCallout) return fromCallout.at;
    const a = INSPECT_ANCHOR[selected];
    return a ? proj.toScreen(anchor(a, pose)) : null;
  })();

  const status = scrubbing ? 'Scrubbing' : playing ? 'Playing' : 'Paused';
  const zoom = 560 / cam.span;
  const degrees = toDegrees(pose.theta);

  const startSplitDrag = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const rect = stageRef.current!.getBoundingClientRect();
    const move = (ev: PointerEvent) => {
      const sx = Math.min(rect.width * 0.97, Math.max(rect.width * 0.03, ev.clientX - rect.left));
      setSplitX(projRef.current.toModelX(sx));
    };
    const up = () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  };

  return (
    <div className="lesson" role="dialog" aria-modal="true" aria-label={`Visual lesson: ${lesson.title}`}>
      <div className="lesson-stage" ref={stageRef}>
        <svg className="lesson-svg" viewBox={proj.viewBox} preserveAspectRatio="none" aria-hidden>
          <AnatomyDefs splitX={splitX} frame={proj.frame} />
          <ellipse cx={-60 + pose.shankShift.x * 0.4} cy={2} rx={170} ry={7} className="lesson-floor" />
          <g clipPath={isTissue ? 'url(#lesson-left)' : undefined}>
            <AnatomyLayer scene={scene} highlight={highlight} />
          </g>
          {isTissue && (
            <g clipPath="url(#lesson-right)">
              <TissueLayer scene={scene} />
            </g>
          )}
          {chapter.overlay === 'lever' && <LeverOverlay pose={pose} />}
        </svg>

        <svg className="lesson-leaders" width={size.w} height={size.h} aria-hidden>
          {callouts.map((c) => (
            <line key={c.anchor + c.label} x1={c.at.x} y1={c.at.y} x2={c.labelAt.x} y2={c.labelAt.y} />
          ))}
          {selected && selectedAt && size.w >= 760 && selectedAt.x < inspectorLeft(size) - 24 && (
            <polyline
              className="is-inspect"
              points={`${selectedAt.x},${selectedAt.y} ${inspectorLeft(size) - 18},${band.top + 34} ${inspectorLeft(size)},${band.top + 34}`}
            />
          )}
        </svg>

        {callouts.map((c) => (
          <button
            key={`m-${c.anchor}-${c.label}`}
            className={`lesson-marker ${c.inspect && c.inspect === selected ? 'is-on' : ''}`}
            style={{ left: c.at.x, top: c.at.y }}
            onClick={() => c.inspect && setSelected(selected === c.inspect ? null : c.inspect)}
            aria-label={`Inspect ${c.label}`}
          >
            <span aria-hidden>+</span>
          </button>
        ))}
        {callouts.map((c) => (
          <button
            key={`l-${c.anchor}-${c.label}`}
            className={`lesson-callout ${c.dx < 0 ? 'is-left' : ''}`}
            style={{ left: c.labelAt.x, top: c.labelAt.y }}
            onClick={() => c.inspect && setSelected(c.inspect)}
          >
            {c.label}
          </button>
        ))}

        {chapter.tags.includes('heel') && (
          <Tag at={proj.toScreen(anchor('heel-pad', pose))} dx={-30} dy={42}>
            heel {pose.heel.toFixed(0)} mm
          </Tag>
        )}
        {chapter.tags.includes('ratio') && (
          <Tag at={proj.toScreen(anchor('achilles', pose))} dx={70} dy={-34} accent>
            × {pose.tendonRatio.toFixed(2)} weight
          </Tag>
        )}
        {chapter.overlay === 'lever' && <LeverLabels pose={pose} toScreen={proj.toScreen} />}

        {isTissue && (
          <div className="lesson-split" style={{ left: splitScreen, top: band.top - 40, bottom: size.h - band.bottom }}>
            <span className="lesson-split-tag is-left">Anatomy</span>
            <span className="lesson-split-tag">Tissue map</span>
            <button
              className="lesson-split-handle"
              onPointerDown={startSplitDrag}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') setSplitX((v) => v - 8);
                if (e.key === 'ArrowRight') setSplitX((v) => v + 8);
              }}
              role="slider"
              aria-label="Tissue map divider"
              aria-valuetext={`${Math.round(splitX)} mm`}
            >
              <span aria-hidden>‹ ›</span>
            </button>
          </div>
        )}

        {selected && (
          <Inspector
            lesson={lesson}
            id={selected}
            pose={pose}
            stats={stats}
            shares={shares}
            mass={mass}
            onMass={setMass}
            size={size}
            band={band}
            onClose={() => setSelected(null)}
          />
        )}
      </div>

      <header className="lesson-head">
        <div className="lesson-intro">
          <div className="lesson-eyebrow">
            <span>Visual lesson</span>
            <span aria-hidden>·</span>
            <span>{lesson.subject}</span>
            <span aria-hidden>·</span>
            <b>
              {String(chapterIdx).padStart(2, '0')} {chapter.tab}
            </b>
          </div>
          <h2 className="lesson-title" key={chapter.id}>
            {chapter.title(stats)}
          </h2>
          <p className="lesson-body">{chapter.body(stats)}</p>
        </div>
        <div className="lesson-readout">
          <div className="lesson-chips">
            <span className={`lesson-live ${playing ? 'is-live' : ''}`}>
              <i aria-hidden /> LIVE {live.toFixed(1).padStart(4, '0')} s
            </span>
            <span className="lesson-angle">+{fmt1(degrees)}°</span>
            <button className="icon-btn glass lesson-icon" aria-label="Sources" onClick={() => setSourcesOpen(true)}>
              <InfoIcon size={16} />
            </button>
            <button className="icon-btn glass lesson-icon" aria-label="Close lesson" onClick={onClose}>
              <CloseIcon size={16} />
            </button>
          </div>
          <div className="lesson-mono">
            SAGITTAL · {chapter.focus} · ZOOM {zoom.toFixed(2)}×
          </div>
          <div className="lesson-mono is-accent">
            tendon {pose.tendonRatio.toFixed(2)}× weight · ΔL {pose.unitDelta.toFixed(0)} mm
          </div>
        </div>
      </header>

      <footer className="lesson-foot">
        <nav className="lesson-tabs" aria-label="Chapters">
          {lesson.chapters.map((c, i) => (
            <button key={c.id} className={`lesson-tab ${i === chapterIdx ? 'is-on' : ''}`} onClick={() => goTo(i)} aria-current={i === chapterIdx}>
              <span className="lesson-tab-n">{String(i).padStart(2, '0')}</span>
              {c.tab}
            </button>
          ))}
        </nav>
        <div className="lesson-transport glass">
          <button className="lesson-play" onClick={togglePlay} aria-label={playing ? 'Pause' : 'Play'}>
            {playing ? <PauseIcon size={18} /> : <PlayIcon size={18} />}
          </button>
          <div className="lesson-clip">
            <b>{lesson.subject}</b>
            <span>{status}</span>
          </div>
          <div className="lesson-scrub">
            <input
              type="range"
              min={0}
              max={HEEL_LIMIT}
              step={0.5}
              value={heel}
              aria-label="Heel lift in millimetres"
              style={{ '--p': `${(heel / HEEL_LIMIT) * 100}%` } as CSSProperties}
              onPointerDown={() => {
                setPlaying(false);
                setScrubbing(true);
              }}
              onPointerUp={() => setScrubbing(false)}
              onBlur={() => setScrubbing(false)}
              onChange={(e) => {
                setPlaying(false);
                setHeel(Number(e.target.value));
              }}
            />
            <div className="lesson-ticks" aria-hidden>
              {TICKS.map((t) => (
                <span key={t} style={{ left: `${(t / HEEL_LIMIT) * 100}%` }}>
                  {t}
                </span>
              ))}
              <span className="lesson-ticks-unit">mm</span>
            </div>
          </div>
          <div className="lesson-heel">
            <span>Heel</span>
            <b className="tabular">{heel.toFixed(0)} mm</b>
          </div>
        </div>
      </footer>

      {sourcesOpen && <SourcesSheet lesson={lesson} onClose={() => setSourcesOpen(false)} />}
    </div>
  );
}

// ─────────────────────────── Drawing ───────────────────────────

function AnatomyDefs({ splitX, frame }: { splitX: number; frame: { x: number; y: number; width: number; height: number } }) {
  const top = -(frame.y + frame.height);
  return (
    <defs>
      <linearGradient id="lesson-fat" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stopColor="#e7b54c" />
        <stop offset="1" stopColor="#c98f2c" />
      </linearGradient>
      <linearGradient id="lesson-muscle" x1="0" x2="1">
        <stop offset="0" stopColor="#7d1a2b" />
        <stop offset="0.55" stopColor="#a52a3c" />
        <stop offset="1" stopColor="#8a2033" />
      </linearGradient>
      <linearGradient id="lesson-muscle-deep" x1="0" x2="1">
        <stop offset="0" stopColor="#6c1726" />
        <stop offset="1" stopColor="#8d2536" />
      </linearGradient>
      <linearGradient id="lesson-bone" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stopColor="#f6ecd8" />
        <stop offset="1" stopColor="#dcc7a6" />
      </linearGradient>
      <radialGradient id="lesson-marrow">
        <stop offset="0" stopColor="#d98a86" />
        <stop offset="1" stopColor="#a54d55" />
      </radialGradient>
      <linearGradient id="lesson-tendon" x1="0" x2="1">
        <stop offset="0" stopColor="#efe9dc" />
        <stop offset="0.5" stopColor="#fbf7ee" />
        <stop offset="1" stopColor="#d9cfbb" />
      </linearGradient>
      <pattern id="lesson-fibres" width="2.6" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(-3)">
        <path d="M0.5 0V12" stroke="#000" strokeOpacity="0.28" strokeWidth="0.5" />
        <path d="M1.8 0V12" stroke="#fff" strokeOpacity="0.06" strokeWidth="0.4" />
      </pattern>
      <pattern id="lesson-spongy" width="5" height="5" patternUnits="userSpaceOnUse">
        <circle cx="1.5" cy="1.5" r="1.1" fill="none" stroke="#a88a62" strokeOpacity="0.35" strokeWidth="0.35" />
        <circle cx="4" cy="3.8" r="0.8" fill="none" stroke="#a88a62" strokeOpacity="0.3" strokeWidth="0.3" />
      </pattern>
      <filter id="lesson-glow" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="2.2" in="SourceAlpha" result="b" />
        <feFlood floodColor="#2dd4bf" floodOpacity="0.85" />
        <feComposite in2="b" operator="in" />
        <feMerge>
          <feMergeNode />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
      <clipPath id="lesson-left">
        <rect x={frame.x - 10} y={top - 10} width={Math.max(0, splitX - frame.x + 10)} height={frame.height + 20} />
      </clipPath>
      <clipPath id="lesson-right">
        <rect x={splitX} y={top - 10} width={Math.max(0, frame.x + frame.width - splitX + 10)} height={frame.height + 20} />
      </clipPath>
    </defs>
  );
}

const FILL: Record<Shape['tissue'], string> = {
  skin: 'url(#lesson-fat)',
  muscle: 'url(#lesson-muscle)',
  tendon: 'url(#lesson-tendon)',
  cartilage: '#d4ecf6',
  bone: 'url(#lesson-bone)',
  marrow: 'url(#lesson-marrow)',
};

function AnatomyLayer({ scene, highlight }: { scene: Shape[]; highlight: Set<string> }) {
  return (
    <g className="lesson-anatomy">
      {scene.map((s) => {
        const d = smoothPath(s.points);
        const deep = s.id === 'soleus' || s.id === 'fhl' || s.id === 'plantar-muscle';
        const fill = deep ? 'url(#lesson-muscle-deep)' : FILL[s.tissue];
        return (
          <g key={s.id} className={`t-${s.tissue} ${highlight.has(s.id) ? 'is-hl' : ''}`} filter={highlight.has(s.id) ? 'url(#lesson-glow)' : undefined}>
            <path d={d} fill={fill} />
            {s.tissue === 'muscle' && <path d={d} fill="url(#lesson-fibres)" />}
            {s.tissue === 'bone' && <path d={d} fill="url(#lesson-spongy)" />}
          </g>
        );
      })}
    </g>
  );
}

function TissueLayer({ scene }: { scene: Shape[] }) {
  return (
    <g className="lesson-tissuemap">
      {scene.map((s) => (
        <path key={s.id} d={smoothPath(s.points)} fill={MAP_FILL[s.tissue]} className={s.tissue === 'skin' ? 'is-skin' : undefined} />
      ))}
    </g>
  );
}

const svgPt = (p: Vec) => ({ x: p.x, y: -p.y });

function LeverOverlay({ pose }: { pose: Pose }) {
  const a = svgPt(pose.ankle);
  const foot = svgPt(momentArmFoot(pose));
  const ballTop = svgPt({ x: pose.ball.x, y: pose.ankle.y });
  const ball = svgPt(pose.ball);
  const pull = anchor('tendon-pull', pose);
  const pullLen = 26 * pose.tendonRatio;
  const pullEnd = svgPt({ x: pull.x + pose.along.x * pullLen, y: pull.y + pose.along.y * pullLen });
  const p0 = svgPt(pull);
  return (
    <g className="lesson-lever">
      <line className="arm-tendon" x1={a.x} y1={a.y} x2={foot.x} y2={foot.y} />
      <line className="arm-ball" x1={a.x} y1={a.y} x2={ballTop.x} y2={ballTop.y} />
      <line className="arm-drop" x1={ballTop.x} y1={ballTop.y} x2={ball.x} y2={ball.y} />
      <line className="force-tendon" x1={p0.x} y1={p0.y} x2={pullEnd.x} y2={pullEnd.y} />
      <line className="force-ground" x1={ball.x} y1={ball.y + 2} x2={ball.x} y2={ball.y - 26} />
      <circle className="pivot" cx={a.x} cy={a.y} r={4.5} />
    </g>
  );
}

function LeverLabels({ pose, toScreen }: { pose: Pose; toScreen: (p: Vec) => Vec }) {
  const mid = (p: Vec, q: Vec) => ({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 });
  const arm = toScreen(mid(pose.ankle, momentArmFoot(pose)));
  const lever = toScreen(mid(pose.ankle, { x: pose.ball.x, y: pose.ankle.y }));
  return (
    <>
      <Tag at={arm} dx={0} dy={-18} tone="violet">
        {(pose.momentArm / 10).toFixed(1)} cm
      </Tag>
      <Tag at={lever} dx={0} dy={-18} tone="teal">
        {(pose.forefootLever / 10).toFixed(1)} cm
      </Tag>
    </>
  );
}

function Tag({ at, dx, dy, children, accent, tone }: { at: Vec; dx: number; dy: number; children: ReactNode; accent?: boolean; tone?: 'violet' | 'teal' }) {
  return (
    <span className={`lesson-tag ${accent ? 'is-accent' : ''} ${tone ? `is-${tone}` : ''}`} style={{ left: at.x + dx, top: at.y + dy }}>
      {children}
    </span>
  );
}

// ─────────────────────────── Inspector ───────────────────────────

type InspectorProps = {
  lesson: Lesson;
  id: InspectId;
  pose: Pose;
  stats: LessonStats;
  shares: TissueShares | null;
  mass: number;
  onMass: (kg: number) => void;
  size: Size;
  band: { top: number; bottom: number };
  onClose: () => void;
};

const CARD_W = 268;
const inspectorLeft = (size: Size) => size.w - 28 - CARD_W;

function Inspector({ lesson, id, pose, stats, shares, mass, onMass, size, band, onClose }: InspectorProps) {
  const entry = lesson.inspector[id];
  const compact = size.w < 760;
  let style: CSSProperties;
  if (compact) style = { left: 12, right: 12, bottom: size.h - band.bottom + 8 };
  else style = { left: inspectorLeft(size), top: band.top + 4 };
  const force = pose.tendonRatio * mass * 9.81;
  const metrics: [string, string][] = (() => {
    switch (id) {
      case 'triceps':
        return [
          ['unit length', `${pose.unitDelta.toFixed(0)} mm`],
          ['tendon force', `${pose.tendonRatio.toFixed(2)}× weight`],
        ];
      case 'gastrocnemius':
        return [['belly length', `${(pose.bellyLength - stats.rest.bellyLength).toFixed(0)} mm`]];
      case 'soleus':
        return [['shortening', `${pose.unitDelta.toFixed(0)} mm`]];
      case 'achilles':
        return [
          ['lever', `${(pose.momentArm / 10).toFixed(1)} cm`],
          ['heel', `${pose.heel.toFixed(0)} mm`],
        ];
      case 'ankle':
      case 'talus':
        return [
          ['plantarflexion', `+${toDegrees(pose.theta).toFixed(1)}°`],
          ['heel', `${pose.heel.toFixed(0)} mm`],
        ];
      case 'lever':
        return [
          ['ankle → ball', `${(pose.forefootLever / 10).toFixed(1)} cm`],
          ['ankle → tendon', `${(pose.momentArm / 10).toFixed(1)} cm`],
          ['tendon pulls', `${pose.tendonRatio.toFixed(2)}× weight`],
          [`at ${mass} kg`, `${(force / 1000).toFixed(2)} kN`],
        ];
      case 'tibia':
        return [['shin rise', `${pose.shankShift.y.toFixed(0)} mm`]];
      case 'calcaneus':
      case 'heel-pad':
        return [['heel', `${pose.heel.toFixed(0)} mm`]];
      case 'ball':
        return [['to ankle', `${(pose.forefootLever / 10).toFixed(1)} cm`]];
      case 'tissue':
        return [];
    }
  })();
  return (
    <aside className="lesson-inspector glass" style={style} aria-live="polite">
      <div className="lesson-inspector-top">
        <span>Inspector</span>
        <button onClick={onClose} aria-label="Close inspector">
          <CloseIcon size={12} />
        </button>
      </div>
      <h3>{entry.title}</h3>
      <p>{entry.blurb}</p>
      {metrics.length > 0 && (
        <dl className="lesson-metrics">
          {metrics.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd className="tabular">{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {id === 'achilles' && <Gauge value={pose.momentArm / 10} min={4} max={8} unit="cm" mark="rest" markValue={stats.rest.momentArm / 10} />}
      {(id === 'ankle' || id === 'talus') && <AngleDial degrees={toDegrees(pose.theta)} />}
      {id === 'lever' && (
        <>
          <LeverBar pose={pose} />
          <label className="lesson-mass">
            <span>Body mass</span>
            <input type="range" min={40} max={120} step={1} value={mass} onChange={(e) => onMass(Number(e.target.value))} style={{ '--p': `${((mass - 40) / 80) * 100}%` } as CSSProperties} />
            <b className="tabular">{mass} kg</b>
          </label>
        </>
      )}
      {(id === 'triceps' || id === 'gastrocnemius') && <Gauge value={pose.bellyLength / stats.rest.bellyLength * 100} min={90} max={100} unit="%" mark="rest" markValue={100} label="belly length vs standing" />}
      {id === 'tissue' && shares && (
        <ul className="lesson-shares">
          {TISSUE_CLASSES.map((k) => (
            <li key={k}>
              <i style={{ background: TISSUE_COLOR[k] }} />
              <span>{TISSUE_LABEL[k]}</span>
              <b className="tabular">{(shares[k] * 100).toFixed(0)}%</b>
            </li>
          ))}
        </ul>
      )}
      <div className="lesson-inspector-foot">
        <CertaintyBadge certainty={entry.certainty} />
      </div>
    </aside>
  );
}

function Gauge({ value, min, max, unit, mark, markValue, label }: { value: number; min: number; max: number; unit: string; mark: string; markValue: number; label?: string }) {
  const pct = (v: number) => `${Math.min(100, Math.max(0, ((v - min) / (max - min)) * 100))}%`;
  return (
    <div className="lesson-gauge">
      <div className="lesson-gauge-track">
        <span className="lesson-gauge-fill" style={{ width: pct(value) }} />
        <span className="lesson-gauge-mark" style={{ left: pct(markValue) }} title={mark} />
      </div>
      <div className="lesson-gauge-scale">
        <span>
          {min} {unit}
        </span>
        <span>{label ?? mark}</span>
        <span>
          {max} {unit}
        </span>
      </div>
    </div>
  );
}

function AngleDial({ degrees }: { degrees: number }) {
  const r = 30;
  const a = (Math.min(30, degrees) * Math.PI) / 180;
  const end = { x: 6 + r * Math.cos(a), y: 40 - r * Math.sin(a) };
  return (
    <svg className="lesson-dial" viewBox="0 0 120 48" aria-hidden>
      <path d={`M6 40 H${6 + r + 8}`} className="base" />
      <path d={`M${6 + r} 40 A${r} ${r} 0 0 0 ${end.x} ${end.y}`} className="arc" />
      <path d={`M6 40 L${6 + (r + 8) * Math.cos(a)} ${40 - (r + 8) * Math.sin(a)}`} className="foot" />
      <text x={52} y={26}>
        +{degrees.toFixed(0)}°
      </text>
      <text x={52} y={40} className="dim">
        foot points down
      </text>
    </svg>
  );
}

function LeverBar({ pose }: { pose: Pose }) {
  const total = pose.momentArm + pose.forefootLever;
  const p = (pose.momentArm / total) * 100;
  return (
    <div className="lesson-leverbar">
      <div className="lesson-leverbar-track">
        <span className="tendon" style={{ width: `${p}%` }} />
        <span className="ball" style={{ left: `${p}%`, width: `${100 - p}%` }} />
        <span className="pivot" style={{ left: `${p}%` }} />
      </div>
      <div className="lesson-gauge-scale">
        <span>tendon</span>
        <span>ankle</span>
        <span>ball</span>
      </div>
    </div>
  );
}

function SourcesSheet({ lesson, onClose }: { lesson: Lesson; onClose: () => void }) {
  const ids = [...new Set(lesson.facts.flatMap((f) => f.refIds))];
  return (
    <div className="lesson-sources-wrap" onClick={onClose}>
      <section className="lesson-sources glass" onClick={(e) => e.stopPropagation()} aria-label="Lesson sources">
        <div className="lesson-inspector-top">
          <span>About this lesson</span>
          <button onClick={onClose} aria-label="Close sources">
            <CloseIcon size={12} />
          </button>
        </div>
        <h3>{lesson.title}</h3>
        <p>
          The drawing is an original schematic. Every number is measured on it as it moves: heel rise sets the ankle angle, and the lever, tendon force and
          tissue shares are read off the posed shapes.
        </p>
        <ul className="lesson-facts">
          {lesson.facts.map((f) => (
            <li key={f.label}>
              <div>
                <b>{f.label}</b>
                <CertaintyBadge certainty={f.certainty} />
              </div>
              <span>{f.value}</span>
            </li>
          ))}
        </ul>
        <ReferenceList ids={ids} numbered />
        <p className="lesson-cycle-note">One raise takes {RAISE_CYCLE.toFixed(1)} s in the animation. Keys: space plays or pauses, arrows change chapter, Esc closes.</p>
      </section>
    </div>
  );
}
