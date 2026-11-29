import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { View } from '../engine/AtlasEngine';
import { searchAtlas, sourceLink, type Atlas, type SearchEntry } from '../data/atlas';
import { PRESETS, SYSTEMS, SYSTEM_BY_ID, organNote, type Preset, type SystemId } from '../data/systems';
import {
  ArrowIcon,
  ChevronIcon,
  CloseIcon,
  FocusIcon,
  LayersIcon,
  PauseIcon,
  ResetIcon,
  RotateIcon,
  SearchIcon,
} from './icons';

export type Selection = {
  parts: number[];
  label: string;
  conceptId: string;
  system: SystemId;
  focus: boolean;
  stamp: number;
};

const fmt = new Intl.NumberFormat('en-US');

/** Smoothly count toward a number. */
function useCountUp(value: number, duration = 700) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = performance.now();
    const origin = from.current;
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(origin + (value - origin) * eased);
      from.current = next;
      setShown(next);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return shown;
}

const delay = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties;

// ───────────────────────── Brand ─────────────────────────

export function BrandBlock({ pieces, systems }: { pieces: number; systems: number }) {
  return (
    <div className="brand reveal" style={delay(0)}>
      <div className="eyebrow">
        <span className="pulse-dot" />
        Interactive anatomy lab
      </div>
      <h1 className="brand-title">
        Body Atlas <span className="badge-3d">3D</span>
      </h1>
      <div className="brand-meta">
        <span>{fmt.format(pieces)} modeled pieces</span>
        <span className="dot-sep" />
        <span>{systems} systems</span>
        <span className="dot-sep" />
        <span>BodyParts3D</span>
      </div>
    </div>
  );
}

// ───────────────────────── Systems ─────────────────────────

type SystemsPanelProps = {
  open: boolean;
  onToggleOpen: () => void;
  systems: Set<SystemId>;
  counts: Map<SystemId, number>;
  visibleCount: number;
  onChange: (next: SystemId[]) => void;
};

