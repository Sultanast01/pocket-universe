import { useEffect, useRef, useState } from 'react';
import Pip from './Pip.jsx';
import { sfx } from '../game/sound.js';

// The "Pip is evolving!" moment, in three beats like a Pokémon evolution:
//   charge (old Pip glows and shakes) → flash (white burst) → reveal (new Pip + confetti).
// Each beat is just a CSS class; the timers move from one to the next.
const PERKS = {
  Sprout: 'Pip grew its first leaf! It can now remember what you teach it.',
  Explorer: 'A second leaf! Pip is ready for Boss Island.',
  Scholar: 'Pip is fully grown and sparkling. You taught it everything!',
};
const COLORS = ['#FFC93C', '#3DD598', '#FF6B9A', '#7CC4FF', '#9B86FF', '#FF9F43'];

export default function EvolveScene({ from, to, wearing, onDone }) {
  // People who ask their device for less motion skip straight to the result.
  const calm = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const [beat, setBeat] = useState(calm ? 'reveal' : 'charge');
  const buttonRef = useRef(null);

  useEffect(() => {
    if (calm) { sfx.evolve(); return undefined; }
    sfx.charge();
    const t1 = setTimeout(() => setBeat('flash'), 1800);
    const t2 = setTimeout(() => { setBeat('reveal'); sfx.evolve(); }, 2250);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [calm]);

  // Move focus to the button once it appears, so keyboard users can close it.
  useEffect(() => { if (beat === 'reveal') buttonRef.current?.focus(); }, [beat]);

  const shown = beat === 'reveal' ? to : from;
  return (
    <div className={`evolve ${beat}`} role="dialog" aria-modal="true" aria-label={`Pip evolved from ${from} to ${to}`}>
      <div className="evolve-card">
        <p className="eyebrow" style={{ color: '#FFE68A', fontSize: 14 }} aria-live="polite">
          {beat === 'reveal' ? 'Evolution complete!' : 'What? Pip is evolving!'}
        </p>
        <div className="evolve-stage">
          <div className="evolve-glow" />
          {beat === 'reveal' && COLORS.flatMap((c, i) => [0, 1].map((j) => {
            const angle = ((i * 2 + j) / 12) * Math.PI * 2;
            return <span key={`${i}-${j}`} className="confetti" style={{ background: c, '--x': `${Math.cos(angle) * 140}px`, '--y': `${Math.sin(angle) * 140}px`, '--r': `${(i + j) * 90}deg` }} />;
          }))}
          <div className="evolve-pip"><Pip size={170} mood={beat === 'reveal' ? 'party' : 'curious'} stage={shown} hat={wearing.hat} goggles={wearing.goggles} /></div>
        </div>
        {beat === 'reveal' ? (
          <>
            <h1 style={{ fontSize: 30, color: '#fff' }}>{from} → {to}!</h1>
            <p style={{ fontSize: 15, color: '#E7E0FF' }}>{PERKS[to] || 'Pip changed!'}</p>
            <button ref={buttonRef} className="btn" style={{ width: '100%', marginTop: 6 }} onClick={onDone}>Yay, Pip!</button>
          </>
        ) : (
          <p style={{ fontSize: 15, color: '#E7E0FF' }}>Everything you taught Pip is changing it…</p>
        )}
      </div>
    </div>
  );
}
