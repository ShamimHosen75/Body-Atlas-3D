import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { MESOZOIC, buildFactTour, type FactChapter, type FactVisual } from '../core/lessons/moduleTour';
import type { Specimen } from '../core/types';
import { ATLAS_BY_ID } from '../data/atlases';
import { AtlasIcon } from './atlasIcon';
import { CloseIcon, InfoIcon, PauseIcon, PlayIcon } from './icons';
import { CertaintyBadge, ReferenceList, StatusBadge } from './scienceBits';

/** Seconds each chapter plays for. */
const CHAPTER_SECONDS = 6;
const PERSON_M = 1.75;

type Props = { specimen: Specimen; onClose: () => void };

/**
 * Visual lesson for a module that has no licensed 3D model. It animates what the module holds:
 * classification, a time range on the Mesozoic chart, a length next to a person, and each cited
 * fact. The animal itself is never drawn, so nothing is shown under the wrong name.
 */
export function FactLesson({ specimen, onClose }: Props) {
  const atlas = ATLAS_BY_ID[specimen.atlasId];
  const tour = useMemo(() => buildFactTour(specimen, atlas.name), [specimen, atlas]);
  const n = tour.chapters.length;
  const reduced = useMemo(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false, []);
  // Playhead across the whole lesson, 0–1. Each chapter owns an equal slice of it.
  const [head, setHead] = useState(0);
  const [playing, setPlaying] = useState(!reduced);
  const [scrubbing, setScrubbing] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const live = useRef(0);
  const playingRef = useRef(playing);
  playingRef.current = playing;

  useEffect(() => {
    setHead(0);
  }, [specimen]);
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      if (playingRef.current) {
        live.current += dt;
        setHead((h) => (h + dt / (CHAPTER_SECONDS * n)) % 1);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [n]);

  const chapter = Math.min(n - 1, Math.floor(head * n));
  const local = Math.min(1, head * n - chapter);
  // Visuals build over the first 60% of a chapter, then hold.
  const p = reduced ? 1 : Math.min(1, local / 0.6);
  const ch = tour.chapters[chapter];
  const goTo = (i: number) => setHead((((i % n) + n) % n) / n + 0.0001);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement && e.target.type !== 'range') return;
      if (e.key === 'Escape') {
        if (sourcesOpen) setSourcesOpen(false);
        else onClose();
      } else if (e.key === ' ') {
        e.preventDefault();
        setPlaying((v) => !v);
      } else if (e.key === 'ArrowRight' && !(e.target instanceof HTMLInputElement)) goTo(chapter + 1);
      else if (e.key === 'ArrowLeft' && !(e.target instanceof HTMLInputElement)) goTo(chapter - 1);
      else if (/^[0-9]$/.test(e.key) && Number(e.key) < n) goTo(Number(e.key));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const status = scrubbing ? 'Scrubbing' : playing ? 'Playing' : 'Paused';
  const ids = [...new Set([...specimen.refIds, ...specimen.facts.flatMap((f) => f.refIds)])];

  return (
    <div className="lesson fact-lesson" role="dialog" aria-modal="true" aria-label={`Visual lesson: ${specimen.commonName}`} style={{ '--c': atlas.accent } as CSSProperties}>
      <div className="fact-stage" key={ch.id}>
        <Visual visual={ch.visual} p={p} specimen={specimen} chapter={ch} />
      </div>

      <header className="lesson-head">
        <div className="lesson-intro">
          <div className="lesson-eyebrow">
            <span>Visual lesson</span>
            <span aria-hidden>·</span>
            <span>{atlas.name}</span>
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
              <i aria-hidden /> LIVE {live.current.toFixed(1).padStart(4, '0')} s
            </span>
            <span className="lesson-angle">
              {chapter + 1}/{n}
            </span>
            <button className="icon-btn glass lesson-icon" aria-label="Sources" onClick={() => setSourcesOpen(true)}>
              <InfoIcon size={16} />
            </button>
            <button className="icon-btn glass lesson-icon" aria-label="Close lesson" onClick={onClose}>
              <CloseIcon size={16} />
            </button>
          </div>
          <div className="lesson-mono">FACT SHEET · {ch.focus} · NO 3D MODEL</div>
          <div className="lesson-mono is-accent">
            {specimen.facts.length} cited fact{specimen.facts.length === 1 ? '' : 's'} · {ids.length} source{ids.length === 1 ? '' : 's'}
          </div>
        </div>
      </header>

      {(ch.certainty || ch.refIds.length > 0) && (
        <aside className="lesson-inspector glass fact-inspector" key={`${ch.id}-card`}>
          <div className="lesson-inspector-top">
            <span>Inspector</span>
          </div>
          <h3>{ch.title}</h3>
          <p>{ch.body}</p>
          <dl className="lesson-metrics">
            <div>
              <dt>sources</dt>
              <dd className="tabular">{ch.refIds.length}</dd>
            </div>
          </dl>
          {ch.certainty && (
            <div className="lesson-inspector-foot">
              <CertaintyBadge certainty={ch.certainty} />
            </div>
          )}
        </aside>
      )}

      <footer className="lesson-foot">
        <nav className="lesson-tabs module-tabs" aria-label="Chapters" style={{ '--n': n } as CSSProperties}>
          {tour.chapters.map((c, i) => (
            <button key={c.id} className={`lesson-tab ${i === chapter ? 'is-on' : ''}`} onClick={() => goTo(i)} aria-current={i === chapter} title={c.tab}>
              <span className="lesson-tab-n">{String(i).padStart(2, '0')}</span>
              <span className="lesson-tab-text">{c.tab}</span>
              {i === chapter && <span className="lesson-tab-progress" style={{ width: `${local * 100}%` }} />}
            </button>
          ))}
        </nav>
        <div className="lesson-transport glass">
          <button className="lesson-play" onClick={() => setPlaying((v) => !v)} aria-label={playing ? 'Pause' : 'Play'}>
            {playing ? <PauseIcon size={18} /> : <PlayIcon size={18} />}
          </button>
          <div className="lesson-clip">
            <b>{specimen.commonName}</b>
            <span>{status}</span>
          </div>
          <div className="lesson-scrub">
            <input
              type="range"
              min={0}
              max={99.9}
              step={0.1}
              value={head * 100}
              aria-label="Lesson progress in percent"
              style={{ '--p': `${head * 100}%` } as CSSProperties}
              onPointerDown={() => {
                setPlaying(false);
                setScrubbing(true);
              }}
              onPointerUp={() => setScrubbing(false)}
              onBlur={() => setScrubbing(false)}
              onChange={(e) => {
                setPlaying(false);
                setHead(Number(e.target.value) / 100);
              }}
            />
            <div className="lesson-ticks" aria-hidden>
              {tour.chapters.map((c, i) => (
                <span key={c.id} style={{ left: `${(i / n) * 100}%` }}>
                  {String(i).padStart(2, '0')}
                </span>
              ))}
            </div>
          </div>
          <div className="lesson-heel">
            <span>Lesson</span>
            <b className="tabular">{Math.round(head * 100)}%</b>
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
            <h3>{specimen.commonName}</h3>
            <p>
              No licence-verified 3D model of this species is integrated yet, so the lesson animates only what the module holds: its
              classification and its cited facts. Lengths are drawn to scale next to an adult person of about {PERSON_M} m.
            </p>
            {ids.length > 0 ? <ReferenceList ids={ids} numbered /> : <p>This module has no cited facts yet.</p>}
            <p className="lesson-cycle-note">Keys: space plays or pauses, arrows change chapter, Esc closes.</p>
          </section>
        </div>
      )}
    </div>
  );
}

