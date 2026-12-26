// Calls to our own server. Every function has a sensible fallback, so the game
// keeps working when the AI is off (demo mode), slow, or out of free quota.
import { checkExplanation } from './game/checkExplanation.js';

// timeoutMs: give up after this long, so a slow AI can never freeze the game.
async function post(path, body, timeoutMs = 90_000) {
  const res = await fetch(path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || `Request failed (${res.status})`), { status: res.status });
  return data;
}

// Building a world can fail for reasons that fix themselves: the AI is busy,
// or the server is still starting (or waking up on free hosting). Those are
// retried automatically; problems with the notes themselves are not.
const RETRY_WAITS = [3_000, 8_000]; // wait 3s, then 8s: up to 3 tries in all
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function isRetryable(err) {
  if (err.name === 'TimeoutError' || err.name === 'AbortError') return false; // already waited 2 minutes
  if (err instanceof TypeError) return true; // "Failed to fetch": server not reachable (yet)
  return [429, 500, 502, 503, 504].includes(err.status);
}

// Turn any failure into a message a student can act on.
export function friendlyBuildError(err) {
  if (err.name === 'TimeoutError' || err.name === 'AbortError') return 'This is taking too long. Try shorter notes, or try again in a minute.';
  if (err instanceof TypeError) return 'Can’t reach Pip’s server. Check your internet connection, then try again.';
  if (err.status === 429) return 'Lots of people are building worlds right now. Wait a minute, then try again.';
  return err.message || 'Something went wrong. Please try again.';
}

// onRetry(tryNumber, totalTries, reason) lets the screen show what's happening.
export async function buildWorld(notes, course, onRetry = () => {}) {
  const total = RETRY_WAITS.length + 1;
  for (let i = 0; ; i++) {
    try {
      return await post('/api/build-world', { notes, course }, 120_000); // { world, mode }; big notes can take a while
    } catch (err) {
      if (i >= RETRY_WAITS.length || !isRetryable(err)) throw Object.assign(err, { friendly: friendlyBuildError(err) });
      onRetry(i + 2, total, err instanceof TypeError ? 'waking' : 'busy');
      await wait(RETRY_WAITS[i]);
    }
  }
}

// Ping the server so a sleeping free host starts waking up early. Failure is fine.
export function wakeServer() {
  fetch('/api/health').catch(() => {});
}

export async function getDemoNotes() {
  const res = await fetch('/api/demo-notes');
  return (await res.json()).notes;
}

// Ask the AI to judge the explanation. If that fails for any reason, use the
// offline keyword checker, so a student is never stuck on a spinner.
export async function checkAnswer(mission, answer) {
  const offline = checkExplanation(answer, mission.teach.keyIdeas);
  if (offline.verdict === 'off' && answer.trim().split(/\s+/).length < 4) return offline; // too short: no need to ask
  if (offline.verdict === 'correct') return { ...offline, by: 'offline' }; // every key idea is clearly there: no need to ask
  try {
    const ai = await post('/api/check', {
      answer,
      question: mission.teach.question,
      keyIdeas: mission.teach.keyIdeas.map(({ id, label }) => ({ id, label })),
    }, 10_000); // a student is waiting: after 10 seconds, the offline checker decides
    // Two judges: an idea counts if EITHER the AI or the keyword check found it,
    // so a strict AI can't overrule words that are clearly in the answer.
    const found = [...new Set([...(ai.found || []), ...offline.found])];
    const missing = mission.teach.keyIdeas.map((k) => k.id).filter((id) => !found.includes(id));
    if (missing.length === 0) return { verdict: 'correct', found, missing, hint: '', by: 'ai' };
    const idea = mission.teach.keyIdeas.find((k) => k.id === missing[0]);
    const aiHintFits = (ai.missing || [])[0] === missing[0];
    return { verdict: found.length ? 'nearly' : 'off', found, missing, hint: (aiHintFits && ai.hint) || idea.hint, by: 'ai' };
  } catch {
    return { ...offline, by: 'offline' };
  }
}

export async function makePractice(mission, ideaId) {
  const data = await post('/api/practice', { mission, ideaId });
  return data.mission;
}
