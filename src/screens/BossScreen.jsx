import { pipStage } from '../game/progress.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import Pip from '../components/Pip.jsx';
import { Close, Heart } from '../components/Icons.jsx';
import { buildBoss, BOSS_HEARTS } from '../game/boss.js';
import { sfx } from '../game/sound.js';

export default function BossScreen({ world, progress, onExit, onWin }) {
  // useMemo: build the questions once, not on every re-render.
  const questions = useMemo(() => buildBoss(world), [world]);
  const [index, setIndex] = useState(0);
  const [hearts, setHearts] = useState(BOSS_HEARTS);
  const [picked, setPicked] = useState(null); // id the player chose for this question
  const [result, setResult] = useState(null); // { gainedXp } once won
  const [over, setOver] = useState(false); // out of hearts, after seeing the last feedback
  const headingRef = useRef(null);

  const q = questions[index];
  const answered = picked !== null;
  const right = answered && picked === q.answerId;
  const lost = over;
  const won = Boolean(result);

  useEffect(() => { headingRef.current?.focus(); }, [index, lost, won]);

  function choose(id) {
    if (answered) return;
    setPicked(id);
    if (id === q.answerId) sfx.correct();
    else { sfx.wrong(); setHearts((h) => h - 1); }
  }

  function next() {
    if (hearts === 0) { setOver(true); return; }
    if (index + 1 < questions.length) {
      setIndex(index + 1);
      setPicked(null);
    } else {
      sfx.win();
      setResult(onWin(hearts));
    }
  }

  function retry() {
    setIndex(0); setHearts(BOSS_HEARTS); setPicked(null); setOver(false);
  }

  const header = (
    <header style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <button className="icon-btn" onClick={onExit} aria-label="Leave Boss Island"><Close /></button>
      <span style={{ flex: 1, fontFamily: 'var(--heading)', fontSize: 18 }}>Boss Island · {index + 1} / {questions.length}</span>
      <span aria-label={`${hearts} hearts left`} style={{ display: 'flex', gap: 2 }}>
        {Array.from({ length: BOSS_HEARTS }, (_, i) => <span key={i} style={{ opacity: i < hearts ? 1 : 0.25 }}><Heart size={22} /></span>)}
      </span>
    </header>
  );

  if (won) {
    return (
      <main className="screen">
        <section className="card pop" style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: 24 }}>
          <Pip size={130} mood="party" hat={progress.wearing.hat} goggles={progress.wearing.goggles} stage={pipStage(progress).stage.name} />
          <span className="eyebrow" style={{ color: 'var(--mint-ink)' }}>World conquered</span>
          <h1 ref={headingRef} tabIndex={-1} style={{ fontSize: 28, outline: 'none' }}>You beat every myth!</h1>
          <p style={{ color: 'var(--ink-soft)' }}>Pip has unlearned {questions.length} misconceptions about {world.title}, thanks to you.</p>
          {result.gainedXp > 0 && <span className="tag" style={{ background: 'var(--yellow)' }}>+{result.gainedXp} XP</span>}
        </section>
        <div className="spacer" />
        <button className="btn" onClick={onExit}>Back to the map</button>
      </main>
    );
  }

  if (lost) {
    return (
      <main className="screen">
        {header}
        <section className="card" style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
          <Pip size={110} mood="confused" hat={progress.wearing.hat} goggles={progress.wearing.goggles} stage={pipStage(progress).stage.name} />
          <h1 ref={headingRef} tabIndex={-1} style={{ fontSize: 24, outline: 'none' }}>Pip still believes a few myths</h1>
          <p style={{ color: 'var(--ink-soft)' }}>No XP lost. Replay a mission to refresh, or try the boss again.</p>
        </section>
        <div className="spacer" />
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn secondary" style={{ flex: 1 }} onClick={onExit}>Map</button>
          <button className="btn" style={{ flex: 1.4 }} onClick={retry}>Try again</button>
        </div>
      </main>
    );
  }

  return (
    <main className="screen">
      {header}
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
        <Pip className="bob" size={84} mood={answered ? (right ? 'confused' : 'happy') : 'happy'} hat={progress.wearing.hat} goggles={progress.wearing.goggles} stage={pipStage(progress).stage.name} />
        <p className="bubble" aria-live="polite">
          {answered ? (right ? 'Oh no… you’re right. I had that backwards!' : 'Ha! Still think I’m right!') : `I’m SURE about this one: “${q.myth}”`}
        </p>
      </div>
      <p style={{ fontSize: 13, color: 'var(--ink-soft)' }}>Pip’s answer to: {q.about}</p>
      <h1 ref={headingRef} tabIndex={-1} style={{ fontSize: 22, outline: 'none' }}>Which idea proves Pip wrong?</h1>
      <div role="radiogroup" aria-label="Concepts" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {q.choices.map((c) => {
          const isAnswer = c.id === q.answerId;
          const bg = !answered ? '#fff' : isAnswer ? 'var(--mint-tint)' : c.id === picked ? 'var(--pink-tint)' : '#fff';
          return (
            <button key={c.id} className="option" role="radio" aria-checked={picked === c.id} disabled={answered && picked !== c.id && !isAnswer}
              onClick={() => choose(c.id)} style={{ background: bg }}>
              <span className="dot" />{c.title}
            </button>
          );
        })}
      </div>
      {answered && (
        <div className="card pop" role="status" style={{ background: right ? 'var(--mint-tint)' : 'var(--blue-tint)', boxShadow: 'none', fontSize: 14 }}>
          <strong style={{ fontFamily: 'var(--heading)' }}>{right ? 'Myth busted! ' : 'Not quite. '}</strong>
          What really happens: {q.truth}.
        </div>
      )}
      <div className="spacer" />
      <button className="btn" disabled={!answered} onClick={next}>{hearts === 0 ? 'See result' : index + 1 < questions.length ? 'Next myth' : 'Finish'}</button>
    </main>
  );
}
