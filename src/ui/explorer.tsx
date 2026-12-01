import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { AtlasId, Specimen } from '../core/types';
import { ATLASES, ATLAS_BY_ID, atlasCounts, specimensFor } from '../core/registry';
import { buildGlobalIndex, humanDocs, searchGlobal, type GlobalResult, type SearchDoc } from '../core/search';
import { SPECIMENS } from '../core/registry';
import { loadSearchIndexOnce } from '../data/atlas';
import { AtlasIcon } from './atlasIcon';
import { CloseIcon, PlayIcon, SearchIcon } from './icons';
import { StatusBadge } from './scienceBits';
import { SpecimenInfo } from './specimenPanels';

const delay = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties;

// ───────────────────────── Atlas switcher (top bar) ─────────────────────────

export function AtlasSwitcher({ specimen, onOpen }: { specimen: Specimen; onOpen: () => void }) {
  const atlas = ATLAS_BY_ID[specimen.atlasId];
  return (
    <button className="atlas-switcher glass" onClick={onOpen} style={{ '--c': atlas.accent } as CSSProperties} aria-label={`Atlas explorer. Current: ${atlas.name}, ${specimen.commonName}`}>
      <span className="atlas-switcher-icon">
        <AtlasIcon name={atlas.icon} size={17} />
      </span>
      <span className="atlas-switcher-text">
        <span className="atlas-switcher-atlas">{atlas.name}</span>
        <span className="atlas-switcher-specimen">{specimen.commonName}</span>
      </span>
      <span className="atlas-switcher-grid" aria-hidden>
        ▾
      </span>
    </button>
  );
}

// ───────────────────────── Atlas explorer drawer ─────────────────────────

type ExplorerProps = {
  open: boolean;
  initialAtlas: AtlasId;
  currentSpecimenId: string;
  onClose: () => void;
  onSelect: (specimenId: string) => void;
  /** Opens a module straight into its guided visual lesson. */
  onLesson?: (specimenId: string) => void;
};

