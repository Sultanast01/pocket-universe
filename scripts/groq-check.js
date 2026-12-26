// Run with:  npm run groq-check
// Checks your free Groq backup key step by step. It never prints your key.
import { pickGroqModel } from '../server/ai.js';

const key = process.env.GROQ_API_KEY;
const done = (msg) => { console.log(`\n${msg}\n`); process.exit(0); };
if (!key) done('❌ No Groq key found. In THIS window run:  $env:GROQ_API_KEY="your-groq-key"   then  npm run groq-check');

const headers = { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };
console.log('1/2  Asking Groq which models your key can use…');
let model = process.env.GROQ_MODEL;
try {
  const res = await fetch('https://api.groq.com/openai/v1/models', { headers, signal: AbortSignal.timeout(20_000) });
  if (res.status === 401) done('❌ Groq rejected the key. Copy it again from console.groq.com (API Keys).');
  if (!res.ok) done(`❌ Groq replied ${res.status}: ${(await res.text()).slice(0, 200)}`);
  model ||= pickGroqModel((await res.json()).data.map((m) => m.id));
} catch (err) { done(`❌ Couldn't reach Groq (${err.message}). Check your internet connection.`); }
if (!model) done('❌ No suitable text model found on your Groq account.');
console.log(`     ✅ Key works. Pip will use: ${model}`);

console.log('2/2  Sending a tiny test request…');
const t = Date.now();
const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
  method: 'POST', headers, signal: AbortSignal.timeout(60_000),
  body: JSON.stringify({ model, messages: [{ role: 'user', content: 'Reply with exactly: {"ok":true}' }] }),
});
const secs = ((Date.now() - t) / 1000).toFixed(1);
if (res.status === 429) done(`❌ Free limit reached (429). Wait a minute and try again.`);
if (!res.ok) done(`❌ Groq replied ${res.status} after ${secs}s: ${(await res.text()).slice(0, 200)}`);
done(`🎉 Groq backup works (reply in ${secs}s). Start the server with both keys and Pip will use Groq if Gemini is busy.`);
