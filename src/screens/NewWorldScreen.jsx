import { useEffect, useState } from 'react';
import Pip from '../components/Pip.jsx';
import { Back } from '../components/Icons.jsx';
import { buildWorld, getDemoNotes, wakeServer } from '../api.js';
import { SAMPLE_NOTES } from '../data/sampleNotes.js';
import { readNotesFile, ACCEPT } from '../game/readNotes.js';

import { MAX_NOTES } from '../game/limits.js';

export default function NewWorldScreen({ onBack, onCreated }) {
  const [notes, setNotes] = useState('');
  const [course, setCourse] = useState('');
  const [status, setStatus] = useState('idle'); // idle | building | ready | error
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [file, setFile] = useState({ status: 'none', name: '', message: '' }); // none | reading | done | error
  const [dragging, setDragging] = useState(false);

  async function loadFile(f) {
    if (!f) return;
    setFile({ status: 'reading', name: f.name, message: '' });
    try {
      let text = await readNotesFile(f);
      let message = `Read ${text.length.toLocaleString()} characters. Check them below, then build.`;
      if (text.length > MAX_NOTES) {
        text = text.slice(0, MAX_NOTES);
        message = `That's a lot! Pip kept the first ${MAX_NOTES.toLocaleString()} characters (about 10–12 pages). For best results, upload one topic at a time.`;
      }
      setNotes(text);
      if (!course) setCourse(courseFromFileName(f.name));
      setFile({ status: 'done', name: f.name, message });
    } catch (err) {
      setFile({ status: 'error', name: f.name, message: err.message });
    }
  }

  const [retryNote, setRetryNote] = useState(''); // e.g. "Pip's AI is busy. Trying again (2 of 3)…"
  useEffect(() => { wakeServer(); }, []); // start waking the server as soon as this screen opens

  async function build() {
    setStatus('building');
    setError('');
    setRetryNote('');
    try {
      const data = await buildWorld(notes, course, (n, total, reason) => setRetryNote(reason === 'waking'
        ? `Waking up Pip’s server… trying again (${n} of ${total})`
        : `Pip’s AI is busy. Trying again (${n} of ${total})…`));
      setResult(data);
      setStatus('ready');
    } catch (err) {
      setError(err.friendly || err.message); // a message the student can act on
      setStatus('error');
    }
  }

  const [sampleId, setSampleId] = useState(null); // which sample is loaded, to highlight its chip

  // Fill the box with a ready-made sample, so anyone can try a subject in one tap.
  function pickSample(sample) {
    setNotes(sample.notes); setCourse(sample.course); setSampleId(sample.id); setError('');
  }
  // The accounting sample lives on the server (it matches the demo-mode world).
  async function pickAccounting() {
    try { setNotes(await getDemoNotes()); setCourse('ACC 102'); setSampleId('acc'); setError(''); } catch { setError('Could not load the sample notes.'); }
  }

  if (status === 'ready' && result) {
    const w = result.world;
    return (
      <main className="screen">
        <header style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="icon-btn" onClick={onBack} aria-label="Back to the map"><Back /></button>
          <h1 style={{ fontSize: 23 }}>Your new world</h1>
        </header>
        <section className="card pop" style={{ background: 'var(--mint)', display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span className="eyebrow" style={{ color: '#0E4D33' }}>{w.course} · ready!</span>
          <h2 style={{ fontSize: 24 }}>{w.title}</h2>
          {result.mode === 'demo' && (
            <p style={{ fontSize: 13, color: '#123D2B' }}>Demo mode: with no AI key, Pip shows a ready-made world. Add a key to build one from any notes.</p>
          )}
        </section>
        <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {w.missions.map((m, i) => (
            <li key={m.id} className="card" style={{ padding: '10px 12px', boxShadow: '0 4px 0 var(--ink)', display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ width: 34, height: 34, flex: 'none', borderRadius: '50%', background: i === 0 ? 'var(--orange)' : 'var(--locked)', border: 'var(--line)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--heading)' }}>{i + 1}</span>
              <div>
                <div style={{ fontFamily: 'var(--heading)', fontSize: 16 }}>{m.title}</div>
                <div style={{ fontSize: 13, color: 'var(--ink-soft)' }}>{m.predict.question}</div>
              </div>
            </li>
          ))}
        </ol>
        <div className="spacer" />
        <button className="btn" onClick={() => onCreated(w)}>Start the adventure</button>
      </main>
    );
  }

  const building = status === 'building';
  return (
    <main className="screen">
      <header style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button className="icon-btn" onClick={onBack} aria-label="Back to the map"><Back /></button>
        <h1 style={{ fontSize: 23 }}>Create a new world</h1>
      </header>

      <label htmlFor="course" style={{ fontSize: 14, color: 'var(--ink-soft)' }}>Course (optional)</label>
      <input id="course" value={course} maxLength={24} onChange={(e) => setCourse(e.target.value)} placeholder="e.g. BIO 201"
        style={{ marginTop: -8, minHeight: 48, padding: '0 14px', border: 'var(--line)', borderRadius: 14, font: '700 15px var(--body)', background: '#fff' }} />

      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); loadFile(e.dataTransfer.files?.[0]); }}
        style={{ border: `2.5px dashed ${dragging ? 'var(--purple)' : 'var(--ink)'}`, borderRadius: 18, background: dragging ? 'var(--purple-tint)' : '#fff', padding: 16, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, textAlign: 'center' }}>
        {/* A real file input, visually hidden; the label is the big button. Keyboard and screen readers still work. */}
        <input id="notes-file" type="file" accept={ACCEPT} className="sr-only" onChange={(e) => { loadFile(e.target.files?.[0]); e.target.value = ''; }} />
        <label htmlFor="notes-file" className="btn" style={{ minHeight: 48, fontSize: 16, background: 'var(--yellow)', cursor: 'pointer' }}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#221F3D" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 16V4M7 9l5-5 5 5M5 20h14" /></svg>
          Upload notes
        </label>
        <span style={{ fontSize: 13, color: 'var(--ink-soft)' }}>PDF, Word, PowerPoint or text · or drag a file here</span>
        <span style={{ fontSize: 12, color: 'var(--ink-faint)' }}>Your file stays on your device. Only the text is used.</span>
        {file.status === 'reading' && <span role="status" style={{ fontSize: 13 }}>Reading {file.name}…</span>}
        {file.status === 'done' && <span role="status" style={{ fontSize: 13, color: 'var(--mint-ink)' }}>✓ {file.name}: {file.message}</span>}
        {file.status === 'error' && <span role="alert" style={{ fontSize: 13, color: '#B0204A' }}>{file.message}</span>}
      </div>

      <label htmlFor="notes" style={{ fontSize: 14, color: 'var(--ink-soft)' }}>…or paste your lecture notes</label>
      <textarea id="notes" className="answer" style={{ marginTop: -8, minHeight: 200 }} value={notes} maxLength={MAX_NOTES}
        onChange={(e) => setNotes(e.target.value)} placeholder="Topics with cause and effect work best: why things happen, what changes what." />
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: -6 }}>
        <span style={{ fontSize: 12, color: 'var(--ink-faint)' }}>{notes.length.toLocaleString()} / {MAX_NOTES.toLocaleString()}</span>
      </div>
      <div role="group" aria-label="Try sample notes" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
        <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--ink-soft)', width: '100%' }}>No notes handy? Try a sample:</span>
        {SAMPLE_NOTES.map((sample) => (
          <button key={sample.id} className="chip-btn" aria-pressed={sampleId === sample.id} onClick={() => pickSample(sample)}
            style={sampleId === sample.id ? { background: 'var(--purple)', color: '#fff' } : undefined}>{sample.label}</button>
        ))}
        <button className="chip-btn" aria-pressed={sampleId === 'acc'} onClick={pickAccounting}
          style={sampleId === 'acc' ? { background: 'var(--purple)', color: '#fff' } : undefined}>Accounting</button>
      </div>

      {building && (
        <div className="card" role="status" style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'var(--purple-tint)' }}>
          <Pip className="bob" size={64} mood="curious" />
          <p>{retryNote || 'Pip is reading your notes and building your world. This takes about 10–20 seconds…'}</p>
        </div>
      )}
      {status === 'error' && (
        <div className="card" role="alert" style={{ background: 'var(--pink-tint)', boxShadow: 'none' }}>{error}</div>
      )}

      <div className="spacer" />
      <button className="btn" disabled={notes.trim().length < 80 || building} onClick={build}>
        {building ? 'Building…' : notes.trim().length < 80 ? 'Paste at least a paragraph' : 'Build my world'}
      </button>
    </main>
  );
}

// "BIO-110 Photosynthesis.pdf" → "BIO 110". If the name starts with a course
// code (letters then numbers), use just that; otherwise the name, shortened.
export function courseFromFileName(name) {
  const base = name.replace(/\.[^.]+$/, '');
  const code = base.match(/^([A-Za-z]{2,5})[\s_-]*(\d{2,4}[A-Za-z]?)(?![A-Za-z0-9])/); // the code must end there (a space, _ or - may follow)
  return code ? `${code[1].toUpperCase()} ${code[2]}` : base.slice(0, 24);
}
