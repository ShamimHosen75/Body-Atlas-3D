import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

const base = (size = 16): SVGProps<SVGSVGElement> => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
});

export const SearchIcon = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m20 20-4.2-4.2" />
  </svg>
);

export const InfoIcon = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5.5M12 7.6v.1" />
  </svg>
);

export const CloseIcon = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

export const RotateIcon = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}>
    <path d="M20 12a8 8 0 1 1-2.35-5.65" />
    <path d="M20 4v4.5h-4.5" />
  </svg>
);

export const PauseIcon = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}>
    <path d="M9 6v12M15 6v12" />
  </svg>
);

export const ResetIcon = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}>
    <path d="M4 12a8 8 0 1 0 2.35-5.65" />
    <path d="M4 4v4.5h4.5" />
  </svg>
);

export const FocusIcon = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}>
    <path d="M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4" />
    <circle cx="12" cy="12" r="2.6" />
  </svg>
);

export const ArrowIcon = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}>
    <path d="M7 17 17 7M9 7h8v8" />
  </svg>
);

export const ChevronIcon = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}>
    <path d="m9 6 6 6-6 6" />
  </svg>
);

export const LayersIcon = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}>
    <path d="m12 3 9 5-9 5-9-5 9-5Z" />
    <path d="m3 13 9 5 9-5" />
  </svg>
);

export const ExplodeIcon = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}>
    <rect x="9" y="9" width="6" height="6" rx="1.2" />
    <path d="M5 5l2 2M19 5l-2 2M5 19l2-2M19 19l-2-2" />
  </svg>
);

export const EyeOffIcon = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}>
    <path d="M3 3l18 18M10.6 6.2A9.8 9.8 0 0 1 12 6c5 0 8.5 4.2 9.5 6-.4.8-1.3 2-2.5 3.2M6.6 7.7C4.6 9 3.2 10.9 2.5 12c1 1.8 4.5 6 9.5 6 1.6 0 3-.4 4.3-1" />
    <path d="M9.9 10a3 3 0 0 0 4.2 4.1" />
  </svg>
);

export const EyeIcon = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}>
    <path d="M2.5 12C3.5 10.2 7 6 12 6s8.5 4.2 9.5 6c-1 1.8-4.5 6-9.5 6s-8.5-4.2-9.5-6Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

export const FullscreenIcon = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}>
    <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
  </svg>
);

export const RulerIcon = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}>
    <path d="m3 16 13-13 5 5L8 21Z" />
    <path d="m7 12 2 2M10 9l2 2M13 6l2 2" />
  </svg>
);

export const SliceIcon = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}>
    <path d="M4 20 20 4" />
    <circle cx="9" cy="9" r="4.5" />
    <circle cx="15" cy="15" r="4.5" strokeDasharray="2 2.5" />
  </svg>
);

export const PlayIcon = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}>
    <path d="M7 5v14l12-7Z" />
  </svg>
);

export const BoxIcon = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}>
    <path d="M12 3 20 7.5v9L12 21l-8-4.5v-9Z" />
    <path d="M4 7.5 12 12l8-4.5M12 12v9" />
  </svg>
);

export const GridIcon = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}>
    <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
    <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
    <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
    <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
  </svg>
);

// ───────────────────────── Atlas category icons ─────────────────────────

export const HumanAtlasIcon = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}>
    <circle cx="12" cy="4.5" r="2.2" />
    <path d="M12 7.5v7M7 10l5-1.5 5 1.5M9.5 21l2.5-6.5 2.5 6.5" />
  </svg>
);

export const DinosaurIcon = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}>
    <path d="M20.5 6.5h-3l-1.5-2h-2.5L12 8 9 11.5c-2.5.5-5 1.5-6.5 4 2-.6 4-.6 5.5 0" />
    <path d="M9 11.5 8 20M13 12l1.5 8M12 8l3.5 2" />
    <circle cx="16.5" cy="6.3" r=".4" />
  </svg>
);

export const PawIcon = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}>
    <path d="M12 12.5c-3 0-5.5 3.3-5.5 5.4 0 1.6 1.3 2.1 2.6 2.1 1.1 0 1.8-.6 2.9-.6s1.8.6 2.9.6c1.3 0 2.6-.5 2.6-2.1 0-2.1-2.5-5.4-5.5-5.4Z" />
    <ellipse cx="7" cy="9" rx="1.6" ry="2.1" />
    <ellipse cx="10.2" cy="5.8" rx="1.6" ry="2.2" />
    <ellipse cx="13.8" cy="5.8" rx="1.6" ry="2.2" />
    <ellipse cx="17" cy="9" rx="1.6" ry="2.1" />
  </svg>
);

export const WaveIcon = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}>
    <path d="M3 9c3.6 3 6.4 3 10 0 2.4-2 4.3-2.4 8-1M2.5 12.5c3-1.6 6.3 4.3 11 2.5 3-1.2 4.6-2.7 7.5-1" />
    <path d="M3 18c2.5-1.5 4.5-1.5 7 0s4.5 1.5 7 0 3 0 4 .5" />
  </svg>
);

export const InsectIcon = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}>
    <ellipse cx="12" cy="14.5" rx="3.2" ry="5.5" />
    <circle cx="12" cy="6.8" r="2" />
    <path d="M10.8 5 8.5 2.5M13.2 5l2.3-2.5M8.8 12 4 10M8.8 15H3.5M9.2 18l-4.2 2.5M15.2 12 20 10M15.2 15h5.3M14.8 18l4.2 2.5" />
  </svg>
);

export const FeatherIcon = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}>
    <path d="M20 4C12 4 6 9 5.5 18.5L4 21" />
    <path d="M20 4c0 8-5 13.5-14.5 14.5M9 15h6.5M11.5 11.5H18" />
  </svg>
);

export const ScalesIcon = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}>
    <path d="M3 8c3 0 3 3 6 3s3-3 6-3 3 3 6 3M3 14c3 0 3 3 6 3s3-3 6-3 3 3 6 3" />
    <path d="M6 11c0-2 1.5-3 3-3M12 11c0-2 1.5-3 3-3M18 11c0-2 1.5-3 3-3" />
  </svg>
);

export const LeafIcon = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}>
    <path d="M5 19c-1-8 4-14 15-15-.5 10-6 15.5-15 15Z" />
    <path d="M5 19 14 10M9 15h4.5M11 13V9" />
  </svg>
);

export const CellIcon = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}>
    <ellipse cx="12" cy="12" rx="9" ry="7.5" />
    <circle cx="11" cy="11.5" r="3" />
    <circle cx="11.6" cy="11" r=".8" />
    <path d="M16.5 15.5c.8-.4 1.6-.4 2 .2M6 15c.6.6 1.4.8 2.2.6" />
  </svg>
);
