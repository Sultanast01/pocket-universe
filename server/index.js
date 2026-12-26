// The backend. It does three AI jobs and keeps the API key away from the browser.
//   POST /api/build-world   notes  → a validated world of missions
//   POST /api/check         answer → which key ideas it contains
//   POST /api/practice      a mission + the idea you missed → a new practice mission
// With no GEMINI_API_KEY it runs in demo mode: build-world returns a ready-made
// world, and the other two reply 503 so the app uses its offline checker.
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { aiEnabled, askJson } from './ai.js';
import { WORLD_SYSTEM, worldPrompt, CHECK_SYSTEM, checkPrompt, PRACTICE_SYSTEM, practicePrompt } from './prompts.js';
import { validateWorld, validateMission } from '../src/game/validateWorld.js';
import { DEMO_WORLD, DEMO_NOTES } from './demoWorld.js';
import { MAX_NOTES } from '../src/game/limits.js';

const app = express();
const PORT = process.env.PORT || 3001;
const here = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(here, '..', 'dist');

app.disable('x-powered-by');
// Hosts like Render sit behind a proxy. This makes req.ip the visitor's real
// address, so the rate limit counts each tester separately.
app.set('trust proxy', 1);
// Notes are capped at MAX_NOTES characters. Some characters take up to 3 bytes
// (e.g. accents, symbols), plus JSON escaping, so the byte limit has headroom.
app.use(express.json({ limit: '150kb' }));

// A tiny rate limit per visitor, so one person can't burn the free AI quota.
const hits = new Map();
function rateLimit(req, res, next) {
  const now = Date.now();
  const key = req.ip;
  const recent = (hits.get(key) || []).filter((t) => now - t < 60_000);
  if (recent.length >= 15) return res.status(429).json({ error: 'Slow down a little — try again in a minute.' });
  recent.push(now);
  hits.set(key, recent);
  next();
}

const asText = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');

app.get('/api/health', (_req, res) => res.json({ ok: true, mode: aiEnabled() ? 'live' : 'demo' }));
app.get('/api/demo-notes', (_req, res) => res.json({ notes: DEMO_NOTES }));

app.post('/api/build-world', rateLimit, async (req, res) => {
  const notes = asText(req.body?.notes, MAX_NOTES).trim();
  const course = asText(req.body?.course, 24).trim();
  if (notes.length < 80) return res.status(400).json({ error: 'Paste a bit more: at least a paragraph of notes.' });
  try {
    if (!aiEnabled()) {
      return res.json({ world: validateWorld(DEMO_WORLD, DEMO_NOTES), mode: 'demo' });
    }
    // Up to 40s per model and about 105s in total (the page waits 120s), switching models if one is busy.
    const started = Date.now();
    let world;
    try {
      world = validateWorld(await askJson({ system: WORLD_SYSTEM, prompt: worldPrompt(notes, course), timeoutMs: 40_000, budgetMs: 105_000 }), notes);
    } catch (err) {
      // A reply we couldn't use (not a busy error): ask once more with what's left of the time.
      const left = 105_000 - (Date.now() - started);
      if (/AI error|timeout|aborted|in time/i.test(err.message) || left < 15_000) throw err;
      console.warn('AI reply unusable, asking once more:', err.message);
      const reminder = `\n\nYour last reply couldn't be used (${err.message}). Follow the JSON shape exactly.`;
      world = validateWorld(await askJson({ system: WORLD_SYSTEM, prompt: worldPrompt(notes, course) + reminder, timeoutMs: 40_000, budgetMs: left }), notes);
    }
    res.json({ world, mode: 'live' });
  } catch (err) {
    console.error('build-world failed:', err.message);
    // Tell the student the real reason: a busy AI is not their notes' fault.
    const busy = /AI error (429|500|503|504)|timeout|aborted|in time/i.test(err.message);
    res.status(busy ? 503 : 502).json({ error: busy
      ? 'Pip’s AI is very busy right now. Wait a minute, then try again.'
      : 'Pip couldn’t build a world from those notes. Try again, or try notes with clear cause and effect.' });
  }
});

app.post('/api/check', rateLimit, async (req, res) => {
  if (!aiEnabled()) return res.status(503).json({ error: 'demo mode' });
  const answer = asText(req.body?.answer, 800);
  const question = asText(req.body?.question, 200);
  const keyIdeas = Array.isArray(req.body?.keyIdeas) ? req.body.keyIdeas.slice(0, 3).map((k) => ({ id: asText(k?.id, 40), label: asText(k?.label, 160) })) : [];
  if (!answer || keyIdeas.length === 0) return res.status(400).json({ error: 'Missing answer or key ideas' });
  try {
    const out = await askJson({ system: CHECK_SYSTEM, prompt: checkPrompt(question, keyIdeas, answer), temperature: 0, timeoutMs: 9_000, attempts: 1 });
    const ids = new Set(keyIdeas.map((k) => k.id));
    // Only accept ids we sent. Anything else the model says is ignored.
    const found = (Array.isArray(out.found) ? out.found : []).filter((id) => ids.has(id));
    const missing = keyIdeas.map((k) => k.id).filter((id) => !found.includes(id));
    res.json({ found, missing, hint: asText(out.hint, 160) });
  } catch (err) {
    console.error('check failed:', err.message);
    res.status(502).json({ error: 'checker unavailable' });
  }
});

app.post('/api/practice', rateLimit, async (req, res) => {
  if (!aiEnabled()) return res.status(503).json({ error: 'demo mode' });
  try {
    const mission = validateMission(req.body?.mission, 0);
    const idea = mission.teach.keyIdeas.find((k) => k.id === req.body?.ideaId) || mission.teach.keyIdeas[0];
    const raw = await askJson({ system: PRACTICE_SYSTEM, prompt: practicePrompt(mission, idea) });
    const practice = validateMission(raw, 0);
    res.json({ mission: { ...practice, id: `practice-${mission.id}-${Date.now().toString(36)}` } });
  } catch (err) {
    console.error('practice failed:', err.message);
    res.status(502).json({ error: 'Pip couldn’t make a practice mission right now.' });
  }
});

// In production (after `npm run build`), Express also serves the React app.
app.use(express.static(distDir));
app.get('*', (_req, res) => {
  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    // While developing, the game runs on Vite, not here. Say so instead of crashing.
    return res.status(200).type('text').send('This is the Pocket Universe API.\n\nWhile developing, run "npm run dev" and open http://localhost:5173\nFor production, run "npm run build" first, then restart this server.');
  }
  res.sendFile(path.join(distDir, 'index.html'));
});

app.listen(PORT, () => console.log(`Pocket Universe on http://localhost:${PORT} (${aiEnabled() ? 'live AI' : 'demo mode'})`));
