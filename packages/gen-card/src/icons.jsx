import React from 'react';

const svg = (size = 16, extra = {}) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.85,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  ...extra,
});

export const IconChevronDown = ({ size = 16, className, ...rest }) => (
  <svg {...svg(size, rest)} className={className}><path d="m6 9 6 6 6-6" /></svg>
);

export const IconChevronRight = ({ size = 15, className, ...rest }) => (
  <svg {...svg(size, rest)} className={className}><path d="m9 18 6-6-6-6" /></svg>
);

export const IconCheck = ({ size = 14, className, ...rest }) => (
  <svg {...svg(size, { strokeWidth: 2.3, ...rest })} className={className}><path d="M20 6 9 17l-5-5" /></svg>
);

export const IconPlus = ({ size = 15, className, ...rest }) => (
  <svg {...svg(size, rest)} className={className}><path d="M12 5v14M5 12h14" /></svg>
);

export const IconMinus = ({ size = 15, className, ...rest }) => (
  <svg {...svg(size, rest)} className={className}><path d="M5 12h14" /></svg>
);

export const IconClose = ({ size = 14, className, ...rest }) => (
  <svg {...svg(size, rest)} className={className}><path d="M18 6 6 18M6 6l12 12" /></svg>
);

export const IconGrip = ({ size = 14, className, ...rest }) => (
  <svg {...svg(size, { fill: 'currentColor', stroke: 'none', ...rest })} className={className}>
    <circle cx="9" cy="6" r="1.5" /><circle cx="15" cy="6" r="1.5" />
    <circle cx="9" cy="12" r="1.5" /><circle cx="15" cy="12" r="1.5" />
    <circle cx="9" cy="18" r="1.5" /><circle cx="15" cy="18" r="1.5" />
  </svg>
);

export const IconArrowUp = ({ size = 14, className, ...rest }) => (
  <svg {...svg(size, rest)} className={className}><path d="m18 15-6-6-6 6" /></svg>
);

export const IconArrowDown = ({ size = 14, className, ...rest }) => (
  <svg {...svg(size, rest)} className={className}><path d="m6 9 6 6 6-6" /></svg>
);

export const IconHeart = ({ size = 16, filled = false, className, ...rest }) => (
  <svg {...svg(size, { fill: filled ? 'currentColor' : 'none', strokeWidth: 1.9, ...rest })} className={className}>
    <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
  </svg>
);

export const IconDownload = ({ size = 15, className, ...rest }) => (
  <svg {...svg(size, rest)} className={className}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" x2="12" y1="15" y2="3" />
  </svg>
);

export const IconExternalLink = ({ size = 13, className, ...rest }) => (
  <svg {...svg(size, rest)} className={className}>
    <path d="M15 3h6v6" /><path d="M10 14 21 3" />
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
  </svg>
);

export const IconCopy = ({ size = 14, className, ...rest }) => (
  <svg {...svg(size, rest)} className={className}>
    <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
    <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
  </svg>
);

export const IconFolder = ({ size = 15, className, ...rest }) => (
  <svg {...svg(size, rest)} className={className}>
    <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
  </svg>
);

export const IconFile = ({ size = 15, className, ...rest }) => (
  <svg {...svg(size, rest)} className={className}>
    <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
    <path d="M14 2v4a2 2 0 0 0 2 2h4" />
  </svg>
);

export const IconComment = ({ size = 14, className, ...rest }) => (
  <svg {...svg(size, rest)} className={className}>
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  </svg>
);

export const IconSearch = ({ size = 15, className, ...rest }) => (
  <svg {...svg(size, rest)} className={className}>
    <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
  </svg>
);

export const IconCheckCircle = ({ size = 16, className, ...rest }) => (
  <svg {...svg(size, { fill: 'currentColor', stroke: 'none', ...rest })} className={className}>
    <circle cx="12" cy="12" r="10" />
    <path d="m9 12.2 2 2 4.5-4.5" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconAlertCircle = ({ size = 16, className, ...rest }) => (
  <svg {...svg(size, { fill: 'currentColor', stroke: 'none', ...rest })} className={className}>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 7.5v5.5" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
    <circle cx="12" cy="16.2" r="1.2" fill="#fff" />
  </svg>
);

export const IconClockCircle = ({ size = 16, className, ...rest }) => (
  <svg {...svg(size, rest)} className={className}>
    <circle cx="12" cy="12" r="9.5" />
    <path d="M12 7.5v4.5l3 1.5" />
  </svg>
);
