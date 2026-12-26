import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ACHIEVEMENTS, checkAchievements, touchStreak, todayString } from '../src/game/achievements.js';
import { newProgress } from '../src/game/progress.js';

test('every achievement has a unique id, icon, name and goal', () => {
  const ids = ACHIEVEMENTS.map((a) => a.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const a of ACHIEVEMENTS) assert.ok(a.icon && a.name && a.goal && typeof a.test === 'function');
});

test('new progress earns nothing', () => {
  assert.equal(checkAchievements(newProgress(), { worlds: [] }).unlocked.length, 0);
});

test('trophies unlock once and are remembered', () => {
  const p = { ...newProgress(), taught: ['m1'], stars: { m1: 3 }, score: { you: 1, pip: 0 } };
  const first = checkAchievements(p, { worlds: [], stars: 3 });
  assert.deepEqual(first.unlocked.map((a) => a.id), ['first-lesson', 'perfect', 'outsmart']);
  const again = checkAchievements(first.progress, { worlds: [], stars: 3 });
  assert.equal(again.unlocked.length, 0); // no repeat pop-ups
});

test('comeback and world explorer use the context', () => {
  const p = { ...newProgress(), taught: ['a', 'b'] };
  const world = { missions: [{ id: 'a' }, { id: 'b' }] };
  const ids = checkAchievements(p, { worlds: [world], stars: 1 }).unlocked.map((a) => a.id);
  assert.ok(ids.includes('comeback'));
  assert.ok(ids.includes('world'));
});

test('streak grows on the next day, stays the same day, resets after a gap', () => {
  let p = touchStreak(newProgress(), '2026-12-31');
  assert.equal(p.streak.count, 1);
  assert.equal(touchStreak(p, '2026-12-31'), p); // same day: unchanged
  p = touchStreak(p, '2027-01-01'); // across a year boundary
  assert.equal(p.streak.count, 2);
  p = touchStreak(p, '2027-01-03'); // skipped a day
  assert.equal(p.streak.count, 1);
  assert.equal(p.streak.best, 2);
});

test('todayString is YYYY-MM-DD', () => {
  assert.equal(todayString(new Date(2026, 0, 5)), '2026-01-05');
});
