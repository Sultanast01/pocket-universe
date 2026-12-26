import { ACHIEVEMENTS } from '../game/achievements.js';
import { useState } from 'react';
import Pip from '../components/Pip.jsx';
import { Back, Hat, Goggles, Lock } from '../components/Icons.jsx';
import { PIP_STAGES, pipStage } from '../game/progress.js';
import { getPipVoice, setPipVoice, speak, canSpeak } from '../game/voice.js';

// Pip's lines are built from what the player has actually taught it, so Pip
// "knows" exactly what you know. That's the heart of the pet idea.
function pipLines(taughtTitles, stageName, nextName) {
  const lines = ['Hi! I only know what you teach me.', 'Hehe, that tickles!'];
  if (taughtTitles.length === 0) lines.push("I don't know anything yet. Can we start a mission?");
  taughtTitles.forEach((t) => lines.push(`Guess what? You taught me about ${t.toLowerCase()}!`));
  if (nextName) lines.push(`Teach me more and I'll grow from ${stageName} to ${nextName}!`);
  return lines;
}

const ITEMS = [
  { id: 'hat', name: 'Explorer hat', Icon: Hat },
  { id: 'goggles', name: 'Lab goggles', Icon: Goggles },
];

export default function PipRoom({ world, progress, setProgress, onBack, onPlay }) {
  const earned = new Set(progress.achievements || []); // trophies already won
  const [taps, setTaps] = useState(0);
  const [voice, setVoice] = useState(getPipVoice);
  const { stage, next, toNext, index } = pipStage(progress);
  const taught = world.missions.filter((m) => progress.taught.includes(m.id));
  const nextMission = world.missions.find((m) => !progress.taught.includes(m.id));
  const lines = pipLines(taught.map((m) => m.learned.title), stage.name, next?.name);
  const moods = ['happy', 'party', 'happy', 'curious'];

  const toggle = (id) => setProgress((p) => ({ ...p, wearing: { ...p.wearing, [id]: !p.wearing[id] } }));
  const pct = next ? Math.round(((progress.taught.length - stage.needs) / (next.needs - stage.needs)) * 100) : 100;

  return (
    <main className="screen">
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <button className="icon-btn" onClick={onBack} aria-label="Back to the map"><Back /></button>
        <h1 style={{ fontSize: 21 }}>Pip's room</h1>
        <span className="tag" style={{ background: 'var(--yellow)' }}>{stage.name}</span>
      </header>

      <section className="card" style={{ position: 'relative', overflow: 'hidden', background: '#FFD6E7', borderRadius: 26, boxShadow: '0 6px 0 var(--ink)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, padding: '14px 16px 16px' }}>
        <div aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 120, background: '#FFB8D2', borderTop: 'var(--line)' }} />
        <div aria-hidden="true" style={{ position: 'absolute', left: 18, top: 62, width: 54, height: 44, borderRadius: 10, background: '#BFE8FF', border: 'var(--line)' }} />
        <p aria-live="polite" style={{ position: 'relative', alignSelf: 'stretch', background: '#fff', border: 'var(--line)', borderRadius: 16, padding: '8px 12px', textAlign: 'center', fontWeight: 800, minHeight: 42 }}>
          {lines[taps % lines.length]}
        </p>
        <button onClick={() => { const n = taps + 1; setTaps(n); speak(lines[n % lines.length]); }} aria-label="Pet Pip" style={{ position: 'relative', border: 'none', background: 'transparent', padding: 0, cursor: 'pointer' }}>
          <Pip className="bob" size={150} mood={moods[taps % moods.length]} hat={progress.wearing.hat} goggles={progress.wearing.goggles} stage={pipStage(progress).stage.name} />
        </button>
        <h2 style={{ position: 'relative', fontSize: 22 }}>Pip the {stage.name}</h2>
        <span style={{ position: 'relative', fontSize: 13, color: '#7A2A4A' }}>Tap Pip to say hi</span>
      </section>

      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '12px 14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <h2 style={{ fontSize: 16 }}>{next ? `Next form: ${next.name}` : 'Fully grown!'}</h2>
          {next && <span style={{ fontSize: 13, color: 'var(--ink-soft)' }}>{toNext} more {toNext === 1 ? 'idea' : 'ideas'}</span>}
        </div>
        <div role="progressbar" aria-label="Growth to next form" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}
          style={{ height: 14, borderRadius: 7, background: 'var(--locked)', border: '2px solid var(--ink)', overflow: 'hidden' }}>
          <div style={{ width: `${pct}%`, height: '100%', background: '#9B86FF' }} />
        </div>
        <ol style={{ display: 'flex', justifyContent: 'space-between', listStyle: 'none', margin: 0, padding: 0, fontSize: 12, fontWeight: 800 }}>
          {PIP_STAGES.map((s, i) => (
            <li key={s.name} style={{ color: i < index ? 'var(--mint-ink)' : i === index ? 'var(--purple)' : 'var(--ink-faint)' }}>{s.name}{i < index ? ' ✓' : ''}</li>
          ))}
        </ol>
      </section>

      <section className="card" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, textAlign: 'center', padding: 12 }} aria-label="Scoreboard">
        <div><div className="eyebrow">You</div><div style={{ fontFamily: 'var(--heading)', fontSize: 26 }}>{progress.score?.you || 0}</div></div>
        <div><div className="eyebrow">vs Pip</div><div style={{ fontFamily: 'var(--heading)', fontSize: 26 }}>{progress.score?.pip || 0}</div></div>
        <div><div className="eyebrow">Best combo</div><div style={{ fontFamily: 'var(--heading)', fontSize: 26 }}>×{progress.bestCombo || 0}</div></div>
        <p style={{ gridColumn: '1 / -1', fontSize: 12, color: 'var(--ink-soft)' }}>Each mission, Pip bets on an answer. Beat Pip's bet to score.</p>
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }} aria-label="Trophy shelf">
        <h2 style={{ fontSize: 17 }}>Trophy shelf <span style={{ color: 'var(--ink-soft)', fontSize: 14 }}>{earned.size} / {ACHIEVEMENTS.length}</span></h2>
        <div className="shelf">
          {ACHIEVEMENTS.map((a) => {
            const got = earned.has(a.id);
            return (
              <div key={a.id} className={`badge ${got ? '' : 'locked'}`} aria-label={`${a.name}: ${got ? 'earned' : 'locked. ' + a.goal}`}>
                <span className="badge-icon" aria-hidden="true">{a.icon}</span>
                <span style={{ fontWeight: 800, fontSize: 12 }}>{a.name}</span>
                <span style={{ fontSize: 11, color: 'var(--ink-soft)' }}>{a.goal}</span>
              </div>
            );
          })}
        </div>
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <h2 style={{ fontSize: 17 }}>What you've taught Pip</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {taught.length === 0 && <span style={{ fontSize: 14, color: 'var(--ink-soft)' }}>Nothing yet. Pip is waiting!</span>}
          {taught.map((m) => <span key={m.id} className="tag" style={{ background: 'var(--mint-tint)' }}>{m.learned.title}</span>)}
          {nextMission && (
            <button className="chip-btn" style={{ borderStyle: 'dashed' }} onClick={() => onPlay(nextMission.id)}>+ {nextMission.title} next</button>
          )}
        </div>
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <h2 id="voice-label" style={{ fontSize: 17 }}>Pip's voice</h2>
        <div role="radiogroup" aria-labelledby="voice-label" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
          {[['pip', 'Pip-speak'], ['read', 'Read aloud'], ['off', 'Off']].filter(([m]) => m !== 'read' || canSpeak).map(([mode, label]) => (
            <button key={mode} role="radio" aria-checked={voice === mode} className="chip-btn"
              onClick={() => { setPipVoice(mode); setVoice(mode); if (mode !== 'off') speak(mode === 'pip' ? 'Hi! This is how I talk!' : 'Hi! I will read my words out loud.'); }}
              style={{ minHeight: 44, background: voice === mode ? 'var(--purple-tint)' : '#fff', borderColor: voice === mode ? 'var(--purple)' : 'var(--ink)' }}>
              {label}
            </button>
          ))}
        </div>
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <h2 style={{ fontSize: 17 }}>Wardrobe</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10 }}>
          {ITEMS.map(({ id, name, Icon }) => {
            const owned = progress.items.includes(id);
            const on = progress.wearing[id];
            if (!owned) {
              return (
                <div key={id} style={{ minHeight: 86, borderRadius: 16, border: '2.5px dashed #9C95C4', background: '#ECE8FA', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, fontSize: 12, color: 'var(--ink-faint)', textAlign: 'center', padding: 6 }}>
                  <Lock /><span>{name}<br />not found yet</span>
                </div>
              );
            }
            return (
              <button key={id} aria-pressed={on} onClick={() => toggle(id)} style={{
                minHeight: 86, borderRadius: 16, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, fontSize: 12, fontWeight: 800, cursor: 'pointer', padding: 6,
                background: on ? 'var(--purple-tint)' : '#fff', border: `2.5px solid ${on ? 'var(--purple)' : 'var(--ink)'}`, boxShadow: `0 4px 0 ${on ? 'var(--purple)' : 'var(--ink)'}`,
              }}>
                <Icon /><span>{name}</span>
              </button>
            );
          })}
          <div style={{ minHeight: 86, borderRadius: 16, border: '2.5px dashed #9C95C4', background: '#ECE8FA', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, fontSize: 12, color: 'var(--ink-faint)', textAlign: 'center', padding: 6 }}>
            <Lock /><span>More in new worlds</span>
          </div>
        </div>
      </section>
    </main>
  );
}
