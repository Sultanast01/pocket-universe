import LevelBar from '../components/LevelBar.jsx';
import { pipStage } from '../game/progress.js';
import { useEffect, useRef, useState } from 'react';
import Pip from '../components/Pip.jsx';
import { Close, Flame, Germ, Planet, Star, Goggles } from '../components/Icons.jsx';
import { pipBet, betResult, BET_BONUS } from '../game/pipGames.js';
import { checkAnswer } from '../api.js';
import { sfx } from '../game/sound.js';
import { canListen, listen, speak, stopSpeaking } from '../game/voice.js';

// One mission = four steps. Keeping the step in one state value (instead of
// four booleans) makes impossible combinations impossible, e.g. you can't be
// on "reveal" and "win" at the same time.
const STEPS = ['predict', 'reveal', 'teach', 'win'];

export default function MissionScreen({ mission, practice = false, progress, onExit, onComplete, onMiss, onOpenPip }) {
  const [step, setStep] = useState('predict');
  const [picked, setPicked] = useState(null);
  const [answer, setAnswer] = useState('');
  const [check, setCheck] = useState(null); // last result from the checker
  const [retries, setRetries] = useState(0);
  const [bonusIdeas, setBonusIdeas] = useState([]); // ideas still missing when Pip let you through
  const [outcome, setOutcome] = useState(null);
  const [checking, setChecking] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const stopListeningRef = useRef(null);
  // Pip's bet is fixed when the mission opens (useState's starter function runs
  // once), so finishing the mission can't change Pip's guess afterwards.
  const [pipPick] = useState(() => pipBet(mission, progress.taught));
  const [combo] = useState(progress.combo || 0); // combo going INTO this mission

  // Leaving the screen stops the mic and Pip's voice (cleanup function).
  useEffect(() => () => { stopListeningRef.current?.(); stopSpeaking(); }, []);

  function toggleMic() {
    if (listening) { stopListeningRef.current?.(); return; }
    setVoiceError('');
    setListening(true);
    stopListeningRef.current = listen({
      startText: answer,
      onText: setAnswer, // words appear in the box as you speak
      onEnd: () => setListening(false),
      onError: (msg) => { setVoiceError(msg); setListening(false); },
    });
  }
  const headingRef = useRef(null);

  const predictedRight = picked === mission.predict.correct;
  const bet = picked === null ? null : betResult(picked, pipPick, mission.predict.correct);

  // When the step changes, move keyboard/screen-reader focus to its heading,
  // so people who can't see the screen know something new appeared.
  useEffect(() => { headingRef.current?.focus(); }, [step]);

  const { mood, line } = checking ? { mood: 'curious', line: 'Hmm, let me think about that…' } : pipSays({ step, picked, predictedRight, check, mission, bet, pipPick, outcome });

  // Pip says its line out loud whenever it changes (if sound is on).
  // Not while the student is talking, so Pip doesn't interrupt.
  useEffect(() => { if (!listening) speak(line); }, [line]); // eslint-disable-line react-hooks/exhaustive-deps

  // Checking can take a second or two when the AI is used, so we show Pip
  // "thinking" and disable the button to stop double submissions.
  async function submitAnswer() {
    stopListeningRef.current?.(); // stop the mic before checking
    setChecking(true);
    const result = await checkAnswer(mission, answer);
    setChecking(false);
    setCheck(result);
    // You pass when every key idea is there, OR when you're "nearly" there on a
    // second try: you clearly get the main point, so Pip lets you through with
    // fewer stars and shows the idea you missed as a bonus to learn.
    const passOnNearly = result.verdict === 'nearly' && retries >= 1;
    if (result.verdict === 'correct' || passOnNearly) {
      if (passOnNearly) {
        setBonusIdeas(mission.teach.keyIdeas.filter((k) => result.missing.includes(k.id)).map((k) => k.label));
        onMiss?.(result.missing); // still practise the missed idea later
      }
      sfx.win();
      setOutcome(onComplete({ predictedRight, retries, bet }));
      setStep('win');
    } else {
      sfx.nearly();
      setRetries((r) => r + 1);
      onMiss?.(result.missing);
    }
  }

  return (
    <main className="screen" style={{ gap: 12 }}>
      <header style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button className="icon-btn" onClick={onExit} aria-label="Leave mission"><Close /></button>
        <div style={{ flex: 1, display: 'flex', gap: 6 }} role="progressbar" aria-label="Mission progress" aria-valuemin={1} aria-valuemax={4} aria-valuenow={STEPS.indexOf(step) + 1}>
          {STEPS.map((s, i) => (
            <div key={s} style={{ flex: 1, height: 12, borderRadius: 6, border: '2px solid var(--ink)', background: i <= STEPS.indexOf(step) ? 'var(--mint)' : '#fff', transition: 'background .3s' }} />
          ))}
        </div>
        <span className={`pill ${combo >= 2 ? 'combo-hot' : ''}`} aria-label={`Combo ${combo}`} title="Combo: clean missions in a row"
          style={{ background: combo >= 1 ? 'var(--yellow)' : 'var(--card)', opacity: combo ? 1 : 0.6 }}><Flame size={18} />×{combo}</span>
      </header>

      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
        <Pip className="bob" size={78} mood={mood} hat={progress.wearing.hat} goggles={progress.wearing.goggles} stage={pipStage(progress).stage.name} />
        <p className="bubble" aria-live="polite">{line}</p>
      </div>

      {practice && step === 'predict' && (
        <span className="tag" style={{ alignSelf: 'flex-start', background: 'var(--blue-tint)' }}>Practice round · a new angle on something you missed</span>
      )}

      {step === 'predict' && (
        <>
          <div className="card" style={{ background: 'var(--yellow)', display: 'flex', gap: 12, alignItems: 'center', padding: '14px 16px' }}>
            {/virus|bacteri|germ|spikella|infect/i.test(mission.scenario.villain + mission.scenario.text) ? <Germ /> : <Planet />}
            <p style={{ fontSize: 14 }}><span className="sr-only">{mission.scenario.title}. </span>{mission.scenario.text}</p>
          </div>
          <h1 ref={headingRef} tabIndex={-1} style={{ fontSize: 23, marginTop: 4, outline: 'none' }}>Predict: {mission.predict.question}</h1>
          <div role="radiogroup" aria-label="Your prediction" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {mission.predict.options.map((o, i) => (
              <button key={o.text} className="option" role="radio" aria-checked={picked === i} onClick={() => { sfx.tap(); setPicked(i); }}>
                <span className="dot" />{o.text}
              </button>
            ))}
          </div>
          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', background: 'var(--purple-tint)', boxShadow: '0 3px 0 var(--ink)' }}>
            <span className="sealed" aria-hidden="true">?</span>
            <p style={{ fontSize: 14 }}><b>Pip has placed a secret bet.</b> Beat Pip's guess for <b>+{BET_BONUS} XP</b>.</p>
          </div>
          {combo > 0 && <p style={{ fontSize: 13, color: 'var(--ink-soft)', textAlign: 'center' }}>Combo ×{combo} on the line: get this right first time to keep it burning!</p>}
          <div className="spacer" />
          <button className="btn" disabled={picked === null} onClick={() => { (predictedRight ? sfx.correct : sfx.lockIn)(); setStep('reveal'); }}>
            {picked === null ? 'Pick an answer to continue' : 'Lock in my prediction'}
          </button>
        </>
      )}

      {step === 'reveal' && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="card" style={{ padding: 12, boxShadow: '0 4px 0 var(--ink)', background: predictedRight ? 'var(--mint-tint)' : 'var(--pink-tint)' }}>
              <div className="eyebrow">You guessed</div>
              <div style={{ fontFamily: 'var(--heading)', fontSize: 18 }}>{mission.predict.options[picked].short}</div>
            </div>
            <div className="card pop" style={{ padding: 12, boxShadow: '0 4px 0 var(--ink)', background: 'var(--mint-tint)' }}>
              <div className="eyebrow" style={{ color: 'var(--mint-ink)' }}>Actually</div>
              <div style={{ fontFamily: 'var(--heading)', fontSize: 18 }}>{mission.reveal.actual}</div>
            </div>
          </div>
          <BetStrip bet={bet} pipText={mission.predict.options[pipPick].short} />
          {!predictedRight && combo > 0 && <p className="tag pop" style={{ alignSelf: 'center', background: 'var(--pink-tint)' }}>Combo ×{combo} lost. Start a new one next mission!</p>}
          {mission.reveal.chart
            ? <Chart chart={mission.reveal.chart} headingRef={headingRef} />
            : null /* no readable chart from the AI: skip it, the takeaway below carries the point */}
          <p ref={mission.reveal.chart ? undefined : headingRef} tabIndex={-1} style={{ fontSize: 15, color: 'var(--ink-soft)', outline: 'none' }}>{mission.reveal.takeaway}</p>
          {mission.source && (
            <figure style={{ margin: 0, padding: '10px 14px', borderRadius: 14, background: '#fff', border: '2px dashed var(--purple)' }}>
              <figcaption className="eyebrow" style={{ color: 'var(--purple)' }}>From your notes</figcaption>
              <blockquote style={{ margin: '4px 0 0', fontSize: 14, lineHeight: 1.45 }}>“{mission.source}”</blockquote>
            </figure>
          )}
          <div className="spacer" />
          <button className="btn" onClick={() => setStep('teach')}>Teach Pip why</button>
        </>
      )}

      {step === 'teach' && (
        <>
          <h1 ref={headingRef} tabIndex={-1} style={{ fontSize: 23, marginTop: 4, outline: 'none' }}>{mission.teach.question}</h1>
          <label htmlFor="answer" style={{ fontSize: 14, color: 'var(--ink-soft)' }}>Explain it to Pip in your own words{canListen ? ': say it or type it' : ''}</label>
          {canListen && (
            <button type="button" onClick={toggleMic} aria-pressed={listening}
              className={`btn ${listening ? 'pulse-red' : ''}`}
              style={{ background: listening ? '#FF6B6B' : 'var(--purple-tint)', minHeight: 52, fontSize: 16, marginTop: -4 }}>
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#221F3D" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                {listening ? <rect x="7" y="7" width="10" height="10" rx="2" fill="#221F3D" /> : <><rect x="9" y="3" width="6" height="11" rx="3" fill="#fff" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>}
              </svg>
              {listening ? 'Listening… tap to stop' : 'Tap to talk to Pip'}
            </button>
          )}
          {voiceError && <p role="alert" style={{ fontSize: 13, color: '#B0204A' }}>{voiceError}</p>}
          <textarea id="answer" className="answer" value={answer} placeholder="Because…" maxLength={800}
            onChange={(e) => setAnswer(e.target.value)}
            aria-describedby={check && check.verdict !== 'correct' ? 'feedback' : undefined} />
          <details>
            <summary style={{ cursor: 'pointer', fontSize: 13, color: 'var(--ink-faint)', fontWeight: 800 }}>Stuck? Try an example answer</summary>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
              <button className="chip-btn" onClick={() => setAnswer(mission.teach.examples.weak)}>A so-so answer</button>
              <button className="chip-btn" onClick={() => setAnswer(mission.teach.examples.strong)}>A great answer</button>
            </div>
          </details>
          {check && check.verdict !== 'correct' && (
            <div id="feedback" className="card pop" role="status" style={{ background: 'var(--blue-tint)', boxShadow: 'none', padding: '12px 14px', fontSize: 14 }}>
              <span style={{ fontFamily: 'var(--heading)', color: '#1D5FA8' }}>{check.verdict === 'nearly' ? 'Nearly! ' : 'Not yet. '}</span>
              {check.hint}
            </div>
          )}
          <div className="spacer" />
          <button className="btn" disabled={answer.trim().length < 3 || checking} onClick={submitAnswer}>{checking ? 'Pip is thinking…' : 'Teach Pip'}</button>
        </>
      )}

      {step === 'win' && outcome && (
        <>
          <section className="card pop" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, textAlign: 'center', padding: 20, borderRadius: 24, boxShadow: '0 6px 0 var(--ink)' }}>
            <div style={{ display: 'flex', gap: 6 }} role="img" aria-label={`${outcome.stars} of 3 stars`}>
              {[0, 1, 2].map((s) => <Star key={s} size={42} fill={s < outcome.stars ? '#FFC93C' : '#fff'} />)}
            </div>
            <span className="eyebrow" style={{ color: 'var(--mint-ink)' }}>Pip learned something new!</span>
            <h1 ref={headingRef} tabIndex={-1} style={{ fontSize: 30, outline: 'none' }}>{mission.learned.title}</h1>
            <p style={{ fontSize: 15, color: 'var(--ink-soft)' }}>{mission.learned.summary}</p>
            {bonusIdeas.length > 0 && (
              <div style={{ width: '100%', padding: '10px 14px', borderRadius: 14, background: 'var(--blue-tint)', textAlign: 'left' }}>
                <div className="eyebrow" style={{ color: '#1D5FA8' }}>Bonus idea to remember</div>
                {bonusIdeas.map((label) => <div key={label} style={{ fontSize: 14, fontWeight: 700 }}>{label}</div>)}
                <div style={{ fontSize: 12, color: 'var(--ink-soft)' }}>Pip will bring it back in a practice mission.</div>
              </div>
            )}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
              <span className="tag" style={{ background: 'var(--yellow)' }}>+{outcome.baseXp} XP</span>
              {outcome.bonus.combo > 0 && <span className="tag pop" style={{ background: 'var(--orange)' }}>Combo ×{outcome.combo} +{outcome.bonus.combo}</span>}
              {outcome.bonus.bet > 0 && <span className="tag pop" style={{ background: 'var(--mint-tint)' }}>Beat Pip +{outcome.bonus.bet}</span>}
            </div>
            <LevelBar from={outcome.progress.xp - outcome.gainedXp} to={outcome.progress.xp} />
          </section>
          {outcome.combo >= 2 && (
            <div className="card combo-banner pop" role="status">
              <Flame size={34} />
              <div>
                <div style={{ fontFamily: 'var(--heading)', fontSize: 22 }}>COMBO ×{outcome.combo}!</div>
                <div style={{ fontSize: 13 }}>{outcome.combo} clean missions in a row. Keep it going!</div>
              </div>
            </div>
          )}
          {outcome.newItem && (
            <div className="card" style={{ background: 'var(--purple-tint)', display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px' }}>
              <div style={{ width: 52, height: 52, borderRadius: 14, background: '#fff', border: 'var(--line)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}><Goggles size={34} /></div>
              <div>
                <div style={{ fontFamily: 'var(--heading)', fontSize: 17 }}>New item: {outcome.newItem.name}</div>
                <div style={{ fontSize: 13, color: 'var(--ink-soft)' }}>Dress Pip up in Pip's room</div>
              </div>
            </div>
          )}
          <div className="spacer" />
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn secondary" style={{ flex: 1, fontSize: 16 }} onClick={onOpenPip}>Pip's room</button>
            <button className="btn" style={{ flex: 1.4 }} onClick={onExit}>Back to the map</button>
          </div>
        </>
      )}
    </main>
  );
}

// What Pip says and how it looks at each moment. Kept in one place so the
// "personality" is easy to tweak without touching the layout.
function pipSays({ step, picked, predictedRight, check, mission, bet, pipPick, outcome }) {
  if (step === 'predict') {
    return picked === null
      ? { mood: 'curious', line: `Ooh, ${mission.scenario.villain}! What do you think happens?` }
      : { mood: 'curious', line: 'Hmm, interesting guess. Lock it in?' };
  }
  if (step === 'reveal') {
    const mine = mission.predict.options[pipPick].short;
    if (bet === 'beat') return { mood: 'confused', line: `Nooo, you beat me! I bet on "${mine}". But… why are you right?` };
    if (bet === 'tie-right') return { mood: 'happy', line: 'We BOTH called it! But… do you know WHY?' };
    if (bet === 'pip') return { mood: 'party', line: "Ha! My bet was right this time! But I don't know WHY. Teach me?" };
    return { mood: 'confused', line: "Wait, what?! We were BOTH wrong… What's going on?" };
  }
  if (step === 'teach') {
    if (check && check.verdict !== 'correct') return { mood: 'confused', line: check.hint };
    return { mood: 'curious', line: 'Teach me! I really want to understand.' };
  }
  if (outcome?.combo >= 2) return { mood: 'party', line: `COMBO ×${outcome.combo}! We're on fire! ${mission.learned.title}!` };
  return { mood: 'party', line: `I get it now! ${mission.learned.title}! Thank you!` };
}

// Who won the bet, shown right under the reveal so it's impossible to miss.
function BetStrip({ bet, pipText }) {
  const look = {
    beat: { bg: 'var(--mint)', title: 'You beat Pip!', note: `+${BET_BONUS} XP` },
    'tie-right': { bg: 'var(--mint-tint)', title: 'Tie: you both called it', note: 'No bonus' },
    pip: { bg: 'var(--pink-tint)', title: 'Pip won this round', note: 'Pip 1, you 0' },
    'tie-wrong': { bg: 'var(--locked)', title: 'You both missed', note: 'No bonus' },
  }[bet];
  return (
    <div className="card pop" role="status" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', background: look.bg, boxShadow: '0 3px 0 var(--ink)' }}>
      <span className="sealed open" aria-hidden="true">!</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontFamily: 'var(--heading)', fontSize: 17 }}>{look.title}</div>
        <div style={{ fontSize: 13 }}>Pip bet on: <b>{pipText}</b></div>
      </div>
      <span className="tag" style={{ background: '#fff', whiteSpace: 'nowrap' }}>{look.note}</span>
    </div>
  );
}

