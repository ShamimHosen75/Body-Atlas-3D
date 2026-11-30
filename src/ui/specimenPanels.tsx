import { useState, type CSSProperties, type Dispatch } from 'react';
import type { FeatureSet, PlaneTerms, Specimen, ViewId, EnvironmentId } from '../core/types';
import type { ClipAxis, ViewerAction, ViewerState } from '../core/viewerState';
import type { LoadedInfo } from '../core/specimenEngine/SpecimenEngine';
import type { Measurement } from '../core/measurement';
import { ENVIRONMENTS } from '../core/environments';
import { ATLAS_BY_ID } from '../data/atlases';
import { ASSET_BY_ID } from '../data/assets';
import { REFERENCE_BY_ID } from '../data/references';
import {
  ArrowIcon,
  BoxIcon,
  ChevronIcon,
  CloseIcon,
  EyeIcon,
  EyeOffIcon,
  FocusIcon,
  FullscreenIcon,
  LayersIcon,
  PauseIcon,
  PlayIcon,
  ResetIcon,
  RotateIcon,
  RulerIcon,
  SliceIcon,
} from './icons';
import { CertaintyBadge, ReferenceList, StatusBadge, TaxonomyLine } from './scienceBits';

const delay = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties;

// ───────────────────────── Systems ─────────────────────────

type SystemsProps = {
  specimen: Specimen;
  state: ViewerState;
  dispatch: Dispatch<ViewerAction>;
  counts: Record<string, number>;
  visibleCount: number;
  open: boolean;
  onToggleOpen: () => void;
  singleMesh: boolean;
};

