import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateMission, validateWorld } from '../src/game/validateWorld.js';
import { checkExplanation } from '../src/game/checkExplanation.js';
import { DEMO_WORLD } from '../server/demoWorld.js';
import { extractJson } from '../server/ai.js';

test('the demo world passes validation and every mission is winnable offline', () => {
  const world = validateWorld(DEMO_WORLD);
  assert.equal(world.missions.length, 3);
  for (const m of world.missions) {
    assert.notEqual(checkExplanation(m.teach.examples.weak, m.teach.keyIdeas).verdict, 'correct', `${m.id} weak passed`);
    assert.equal(checkExplanation(m.teach.examples.strong, m.teach.keyIdeas).verdict, 'correct', `${m.id} strong failed`);
  }
});

test('a mission whose answer index is out of range is rejected, and dropped from its world', () => {
  const bad = structuredClone(DEMO_WORLD);
  bad.missions[0].predict.correct = 7;
  assert.throws(() => validateMission(bad.missions[0], 0), /correct option/);
  const w = validateWorld(bad);
  assert.equal(w.missions.length, DEMO_WORLD.missions.length - 1); // the other missions survive
});

test('validator clamps chart numbers and drops dangerous or broken patterns', () => {
  const w = structuredClone(DEMO_WORLD);
  w.missions[0].reveal.chart.groups[0].values = [-5, 9999, 'x'];
  w.missions[0].teach.keyIdeas[0].patterns = ['(a+)+$', '[unclosed', 'inventor'];
  const m = validateWorld(w).missions[0];
  assert.deepEqual(m.reveal.chart.groups[0].values, [0, 128, 0]);
  assert.deepEqual(m.teach.keyIdeas[0].patterns, ['inventor']);
});

test('validator caps long text so a runaway AI reply cannot break the layout', () => {
  const w = structuredClone(DEMO_WORLD);
  w.missions[0].scenario.text = 'a'.repeat(5000);
  assert.equal(validateWorld(w).missions[0].scenario.text.length, 400);
});

test('extractJson copes with code fences, chatter, and braces inside strings', () => {
  assert.deepEqual(extractJson('Sure!\n```json\n{"a": "x}y", "b": {"c": 1}}\n```'), { a: 'x}y', b: { c: 1 } });
  assert.throws(() => extractJson('no json here'));
});

import { groundSource } from '../src/game/validateWorld.js';
import { DEMO_NOTES } from '../server/demoWorld.js';

test('a source quote is only shown if it really appears in the notes', () => {
  const notes = 'Every transaction affects at least two accounts.\nThe   cell’s wall is rigid.';
  assert.equal(groundSource('Every transaction affects at least two accounts.', notes), 'Every transaction affects at least two accounts.');
  assert.equal(groundSource("the cell's wall is rigid", notes), "the cell's wall is rigid"); // spacing, case and quote style don't matter
  assert.equal(groundSource('Every transaction affects three accounts.', notes), ''); // changed by the AI: dropped
  assert.equal(groundSource('accounts', notes), ''); // too short to prove anything
});

test('every demo mission carries a real quote from the demo notes', () => {
  const world = validateWorld(DEMO_WORLD, DEMO_NOTES);
  for (const m of world.missions) assert.ok(m.source.length > 20, `${m.id} lost its source`);
});

import { validateWorld as vw } from '../src/game/validateWorld.js';
const sloppyMission = (over = {}) => ({
  title: 'Prices', scenario: { text: 'A storm hits the farms.' },
  predict: { question: 'What happens to tomato prices?', options: ['They rise', 'They fall', 'No change'], correct: 'A' },
  reveal: { actual: 'They rise', chart: { title: 'x', groups: [{ label: 'a', values: [1] }] }, takeaway: 'Less supply, higher price.' },
  teach: { question: 'Why?', keyIdeas: [{ label: 'supply falls', patterns: [] }], examples: { strong: 'Supply falls so price rises.' } },
  learned: { summary: 'Supply shocks raise prices.' }, ...over,
});

test('validator repairs small AI slips instead of failing', () => {
  const w = vw({ title: 'Eco', missions: [sloppyMission()] }, '');
  const m = w.missions[0];
  assert.equal(m.predict.options[0].text, 'They rise');      // plain-string options
  assert.equal(m.predict.options[0].short, 'They rise');     // short made from text
  assert.equal(m.predict.correct, 0);                        // "A" read as 0
  assert.equal(m.reveal.chart, null);                        // bad chart dropped, not fatal
  assert.ok(m.teach.keyIdeas[0].patterns.includes('supply')); // patterns from the idea's words
  assert.ok(m.teach.keyIdeas[0].hint.length > 0);            // a hint is made
});

test('a broken mission is skipped if a good one remains; all broken still fails', () => {
  const w = vw({ title: 'Eco', missions: [{ title: 'broken' }, sloppyMission()] }, '');
  assert.equal(w.missions.length, 1);
  assert.throws(() => vw({ title: 'Eco', missions: [{ title: 'broken' }] }, ''));
});
