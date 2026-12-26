// Run with:  npm run ai-check
// Checks your Gemini setup step by step and tells you what's wrong in plain words.
// It never prints your key.

const key = process.env.GEMINI_API_KEY;
const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
const base = 'https://generativelanguage.googleapis.com/v1beta';
const headers = { 'x-goog-api-key': key, 'Content-Type': 'application/json' };

function done(msg) { console.log(`\n${msg}\n`); process.exit(0); }

if (!key) done('❌ No key found. In THIS window run:  $env:GEMINI_API_KEY="your-key"   then run  npm run ai-check  again.');
console.log(`Key found (${key.length} characters). Model: ${model}\n`);

// Step 1: is the key accepted, and which models can it use?
console.log('1/2  Asking Google which models your key can use…');
let names = [];
try {
  const res = await fetch(`${base}/models?pageSize=200`, { headers, signal: AbortSignal.timeout(20_000) });
  const body = await res.text();
  if (res.status === 400 || res.status === 403) done(`❌ Google rejected the key (${res.status}). Copy it again from AI Studio, with no spaces or quotes inside.\n   Google said: ${body.slice(0, 200)}`);
  if (!res.ok) done(`❌ Google replied ${res.status}: ${body.slice(0, 200)}`);
  names = JSON.parse(body).models
    .filter((m) => m.supportedGenerationMethods?.includes('generateContent'))
    .map((m) => m.name.replace('models/', ''));
} catch (err) {
  done(`❌ Couldn't reach Google at all (${err.name === 'TimeoutError' ? 'no reply in 20s' : err.message}).\n   Check your internet connection, or turn off any VPN or proxy, and try again.`);
}
const flash = names.filter((n) => n.includes('flash'));
console.log(`     ✅ Key works. Flash models you can use: ${flash.slice(0, 8).join(', ') || '(none)'}`);
if (!names.includes(model)) {
  done(`❌ Your key can't use "${model}". Pick one from the list above, e.g.:\n   $env:GEMINI_MODEL="${flash[0] || names[0]}"\n   then restart the server with that line plus your key.`);
}

// Step 2: a tiny real request, timed.
console.log(`2/2  Sending a tiny test request to ${model}…`);
const t = Date.now();
try {
  const res = await fetch(`${base}/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST', headers, signal: AbortSignal.timeout(60_000),
    body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'Reply with exactly: {"ok":true}' }] }] }),
  });
  const secs = ((Date.now() - t) / 1000).toFixed(1);
  const body = await res.text();
  if (res.status === 429) done(`❌ Free limit reached (429) after ${secs}s. Wait a minute (or until tomorrow for the daily limit), or try another model from the list.`);
  if (!res.ok) done(`❌ Google replied ${res.status} after ${secs}s: ${body.slice(0, 250)}`);
  console.log(`     ✅ Reply in ${secs}s.`);
  if (secs > 8) done(`⚠️  Works, but slowly (${secs}s for a tiny request). A full world may take a minute.\n   Try a lighter model from the list, e.g. one with "lite" in the name, using $env:GEMINI_MODEL="…"`);
  done('🎉 Everything works. If the app still hangs, restart the server so it picks up your key.');
} catch (err) {
  done(`❌ No reply from ${model} in 60s. Google may be overloaded right now: try a "lite" model from the list above.`);
}