export function SystemsPanel({ open, onToggleOpen, systems, counts, visibleCount, onChange }: SystemsPanelProps) {
  const shown = useCountUp(visibleCount);
  const activePreset: Preset | null =
    PRESETS.find((p) => p.systems.length === systems.size && p.systems.every((s) => systems.has(s)))?.id ?? null;
  const presetIndex = activePreset ? PRESETS.findIndex((p) => p.id === activePreset) : -1;
  const anyOn = systems.size > 0;

  const toggle = (id: SystemId) => {
    const next = new Set(systems);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onChange([...next]);
  };

  return (
    <aside className={`systems glass reveal ${open ? 'is-open' : 'is-collapsed'}`} style={delay(180)} aria-label="Body systems">
      <button className="systems-head" onClick={onToggleOpen} aria-expanded={open}>
        <span className="systems-title">
          <LayersIcon size={15} />
          Systems
        </span>
        <span className="chip">{systems.size}</span>
        <ChevronIcon size={14} className="systems-chevron" />
      </button>

      <div className="systems-body">
        <div className="segmented" role="tablist" aria-label="Presets">
          <span
            className="segmented-thumb"
            style={{ transform: `translateX(${Math.max(presetIndex, 0) * 100}%)`, opacity: presetIndex < 0 ? 0 : 1 }}
          />
          {PRESETS.map((p) => (
            <button
              key={p.id}
              role="tab"
              aria-selected={activePreset === p.id}
              className={activePreset === p.id ? 'is-active' : ''}
              onClick={() => onChange(p.systems)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <ul className="system-list">
          {SYSTEMS.map((s, i) => {
            const on = systems.has(s.id);
            return (
              <li key={s.id} className="reveal-item" style={{ ...delay(260 + i * 35), '--c': s.swatch } as CSSProperties}>
                <label className={`system-row ${on ? 'is-on' : ''}`}>
                  <span className="swatch" />
                  <span className="system-name">{s.name}</span>
                  <span className="system-count">{counts.get(s.id) ?? 0}</span>
                  <input type="checkbox" className="switch" checked={on} onChange={() => toggle(s.id)} aria-label={`Show ${s.name}`} />
                </label>
              </li>
            );
          })}
        </ul>

        <div className="systems-foot">
          <span>
            <strong>{fmt.format(shown)}</strong> pieces visible
          </span>
          <button className="text-btn" onClick={() => onChange(anyOn ? [] : PRESETS[0].systems)}>
            {anyOn ? 'Hide all' : 'Show all'}
          </button>
        </div>
      </div>
    </aside>
  );
}

// ───────────────────────── View rail ─────────────────────────

const VIEWS: { id: View; label: string; title: string }[] = [
  { id: 'three-quarter', label: '¾', title: 'Three-quarter view (1)' },
  { id: 'front', label: 'F', title: 'Front view (2)' },
  { id: 'side', label: 'S', title: 'Side view (3)' },
  { id: 'back', label: 'B', title: 'Back view (4)' },
];

type ViewRailProps = {
  view: View;
  exploded: boolean;
  autoRotate: boolean;
  onView: (v: View) => void;
  onToggleRotate: () => void;
  onReset: () => void;
};

export function ViewRail({ view, exploded, autoRotate, onView, onToggleRotate, onReset }: ViewRailProps) {
  const index = VIEWS.findIndex((v) => v.id === view);
  return (
    <nav className="rail glass reveal" style={delay(240)} aria-label="Camera">
      <div className="rail-views">
        <span className={`rail-thumb ${exploded ? 'is-dim' : ''}`} style={{ '--i': Math.max(index, 0) } as CSSProperties} />
        {VIEWS.map((v) => (
          <button
            key={v.id}
            className={`rail-btn ${view === v.id && !exploded ? 'is-active' : ''}`}
            title={v.title}
            aria-label={v.title}
            aria-pressed={view === v.id}
            onClick={() => onView(v.id)}
          >
            {v.label}
          </button>
        ))}
      </div>
      <span className="rail-divider" />
      <button
        className={`rail-btn ${autoRotate ? 'is-spinning' : ''}`}
        disabled={exploded}
        title={autoRotate ? 'Pause rotation (R)' : 'Rotate body (R)'}
        aria-label={autoRotate ? 'Pause rotation' : 'Rotate body'}
        onClick={onToggleRotate}
      >
        {autoRotate ? <PauseIcon size={15} /> : <RotateIcon size={15} />}
      </button>
      <button className="rail-btn" title="Reset camera" aria-label="Reset camera" onClick={onReset}>
        <ResetIcon size={15} />
      </button>
    </nav>
  );
}

// ───────────────────────── Explode dock ─────────────────────────

export function ExplodeDock({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const animRef = useRef(0);
  const animateTo = (target: number) => {
    cancelAnimationFrame(animRef.current);
    const from = value;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 650);
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      onChange(Math.round(from + (target - from) * e));
      if (t < 1) animRef.current = requestAnimationFrame(step);
    };
    animRef.current = requestAnimationFrame(step);
  };
  useEffect(() => () => cancelAnimationFrame(animRef.current), []);

  return (
    <section className="dock glass reveal" style={{ ...delay(300), '--v': value } as CSSProperties} aria-label="Explode anatomy">
      <div className="dock-main">
        <div className="dock-head">
          <span className="dock-title">
            Explode anatomy
          </span>
          <span className="chip chip-value">
            <span className="tabular">{value}</span>%
          </span>
        </div>
        <div className="slider">
          <div className="slider-ticks">
            {Array.from({ length: 21 }, (_, i) => (
              <span key={i} className={i * 5 <= value ? 'is-passed' : ''} />
            ))}
          </div>
          <div className="slider-fill" />
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={value}
            aria-label="Explode amount"
            onPointerDown={() => cancelAnimationFrame(animRef.current)}
            onChange={(e) => onChange(Number(e.target.value))}
          />
        </div>
        <div className="dock-scale">
          <button onClick={() => animateTo(0)}>Assembled</button>
          <button onClick={() => animateTo(100)}>Every piece</button>
        </div>
      </div>
      <span className="dock-divider" />
      <button className="dock-reset" onClick={() => animateTo(0)} aria-label="Reassemble">
        <ResetIcon size={17} />
        <span>Reset</span>
      </button>
    </section>
  );
}

export function HintBar({ exploded }: { exploded: boolean }) {
  const items = exploded ? ['Drag to pan', 'Scroll to zoom', 'Click to inspect'] : ['Drag to orbit', 'Scroll to zoom', 'Click to inspect'];
  return (
    <div className="hints reveal" style={delay(400)}>
      {items.map((t, i) => (
        <span key={t} className="hint">
          {i > 0 && <span className="dot-sep" />}
          <span key={t + exploded} className="hint-text">
            {t}
          </span>
        </span>
      ))}
    </div>
  );
}

// ───────────────────────── Details ─────────────────────────

type DetailsProps = {
  selection: Selection | null;
  isolate: boolean;
  onIsolate: () => void;
  onClear: () => void;
};

export function DetailsPanel({ selection, isolate, onIsolate, onClear }: DetailsProps) {
  // Keep the last selection around so the panel can animate out with content.
  const [shown, setShown] = useState<Selection | null>(selection);
  useEffect(() => {
    if (selection) setShown(selection);
  }, [selection]);
  const s = selection ?? shown;
  if (!s) return null;
  const system = SYSTEM_BY_ID[s.system];
  const note = organNote(s.label);
  return (
    <aside
      key={selection ? 'open' : 'closed'}
      className={`details glass ${selection ? 'is-open' : 'is-closed'}`}
      style={{ '--c': system.swatch } as CSSProperties}
      aria-label="Selected structure"
      onAnimationEnd={(e) => e.target === e.currentTarget && !selection && setShown(null)}
    >
      <div className="details-glow" />
      <button className="details-close icon-btn" aria-label="Close details" onClick={onClear}>
        <CloseIcon size={16} />
      </button>
      <div key={s.stamp} className="details-content">
        <div className="details-bar" />
        <div className="details-system">
          <span className="swatch" /> {system.name}
        </div>
        <h2 className="details-title">{s.label}</h2>
        <p className="details-text">{note ?? system.summary}</p>
        <p className="details-note">
          {note ? 'Structure note · written for this atlas' : 'System overview · structure identified from source anatomy'}
        </p>
        <dl className="details-stats">
          <div>
            <dt>Atlas reference</dt>
            <dd className="mono">{s.conceptId}</dd>
          </div>
          <div>
            <dt>Selected pieces</dt>
            <dd className="mono">{fmt.format(s.parts.length)}</dd>
          </div>
        </dl>
        <a className="details-link" href={sourceLink(s.conceptId)} target="_blank" rel="noreferrer">
          View anatomical source <ArrowIcon size={13} />
        </a>
        <button className={`primary-btn ${isolate ? 'is-active' : ''}`} onClick={onIsolate}>
          <FocusIcon size={16} />
          <span>{isolate ? 'Show surrounding anatomy' : 'Isolate structure'}</span>
          <ChevronIcon size={15} className="primary-chevron" />
        </button>
        <button className="text-btn details-clear" onClick={onClear}>
          Clear selection
        </button>
      </div>
    </aside>
  );
}

export function HoverTip({ x, y, name, system }: { x: number; y: number; name: string; system: SystemId }) {
  const color = SYSTEM_BY_ID[system].swatch;
  const flip = x > window.innerWidth - 260;
  return (
    <div
      className={`hover-tip ${flip ? 'is-flipped' : ''}`}
      style={{ transform: `translate(${x}px, ${y}px)`, '--c': color } as CSSProperties}
      role="tooltip"
    >
      <span className="swatch" />
      {name}
    </div>
  );
}

// ───────────────────────── Search ─────────────────────────

type SearchProps = {
  open: boolean;
  index: SearchEntry[];
  onClose: () => void;
  onPick: (entry: SearchEntry) => void;
};

const SUGGESTIONS = ['Heart', 'Liver', 'Femur', 'Brain', 'Kidney', 'Diaphragm', 'Aorta', 'Skull'];

export function SearchPalette({ open, index, onClose, onPick }: SearchProps) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const results = useMemo(() => searchAtlas(index, query), [index, query]);

  useEffect(() => {
    if (open) {
      setActive(0);
      requestAnimationFrame(() => inputRef.current?.select());
    }
  }, [open]);
  useEffect(() => setActive(0), [query]);
  useEffect(() => {
    listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  if (!open) return null;

  return (
    <div className="overlay" onMouseDown={onClose}>
      <div className="palette glass" role="dialog" aria-label="Find a structure" onMouseDown={(e) => e.stopPropagation()}>
        <div className="palette-input">
          <SearchIcon size={18} />
          <input
            ref={inputRef}
            value={query}
            placeholder="Search 3,400+ structures, e.g. “left femur”"
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, results.length - 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
              } else if (e.key === 'Enter' && results[active]) {
                onPick(results[active]);
              } else if (e.key === 'Escape') {
                onClose();
              }
            }}
          />
          <kbd>esc</kbd>
        </div>

        {!query && (
          <div className="palette-empty">
            <p>Try one of these</p>
            <div className="suggestions">
              {SUGGESTIONS.map((s, i) => (
                <button key={s} className="suggestion" style={delay(i * 30)} onClick={() => setQuery(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {query && results.length === 0 && <div className="palette-none">No structures match “{query}”.</div>}

        {results.length > 0 && (
          <ul ref={listRef} className="palette-results" role="listbox">
            {results.map((r, i) => (
              <li key={r.key} role="option" aria-selected={i === active}>
                <button
                  data-active={i === active}
                  className="result"
                  style={{ ...delay(Math.min(i, 12) * 18), '--c': SYSTEM_BY_ID[r.system].swatch } as CSSProperties}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => onPick(r)}
                >
                  <span className="swatch" />
                  <span className="result-name">{highlight(r.label, query)}</span>
                  <span className="result-meta">
                    {SYSTEM_BY_ID[r.system].name}
                    {r.parts.length > 1 && <> · {r.parts.length} pieces</>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="palette-foot">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> navigate
          </span>
          <span>
            <kbd>↵</kbd> select &amp; fly to
          </span>
        </div>
      </div>
    </div>
  );
}

function highlight(label: string, query: string) {
  const q = query.trim().split(/\s+/)[0];
  if (!q) return label;
  const at = label.toLowerCase().indexOf(q.toLowerCase());
  if (at < 0) return label;
  return (
    <>
      {label.slice(0, at)}
      <mark>{label.slice(at, at + q.length)}</mark>
      {label.slice(at + q.length)}
    </>
  );
}

// ───────────────────────── About ─────────────────────────

export function AboutDialog({ open, onClose, atlas }: { open: boolean; onClose: () => void; atlas: Atlas | null }) {
  if (!open) return null;
  return (
    <div className="overlay" onMouseDown={onClose}>
      <div className="about glass" role="dialog" aria-label="About Body Atlas 3D" onMouseDown={(e) => e.stopPropagation()}>
        <button className="details-close icon-btn" aria-label="Close" onClick={onClose}>
          <CloseIcon size={16} />
        </button>
        <div className="eyebrow">
          <span className="pulse-dot" /> Source &amp; scope
        </div>
        <h2 className="about-title">A body, piece by piece.</h2>
        <p>
          Body Atlas 3D takes an adult male reference anatomy apart into{' '}
          <strong>{fmt.format(atlas?.parts.length ?? 2234)}</strong> individually selectable meshes across 15 systems, with{' '}
          <strong>{fmt.format(atlas?.concepts.length ?? 3432)}</strong> searchable named concepts and{' '}
          <strong>{fmt.format(atlas?.triangles ?? 2288268)}</strong> triangles rendered live in your browser.
        </p>
        <div className="about-grid">
          <div>
            <h3>Explore</h3>
            <ul>
              <li>Drag to orbit, scroll or pinch to zoom.</li>
              <li>Click any piece to read about it.</li>
              <li>Toggle systems or jump to a preset.</li>
              <li>Explode the body into a full inventory.</li>
              <li>Isolate a structure to study it alone.</li>
            </ul>
          </div>
          <div>
            <h3>Shortcuts</h3>
            <ul className="shortcuts">
              <li><kbd>/</kbd> Search</li>
              <li><kbd>1</kbd>–<kbd>4</kbd> Camera views</li>
              <li><kbd>E</kbd> Explode / assemble</li>
              <li><kbd>R</kbd> Auto-rotate</li>
              <li><kbd>I</kbd> Isolate selection</li>
              <li><kbd>Esc</kbd> Clear</li>
            </ul>
          </div>
        </div>
        <div className="about-credits">
          <h3>Anatomy data</h3>
          <p>
            BodyParts3D 4.0, © The Database Center for Life Science, licensed{' '}
            <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>. Geometry was
            simplified for the browser while keeping every source mesh.
          </p>
          <div className="about-links">
            <a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html" target="_blank" rel="noreferrer">
              Original geometry &amp; metadata <ArrowIcon size={12} />
            </a>
            <a href="https://doi.org/10.1093/nar/gkn613" target="_blank" rel="noreferrer">
              Source publication <ArrowIcon size={12} />
            </a>
            <a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html" target="_blank" rel="noreferrer">
              Dataset license <ArrowIcon size={12} />
            </a>
          </div>
          <p className="about-disclaimer">An educational explorer, not a diagnostic or surgical tool.</p>
        </div>
      </div>
    </div>
  );
}

// ───────────────────────── Loader ─────────────────────────

export function Loader({ progress, ready, error }: { progress: number; ready: boolean; error: string | null }) {
  const [gone, setGone] = useState(false);
  const pct = useCountUp(Math.round(progress * 100), 500);
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => setGone(true), 1400);
    return () => clearTimeout(t);
  }, [ready]);
  if (gone) return null;
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <div className={`loader ${ready ? 'is-done' : ''}`} role="status" aria-live="polite">
      <div className="loader-core">
        <svg className="loader-ring" viewBox="0 0 128 128" width="148" height="148">
          <defs>
            <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="var(--accent)" />
              <stop offset="1" stopColor="var(--accent-2)" />
            </linearGradient>
          </defs>
          <circle cx="64" cy="64" r={r} className="loader-track" />
          <circle cx="64" cy="64" r={r} className="loader-progress" strokeDasharray={c} strokeDashoffset={c * (1 - progress)} />
          <circle cx="64" cy="64" r="60" className="loader-orbit" />
        </svg>
        <div className="loader-pct">
          <span className="tabular">{pct}</span>
          <small>%</small>
        </div>
      </div>
      {error ? (
        <div className="loader-error">
          <p>{error}</p>
          <button className="primary-btn" onClick={() => window.location.reload()}>
            Reload viewer
          </button>
        </div>
      ) : (
        <>
          <p className="loader-title">{ready ? 'Assembling the body' : 'Preparing the anatomy'}</p>
          <p className="loader-sub">2.3 million triangles · streamed and decompressed in your browser</p>
        </>
      )}
    </div>
  );
}
