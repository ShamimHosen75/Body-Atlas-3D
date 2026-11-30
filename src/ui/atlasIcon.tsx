import type { IconName } from '../core/types';
import { CellIcon, DinosaurIcon, FeatherIcon, HumanAtlasIcon, InsectIcon, LeafIcon, PawIcon, ScalesIcon, WaveIcon } from './icons';

const MAP = {
  human: HumanAtlasIcon,
  dinosaur: DinosaurIcon,
  paw: PawIcon,
  wave: WaveIcon,
  insect: InsectIcon,
  feather: FeatherIcon,
  scales: ScalesIcon,
  leaf: LeafIcon,
  cell: CellIcon,
} satisfies Record<IconName, unknown>;

export function AtlasIcon({ name, size = 18 }: { name: IconName; size?: number }) {
  const Icon = MAP[name];
  return <Icon size={size} />;
}
