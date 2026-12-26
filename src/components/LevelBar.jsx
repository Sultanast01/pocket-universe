import { useEffect, useState } from 'react';
import { levelFor } from '../game/levels.js';

// An XP bar that fills from `from` XP to `to` XP. If it crosses a level, it
// fills to the end, flashes "Level up!", then carries on in the next level.
export default function LevelBar({ from, to }) {
  const calm = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const [xp, setXp] = useState(calm ? to : from);

  useEffect(() => {
    if (calm || from === to) return undefined;
    const start = performance.now();
    const ms = 1200;
    let frame;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / ms);
      const eased = 1 - (1 - t) ** 3; // fast at first, then settles
      setXp(Math.round(from + (to - from) * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [from, to, calm]);

  const { level, into, need } = levelFor(xp);
  const leveled = levelFor(from).level < level;
  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 4 }} aria-label={`Level ${levelFor(to).level}`}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 800 }}>
        <span>Level {level} {leveled && <span className="pop" style={{ color: 'var(--orange)' }}>· Level up!</span>}</span>
        <span style={{ color: 'var(--ink-soft)' }}>{into} / {need} XP</span>
      </div>
      <div style={{ height: 14, border: 'var(--line)', borderRadius: 99, background: 'var(--locked)', overflow: 'hidden' }}>
        <div style={{ width: `${(into / need) * 100}%`, height: '100%', background: 'linear-gradient(90deg, var(--gold), var(--orange))' }} />
      </div>
    </div>
  );
}
