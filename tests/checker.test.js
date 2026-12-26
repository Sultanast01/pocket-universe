import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkExplanation, tokens } from '../src/game/checkExplanation.js';

const ideas = [
  { id: 'supply', label: 'Supply of tomatoes falls', patterns: ['supply falls', 'fewer tomatoes'], hint: 'What happened to supply?' },
  { id: 'price', label: 'The price rises', patterns: ['price rises'], hint: 'And the price?' },
];

test('different words for the same meaning count', () => {
  assert.ok(tokens('the price goes up').has('UP'));
  assert.ok(tokens('prices increased').has('UP'));
  assert.ok(tokens('there were fewer tomatoes').has('DOWN'));
  const r = checkExplanation('Because supply dropped, buyers competed, so the price went up', ideas);
  assert.equal(r.verdict, 'correct');
});

test("the user's real answer from the screenshot is accepted for its own ideas", () => {
  const r = checkExplanation('because supply falls but the same number of buyers want it, so they compete for fewer tomatoes, so price goes up', ideas);
  assert.equal(r.verdict, 'correct');
});

test('a wrong answer is still not accepted', () => {
  const r = checkExplanation('I think the weather was nice so people were happy', ideas);
  assert.equal(r.verdict, 'off');
});

test('half right gives nearly, with the right hint', () => {
  const r = checkExplanation('the supply of tomatoes fell after the storm hit', ideas);
  assert.equal(r.verdict, 'nearly');
  assert.equal(r.hint, 'And the price?');
});
