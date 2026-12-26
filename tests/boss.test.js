import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildBoss, completeBoss, canFightBoss } from '../src/game/boss.js';
import { newProgress } from '../src/game/progress.js';
import { WORLDS } from '../src/data/worlds.js';

const world = WORLDS[0];

test('boss myths are real wrong answers, and the answer is the mission they came from', () => {
  const qs = buildBoss(world, () => 0.42);
  assert.equal(qs.length, 6);
  for (const q of qs) {
    const m = world.missions.find((x) => x.id === q.answerId);
    const wrong = m.predict.options.filter((_, i) => i !== m.predict.correct).map((o) => o.text);
    assert.ok(wrong.includes(q.myth), 'myth must be one of that mission\'s wrong options');
    assert.ok(q.choices.some((c) => c.id === q.answerId), 'the right concept must be a choice');
    assert.equal(q.choices.length, world.missions.length);
  }
});

test('a one-mission world has no boss', () => {
  assert.equal(canFightBoss({ missions: [world.missions[0]] }), false);
  assert.deepEqual(buildBoss({ missions: [world.missions[0]] }), []);
});

test('beating the boss pays out once', () => {
  const first = completeBoss(newProgress(), world, 2);
  assert.equal(first.gainedXp, 200);
  assert.equal(first.progress.bosses[world.id], true);
  assert.equal(completeBoss(first.progress, world, 3).gainedXp, 0);
});
