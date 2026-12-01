import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { MOTION_CYCLE, motionAtTime, type ModuleTour } from '../core/lessons/moduleTour';
import { CloseIcon, InfoIcon, PauseIcon, PlayIcon } from './icons';
import { CertaintyBadge, ReferenceList } from './scienceBits';

type Vec = { x: number; y: number };

type Props = {
  tour: ModuleTour;
  chapter: number;
  onChapter: (i: number) => void;
  motion: number;
  onMotion: (v: number) => void;
  playing: boolean;
  onPlaying: (on: boolean) => void;
  /** Where a callout target is on screen (client pixels), or null when it is not drawn. */
  screenPos: (target: string) => Vec | null;
  onClose: () => void;
  /** Optional extra control for the header, e.g. a link to a related lesson. */
  extra?: ReactNode;
};

const CARD_W = 268;
const TICKS = [0, 25, 50, 75, 100];

/**
 * The guided-lesson layer drawn over a live 3D module: chapter tabs, a play/scrub transport for
 * the module's motion, labels pinned to structures as the camera moves, and a docked inspector.
 * It only presents; the viewer underneath applies each chapter to its own engine.
 */
export function ModuleLesson({ tour, chapter, onChapter, motion, onMotion, playing, onPlaying, screenPos, onClose, extra }: Props) {
  const ch = tour.chapters[chapter];
  const [size, setSize] = useState({ w: window.innerWidth, h: window.innerHeight });
  const [points, setPoints] = useState<(Vec | null)[]>([]);
  const [live, setLive] = useState(0);
  const [scrubbing, setScrubbing] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(false);

  const latest = useRef({ ch, playing, motion, screenPos, onMotion });
  latest.current = { ch, playing, motion, screenPos, onMotion };
  const clock = useRef(0);

  useEffect(() => {
    const onResize = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // One loop: advance the motion while playing and follow the labelled structures on screen.
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      const l = latest.current;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      if (l.playing) {
        clock.current += dt;
        l.onMotion(motionAtTime(clock.current));
        setLive((v) => v + dt);
      }
      const next = l.ch.callouts.map((c) => {
        const p = l.screenPos(c.target);
        return p && p.x > 0 && p.y > 0 && p.x < window.innerWidth && p.y < window.innerHeight ? p : null;
      });
      setPoints((prev) =>
        prev.length === next.length && prev.every((p, i) => (p && next[i] ? Math.abs(p.x - next[i]!.x) + Math.abs(p.y - next[i]!.y) < 0.5 : p === next[i])) ? prev : next,
      );
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const togglePlay = () => {
    if (!playing) {
      // Resume on the outward half of the cycle from the current value.
      const frac = Math.min(1, motion / 100);
      clock.current = (Math.acos(1 - 2 * frac) / Math.PI) * 2;
    }
    onPlaying(!playing);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement && e.target.type !== 'range') return;
      const n = tour.chapters.length;
      if (e.key === 'Escape') {
        if (sourcesOpen) setSourcesOpen(false);
        else onClose();
      } else if (e.key === ' ') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowRight' && !(e.target instanceof HTMLInputElement)) onChapter((chapter + 1) % n);
      else if (e.key === 'ArrowLeft' && !(e.target instanceof HTMLInputElement)) onChapter((chapter - 1 + n) % n);
      else if (/^[0-9]$/.test(e.key) && Number(e.key) < n) onChapter(Number(e.key));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const compact = size.w < 760;
  const bandTop = compact ? 150 : 128;
  const cardLeft = size.w - 28 - CARD_W;
  const labelled = ch.callouts.map((c, i) => {
    const at = points[i];
    if (!at) return null;
    // Labels go to whichever side has more room, then clamp to the screen.
    const left = at.x > size.w / 2 ? false : true;
    const dx = left ? -110 : 110;
    const reach = compact ? 166 : 236;
    const x = left ? Math.max(reach, at.x + dx) : Math.min((compact ? size.w : cardLeft - 20) - reach, at.x + dx);
    return { ...c, at, labelAt: { x, y: at.y - 34 + i * 30 }, left };
  });
  // Keep labels on the same side at least one label height apart.
  for (const side of [true, false]) {
    const row = labelled.filter((c): c is NonNullable<typeof c> => !!c && c.left === side).sort((a, b) => a.labelAt.y - b.labelAt.y);
    for (let k = 1; k < row.length; k++) {
      if (row[k].labelAt.y - row[k - 1].labelAt.y < 34) row[k].labelAt.y = row[k - 1].labelAt.y + 34;
    }
  }
  const leaderFrom = labelled.find(Boolean)?.at ?? null;
  const status = scrubbing ? 'Scrubbing' : playing ? 'Playing' : 'Paused';
  const ids = [...new Set(tour.chapters.flatMap((c) => c.inspect.refIds))];

  return (
    <div className="module-lesson" role="region" aria-label={`Visual lesson: ${tour.subject}`}>
      <div className="module-lesson-fade" aria-hidden />
      <svg className="lesson-leaders" width={size.w} height={size.h} aria-hidden>
        {labelled.map((c) => c && <line key={c.target} x1={c.at.x} y1={c.at.y} x2={c.labelAt.x} y2={c.labelAt.y} />)}
        {leaderFrom && !compact && leaderFrom.x < cardLeft - 24 && (
          <polyline className="is-inspect" points={`${leaderFrom.x},${leaderFrom.y} ${cardLeft - 18},${bandTop + 34} ${cardLeft},${bandTop + 34}`} />
        )}
      </svg>
      {labelled.map(
        (c) =>
          c && (
            <span key={`m-${c.target}`} className="lesson-marker is-static" style={{ left: c.at.x, top: c.at.y }} aria-hidden>
              <span>+</span>
            </span>
          ),
      )}
      {labelled.map(
        (c) =>
          c && (
            <span key={`l-${c.target}`} className={`lesson-callout is-static ${c.left ? 'is-left' : ''}`} style={{ left: c.labelAt.x, top: c.labelAt.y }}>
              {c.label}
            </span>
          ),
      )}

      <header className="lesson-head">
        <div className="lesson-intro">
          <div className="lesson-eyebrow">
            <span>Visual lesson</span>
            <span aria-hidden>·</span>
            <span>{tour.subject}</span>
            <span aria-hidden>·</span>
            <b>
              {String(chapter).padStart(2, '0')} {ch.tab}
            </b>
          </div>
          <h2 className="lesson-title" key={ch.id}>
            {ch.title}
          </h2>
          <p className="lesson-body">{ch.body}</p>
        </div>
        <div className="lesson-readout">
          <div className="lesson-chips">
            <span className={`lesson-live ${playing ? 'is-live' : ''}`}>
              <i aria-hidden /> LIVE {live.toFixed(1).padStart(4, '0')} s
            </span>
            <span className="lesson-angle">{motion.toFixed(0)}%</span>
            {extra}
            <button className="icon-btn glass lesson-icon" aria-label="Sources" onClick={() => setSourcesOpen(true)}>
              <InfoIcon size={16} />
            </button>
            <button className="icon-btn glass lesson-icon" aria-label="Close lesson" onClick={onClose}>
              <CloseIcon size={16} />
            </button>
          </div>
          <div className="lesson-mono">3D · {ch.focus} · DRAG TO ORBIT</div>
          <div className="lesson-mono is-accent">
            {tour.motion.label.toLowerCase()} {motion.toFixed(0)}% · {ch.callouts.length} labelled
          </div>
        </div>
      </header>

      <aside
        className="lesson-inspector glass"
        style={compact ? { left: 12, right: 12, bottom: 178 } : { left: cardLeft, top: bandTop + 4 }}
        key={`${ch.id}-card`}
        aria-live="polite"
      >
        <div className="lesson-inspector-top">
          <span>
            {ch.inspect.swatch && <i className="lesson-swatch" style={{ background: ch.inspect.swatch }} />}
            {ch.inspect.kicker}
          </span>
        </div>
        <h3>{ch.inspect.title}</h3>
        <p>{ch.inspect.blurb}</p>
        {ch.inspect.metrics && (
          <dl className="lesson-metrics">
            {ch.inspect.metrics.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd className="tabular">{v}</dd>
              </div>
            ))}
          </dl>
        )}
        {ch.inspect.certainty && (
          <div className="lesson-inspector-foot">
            <CertaintyBadge certainty={ch.inspect.certainty} />
          </div>
        )}
      </aside>

      <footer className="lesson-foot">
        <nav className="lesson-tabs module-tabs" aria-label="Chapters" style={{ '--n': tour.chapters.length } as CSSProperties}>
          {tour.chapters.map((c, i) => (
            <button key={c.id} className={`lesson-tab ${i === chapter ? 'is-on' : ''}`} onClick={() => onChapter(i)} aria-current={i === chapter} title={c.tab}>
              <span className="lesson-tab-n">{String(i).padStart(2, '0')}</span>
              <span className="lesson-tab-text">{c.tab}</span>
            </button>
          ))}
        </nav>
        <div className="lesson-transport glass">
          <button className="lesson-play" onClick={togglePlay} aria-label={playing ? 'Pause' : 'Play'}>
            {playing ? <PauseIcon size={18} /> : <PlayIcon size={18} />}
          </button>
          <div className="lesson-clip">
            <b>{tour.motion.label}</b>
            <span>{status}</span>
          </div>
          <div className="lesson-scrub">
            <input
              type="range"
              min={0}
              max={100}
              step={0.5}
              value={motion}
              aria-label={`${tour.motion.label} in percent`}
              style={{ '--p': `${motion}%` } as CSSProperties}
              onPointerDown={() => {
                onPlaying(false);
                setScrubbing(true);
              }}
              onPointerUp={() => setScrubbing(false)}
              onBlur={() => setScrubbing(false)}
              onChange={(e) => {
                onPlaying(false);
                onMotion(Number(e.target.value));
              }}
            />
            <div className="lesson-ticks" aria-hidden>
              {TICKS.map((t) => (
                <span key={t} style={{ left: `${t}%` }}>
                  {t}
                </span>
              ))}
              <span className="lesson-ticks-unit">%</span>
            </div>
          </div>
          <div className="lesson-heel">
            <span>{tour.motion.label}</span>
            <b className="tabular">{motion.toFixed(0)}%</b>
          </div>
        </div>
      </footer>

      {sourcesOpen && (
        <div className="lesson-sources-wrap" onClick={() => setSourcesOpen(false)}>
          <section className="lesson-sources glass" onClick={(e) => e.stopPropagation()} aria-label="Lesson sources">
            <div className="lesson-inspector-top">
              <span>About this lesson</span>
              <button onClick={() => setSourcesOpen(false)} aria-label="Close sources">
                <CloseIcon size={12} />
              </button>
            </div>
            <h3>{tour.subject}</h3>
            <p>
              This lesson is built from the module’s own data: its systems, structures, facts and sources. The 3D model is the same one the
              module shows; you can still drag to orbit and scroll to zoom. {tour.motion.label} plays from “{tour.motion.from}” to “
              {tour.motion.to}” over {MOTION_CYCLE} s.
            </p>
            <ReferenceList ids={ids} numbered />
            <p className="lesson-cycle-note">Keys: space plays or pauses, arrows change chapter, Esc closes.</p>
          </section>
        </div>
      )}
    </div>
  );
}
