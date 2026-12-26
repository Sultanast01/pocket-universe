import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isRetryable, friendlyBuildError, buildWorld } from '../src/api.js';

const httpErr = (status, message = 'x') => Object.assign(new Error(message), { status });

test('busy and unreachable errors are retried; bad notes and long waits are not', () => {
  for (const s of [429, 500, 502, 503, 504]) assert.equal(isRetryable(httpErr(s)), true, s);
  assert.equal(isRetryable(httpErr(400)), false);
  assert.equal(isRetryable(new TypeError('Failed to fetch')), true);
  assert.equal(isRetryable(Object.assign(new Error('t'), { name: 'TimeoutError' })), false);
});

test('friendly messages', () => {
  assert.match(friendlyBuildError(new TypeError('Failed to fetch')), /Can’t reach/);
  assert.match(friendlyBuildError(Object.assign(new Error('t'), { name: 'TimeoutError' })), /too long/);
  assert.equal(friendlyBuildError(httpErr(400, 'Paste a bit more')), 'Paste a bit more');
});

test('buildWorld retries a busy server, then succeeds', async () => {
  const realFetch = globalThis.fetch, realTimeout = globalThis.setTimeout;
  globalThis.setTimeout = (fn) => realTimeout(fn, 0); // skip the waits in tests
  let calls = 0;
  globalThis.fetch = async () => (++calls < 3
    ? new Response('{"error":"busy"}', { status: 503 })
    : new Response('{"world":{"id":"w"},"mode":"live"}', { status: 200 }));
  const notes = [];
  try {
    const data = await buildWorld('notes', 'C', (n, total, reason) => notes.push(`${n}/${total} ${reason}`));
    assert.equal(data.world.id, 'w');
    assert.deepEqual(notes, ['2/3 busy', '3/3 busy']);
  } finally { globalThis.fetch = realFetch; globalThis.setTimeout = realTimeout; }
});

test('buildWorld does not retry notes that are too short', async () => {
  const realFetch = globalThis.fetch; let calls = 0;
  globalThis.fetch = async () => { calls++; return new Response('{"error":"Paste a bit more"}', { status: 400 }); };
  try {
    await assert.rejects(buildWorld('short', ''), (e) => e.friendly === 'Paste a bit more');
    assert.equal(calls, 1);
  } finally { globalThis.fetch = realFetch; }
});
