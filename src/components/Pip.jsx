// Pip, drawn in SVG so it stays sharp at any size and can change mood instantly.
// mood: 'happy' | 'curious' | 'confused' | 'party'
// stage: 'Egg' | 'Sprout' | 'Explorer' | 'Scholar' (each form adds something you can SEE)

const MOUTHS = {
  happy: { d: 'M40 70 Q50 78 60 70', fill: 'none' },
  curious: { d: 'M46 71 Q50 75 54 71 Q50 67 46 71 Z', fill: '#221F3D' },
  confused: { d: 'M41 72 Q45.5 68 50 72 T59 72', fill: 'none' },
  party: { d: 'M37 67 Q50 84 63 67 Z', fill: '#221F3D' },
};

export default function Pip({ mood = 'happy', size = 120, hat = false, goggles = false, stage = 'Sprout', className = '' }) {
  const level = { Egg: 0, Sprout: 1, Explorer: 2, Scholar: 3 }[stage] ?? 1;
  const look = { curious: -3, confused: 1 }[mood] ?? 0; // eyes glance up when curious
  const lean = mood === 'curious' ? 2 : 0;
  const mouth = MOUTHS[mood] || MOUTHS.happy;
  const ink = '#221F3D';

  return (
    <svg className={className} width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={`Pip the ${stage} looks ${mood}`}>
      {mood === 'party' && (
        <g>
          <rect x="8" y="20" width="6" height="6" rx="1" fill="#FFC93C" transform="rotate(20 11 23)" />
          <rect x="86" y="26" width="6" height="6" rx="1" fill="#3DD598" transform="rotate(-15 89 29)" />
          <circle cx="14" cy="46" r="3" fill="#FF6B9A" />
          <circle cx="90" cy="52" r="3" fill="#7CC4FF" />
        </g>
      )}
      {level >= 3 && (
        <g fill="#FFC93C" stroke={ink} strokeWidth="1.5" strokeLinejoin="round">
          <path d="M12 30l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" />
          <path d="M88 36l1.6 3.2 3.2 1.6-3.2 1.6-1.6 3.2-1.6-3.2-3.2-1.6 3.2-1.6z" />
          <path d="M84 8l1.4 2.8 2.8 1.4-2.8 1.4-1.4 2.8-1.4-2.8-2.8-1.4 2.8-1.4z" />
        </g>
      )}
      <line x1="50" y1="28" x2="50" y2="13" stroke={ink} strokeWidth="3" strokeLinecap="round" />
      {level >= 1 && <path d="M50 21 Q60 11 67 17 Q59 27 50 21Z" fill="#3DD598" stroke={ink} strokeWidth="2" strokeLinejoin="round" />}
      {level >= 2 && <path d="M50 24 Q40 14 33 20 Q41 30 50 24Z" fill="#3DD598" stroke={ink} strokeWidth="2" strokeLinejoin="round" />}
      <path d="M50 3l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.6-4.8 2.6.9-5.4-3.9-3.8 5.4-.8z" fill="#FFC93C" stroke={ink} strokeWidth="2.5" strokeLinejoin="round" />
      <ellipse cx="38" cy="90" rx="9" ry="5" fill="#6C4FF0" stroke={ink} strokeWidth="2.5" />
      <ellipse cx="62" cy="90" rx="9" ry="5" fill="#6C4FF0" stroke={ink} strokeWidth="2.5" />
      <ellipse cx="50" cy="58" rx="34" ry="31" fill="#9B86FF" stroke={ink} strokeWidth="2.5" />
      <ellipse cx="50" cy="70" rx="20" ry="14" fill="#B5A8FF" />
      {hat && (
        <g>
          <path d="M24 36c4-14 48-14 52 0z" fill="#FF9F43" stroke={ink} strokeWidth="2.5" />
          <rect x="18" y="34" width="64" height="6" rx="3" fill="#E9782A" stroke={ink} strokeWidth="2.5" />
        </g>
      )}
      {level === 0 && (
        <g>
          <path d="M13 76 L21 69 L29 77 L37 69 L45 77 L53 69 L61 77 L69 69 L77 77 L87 69 L87 82 Q87 98 50 98 Q13 98 13 82 Z" fill="#FFF4D6" stroke={ink} strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="30" cy="87" r="3" fill="#FFD98A" />
          <circle cx="66" cy="89" r="4" fill="#FFD98A" />
          <circle cx="50" cy="84" r="2" fill="#FFD98A" />
        </g>
      )}
      <circle cx="37" cy="52" r="9" fill="#fff" stroke={ink} strokeWidth="2" />
      <circle cx="63" cy="52" r={mood === 'confused' ? 7 : 9} fill="#fff" stroke={ink} strokeWidth="2" />
      <circle cx={37 + lean} cy={53 + look} r="4.5" fill={ink} />
      <circle cx={63 + lean} cy={53 + look} r="4.5" fill={ink} />
      <circle cx={38.5 + lean} cy={50.5 + look} r="1.6" fill="#fff" />
      <circle cx={64.5 + lean} cy={50.5 + look} r="1.6" fill="#fff" />
      {goggles && (
        <g fill="none" stroke="#2BB673" strokeWidth="3.5" strokeLinecap="round">
          <circle cx="37" cy="52" r="11.5" />
          <circle cx="63" cy="52" r="11.5" />
          <path d="M48.5 52h3M16 50l9.5 1.5M84 50l-9.5 1.5" />
        </g>
      )}
      {mood === 'confused' && <path d="M55 38l14 3" stroke={ink} strokeWidth="3" strokeLinecap="round" />}
      <circle cx="26" cy="63" r="4" fill="#FF9DC0" opacity="0.7" />
      <circle cx="74" cy="63" r="4" fill="#FF9DC0" opacity="0.7" />
      <path d={mouth.d} fill={mouth.fill} stroke={ink} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
