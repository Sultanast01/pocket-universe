// Run with: npm test
// These check the game rules and that every hand-made mission is playable,
// so a typo in the mission data gets caught before a judge sees it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkExplanation } from '../src/game/checkExplanation.js';
import { newProgress, completeMission, pipStage, missionState, starsFor } from '../src/game/progress.js';
import { WORLDS } from '../src/data/worlds.js';

const world = WORLDS[0];

test('every mission: weak example is not correct, strong example is correct', () => {
  for (const m of world.missions) {
    const weak = checkExplanation(m.teach.examples.weak, m.teach.keyIdeas);
    const strong = checkExplanation(m.teach.examples.strong, m.teach.keyIdeas);
    assert.notEqual(weak.verdict, 'correct', `${m.id} weak example passed`);
    assert.equal(strong.verdict, 'correct', `${m.id} strong example failed: missing ${strong.missing}`);
  }
});

test('every mission has a valid correct option and chart', () => {
  for (const m of world.missions) {
    assert.ok(m.predict.options[m.predict.correct], `${m.id} correct index out of range`);
    for (const g of m.reveal.chart.groups) assert.ok(g.values.every((v) => v >= 0 && v <= 128), `${m.id} chart value out of range`);
  }
});

test('too-short answers get asked for more', () => {
  const r = checkExplanation('memory cells', world.missions[1].teach.keyIdeas);
  assert.equal(r.verdict, 'off');
});

test('half an explanation is "nearly", with the hint for the missing idea', () => {
  const ideas = world.missions[1].teach.keyIdeas;
  const r = checkExplanation('the memory cells remember the virus from before', ideas);
  assert.equal(r.verdict, 'nearly');
  assert.deepEqual(r.missing, ['antibodies-fast']);
  assert.match(r.hint, /faster/);
});

test('stars: 3 for perfect, never below 1', () => {
  assert.equal(starsFor({ predictedRight: true, retries: 0 }), 3);
  assert.equal(starsFor({ predictedRight: false, retries: 2 }), 1);
});

test('completing a mission teaches Pip, gives XP and the reward once', () => {
  const m = world.missions[1];
  let { progress, gainedXp, newItem } = completeMission(newProgress(), m, { predictedRight: true, retries: 0 });
  assert.deepEqual(progress.taught, ['memory']);
  assert.equal(gainedXp, 160);
  assert.equal(newItem.id, 'goggles');
  // Replaying with the same score gives no extra XP and no second item.
  const again = completeMission(progress, m, { predictedRight: true, retries: 0 });
  assert.equal(again.gainedXp, 0);
  assert.equal(again.newItem, null);
  assert.equal(again.progress.items.filter((i) => i === 'goggles').length, 1);
});

test('missions unlock in order', () => {
  let p = newProgress();
  assert.equal(missionState(world, 0, p), 'open');
  assert.equal(missionState(world, 1, p), 'locked');
  p = completeMission(p, world.missions[0], { predictedRight: true, retries: 0 }).progress;
  assert.equal(missionState(world, 0, p), 'done');
  assert.equal(missionState(world, 1, p), 'open');
});

test('Pip evolves with what it has been taught', () => {
  const p = newProgress();
  assert.equal(pipStage(p).stage.name, 'Egg');
  assert.equal(pipStage({ ...p, taught: ['a'] }).stage.name, 'Sprout');
  assert.equal(pipStage({ ...p, taught: ['a', 'b', 'c'] }).stage.name, 'Explorer');
});

import { SAMPLE_NOTES } from '../src/data/sampleNotes.js';
test('sample notes: unique ids, long enough to build, short enough to send', () => {
  assert.equal(new Set(SAMPLE_NOTES.map((s) => s.id)).size, SAMPLE_NOTES.length);
  for (const s of SAMPLE_NOTES) {
    assert.ok(s.notes.length >= 80 && s.notes.length <= 30000, s.id);
    assert.ok(s.course.length <= 24 && s.label, s.id);
  }
});