function Visual({ visual, p, specimen, chapter }: { visual: FactVisual; p: number; specimen: Specimen; chapter: FactChapter }) {
  const atlas = ATLAS_BY_ID[specimen.atlasId];
  switch (visual.kind) {
    case 'intro':
      return (
        <div className="fv-intro" style={{ '--p': p } as CSSProperties}>
          <div className="fv-ring">
            <AtlasIcon name={atlas.icon} size={64} />
          </div>
          <p className="fv-name">{specimen.commonName}</p>
          {specimen.scientificName && <p className="fv-sci">{specimen.scientificName}</p>}
          <StatusBadge status={specimen.status} />
        </div>
      );
    case 'taxonomy':
      return (
        <ol className="fv-tree">
          {visual.ranks.map((r, i) => {
            const on = p >= (i + 0.5) / visual.ranks.length;
            return (
              <li key={`${r.rank}-${r.name}`} className={on ? 'is-on' : ''} style={{ '--i': i } as CSSProperties}>
                <span className="fv-rank">{r.rank}</span>
                <span className="fv-taxon">{r.name}</span>
              </li>
            );
          })}
        </ol>
      );
    case 'timeline':
      return <Timeline fromMa={visual.fromMa} toMa={visual.toMa} p={p} />;
    case 'size':
      return <SizeScale min={visual.min} max={visual.max} p={p} certainty={chapter.certainty} />;
    case 'list':
      return (
        <ul className="fv-list">
          {visual.facts.map((f, i) => (
            <li key={f.label} className={p >= (i + 0.5) / visual.facts.length ? 'is-on' : ''}>
              <div>
                <b>{f.label}</b>
                <CertaintyBadge certainty={f.certainty} />
              </div>
              <span>{f.value}</span>
            </li>
          ))}
        </ul>
      );
    case 'status':
      return (
        <div className="fv-intro is-status" style={{ '--p': p } as CSSProperties}>
          <div className="fv-ring is-empty">
            <AtlasIcon name={atlas.icon} size={52} />
          </div>
          <p className="fv-name">No model shown</p>
          <p className="fv-sci">A licence-verified 3D model will appear here when one is integrated.</p>
        </div>
      );
    case 'card':
      return (
        <figure className="fv-card" style={{ '--p': p } as CSSProperties}>
          <span className="fv-card-label">{chapter.title}</span>
          <blockquote>{chapter.body}</blockquote>
          {chapter.certainty && <CertaintyBadge certainty={chapter.certainty} />}
        </figure>
      );
  }
}

