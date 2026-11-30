import type { Specimen, VisualizationMode } from './types';

export type ClipAxis = 'none' | 'sagittal' | 'frontal' | 'transverse';

export type ViewerState = {
  specimenId: string;
  systemsOn: string[];
  hidden: string[];
  selected: string | null;
  isolate: boolean;
  explode: number;
  mode: VisualizationMode;
  clip: { axis: ClipAxis; position: number; inverted: boolean };
  opacity: Record<string, number>;
  measuring: boolean;
  animation: string | null;
  boundingBox: boolean;
};

export function initialViewerState(s: Specimen): ViewerState {
  // A system starts switched on if any of its structures is visible by default. Hidden-by-default
  // structures inside a switched-on system go to the hidden list; a whole system that starts
  // off simply appears when its switch is turned on.
  const systemsOn = s.systems
    .filter((sys) => s.structures.some((st) => st.systemId === sys.id && st.defaultVisible !== false))
    .map((sys) => sys.id);
  return {
    specimenId: s.id,
    systemsOn,
    hidden: s.structures.filter((st) => st.defaultVisible === false && systemsOn.includes(st.systemId)).map((st) => st.id),
    selected: null,
    isolate: false,
    explode: 0,
    mode: s.modes[0] ?? 'original',
    clip: { axis: 'none', position: 0, inverted: false },
    opacity: Object.fromEntries(s.systems.map((sys) => [sys.id, 1])),
    measuring: false,
    animation: null,
    boundingBox: false,
  };
}

export type ViewerAction =
  | { type: 'specimen'; specimen: Specimen }
  | { type: 'select'; id: string | null }
  | { type: 'toggleSystem'; id: string }
  | { type: 'setSystems'; ids: string[] }
  | { type: 'isolateSystem'; id: string }
  | { type: 'hideSelected' }
  | { type: 'restoreHidden' }
  | { type: 'isolate'; on: boolean }
  | { type: 'explode'; value: number }
  | { type: 'mode'; mode: VisualizationMode }
  | { type: 'clip'; clip: Partial<ViewerState['clip']> }
  | { type: 'opacity'; systemId: string; value: number }
  | { type: 'measuring'; on: boolean }
  | { type: 'animation'; clip: string | null }
  | { type: 'boundingBox'; on: boolean }
  | { type: 'resetVisibility'; specimen: Specimen };

export function viewerReducer(state: ViewerState, action: ViewerAction): ViewerState {
  switch (action.type) {
    case 'specimen':
      // Everything specimen-specific is dropped: selection, hidden parts, clipping, animation.
      return initialViewerState(action.specimen);
    case 'select':
      return { ...state, selected: action.id, isolate: action.id ? state.isolate : false };
    case 'toggleSystem': {
      const on = state.systemsOn.includes(action.id);
      return { ...state, isolate: false, systemsOn: on ? state.systemsOn.filter((x) => x !== action.id) : [...state.systemsOn, action.id] };
    }
    case 'setSystems':
      return { ...state, isolate: false, systemsOn: [...action.ids] };
    case 'isolateSystem':
      return { ...state, isolate: false, systemsOn: [action.id] };
    case 'hideSelected':
      if (!state.selected) return state;
      return { ...state, hidden: [...new Set([...state.hidden, state.selected])], selected: null, isolate: false };
    case 'restoreHidden':
      return { ...state, hidden: [] };
    case 'isolate':
      return { ...state, isolate: action.on && !!state.selected };
    case 'explode':
      return { ...state, explode: Math.max(0, Math.min(100, action.value)) };
    case 'mode':
      return { ...state, mode: action.mode };
    case 'clip':
      return { ...state, clip: { ...state.clip, ...action.clip } };
    case 'opacity':
      return { ...state, opacity: { ...state.opacity, [action.systemId]: Math.max(0.05, Math.min(1, action.value)) } };
    case 'measuring':
      return { ...state, measuring: action.on };
    case 'animation':
      return { ...state, animation: action.clip };
    case 'boundingBox':
      return { ...state, boundingBox: action.on };
    case 'resetVisibility': {
      const fresh = initialViewerState(action.specimen);
      return { ...state, systemsOn: fresh.systemsOn, hidden: fresh.hidden, isolate: false, opacity: fresh.opacity };
    }
  }
}

/** Structure ids that are currently visible, computed from metadata (never a hard-coded count). */
export function visibleStructureIds(s: Specimen, state: ViewerState): string[] {
  if (state.isolate && state.selected) return [state.selected];
  const hidden = new Set(state.hidden);
  const systems = new Set(state.systemsOn);
  return s.structures.filter((st) => systems.has(st.systemId) && !hidden.has(st.id)).map((st) => st.id);
}

export function structureCounts(s: Specimen): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const sys of s.systems) counts[sys.id] = 0;
  for (const st of s.structures) counts[st.systemId] = (counts[st.systemId] ?? 0) + 1;
  return counts;
}
