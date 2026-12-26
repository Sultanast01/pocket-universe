import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextCombo, comboBonus, pipBet, betResult, BET_BONUS } from '../src/game/pipGames.js';
import { newProgress, completeMission, xpFor } from '../src/game/progress.js';

const mission = (id) => ({ id, predict: { correct: 1, options: [{ short: 'a' }, { short: 'b' }, { short: 'c' }] } });
const clean = { predictedRight: true, retries: 0 };

test('combo grows on clean missions and breaks on anything else', () => {
  assert.equal(nextCombo(0, clean), 1);
  assert.equal(nextCombo(3, clean), 4);
  assert.equal(nextCombo(3, { predictedRight: false, retries: 0 }), 0);
  assert.equal(nextCombo(3, { predictedRight: true, retries: 1 }), 0);
});

test('combo bonus starts at x2 and stops growing at x5', () => {
  assert.equal(comboBonus(1), 0);
  assert.equal(comboBonus(2), 20);
  assert.equal(comboBonus(5), 50);
  assert.equal(comboBonus(9), 50);
});

test("Pip's bet is stable, and right once you've taught Pip that mission", () => {
  const m = mission('immune-fever');
  assert.equal(pipBet(m, []), pipBet(m, [])); // same mission, same gut feeling
  assert.ok(pipBet(m, []) >= 0 && pipBet(m, []) < 3);
  assert.equal(pipBet(m, ['immune-fever']), 1);
});

test('bet results cover all four cases', () => {
  assert.equal(betResult(1, 0, 1), 'beat');
  assert.equal(betResult(1, 1, 1), 'tie-right');
  assert.equal(betResult(0, 1, 1), 'pip');
  assert.equal(betResult(0, 2, 1), 'tie-wrong');
});

test('completing missions: bonuses, scoreboard and evolution', () => {
  const m1 = { ...mission('m1'), teach: { keyIdeas: [] } };
  const m2 = { ...mission('m2'), teach: { keyIdeas: [] } };
  const first = completeMission(newProgress(), m1, { ...clean, bet: 'beat' });
  assert.deepEqual(first.evolved, { from: 'Egg', to: 'Sprout' }); // first mission hatches Pip
  assert.equal(first.bonus.bet, BET_BONUS);
  assert.equal(first.bonus.combo, 0); // combo x1 gives no bonus yet
  assert.equal(first.progress.score.you, 1);

  const second = completeMission(first.progress, m2, { ...clean, bet: 'pip' });
  assert.equal(second.combo, 2);
  assert.equal(second.bonus.combo, 20);
  assert.equal(second.gainedXp, xpFor(3) + 20);
  assert.equal(second.progress.score.pip, 1);
  assert.equal(second.evolved, null); // Explorer needs 3 missions

  // Replaying can't farm bonuses, and a messy replay breaks the combo.
  const replay = completeMission(second.progress, m1, { predictedRight: false, retries: 1, bet: 'beat' });
  assert.equal(replay.bonus.bet, 0);
  assert.equal(replay.combo, 0);
  assert.equal(replay.comboBroken, true);
  assert.equal(replay.progress.bestCombo, 2);
});
