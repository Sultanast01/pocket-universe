import { levelFor } from '../game/levels.js';
import { todayString } from '../game/achievements.js';
import Pip from '../components/Pip.jsx';
import { Star, Play, Lock, Flame } from '../components/Icons.jsx';
import { missionState, pipStage } from '../game/progress.js';
import { canFightBoss } from '../game/boss.js';
import { isMuted, setMuted, sfx } from '../game/sound.js';
import { useState } from 'react';

// The adventure map: missions sit on a winding trail. Node positions follow a
// simple zig-zag, and the trail is one SVG curve drawn through the same points,
// so adding a mission to the data automatically adds it to the map.
const MAP_W = 350;
const STEP_Y = 130;
const X = [120, 232];

function nodePoints(count) {
  return Array.from({ length: count }, (_, i) => ({ x: X[i % 2], y: 100 + i * STEP_Y }));
}

function trailPath(points) {
  return points.reduce((d, p, i) => {
    if (i === 0) return `M${p.x} ${p.y}`;
    const prev = points[i - 1];
    const midY = (prev.y + p.y) / 2;
    return `${d} C ${prev.x} ${midY}, ${p.x} ${midY}, ${p.x} ${p.y}`;
  }, '');
}

export default function MapScreen({ world, worlds, onSwitchWorld, progress, practiceLoading, onPractice, onPlay, onOpenPip, onNewWorld, onBoss }) {
  // A streak only counts if you studied today or yesterday; otherwise it has lapsed and shows nothing.
  const last = progress.streak?.last;
  const yesterday = todayString(new Date(Date.now() - 864e5));
  const streakDays = last === todayString() || last === yesterday ? progress.streak.count : 0;
  const [muted, setMutedState] = useState(isMuted);
  const stops = [...world.missions.map((m, i) => ({ kind: 'mission', mission: m, state: missionState(world, i, progress) })), bossStop(world, progress)];
  const points = nodePoints(stops.length);
  const height = points[points.length - 1].y + 70;
  const done = world.missions.filter((m) => progress.taught.includes(m.id)).length;
  const totalStars = Object.values(progress.stars).reduce((a, b) => a + b, 0);
  const pip = pipStage(progress);
  const worldIndex = worlds.findIndex((w) => w.id === world.id) + 1;
  const missionIds = new Set(world.missions.map((m) => m.id));
  const weakHere = progress.weak.filter((w) => missionIds.has(w.missionId));

  return (
    <main className="screen" style={{ paddingBottom: 32 }}>
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h1 style={{ fontSize: 19, whiteSpace: 'nowrap' }}>Pocket Universe</h1>
        <div style={{ display: 'flex', gap: 6, flex: 'none' }}>
          <button className="pill" aria-pressed={!muted} aria-label={muted ? 'Sound off. Turn on' : 'Sound on. Turn off'} style={{ cursor: 'pointer', padding: '5px 9px' }}
            onClick={() => { setMuted(!muted); setMutedState(!muted); if (muted) sfx.tap(); }}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#221F3D" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="#FFE68A" />{muted ? <path d="M17 9l5 6M22 9l-5 6" /> : <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />}</svg>
          </button>
          <span className="pill" aria-label={`${totalStars} stars`}><Star size={16} />{totalStars}</span>
          <span className="pill" aria-label={`Level ${levelFor(progress.xp).level}, ${progress.xp} XP`} style={{ color: 'var(--purple)' }}>Lv {levelFor(progress.xp).level}</span>
        </div>
      </header>

      <section className="card" style={{ background: 'var(--purple)', color: '#fff', display: 'flex', alignItems: 'center', gap: 8, padding: '16px 14px 16px 18px' }}>
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span className="eyebrow" style={{ color: '#E4DDFF' }}>World {worldIndex} · {world.course}</span>
          <h2 style={{ fontSize: 24 }}>{world.title}</h2>
          <div role="progressbar" aria-label="World progress" aria-valuemin={0} aria-valuemax={world.missions.length} aria-valuenow={done}
            style={{ height: 12, borderRadius: 6, background: '#4B32C8', border: '2px solid var(--ink)', overflow: 'hidden' }}>
            <div style={{ width: `${(done / world.missions.length) * 100}%`, height: '100%', background: 'var(--mint)', transition: 'width .6s' }} />
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <span className="tag" style={{ background: '#fff', color: 'var(--ink)', padding: '3px 10px', fontSize: 12 }}>Pip: {pip.stage.name}</span>
            {streakDays > 0 && (
              <span className="tag" aria-label={`${streakDays}-day study streak`} style={{ background: '#fff', color: 'var(--ink)', padding: '3px 10px', fontSize: 12 }}>
                📅 {streakDays}-day streak
              </span>
            )}
            {progress.combo > 0 && (
              <span className={`tag ${progress.combo >= 2 ? 'combo-hot' : ''}`} aria-label={`Combo ${progress.combo}`} style={{ background: 'var(--yellow)', color: 'var(--ink)', padding: '3px 10px', fontSize: 12, gap: 4, alignItems: 'center' }}>
                <Flame size={14} />Combo ×{progress.combo}
              </span>
            )}
          </div>
        </div>
        <button onClick={onOpenPip} aria-label={`Open Pip's room. Pip is at the ${pip.stage.name} stage`} style={{ border: 'none', background: 'transparent', padding: 0, cursor: 'pointer' }}>
          <Pip className="bob" size={80} mood="happy" hat={progress.wearing.hat} goggles={progress.wearing.goggles} stage={pipStage(progress).stage.name} />
        </button>
      </section>

      <nav aria-label="Your worlds" style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 6 }}>
        {worlds.map((w) => (
          <button key={w.id} className="chip-btn" aria-pressed={w.id === world.id} onClick={() => onSwitchWorld(w.id)}
            style={{ flex: 'none', background: w.id === world.id ? 'var(--purple-tint)' : '#fff', borderColor: w.id === world.id ? 'var(--purple)' : 'var(--ink)' }}>
            {w.title}
          </button>
        ))}
        <button className="chip-btn" onClick={onNewWorld} style={{ flex: 'none', background: 'var(--orange)' }}>+ New world</button>
      </nav>

      {weakHere.length > 0 && (
        <section className="card" style={{ background: 'var(--blue-tint)', display: 'flex', flexDirection: 'column', gap: 8, padding: '12px 14px' }}>
          <h2 style={{ fontSize: 16 }}>Pip's practice list</h2>
          <p style={{ fontSize: 13, color: 'var(--ink-soft)' }}>Ideas you nearly had. Pip will come at them from a new angle.</p>
          {weakHere.slice(0, 3).map((w) => {
            const loading = practiceLoading && practiceLoading.missionId === w.missionId && practiceLoading.ideaId === w.ideaId;
            return (
              <button key={w.missionId + w.ideaId} className="option" disabled={Boolean(practiceLoading)} onClick={() => onPractice(w)}
                style={{ minHeight: 48, fontSize: 14, boxShadow: '0 3px 0 var(--ink)' }}>
                <span style={{ flex: 1 }}>{w.label}</span>
                <span style={{ fontFamily: 'var(--heading)', color: 'var(--purple)' }}>{loading ? 'Making…' : 'Practise'}</span>
              </button>
            );
          })}
        </section>
      )}

      <div style={{ position: 'relative', width: MAP_W, height, margin: '0 auto' }}>
        <svg width={MAP_W} height={height} style={{ position: 'absolute', inset: 0 }} aria-hidden="true">
          <ellipse cx="34" cy="40" rx="30" ry="13" fill="#fff" />
          <ellipse cx="322" cy="250" rx="28" ry="12" fill="#fff" />
          <ellipse cx="30" cy={height - 120} rx="26" ry="11" fill="#fff" />
          <path d={trailPath(points)} fill="none" stroke="#D5CBFF" strokeWidth="14" strokeLinecap="round" />
          <path d={trailPath(points)} fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="2 14" strokeLinecap="round" />
        </svg>

        <ol style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {stops.map((stop, i) => (
            <MapNode key={stop.kind === 'boss' ? 'boss' : stop.mission.id} stop={stop} point={points[i]} labelLeft={i % 2 === 1} progress={progress} onPlay={onPlay} onBoss={onBoss} boss={world.boss} />
          ))}
        </ol>
      </div>
    </main>
  );
}

