import { useMemo, useState } from 'react';
import Pip from '../components/Pip.jsx';
import { pipStage } from '../game/progress.js';
import { levelFor } from '../game/levels.js';
import { sfx } from '../game/sound.js';

// The opening screen: a little night sky with floating islands, Pip dropping
// in, and the title popping in letter by letter. Everything is CSS animation
// (see "Opening screen" in styles.css); this file only lays the scene out.
const TITLE = 'Pocket Universe';
const STEPS = ['Predict', 'See it happen', 'Teach Pip'];

export default function OpeningScreen({ progress, onStart }) {
  const [leaving, setLeaving] = useState(false);
  const stage = pipStage(progress).stage.name;
  const returning = progress.taught.length > 0;

  // Star positions are worked out once (useMemo), so they don't jump on re-render.
  const stars = useMemo(() => Array.from({ length: 34 }, (_, i) => ({
    left: (i * 37) % 100, top: (i * 53) % 70, size: 2 + (i % 3), delay: (i % 7) * 0.4,
  })), []);

  function start() {
    if (leaving) return;
    sfx.win();
    setLeaving(true);
    setTimeout(onStart, 450); // let the zoom-out finish first
  }

  return (
    <main className={`intro ${leaving ? 'leaving' : ''}`}>
      {stars.map((s, i) => (
        <span key={i} className="intro-star" aria-hidden="true"
          style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.size, height: s.size, animationDelay: `${s.delay}s` }} />
      ))}
      <Island className="island a" />
      <Island className="island b" />
      <Island className="island c" />

      <div className="intro-stage">
        <div className="orbit" aria-hidden="true"><span className="orbit-planet" /></div>
        <div className="intro-pip">
          <Pip size={150} mood={returning ? 'happy' : 'curious'} stage={stage} hat={progress.wearing.hat} goggles={progress.wearing.goggles} />
        </div>
      </div>

      <h1 className="intro-title" aria-label={TITLE}>
        {[...TITLE].map((ch, i) => (
          <span key={i} aria-hidden="true" style={{ animationDelay: `${0.6 + i * 0.05}s` }}>{ch === ' ' ? '\u00a0' : ch}</span>
        ))}
      </h1>
      <p className="intro-tagline">
        {returning ? `Welcome back! Pip the ${stage} missed you. You're level ${levelFor(progress.xp).level}.` : 'Your notes become a world. Teach Pip to hatch it.'}
      </p>

      <ol className="intro-steps" aria-label="How it works">
        {STEPS.map((s, i) => (
          <li key={s} style={{ animationDelay: `${1.5 + i * 0.15}s` }}><b>{i + 1}</b>{s}</li>
        ))}
      </ol>

      <button className="btn intro-play" onClick={start}>{returning ? 'Continue' : 'Start'}</button>
    </main>
  );
}

function Island({ className }) {
  return (
    <svg className={className} viewBox="0 0 120 60" aria-hidden="true">
      <path d="M8 22 Q60 8 112 22 L96 40 Q60 62 24 40 Z" fill="#8A6CFF" stroke="#221F3D" strokeWidth="3" strokeLinejoin="round" />
      <path d="M8 22 Q60 8 112 22 Q60 34 8 22Z" fill="#3DD598" stroke="#221F3D" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="40" cy="15" r="5" fill="#FFC93C" stroke="#221F3D" strokeWidth="2.5" />
    </svg>
  );
}