export function SpecimenSystemsPanel({ specimen, state, dispatch, counts, visibleCount, open, onToggleOpen, singleMesh }: SystemsProps) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const total = specimen.structures.length;
  return (
    <aside className={`systems glass reveal ${open ? 'is-open' : 'is-collapsed'}`} style={delay(120)} aria-label="Anatomical systems">
      <button className="systems-head" onClick={onToggleOpen} aria-expanded={open}>
        <span className="systems-title">
          <LayersIcon size={15} />
          Systems
        </span>
        <span className="chip">{specimen.systems.length}</span>
        <ChevronIcon size={14} className="systems-chevron" />
      </button>
      <div className="systems-body">
        <ul className="system-list">
          {specimen.systems.map((sys, i) => {
            const on = state.systemsOn.includes(sys.id);
            const isOpen = expanded === sys.id;
            const structures = specimen.structures.filter((s) => s.systemId === sys.id);
            return (
              <li key={sys.id} className="reveal-item" style={{ ...delay(200 + i * 35), '--c': sys.color } as CSSProperties}>
                <div className={`system-row ${on ? 'is-on' : ''}`}>
                  <button className="system-expand" aria-expanded={isOpen} aria-label={`Show ${sys.name} structures`} onClick={() => setExpanded(isOpen ? null : sys.id)}>
                    <ChevronIcon size={12} />
                  </button>
                  <span className="swatch" />
                  <span className="system-name" title={sys.description}>{sys.name}</span>
                  <span className="system-count" title="Structures defined for this system">{counts[sys.id] ?? 0}</span>
                  <input type="checkbox" className="switch" checked={on} onChange={() => dispatch({ type: 'toggleSystem', id: sys.id })} aria-label={`Show ${sys.name}`} />
                </div>
                {isOpen && (
                  <div className="system-detail">
                    <label className="opacity-row">
                      <span>Opacity</span>
                      <input
                        type="range"
                        min={5}
                        max={100}
                        value={Math.round((state.opacity[sys.id] ?? 1) * 100)}
                        onChange={(e) => dispatch({ type: 'opacity', systemId: sys.id, value: Number(e.target.value) / 100 })}
                        aria-label={`${sys.name} opacity`}
                      />
                    </label>
                    {specimen.systems.length > 1 && (
                      <button className="text-btn" onClick={() => dispatch({ type: 'isolateSystem', id: sys.id })}>
                        Show only this system
                      </button>
                    )}
                    {!singleMesh && (
                      <ul className="structure-list">
                        {structures.map((st) => (
                          <li key={st.id}>
                            <button
                              className={`structure-item ${state.selected === st.id ? 'is-active' : ''} ${state.hidden.includes(st.id) ? 'is-hidden' : ''}`}
                              onClick={() => dispatch({ type: 'select', id: st.id })}
                            >
                              {st.name}
                              {state.hidden.includes(st.id) && <EyeOffIcon size={12} />}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {singleMesh && <p className="systems-note">Single-mesh model: individual structures cannot be selected or separated.</p>}
        <div className="systems-foot">
          <span>
            <strong>{visibleCount}</strong> of {total} structure{total === 1 ? '' : 's'} visible
          </span>
          <span className="systems-foot-actions">
            {state.hidden.length > 0 && (
              <button className="text-btn" onClick={() => dispatch({ type: 'restoreHidden' })}>
                Restore {state.hidden.length} hidden
              </button>
            )}
            <button className="text-btn" onClick={() => dispatch({ type: 'resetVisibility', specimen })}>
              Reset
            </button>
          </span>
        </div>
      </div>
    </aside>
  );
}

// ───────────────────────── View rail ─────────────────────────

const VIEWS: { id: ViewId; label: string; title: string }[] = [
  { id: 'iso', label: 'Iso', title: 'Isometric view (1)' },
  { id: 'front', label: 'F', title: 'Front view (2)' },
  { id: 'right', label: 'R', title: 'Right view (3)' },
  { id: 'back', label: 'B', title: 'Back view (4)' },
  { id: 'left', label: 'L', title: 'Left view (5)' },
  { id: 'top', label: 'T', title: 'Top view (6)' },
  { id: 'bottom', label: 'Bo', title: 'Bottom view (7)' },
];

type RailProps = {
  view: ViewId;
  autoRotate: boolean;
  boundingBox: boolean;
  onView: (v: ViewId) => void;
  onToggleRotate: () => void;
  onReset: () => void;
  onToggleBox: () => void;
};

export function ViewRailUniversal({ view, autoRotate, boundingBox, onView, onToggleRotate, onReset, onToggleBox }: RailProps) {
  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.();
  };
  return (
    <nav className="rail rail-universal glass reveal" style={delay(200)} aria-label="Camera">
      {VIEWS.map((v) => (
        <button key={v.id} className={`rail-btn ${view === v.id ? 'is-active' : ''}`} title={v.title} aria-label={v.title} aria-pressed={view === v.id} onClick={() => onView(v.id)}>
          {v.label}
        </button>
      ))}
      <span className="rail-divider" />
      <button className={`rail-btn ${autoRotate ? 'is-spinning' : ''}`} title={autoRotate ? 'Pause rotation (R)' : 'Auto-rotate (R)'} aria-label={autoRotate ? 'Pause rotation' : 'Auto-rotate'} onClick={onToggleRotate}>
        {autoRotate ? <PauseIcon size={15} /> : <RotateIcon size={15} />}
      </button>
      <button className="rail-btn" title="Reset camera" aria-label="Reset camera" onClick={onReset}>
        <ResetIcon size={15} />
      </button>
      <button className="rail-btn" title="Fullscreen" aria-label="Fullscreen" onClick={toggleFullscreen}>
        <FullscreenIcon size={15} />
      </button>
      <button className={`rail-btn ${boundingBox ? 'is-active' : ''}`} title="Bounding box (debug)" aria-label="Toggle bounding box" aria-pressed={boundingBox} onClick={onToggleBox}>
        <BoxIcon size={15} />
      </button>
    </nav>
  );
}

// ───────────────────────── Tool dock ─────────────────────────

type DockProps = {
  specimen: Specimen;
  features: FeatureSet;
  state: ViewerState;
  dispatch: Dispatch<ViewerAction>;
  planeTerms: PlaneTerms;
  measurement: Measurement | null;
  measurePoints: number;
  envId: EnvironmentId;
  onEnv: (id: EnvironmentId) => void;
  onExplodeIntensity: (k: number) => void;
};

type Tab = 'explode' | 'section' | 'measure' | 'display' | 'motion';

export function ToolDock({ specimen, features, state, dispatch, planeTerms, measurement, measurePoints, envId, onEnv, onExplodeIntensity }: DockProps) {
  const tabs: { id: Tab; label: string; show: boolean }[] = [
    { id: 'explode', label: 'Explode', show: features.explode },
    { id: 'section', label: 'Section', show: features.clipping },
    { id: 'measure', label: 'Measure', show: features.measurement },
    { id: 'motion', label: 'Motion', show: features.animation },
    { id: 'display', label: 'Display', show: true },
  ];
  const visibleTabs = tabs.filter((t) => t.show);
  const [tab, setTab] = useState<Tab>(visibleTabs[0].id);
  const active = visibleTabs.some((t) => t.id === tab) ? tab : visibleTabs[0].id;
  const [intensity, setIntensity] = useState(1);
  const [playing, setPlaying] = useState(false);

  const playExplode = () => {
    setPlaying(true);
    const target = state.explode > 50 ? 0 : 100;
    const from = state.explode;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 1400);
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      dispatch({ type: 'explode', value: Math.round(from + (target - from) * e) });
      if (t < 1) requestAnimationFrame(step);
      else setPlaying(false);
    };
    requestAnimationFrame(step);
  };

  const axes: { id: ClipAxis; label: string }[] = [
    { id: 'none', label: 'Off' },
    { id: 'sagittal', label: planeTerms.sagittal },
    { id: 'frontal', label: planeTerms.frontal },
    { id: 'transverse', label: planeTerms.transverse },
  ];

  return (
    <section className="dock tooldock glass reveal" style={delay(260)} aria-label="Visualisation tools">
      <div className="tooldock-tabs" role="tablist">
        {visibleTabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={active === t.id} className={active === t.id ? 'is-active' : ''} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {active === 'explode' && (
        <div className="tool-pane">
          <div className="dock-head">
            <span className="dock-title">Separate model components</span>
            <span className="chip chip-value">
              <span className="tabular">{state.explode}</span>%
            </span>
          </div>
          <input
            className="range"
            type="range"
            min={0}
            max={100}
            value={state.explode}
            onChange={(e) => dispatch({ type: 'explode', value: Number(e.target.value) })}
            aria-label="Explode amount"
            style={{ '--v': state.explode } as CSSProperties}
          />
          <div className="tool-row">
            <button className="tool-btn" onClick={playExplode} disabled={playing}>
              <PlayIcon size={13} /> {state.explode > 50 ? 'Reassemble' : 'Play'}
            </button>
            <label className="tool-select">
              Intensity
              <select
                value={intensity}
                onChange={(e) => {
                  const k = Number(e.target.value);
                  setIntensity(k);
                  onExplodeIntensity(k);
                  dispatch({ type: 'explode', value: state.explode });
                }}
              >
                <option value={0.5}>Low</option>
                <option value={1}>Normal</option>
                <option value={1.6}>High</option>
              </select>
            </label>
            <button className="tool-btn" onClick={() => dispatch({ type: 'explode', value: 0 })}>
              <ResetIcon size={13} /> Reset
            </button>
          </div>
          <p className="tool-note">Separates the model’s own parts along lines from the centre. Parts nested in another (e.g. nucleolus in nucleus) move with it.</p>
        </div>
      )}

      {active === 'section' && (
        <div className="tool-pane">
          <div className="segmented-small" role="radiogroup" aria-label="Section plane">
            {axes.map((a) => (
              <button key={a.id} role="radio" aria-checked={state.clip.axis === a.id} className={state.clip.axis === a.id ? 'is-active' : ''} onClick={() => dispatch({ type: 'clip', clip: { axis: a.id } })}>
                {a.label}
              </button>
            ))}
          </div>
          <input
            className="range"
            type="range"
            min={-100}
            max={100}
            disabled={state.clip.axis === 'none'}
            value={Math.round(state.clip.position * 100)}
            onChange={(e) => dispatch({ type: 'clip', clip: { position: Number(e.target.value) / 100 } })}
            aria-label="Section position"
            style={{ '--v': (state.clip.position + 1) * 50 } as CSSProperties}
          />
          <div className="tool-row">
            <button className="tool-btn" disabled={state.clip.axis === 'none'} onClick={() => dispatch({ type: 'clip', clip: { inverted: !state.clip.inverted } })}>
              <SliceIcon size={13} /> Invert side
            </button>
            <button className="tool-btn" onClick={() => dispatch({ type: 'clip', clip: { axis: 'none', position: 0, inverted: false } })}>
              <ResetIcon size={13} /> Reset
            </button>
          </div>
          <p className="tool-note">
            {specimen.structures.length > 1
              ? 'Cuts through the model geometry. Only structures that exist in this model are revealed.'
              : 'This model is a single outer surface. Cutting it shows the hollow inside of that surface, not internal organs.'}
          </p>
        </div>
      )}

      {active === 'measure' && (
        <div className="tool-pane">
          <div className="tool-row">
            <button className={`tool-btn ${state.measuring ? 'is-active' : ''}`} onClick={() => dispatch({ type: 'measuring', on: !state.measuring })} disabled={state.explode > 0}>
              <RulerIcon size={13} /> {state.measuring ? 'Stop measuring' : 'Measure distance'}
            </button>
            <span className="measure-readout">
              {measurement ? (
                <>
                  <strong className="tabular">{measurement.text}</strong>
                  <span className={`badge ${measurement.calibrated ? 'badge-ok' : 'badge-warn'}`}>{measurement.calibrated ? 'calibrated' : 'uncalibrated'}</span>
                </>
              ) : state.measuring ? (
                measurePoints === 1 ? 'Click a second point' : 'Click a first point on the model'
              ) : (
                '—'
              )}
            </span>
          </div>
          <p className="tool-note">
            {state.explode > 0
              ? 'Reassemble the model to measure.'
              : features.calibratedMeasurement
                ? `Distances on the digital model, converted with its calibration. ${specimen.calibration.note}`
                : `No verified scale for this model, so results are in model units, not physical lengths. ${specimen.calibration.note}`}
          </p>
        </div>
      )}

      {active === 'motion' && (
        <div className="tool-pane">
          <div className="tool-row tool-wrap">
            {specimen.animations?.map((a) => (
              <button
                key={a.clip}
                className={`tool-btn ${state.animation === a.clip ? 'is-active' : ''}`}
                title={a.note}
                onClick={() => dispatch({ type: 'animation', clip: state.animation === a.clip ? null : a.clip })}
              >
                {state.animation === a.clip ? <PauseIcon size={13} /> : <PlayIcon size={13} />} {a.label}
              </button>
            ))}
          </div>
          <p className="tool-note">{specimen.animations?.map((a) => a.note).filter((n, i, all) => all.indexOf(n) === i).join(' ')}</p>
        </div>
      )}

      {active === 'display' && (
        <div className="tool-pane">
          <div className="segmented-small" role="radiogroup" aria-label="Rendering mode">
            {features.modes.map((m) => (
              <button key={m} role="radio" aria-checked={state.mode === m} className={state.mode === m ? 'is-active' : ''} onClick={() => dispatch({ type: 'mode', mode: m })}>
                {m === 'original' ? 'Solid' : m === 'xray' ? 'X-ray' : 'Wireframe'}
              </button>
            ))}
          </div>
          <label className="tool-select tool-select-wide">
            Environment
            <select value={envId} onChange={(e) => onEnv(e.target.value as EnvironmentId)}>
              {ENVIRONMENTS.map((env) => (
                <option key={env.id} value={env.id}>
                  {env.name}
                </option>
              ))}
            </select>
          </label>
          <p className="tool-note">Environments change lighting and background only; specimen colours are not altered.</p>
        </div>
      )}
    </section>
  );
}

// ───────────────────────── Inspector ─────────────────────────

type InspectorProps = {
  specimen: Specimen;
  state: ViewerState;
  dispatch: Dispatch<ViewerAction>;
  features: FeatureSet;
  info: LoadedInfo | null;
};

export function InspectorPanel({ specimen, state, dispatch, features, info }: InspectorProps) {
  const [collapsed, setCollapsed] = useState(() => window.innerWidth < 760);
  const selected = state.selected;
  const structure = selected ? specimen.structures.find((s) => s.id === selected) : null;
  const system = structure ? specimen.systems.find((s) => s.id === structure.systemId) : null;
  const accent = ATLAS_BY_ID[specimen.atlasId].accent;

  if (collapsed) {
    return (
      <button className="inspector-tab glass" onClick={() => setCollapsed(false)} aria-label="Open specimen information">
        Info
      </button>
    );
  }

  return (
    <aside className="details inspector glass is-open" style={{ '--c': system?.color ?? accent } as CSSProperties} aria-label={selected ? 'Selected structure' : 'Specimen information'}>
      <div className="details-glow" />
      <button className="details-close icon-btn" aria-label={selected ? 'Back to specimen' : 'Collapse panel'} onClick={() => (selected ? dispatch({ type: 'select', id: null }) : setCollapsed(true))}>
        <CloseIcon size={16} />
      </button>

      {selected && structure && system ? (
        <div key={selected} className="details-content">
          <div className="details-bar" />
          <div className="details-system">
            <span className="swatch" /> {system.name}
          </div>
          <h2 className="details-title">{structure.name}</h2>
          {structure.scientificName && <p className="details-sci">{structure.scientificName}</p>}
          {structure.description && <p className="details-text">{structure.description}</p>}
          {structure.function && (
            <>
              <h3 className="details-h3">Function</h3>
              <p className="details-text">{structure.function}</p>
            </>
          )}
          <StructureRelations specimen={specimen} id={structure.id} onSelect={(id) => dispatch({ type: 'select', id })} />
          {structure.refIds && structure.refIds.length > 0 && <ReferenceList ids={structure.refIds} />}
          <div className="action-row">
            {features.isolate && (
              <button className={`primary-btn ${state.isolate ? 'is-active' : ''}`} onClick={() => dispatch({ type: 'isolate', on: !state.isolate })}>
                <FocusIcon size={16} />
                <span>{state.isolate ? 'Show everything' : 'Isolate'}</span>
              </button>
            )}
            <button className="secondary-btn" onClick={() => dispatch({ type: 'hideSelected' })}>
              <EyeOffIcon size={15} /> Hide
            </button>
          </div>
        </div>
      ) : selected ? (
        <div key={selected} className="details-content">
          <div className="details-bar" />
          <div className="details-system">Unidentified mesh</div>
          <h2 className="details-title mono">{selected.replace(/^mesh:/, '')}</h2>
          <p className="details-text">
            This part of the model has no verified anatomical metadata, so only its file identifier is shown. No description has been
            invented for it.
          </p>
          <button className="secondary-btn" onClick={() => dispatch({ type: 'hideSelected' })}>
            <EyeOffIcon size={15} /> Hide
          </button>
        </div>
      ) : (
        <SpecimenInfo specimen={specimen} info={info} />
      )}
      {state.hidden.length > 0 && (
        <button className="text-btn details-clear" onClick={() => dispatch({ type: 'restoreHidden' })}>
          <EyeIcon size={13} /> Restore {state.hidden.length} hidden
        </button>
      )}
    </aside>
  );
}

function StructureRelations({ specimen, id, onSelect }: { specimen: Specimen; id: string; onSelect: (id: string) => void }) {
  const s = specimen.structures.find((x) => x.id === id)!;
  const parent = s.parentId ? specimen.structures.find((x) => x.id === s.parentId) : null;
  const children = specimen.structures.filter((x) => x.parentId === id);
  const siblings = specimen.structures.filter((x) => x.systemId === s.systemId && x.id !== id && x.id !== s.parentId && x.parentId !== id);
  const related = [...(parent ? [parent] : []), ...children, ...siblings].slice(0, 6);
  if (!related.length) return null;
  return (
    <>
      <h3 className="details-h3">Related structures</h3>
      <div className="chip-row">
        {related.map((r) => (
          <button key={r.id} className="chip chip-btn" onClick={() => onSelect(r.id)}>
            {r.name}
          </button>
        ))}
      </div>
    </>
  );
}

/** Species information: shown when nothing is selected, and for specimens without a model. */
export function SpecimenInfo({ specimen, info }: { specimen: Specimen; info?: LoadedInfo | null }) {
  const assets = specimen.model?.assetIds.map((id) => ASSET_BY_ID[id]).filter(Boolean) ?? [];
  return (
    <div className="details-content">
      <div className="details-bar" />
      <div className="details-system">
        <StatusBadge status={specimen.status} /> {ATLAS_BY_ID[specimen.atlasId].name}
      </div>
      <h2 className="details-title">{specimen.commonName}</h2>
      {specimen.scientificName && <p className="details-sci">{specimen.scientificName}</p>}
      <TaxonomyLine taxonomy={specimen.taxonomy} />
      {specimen.description && <p className="details-text">{specimen.description}</p>}
      {specimen.statusNote && <p className="details-note">{specimen.statusNote}</p>}

      {specimen.facts.length > 0 && (
        <dl className="fact-list">
          {specimen.facts.map((f) => (
            <div key={f.label}>
              <dt>
                {f.label} <CertaintyBadge certainty={f.certainty} />
              </dt>
              <dd>
                {f.value}
                {f.refIds.length > 0 && <sup className="fact-refs">[{f.refIds.map((r) => refIndex(specimen, r)).join(', ')}]</sup>}
              </dd>
            </div>
          ))}
        </dl>
      )}

      {info && (
        <dl className="details-stats">
          <div>
            <dt>Meshes</dt>
            <dd className="mono">{info.meshCount}</dd>
          </div>
          <div>
            <dt>Triangles</dt>
            <dd className="mono">{new Intl.NumberFormat('en-US').format(info.triangles)}</dd>
          </div>
        </dl>
      )}
      {info && info.unmapped.length > 0 && (
        <p className="details-note">{info.unmapped.length} mesh(es) in this file have no verified metadata and are shown by identifier only.</p>
      )}

      {specimen.limitations.length > 0 && (
        <>
          <h3 className="details-h3">Limitations</h3>
          <ul className="limit-list">
            {specimen.limitations.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </>
      )}

      {allRefIds(specimen).length > 0 && <ReferenceList ids={allRefIds(specimen)} numbered />}

      {assets.length > 0 && (
        <>
          <h3 className="details-h3">Model credit</h3>
          {assets.map((a) => (
            <p key={a.id} className="credit">
              {a.attribution}{' '}
              {a.sourceUrl.startsWith('http') && (
                <a href={a.sourceUrl} target="_blank" rel="noreferrer">
                  Source <ArrowIcon size={11} />
                </a>
              )}
            </p>
          ))}
        </>
      )}
    </div>
  );
}

function allRefIds(s: Specimen) {
  const ids = new Set<string>(s.refIds);
  for (const f of s.facts) f.refIds.forEach((r) => ids.add(r));
  return [...ids].filter((id) => REFERENCE_BY_ID[id]);
}

function refIndex(s: Specimen, id: string) {
  return allRefIds(s).indexOf(id) + 1;
}