function Chart({ chart, headingRef }) {
  // Bars start flat and grow on the next frame, so the CSS transition animates.
  const [grown, setGrown] = useState(false);
  useEffect(() => { const t = setTimeout(() => setGrown(true), 60); return () => clearTimeout(t); }, []);
  const colors = { slow: '#B9AEFF', bad: '#FF9DB5', good: 'var(--mint)' };

  return (
    <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
        <h1 ref={headingRef} tabIndex={-1} style={{ fontSize: 16, fontWeight: 600, outline: 'none' }}>{chart.title}</h1>
        <span title="The bars show the idea, not measured data" style={{ fontSize: 11, color: 'var(--ink-faint)', fontWeight: 800, whiteSpace: 'nowrap' }}>illustration</span>
      </div>
      <div style={{ display: 'flex', gap: 16 }}>
        {chart.groups.map((g) => (
          <figure key={g.label} style={{ flex: 1, margin: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 128 }} role="img" aria-label={`${g.label}: ${g.values.map((v, i) => (chart.barLabels?.[i] ? `${chart.barLabels[i]} ${v}` : v)).join(', ')}`}>
              {g.values.map((v, i) => (
                <div key={i} className="bar" style={{ flex: 1, height: grown ? v : 6, borderRadius: '6px 6px 3px 3px', border: '2px solid var(--ink)', background: colors[g.tone] || colors.slow }} />
              ))}
            </div>
            {chart.barLabels && (
              <div aria-hidden="true" style={{ display: 'flex', gap: 4 }}>
                {g.values.map((_, i) => <span key={i} style={{ flex: 1, minWidth: 0, fontSize: 10, textAlign: 'center', color: 'var(--ink-soft)', overflow: 'hidden', textOverflow: 'ellipsis' }}>{chart.barLabels[i] || ''}</span>)}
              </div>
            )}
            <figcaption style={{ fontSize: 13, fontWeight: 800, textAlign: 'center', color: g.tone === 'good' ? 'var(--mint-ink)' : 'var(--ink-soft)' }}>{g.label}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
