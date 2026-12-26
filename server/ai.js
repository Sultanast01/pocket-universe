// The only file that talks to AI providers: Google Gemini first, and Groq as a
// free backup when every Gemini model is busy. Keeping it all in one file means
// the rest of the app just calls askJson() and never cares who answered.

const BASE = 'https://generativelanguage.googleapis.com/v1beta';
const MODEL = () => process.env.GEMINI_MODEL || 'gemini-3.8-flash';

const hasGemini = () => Boolean(process.env.GEMINI_API_KEY);
const hasGroq = () => Boolean(process.env.GROQ_API_KEY);

export function aiEnabled() {
  return hasGemini() || hasGroq();
}

// Models sometimes wrap JSON in ```json fences or add a sentence first. This
// pulls out the first complete {...} block, respecting strings and escapes.
export function extractJson(text) {
  const t = String(text || '').replace(/```(?:json)?/gi, '');
  const start = t.indexOf('{');
  if (start < 0) throw new Error('The AI reply had no JSON');
  let depth = 0, inStr = false, esc = false;
  for (let i = start; i < t.length; i++) {
    const c = t[i];
    if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return JSON.parse(t.slice(start, i + 1));
  }
  throw new Error('The AI reply had unfinished JSON');
}

// ── Backup models ───────────────────────────────────────────────────────────
// Free models get busy ("503 high demand"). Instead of failing, we try other
// text models your key can use. Rather than guessing names (which change), we
// ask Google for the list once and keep it.

// Pure function, so it can be tested: from all model names, pick backups.
// Text-only "flash" models, lighter ("lite") ones first since they're less
// busy and faster, newest version first within each group. At most 3.
export function pickFallbacks(primary, names) {
  const version = (n) => parseFloat((n.match(/(\d+(?:\.\d+)?)/) || [0, 0])[1]);
  return names
    .filter((n) => n !== primary && /flash/.test(n) && !/(image|tts|live|audio|embed|vision|exp)/.test(n))
    .sort((a, b) => (/lite/.test(b) - /lite/.test(a)) || version(b) - version(a))
    .slice(0, 3);
}

let cachedFallbacks = null;
async function fallbackModels() {
  if (process.env.GEMINI_FALLBACK_MODELS) { // you can also list them yourself, comma-separated
    return process.env.GEMINI_FALLBACK_MODELS.split(',').map((s) => s.trim()).filter(Boolean);
  }
  if (cachedFallbacks) return cachedFallbacks;
  try {
    const res = await fetch(`${BASE}/models?pageSize=200`, {
      headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY }, signal: AbortSignal.timeout(8_000),
    });
    const names = (await res.json()).models
      .filter((m) => m.supportedGenerationMethods?.includes('generateContent'))
      .map((m) => m.name.replace('models/', ''));
    cachedFallbacks = pickFallbacks(MODEL(), names);
  } catch {
    cachedFallbacks = []; // couldn't list them: just use the main model
  }
  return cachedFallbacks;
}

// "Busy" errors mean "try another model", not "your request is wrong".
const BUSY = new Set([429, 500, 503, 504]);
class BusyError extends Error {}

async function callModel(model, { system, prompt, temperature }, timeoutMs) {
  const res = await fetch(`${BASE}/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      // responseMimeType asks for JSON directly: quicker, and fewer broken replies.
      generationConfig: { temperature, responseMimeType: 'application/json' },
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    const detail = (await res.text()).slice(0, 200);
    const err = new (BUSY.has(res.status) ? BusyError : Error)(`AI error ${res.status} from ${model}: ${detail}`);
    throw err;
  }
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') ?? '';
  return extractJson(text);
}

// ── Groq (free backup) ──────────────────────────────────────────────────────
// Groq speaks the same "chat completions" format as OpenAI. Its free plan has
// small per-minute limits, so it's a safety net, not the main engine.
const GROQ = 'https://api.groq.com/openai/v1';

// Pure, so it can be tested: pick a capable text model from Groq's list.
export function pickGroqModel(ids) {
  const usable = ids.filter((id) => !/(whisper|guard|tts|playai|vision|embed|orpheus|compound)/i.test(id));
  const prefer = [/gpt-oss-120b/, /llama-3\.3-70b/, /70b/, /gpt-oss/, /llama/];
  for (const re of prefer) { const hit = usable.find((id) => re.test(id)); if (hit) return hit; }
  return usable[0] || null;
}

let cachedGroqModel;
async function groqModel() {
  if (process.env.GROQ_MODEL) return process.env.GROQ_MODEL;
  if (cachedGroqModel !== undefined) return cachedGroqModel;
  try {
    const res = await fetch(`${GROQ}/models`, { headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` }, signal: AbortSignal.timeout(8_000) });
    cachedGroqModel = pickGroqModel(((await res.json()).data || []).map((m) => m.id));
  } catch {
    cachedGroqModel = null;
  }
  return cachedGroqModel;
}

async function callGroq(model, { system, prompt, temperature }, timeoutMs) {
  const send = (jsonMode) => fetch(`${GROQ}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
    body: JSON.stringify({
      model, temperature,
      messages: [{ role: 'system', content: system }, { role: 'user', content: prompt }],
      ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  let res = await send(true);
  if (res.status === 400) res = await send(false); // some models don't support JSON mode: ask plainly instead
  if (!res.ok) {
    const detail = (await res.text()).slice(0, 200);
    throw new (BUSY.has(res.status) ? BusyError : Error)(`AI error ${res.status} from groq/${model}: ${detail}`);
  }
  const data = await res.json();
  return extractJson(data?.choices?.[0]?.message?.content ?? '');
}

// timeoutMs: how long one model may take. budgetMs: the total time to keep
// trying (building a world may take a while; checking an answer must be quick).
// attempts: tries per model when the reply itself was bad (e.g. broken JSON).
export async function askJson({ system, prompt, temperature = 0.6, timeoutMs = 45_000, attempts = 2, budgetMs = timeoutMs * attempts, useFallbacks = true }) {
  const deadline = Date.now() + budgetMs;
  const job = { system, prompt, temperature };

  // The queue of who to ask, in order: main Gemini model, backup Gemini
  // models, then Groq. Each entry knows how to call its own provider.
  const queue = [];
  if (hasGemini()) {
    queue.push({ name: MODEL(), call: (ms) => callModel(MODEL(), job, ms) });
    if (useFallbacks) for (const m of await fallbackModels()) queue.push({ name: m, call: (ms) => callModel(m, job, ms) });
  }
  if (hasGroq() && (useFallbacks || !hasGemini())) {
    const gm = await groqModel();
    if (gm) queue.push({ name: `groq/${gm}`, call: (ms) => callGroq(gm, job, ms) });
  }

  let lastErr = new Error('No AI model answered in time');
  for (const [i, entry] of queue.entries()) {
    for (let attempt = 0; attempt < attempts; attempt++) {
      const left = deadline - Date.now();
      if (left < 2_000) throw lastErr; // out of time: let the app fall back
      try {
        const result = await entry.call(Math.min(timeoutMs, left));
        if (i > 0) console.log(`AI: ${queue[0].name} was busy, so ${entry.name} answered`);
        return result;
      } catch (err) {
        lastErr = err;
        const busy = err instanceof BusyError || err.name === 'TimeoutError' || err.name === 'AbortError';
        if (busy) { console.warn(`AI: ${entry.name} is busy or slow, trying the next one`); break; } // next in the queue
        // otherwise (bad reply): retry the same model
      }
    }
  }
  throw lastErr;
}