function bossStop(world, progress) {
  if (!canFightBoss(world)) return { kind: 'boss', state: 'locked', why: 'needs 2+ missions' };
  if (progress.bosses?.[world.id]) return { kind: 'boss', state: 'done' };
  const allDone = world.missions.every((m) => progress.taught.includes(m.id));
  return { kind: 'boss', state: allDone ? 'open' : 'locked', why: 'finish every mission' };
}

function MapNode({ stop, point, labelLeft, progress, onPlay, onBoss, boss }) {
  const open = stop.state === 'open';
  const size = open ? 84 : 62;
  const title = stop.kind === 'boss' ? boss.title : stop.mission.title;
  const sub = stop.kind === 'boss'
    ? (stop.state === 'locked' ? `Unlocks when you ${stop.why}` : stop.state === 'done' ? 'Myths busted' : 'Bust Pip’s myths')
    : stop.state === 'done' ? null : `${stop.mission.minutes} min`;
  const stars = stop.kind === 'mission' ? progress.stars[stop.mission.id] || 0 : 0;

  const bg = { done: 'var(--mint)', open: 'var(--orange)', locked: 'var(--locked)' }[stop.state];
  const style = {
    width: size, height: size, borderRadius: stop.kind === 'boss' ? 18 : '50%', background: bg,
    border: `${open ? 3 : 2.5}px solid ${stop.state === 'locked' ? '#9C95C4' : 'var(--ink)'}`,
    boxShadow: `0 ${open ? 6 : 5}px 0 ${stop.state === 'locked' ? '#9C95C4' : 'var(--ink)'}`,
    display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: stop.state === 'locked' ? 'default' : 'pointer', padding: 0,
  };
  const icon = stop.state === 'locked' ? <Lock /> : stop.state === 'done' ? <Star size={28} fill="#fff" /> : <Play />;

  return (
    <li style={{ position: 'absolute', left: point.x - size / 2, top: point.y - size / 2 }}>
      {open && (
        <span style={{ position: 'absolute', left: '50%', top: -38, transform: 'translateX(-50%)', background: 'var(--yellow)', border: 'var(--line)', borderRadius: 12, padding: '3px 12px', fontFamily: 'var(--heading)', fontWeight: 700, fontSize: 14 }}>START</span>
      )}
      {stop.state === 'locked' ? (
        <div style={style} aria-label={`${title}, locked`} role="img">{icon}</div>
      ) : (
        <button className={`node ${open ? 'pulse' : ''}`} style={style} onClick={() => (stop.kind === 'boss' ? onBoss() : onPlay(stop.mission.id))}
          aria-label={stop.kind === 'boss' ? `Boss Island${stop.state === 'done' ? ', beaten. Play again' : ''}` : stop.state === 'done' ? `Replay ${title}, ${stars} of 3 stars` : `Start mission: ${title}`}>
          {icon}
        </button>
      )}
      <div style={{
        position: 'absolute', top: '50%', transform: 'translateY(-50%)', width: 150,
        ...(labelLeft ? { right: size + 12, textAlign: 'right' } : { left: size + 12 }),
      }}>
        <div style={{ fontFamily: 'var(--heading)', fontWeight: open ? 700 : 600, fontSize: open ? 17 : 15, color: stop.state === 'locked' ? 'var(--ink-soft)' : 'var(--ink)' }}>{title}</div>
        {sub && <div style={{ fontSize: 13, color: 'var(--ink-soft)' }}>{sub}</div>}
        {stop.state === 'done' && (
          <div aria-hidden="true" style={{ display: 'flex', gap: 2, justifyContent: labelLeft ? 'flex-end' : 'flex-start' }}>
            {[0, 1, 2].map((s) => <Star key={s} size={14} fill={s < stars ? '#FFC93C' : '#fff'} />)}
          </div>
        )}
      </div>
    </li>
  );
}
