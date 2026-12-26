import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickFallbacks, askJson } from '../server/ai.js';

test('pickFallbacks: text flash models only, lite first, newest first, max 3', () => {
  const names = ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.6-flash-lite', 'gemini-3.8-flash-lite',
    'gemini-3.8-flash-image', 'gemini-3.8-flash-tts', 'gemini-3.8-pro', 'text-embedding-004', 'gemini-3.0-flash'];
  assert.deepEqual(pickFallbacks('gemini-3.8-flash', names), ['gemini-3.8-flash-lite', 'gemini-3.6-flash-lite', 'gemini-3.6-flash']);
});

test('askJson switches to a backup model when the main one is busy', async () => {
  const realFetch = globalThis.fetch;
  process.env.GEMINI_API_KEY = 'test-key';
  process.env.GEMINI_FALLBACK_MODELS = 'backup-lite';
  const asked = [];
  globalThis.fetch = async (url) => {
    asked.push(String(url).match(/models\/([^:]+)/)[1]);
    if (asked.length === 1) return new Response('{"error":{"code":503}}', { status: 503 });
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }] }), { status: 200 });
  };
  const origLog = console.log, origWarn = console.warn; console.log = () => {}; console.warn = () => {};
  try {
    assert.deepEqual(await askJson({ system: 's', prompt: 'p', timeoutMs: 1000, budgetMs: 5000 }), { ok: true });
    assert.equal(asked[1], 'backup-lite');
  } finally {
    globalThis.fetch = realFetch; console.log = origLog; console.warn = origWarn;
    delete process.env.GEMINI_FALLBACK_MODELS; delete process.env.GEMINI_API_KEY;
  }
});

test('askJson gives up with an error when every model is busy', async () => {
  const realFetch = globalThis.fetch;
  process.env.GEMINI_API_KEY = 'test-key';
  process.env.GEMINI_FALLBACK_MODELS = 'b1,b2';
  globalThis.fetch = async () => new Response('busy', { status: 503 });
  const origWarn = console.warn; console.warn = () => {};
  try {
    await assert.rejects(askJson({ system: 's', prompt: 'p', timeoutMs: 1000, budgetMs: 5000 }), /AI error 503/);
  } finally {
    globalThis.fetch = realFetch; console.warn = origWarn;
    delete process.env.GEMINI_FALLBACK_MODELS; delete process.env.GEMINI_API_KEY;
  }
});

import { pickGroqModel } from '../server/ai.js';

test('pickGroqModel prefers a strong text model and skips speech/guard models', () => {
  assert.equal(pickGroqModel(['whisper-large-v3', 'llama-guard-4', 'llama-3.3-70b-versatile', 'openai/gpt-oss-120b']), 'openai/gpt-oss-120b');
  assert.equal(pickGroqModel(['whisper-large-v3', 'llama-3.3-70b-versatile']), 'llama-3.3-70b-versatile');
  assert.equal(pickGroqModel(['whisper-large-v3']), null);
});

test('askJson falls back to Groq when every Gemini model is busy', async () => {
  const realFetch = globalThis.fetch;
  Object.assign(process.env, { GEMINI_API_KEY: 'g', GEMINI_FALLBACK_MODELS: 'g-lite', GROQ_API_KEY: 'q', GROQ_MODEL: 'openai/gpt-oss-120b' });
  const hits = [];
  globalThis.fetch = async (url) => {
    const u = String(url); hits.push(u.includes('groq') ? 'groq' : u.match(/models\/([^:]+)/)[1]);
    if (!u.includes('groq')) return new Response('busy', { status: 503 });
    return new Response(JSON.stringify({ choices: [{ message: { content: '{"from":"groq"}' } }] }), { status: 200 });
  };
  const ol = console.log, ow = console.warn; console.log = () => {}; console.warn = () => {};
  try {
    assert.deepEqual(await askJson({ system: 's', prompt: 'p', timeoutMs: 1000, budgetMs: 5000 }), { from: 'groq' });
    assert.deepEqual(hits, ['gemini-3.8-flash', 'g-lite', 'groq']);
  } finally {
    globalThis.fetch = realFetch; console.log = ol; console.warn = ow;
    for (const k of ['GEMINI_API_KEY', 'GEMINI_FALLBACK_MODELS', 'GROQ_API_KEY', 'GROQ_MODEL']) delete process.env[k];
  }
});

test('askJson works with only a Groq key', async () => {
  const realFetch = globalThis.fetch;
  Object.assign(process.env, { GROQ_API_KEY: 'q', GROQ_MODEL: 'm' });
  globalThis.fetch = async () => new Response(JSON.stringify({ choices: [{ message: { content: '{"ok":1}' } }] }), { status: 200 });
  try {
    assert.deepEqual(await askJson({ system: 's', prompt: 'p', timeoutMs: 1000, budgetMs: 5000 }), { ok: 1 });
  } finally { globalThis.fetch = realFetch; delete process.env.GROQ_API_KEY; delete process.env.GROQ_MODEL; }
});