function Timeline({ fromMa, toMa, p }: { fromMa: number; toMa: number; p: number }) {
  const start = MESOZOIC[0].from;
  const end = MESOZOIC[MESOZOIC.length - 1].to;
  const x = (ma: number) => ((start - ma) / (start - end)) * 100;
  const reveal = Math.min(1, p * 1.3);
  return (
    <div className="fv-timeline">
      <div className="fv-periods">
        {MESOZOIC.map((per) => (
          <div key={per.name} className={`fv-period is-${per.name.toLowerCase()}`} style={{ left: `${x(per.from)}%`, width: `${x(per.to) - x(per.from)}%` }}>
            <span>{per.name}</span>
          </div>
        ))}
        <div
          className="fv-span"
          style={{ left: `${x(fromMa)}%`, width: `${Math.max(0.8, x(toMa) - x(fromMa)) * reveal}%`, opacity: reveal }}
          aria-label={`${fromMa} to ${toMa} million years ago`}
        />
        <div className="fv-needle" style={{ left: `${x(fromMa)}%`, opacity: reveal }}>
          <b>
            {fromMa === toMa ? fromMa : `${fromMa}–${toMa}`} Ma
          </b>
        </div>
      </div>
      <div className="fv-axis">
        {[252, 201, 145, 66].map((ma) => (
          <span key={ma} style={{ left: `${x(ma)}%` }}>
            {ma} Ma
          </span>
        ))}
      </div>
      <p className="fv-note">Million years ago, Mesozoic era. Period boundaries from the International Chronostratigraphic Chart.</p>
    </div>
  );
}

function SizeScale({ min, max, p, certainty }: { min: number; max: number; p: number; certainty?: string }) {
  const span = Math.max(max, PERSON_M) * 1.15;
  const pct = (m: number) => (m / span) * 100;
  const grow = Math.min(1, p * 1.2);
  const step = span > 20 ? 5 : span > 6 ? 2 : span > 2 ? 0.5 : 0.25;
  const ticks: number[] = [];
  for (let t = 0; t <= span + 1e-9; t += step) ticks.push(Math.round(t * 100) / 100);
  return (
    <div className="fv-size">
      <div className="fv-size-row">
        <span className="fv-size-label">Adult person</span>
        <div className="fv-size-track">
          <span className="fv-size-bar is-person" style={{ width: `${pct(PERSON_M)}%` }} />
          <span className="fv-size-val" style={{ left: `${pct(PERSON_M)}%` }}>
            {PERSON_M} m
          </span>
        </div>
      </div>
      <div className="fv-size-row">
        <span className="fv-size-label">This species</span>
        <div className="fv-size-track">
          {min < max && <span className="fv-size-range" style={{ left: `${pct(min) * grow}%`, width: `${(pct(max) - pct(min)) * grow}%` }} />}
          <span className="fv-size-bar" style={{ width: `${pct(min) * grow}%` }} />
          <span className="fv-size-val is-accent" style={{ left: `${pct(max) * grow}%` }}>
            {min === max ? `${max} m` : `${min}–${max} m`}
          </span>
        </div>
      </div>
      <div className="fv-axis">
        {ticks.map((t) => (
          <span key={t} style={{ left: `${pct(t)}%` }}>
            {t}
          </span>
        ))}
      </div>
      <p className="fv-note">
        Body length to scale, in metres{certainty === 'estimate' ? '. The length is a published estimate.' : '.'} The bar is not a drawing of the animal.
      </p>
    </div>
  );
}