export function AtlasExplorer({ open, initialAtlas, currentSpecimenId, onClose, onSelect, onLesson }: ExplorerProps) {
  const [atlasId, setAtlasId] = useState<AtlasId>(initialAtlas);
  const [query, setQuery] = useState('');
  const [preview, setPreview] = useState<string | null>(null);
  useEffect(() => {
    if (open) {
      setAtlasId(initialAtlas);
      setQuery('');
      setPreview(null);
    }
  }, [open, initialAtlas]);
  if (!open) return null;

  const atlas = ATLAS_BY_ID[atlasId];
  const q = query.trim().toLowerCase();
  const list = specimensFor(atlasId).filter(
    (s) => !q || `${s.commonName} ${s.scientificName ?? ''} ${(s.aliases ?? []).join(' ')}`.toLowerCase().includes(q),
  );
  const groups = atlas.subcategories?.length
    ? atlas.subcategories.map((g) => ({ name: g.name, items: list.filter((s) => s.subcategory === g.id) }))
    : [{ name: '', items: list }];
  const previewSpecimen = preview ? specimensFor(atlasId).find((s) => s.id === preview) : null;

  return (
    <div className="overlay overlay-explorer" onMouseDown={onClose}>
      <div className="explorer glass" role="dialog" aria-label="Atlas explorer" onMouseDown={(e) => e.stopPropagation()} style={{ '--c': atlas.accent } as CSSProperties}>
        <button className="details-close icon-btn" aria-label="Close atlas explorer" onClick={onClose}>
          <CloseIcon size={16} />
        </button>
        <nav className="explorer-atlases" aria-label="Atlas categories">
          <div className="eyebrow">
            <span className="pulse-dot" /> Atlas explorer
          </div>
          <ul>
            {ATLASES.map((a, i) => {
              const c = atlasCounts(a.id);
              return (
                <li key={a.id} style={delay(i * 25)}>
                  <button
                    className={`atlas-card ${a.id === atlasId ? 'is-active' : ''}`}
                    style={{ '--c': a.accent } as CSSProperties}
                    onClick={() => {
                      setAtlasId(a.id);
                      setPreview(null);
                    }}
                    aria-pressed={a.id === atlasId}
                  >
                    <span className="atlas-card-icon">
                      <AtlasIcon name={a.icon} size={18} />
                    </span>
                    <span className="atlas-card-text">
                      <span className="atlas-card-name">{a.name}</span>
                      <span className="atlas-card-meta">
                        {c.total} specimens · {c.available ? `${c.available} with 3D model` : 'no models yet'}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <section className="explorer-main">
          <header className="explorer-head">
            <span className="atlas-card-icon is-large">
              <AtlasIcon name={atlas.icon} size={22} />
            </span>
            <div>
              <h2>{atlas.name}</h2>
              <p>{atlas.description}</p>
            </div>
          </header>
          <label className="explorer-search">
            <SearchIcon size={15} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search ${atlas.shortName.toLowerCase()} specimens`} aria-label={`Search ${atlas.name}`} />
          </label>
          {groups.map((g) => (
            <div key={g.name || 'all'}>
              {g.name && <h3 className="explorer-group">{g.name}</h3>}
              {g.items.length === 0 ? (
                <p className="explorer-empty">No specimens match.</p>
              ) : (
                <ul className="specimen-grid">
                  {g.items.map((s, i) => (
                    <li key={s.id} style={delay(i * 20)}>
                      <button
                        className={`specimen-card is-${s.status} ${s.id === currentSpecimenId ? 'is-current' : ''}`}
                        onClick={() => (s.status === 'available' ? onSelect(s.id) : setPreview(s.id))}
                        onDoubleClick={() => onSelect(s.id)}
                      >
                        <SpecimenThumb specimen={s} />
                        <span className="specimen-card-name">{s.commonName}</span>
                        {s.scientificName && <span className="specimen-card-sci">{s.scientificName}</span>}
                        <StatusBadge status={s.status} />
                      </button>
                      {onLesson && (
                        <button className="specimen-card-lesson" onClick={() => onLesson(s.id)} aria-label={`Visual lesson: ${s.commonName}`} title="Visual lesson">
                          <PlayIcon size={10} />
                          Lesson
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </section>

        {previewSpecimen && (
          <aside className="explorer-preview">
            <SpecimenInfo specimen={previewSpecimen} />
            <button className="secondary-btn" onClick={() => onSelect(previewSpecimen.id)}>
              Open fact sheet
            </button>
          </aside>
        )}
      </div>
    </div>
  );
}

const THUMBS = new Set(['human-male', 'human-skeleton', 'human-skull', 'human-brain', 'human-heart', 'human-lungs', 'human-eye', 'human-digestive', 'human-nervous', 'human-organs', 'red-fox', 'barramundi', 'mosquito-in-amber', 'animal-cell', 'plant-cell', 'dna-double-helix']);

/** Real renders for specimens with a model; an honest glyph for those without. */
function SpecimenThumb({ specimen }: { specimen: Specimen }) {
  const atlas = ATLAS_BY_ID[specimen.atlasId];
  if (specimen.status === 'available' && THUMBS.has(specimen.id)) {
    return <img className="specimen-thumb" src={`${import.meta.env.BASE_URL}thumbnails/${specimen.id}.webp`} alt="" loading="lazy" width={160} height={120} />;
  }
  return (
    <span className="specimen-thumb is-glyph" aria-hidden>
      <AtlasIcon name={atlas.icon} size={26} />
      <span>No model yet</span>
    </span>
  );
}

// ───────────────────────── Fact sheet for specimens without a model ─────────────────────────

export function UnavailableView({ specimen, onExplore }: { specimen: Specimen; onExplore: () => void }) {
  const atlas = ATLAS_BY_ID[specimen.atlasId];
  return (
    <div className="viewer unavailable-viewer is-ready" style={{ '--c': atlas.accent } as CSSProperties}>
      <div className="unavailable-stage">
        <div className="unavailable-ring">
          <AtlasIcon name={atlas.icon} size={54} />
        </div>
        <p className="unavailable-title">{specimen.status === 'model-pending' ? 'Model pending' : 'Coming soon'}</p>
        <p className="unavailable-sub">
          No licence-verified 3D model of {specimen.commonName} is integrated yet, so none is shown. A different species is never
          substituted.
        </p>
        <button className="secondary-btn" onClick={onExplore}>
          Browse {atlas.name}
        </button>
      </div>
      <aside className="details inspector glass is-open" style={{ '--c': atlas.accent } as CSSProperties}>
        <div className="details-glow" />
        <SpecimenInfo specimen={specimen} />
      </aside>
    </div>
  );
}

// ───────────────────────── Universal search ─────────────────────────

const TYPE_LABEL: Record<GlobalResult['type'], string> = { atlas: 'Atlas', specimen: 'Species', system: 'System', structure: 'Structure' };
const SUGGESTIONS = ['Human heart', 'Femur', 'T-Rex', 'Plant cell nucleus', 'Mitochondria', 'Fox', 'Mosquito', 'DNA', 'Shark'];

export function GlobalSearch({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (r: GlobalResult) => void }) {
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [active, setActive] = useState(0);
  const [humanIndex, setHumanIndex] = useState<SearchDoc[] | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const staticIndex = useMemo(() => buildGlobalIndex(ATLASES, SPECIMENS), []);

  useEffect(() => {
    if (!open) return;
    setActive(0);
    requestAnimationFrame(() => inputRef.current?.select());
    if (!humanIndex) {
      loadSearchIndexOnce()
        .then((entries) => setHumanIndex(humanDocs(entries)))
        .catch(() => setHumanIndex([]));
    }
  }, [open, humanIndex]);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(query), 90);
    return () => clearTimeout(t);
  }, [query]);
  useEffect(() => setActive(0), [debounced]);
  useEffect(() => {
    listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const results = useMemo(() => searchGlobal(humanIndex ? [...staticIndex, ...humanIndex] : staticIndex, debounced), [staticIndex, humanIndex, debounced]);
  if (!open) return null;

  return (
    <div className="overlay" onMouseDown={onClose}>
      <div className="palette glass" role="dialog" aria-label="Search the atlas" onMouseDown={(e) => e.stopPropagation()}>
        <div className="palette-input">
          <SearchIcon size={18} />
          <input
            ref={inputRef}
            value={query}
            placeholder="Search species, systems and structures, e.g. “T-Rex” or “plant cell nucleus”"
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
            <p>Try one of these{humanIndex ? '' : ' · loading human structures…'}</p>
            <div className="suggestions">
              {SUGGESTIONS.map((s, i) => (
                <button key={s} className="suggestion" style={delay(i * 30)} onClick={() => setQuery(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {query && debounced === query && results.length === 0 && <div className="palette-none">Nothing matches “{query}”.</div>}
        {results.length > 0 && (
          <ul ref={listRef} className="palette-results" role="listbox">
            {results.map((r, i) => {
              const atlas = ATLAS_BY_ID[r.atlasId];
              return (
                <li key={r.key} role="option" aria-selected={i === active}>
                  <button
                    data-active={i === active}
                    className="result"
                    style={{ ...delay(Math.min(i, 12) * 18), '--c': atlas.accent } as CSSProperties}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => onPick(r)}
                  >
                    <span className="result-icon">
                      <AtlasIcon name={atlas.icon} size={14} />
                    </span>
                    <span className="result-main">
                      <span className="result-name">{r.label}</span>
                      <span className="result-meta">{r.detail}</span>
                    </span>
                    <span className="result-type">{TYPE_LABEL[r.type]}</span>
                    {r.type !== 'atlas' && r.status !== 'available' && <StatusBadge status={r.status} />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <div className="palette-foot">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> navigate
          </span>
          <span>
            <kbd>↵</kbd> open
          </span>
        </div>
      </div>
    </div>
  );
}
