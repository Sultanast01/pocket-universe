import { useEffect } from 'react';
import { sfx } from '../game/sound.js';

// A trophy pop-up that slides down from the top, plays a sound, and leaves by
// itself after a few seconds (or when tapped). The app shows them one at a time.
export default function AchievementToast({ achievement, onDone }) {
  useEffect(() => {
    sfx.trophy();
    const t = setTimeout(onDone, 3200);
    return () => clearTimeout(t);
  }, [achievement.id, onDone]);

  return (
    <button className="toast" onClick={onDone} role="status" aria-live="polite">
      <span className="toast-icon" aria-hidden="true">{achievement.icon}</span>
      <span style={{ textAlign: 'left' }}>
        <span className="eyebrow" style={{ display: 'block', color: 'var(--orange)' }}>{achievement.kind === 'level' ? 'Level up!' : 'Achievement unlocked!'}</span>
        <span style={{ display: 'block', fontFamily: 'var(--heading)', fontSize: 18 }}>{achievement.name}</span>
        <span style={{ display: 'block', fontSize: 13, color: 'var(--ink-soft)' }}>{achievement.goal}</span>
      </span>
    </button>
  );
}
