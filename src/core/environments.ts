import type { EnvironmentId } from './types';

export type EnvironmentPreset = {
  id: EnvironmentId;
  name: string;
  /** CSS backdrop theme applied to the page behind the transparent canvas. */
  backdrop: 'holo' | 'lab' | 'clinical' | 'museum' | 'ocean' | 'prehistoric' | 'micro' | 'studio';
  grid: boolean;
  floor: boolean;
  particles: boolean;
  ambient: number;
  key: number;
  /** Light colours are near-neutral so specimen colours stay scientifically meaningful. */
  keyColor: string;
  fillColor: string;
  rimColor: string;
  fog?: { color: string; density: number };
};

export const ENVIRONMENTS: EnvironmentPreset[] = [
  { id: 'dark-holographic', name: 'Dark Holographic', backdrop: 'holo', grid: true, floor: true, particles: true, ambient: 0.55, key: 2.2, keyColor: '#ffffff', fillColor: '#bfe9ff', rimColor: '#7ff0d0' },
  { id: 'scientific-lab', name: 'Scientific Lab', backdrop: 'lab', grid: true, floor: true, particles: true, ambient: 0.6, key: 2.3, keyColor: '#ffffff', fillColor: '#d6e6ff', rimColor: '#9ad8ff' },
  { id: 'clinical-white', name: 'Clinical White', backdrop: 'clinical', grid: false, floor: false, particles: false, ambient: 0.9, key: 2.0, keyColor: '#ffffff', fillColor: '#ffffff', rimColor: '#e2e8f0' },
  { id: 'museum', name: 'Museum Exhibit', backdrop: 'museum', grid: false, floor: true, particles: false, ambient: 0.45, key: 2.6, keyColor: '#fff4e6', fillColor: '#e7ecf5', rimColor: '#ffd8a8' },
  { id: 'underwater', name: 'Underwater', backdrop: 'ocean', grid: false, floor: true, particles: true, ambient: 0.65, key: 2.1, keyColor: '#f4fbff', fillColor: '#cfefff', rimColor: '#7dd3fc', fog: { color: '#06263a', density: 0.06 } },
  { id: 'prehistoric', name: 'Prehistoric Atmosphere', backdrop: 'prehistoric', grid: false, floor: true, particles: true, ambient: 0.5, key: 2.5, keyColor: '#fff3e0', fillColor: '#f1e4d0', rimColor: '#fbbf24' },
  { id: 'microscopic', name: 'Microscopic', backdrop: 'micro', grid: true, floor: false, particles: true, ambient: 0.7, key: 2.0, keyColor: '#ffffff', fillColor: '#e0e7ff', rimColor: '#a5b4fc' },
  { id: 'neutral-studio', name: 'Neutral Studio', backdrop: 'studio', grid: false, floor: false, particles: false, ambient: 0.75, key: 2.2, keyColor: '#ffffff', fillColor: '#ffffff', rimColor: '#ffffff' },
];

export const ENVIRONMENT_BY_ID = Object.fromEntries(ENVIRONMENTS.map((e) => [e.id, e])) as Record<EnvironmentId, EnvironmentPreset>;
