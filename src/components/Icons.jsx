// Small inline icons (decorative, so hidden from screen readers).
const base = { 'aria-hidden': true, focusable: false };

export const Star = ({ size = 18, fill = '#FFC93C' }) => (
  <svg {...base} width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke="#221F3D" strokeWidth="1.7" strokeLinejoin="round"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z" /></svg>
);
export const Heart = ({ size = 18 }) => (
  <svg {...base} width={size} height={size} viewBox="0 0 24 24" fill="#FF6B9A" stroke="#221F3D" strokeWidth="1.8" strokeLinejoin="round"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>
);
export const Flame = ({ size = 18 }) => (
  <svg {...base} width={size} height={size} viewBox="0 0 24 24" fill="#FF7A2F" stroke="#221F3D" strokeWidth="1.8" strokeLinejoin="round"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-6 1-9.5z" /></svg>
);
export const Play = ({ size = 34 }) => (
  <svg {...base} width={size} height={size} viewBox="0 0 24 24" fill="#fff" stroke="#221F3D" strokeWidth="1.6" strokeLinejoin="round"><path d="M8 5v14l11-7z" /></svg>
);
export const Lock = ({ size = 22, color = '#6E679B' }) => (
  <svg {...base} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
);
export const Close = () => (
  <svg {...base} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
);
export const Back = () => (
  <svg {...base} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
);
export const Goggles = ({ size = 30 }) => (
  <svg {...base} width={size} height={size} viewBox="0 0 24 24" fill="#DFF7EC" stroke="#2BB673" strokeWidth="2.2" strokeLinecap="round"><circle cx="7.5" cy="12" r="3.5" /><circle cx="16.5" cy="12" r="3.5" /><path d="M11 12h2M2 11l2 .5M22 11l-2 .5" fill="none" /></svg>
);
export const Hat = ({ size = 30 }) => (
  <svg {...base} width={size} height={size} viewBox="0 0 24 24" fill="#FF9F43" stroke="#221F3D" strokeWidth="1.8" strokeLinejoin="round"><path d="M5 14c1-7 13-7 14 0z" /><rect x="3" y="14" width="18" height="3" rx="1.5" fill="#E9782A" /></svg>
);
export const Germ = ({ size = 54 }) => (
  <svg {...base} width={size} height={size} viewBox="0 0 60 60">
    <g stroke="#221F3D" strokeWidth="2.5" strokeLinecap="round"><path d="M30 6v8M30 46v8M6 30h8M46 30h8M13 13l6 6M41 41l6 6M47 13l-6 6M19 41l-6 6" /></g>
    {[[30, 6], [30, 54], [6, 30], [54, 30]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="3.5" fill="#FF6B9A" stroke="#221F3D" strokeWidth="2" />)}
    <circle cx="30" cy="30" r="15" fill="#FF6B9A" stroke="#221F3D" strokeWidth="2.5" />
    <path d="M23 27l4 2M37 27l-4 2M24 36q6-4 12 0" stroke="#221F3D" strokeWidth="2.5" fill="none" strokeLinecap="round" />
  </svg>
);
export const Planet = ({ size = 54 }) => (
  <svg {...base} width={size} height={size} viewBox="0 0 60 60">
    <circle cx="30" cy="30" r="16" fill="#9B86FF" stroke="#221F3D" strokeWidth="2.5" />
    <ellipse cx="30" cy="31" rx="27" ry="8" fill="none" stroke="#221F3D" strokeWidth="2.5" transform="rotate(-18 30 31)" />
    <circle cx="24" cy="25" r="3" fill="#B5A8FF" />
    <circle cx="35" cy="34" r="2" fill="#B5A8FF" />
    <circle cx="52" cy="10" r="2.5" fill="#FFC93C" stroke="#221F3D" strokeWidth="1.5" />
  </svg>
);
