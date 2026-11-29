import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AtlasEngine, type View } from '../engine/AtlasEngine';
import { buildSearchIndex, fetchAtlas, titleCase, type Atlas, type SearchEntry } from '../data/atlas';
import { DEFAULT_SYSTEMS, type SystemId } from '../data/systems';
import {
  AboutDialog,
  BrandBlock,
  DetailsPanel,
  ExplodeDock,
  HintBar,
  HoverTip,
  Loader,
  SearchPalette,
  SystemsPanel,
  ViewRail,
  type Selection,
} from './components';
import { InfoIcon, SearchIcon } from './icons';

export function App() {
  const stageRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<AtlasEngine | null>(null);
  const [atlas, setAtlas] = useState<Atlas | null>(null);
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [systems, setSystems] = useState<Set<SystemId>>(() => new Set(DEFAULT_SYSTEMS));
  const [selection, setSelection] = useState<Selection | null>(null);
  const [isolate, setIsolate] = useState(false);
  const [explode, setExplode] = useState(0);
  const [view, setView] = useState<View>('front');
  const [autoRotate, setAutoRotate] = useState(false);
  const [hover, setHover] = useState<{ part: number; x: number; y: number } | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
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

  // Boot the engine once.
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
    const abort = new AbortController();
    fetchAtlas(abort.signal)
      .then((a) => {
        setAtlas(a);
        engine.setSystems(DEFAULT_SYSTEMS);
        return engine.load(a);
      })
      .catch((e) => {
        if (e?.name !== 'AbortError') setError(e instanceof Error ? e.message : 'The anatomy could not be loaded.');
      });
    return () => {
      abort.abort();
      engine.dispose();
      engineRef.current = null;
    };
  }, [selectParts]);

  // Push React state into the engine.
  useEffect(() => engineRef.current?.setSystems(systems), [systems]);
  useEffect(() => {
    engineRef.current?.setSelection(selection?.parts ?? [], { focus: selection?.focus });
    if (!selection) setIsolate(false);
  }, [selection]);
  useEffect(() => engineRef.current?.setIsolate(isolate), [isolate]);
  useEffect(() => engineRef.current?.setExplode(explode / 100), [explode]);
  useEffect(() => engineRef.current?.setAutoRotate(autoRotate), [autoRotate, explode]);

  const counts = useMemo(() => {
    const map = new Map<SystemId, number>();
    atlas?.parts.forEach((p) => map.set(p.system, (map.get(p.system) ?? 0) + 1));
    return map;
  }, [atlas]);
  const visibleCount = useMemo(() => {
    if (isolate && selection) return selection.parts.length;
    let n = 0;
    systems.forEach((s) => (n += counts.get(s) ?? 0));
    return n;
  }, [systems, counts, isolate, selection]);

  const searchIndex = useMemo<SearchEntry[]>(() => (atlas ? buildSearchIndex(atlas) : []), [atlas]);

  const changeView = (v: View) => {
    setView(v);
    if (explode > 0) setExplode(0);
    engineRef.current?.setView(v);
  };

  // Keyboard shortcuts.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
      if (e.key === '/' && !typing) {
        e.preventDefault();
        setSearchOpen(true);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((o) => !o);
      } else if (e.key === 'Escape') {
        if (searchOpen) setSearchOpen(false);
        else if (aboutOpen) setAboutOpen(false);
        else if (isolate) setIsolate(false);
        else if (selection) setSelection(null);
      } else if (!typing && !searchOpen && !aboutOpen) {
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
    ? 'Selected structure'
    : explode >= 95
      ? 'Anatomical inventory'
      : explode > 4
        ? 'Separating structures'
        : 'Adult human · male';

  const hoverPart = hover && atlas ? atlas.parts[hover.part] : null;

  return (
    <div className={`app ${ready ? 'is-ready' : ''} ${selection ? 'has-selection' : ''} ${explode >= 50 ? 'is-exploded' : ''}`}>
      <div className="backdrop" aria-hidden>
        <div className="backdrop-aurora" />
        <div className="backdrop-grid" />
        <div className="backdrop-vignette" />
      </div>

      <div ref={stageRef} className="stage" />

      <div className={`stage-label ${explode > 4 ? 'is-lifted' : ''}`} aria-live="polite">
        <span className="stage-label-line" />
        <span key={stageLabel} className="stage-label-text">{stageLabel}</span>
        <span className="stage-label-line" />
      </div>

      <header className="topbar">
        <BrandBlock pieces={atlas?.parts.length ?? 2234} systems={counts.size || 15} />
        <div className="topbar-actions reveal" style={{ '--d': '120ms' } as React.CSSProperties}>
          <button className="search-trigger glass" onClick={() => setSearchOpen(true)}>
            <SearchIcon size={15} />
            <span>Find a structure</span>
            <kbd>/</kbd>
          </button>
          <button className="icon-btn glass" aria-label="About this atlas" onClick={() => setAboutOpen(true)}>
            <InfoIcon size={17} />
          </button>
        </div>
      </header>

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

      <button className="credits-link" onClick={() => setAboutOpen(true)}>
        Source &amp; credits <span aria-hidden>↗</span>
      </button>

      <DetailsPanel
        selection={selection}
        isolate={isolate}
        onIsolate={() => setIsolate((v) => !v)}
        onClear={() => setSelection(null)}
      />

      {hoverPart && !searchOpen && (
        <HoverTip x={hover!.x} y={hover!.y} name={titleCase(hoverPart.name)} system={hoverPart.system} />
      )}

      <SearchPalette
        open={searchOpen}
        index={searchIndex}
        onClose={() => setSearchOpen(false)}
        onPick={(entry) => {
          setSearchOpen(false);
          if (explode > 0 && explode < 100) setExplode(0);
          setSystems((s) => (s.has(entry.system) ? s : new Set([...s, entry.system])));
          selectParts(entry.parts, entry.label, entry.conceptId, true);
        }}
      />

      <AboutDialog open={aboutOpen} onClose={() => setAboutOpen(false)} atlas={atlas} />

      <Loader progress={progress} ready={ready} error={error} />
    </div>
  );
}
