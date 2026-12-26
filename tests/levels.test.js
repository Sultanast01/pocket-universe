import { test } from 'node:test';
import assert from 'node:assert/strict';
import { xpForLevel, levelFor, levelUps } from '../src/game/levels.js';

test('level thresholds grow: 0, 100, 250, 450', () => {
  assert.deepEqual([1, 2, 3, 4].map(xpForLevel), [0, 100, 250, 450]);
});

test('levelFor reports progress inside the level', () => {
  assert.deepEqual(levelFor(0), { level: 1, into: 0, need: 100 });
  assert.deepEqual(levelFor(175), { level: 2, into: 75, need: 150 });
  assert.equal(levelFor(250).level, 3);
});

test('levelUps lists every level crossed, and none when staying put', () => {
  assert.deepEqual(levelUps(90, 260).map((l) => l.name), ['Level 2!', 'Level 3!']);
  assert.equal(levelUps(110, 200).length, 0);
});
