// Pip's mini-games: combo streaks and betting against Pip.
// Pure functions (no React, no saving), so the rules are easy to test and tweak.

// ── Combo streak ────────────────────────────────────────────────────────────
// A "clean" mission = right prediction AND Pip understood you first time.
// Clean missions in a row build a combo; anything else breaks it.
export const COMBO_STEP = 10; // bonus XP per combo level
export const COMBO_MAX = 5; // bonus stops growing here, so it can't get silly

export function isClean({ predictedRight, retries }) {
  return predictedRight && retries === 0;
}

export function nextCombo(combo, result) {
  return isClean(result) ? combo + 1 : 0;
}

// A combo of 1 is just "one good mission", so the bonus starts at 2.
export function comboBonus(combo) {
  return combo >= 2 ? COMBO_STEP * Math.min(combo, COMBO_MAX) : 0;
}

// ── Pip's bet ───────────────────────────────────────────────────────────────
// Before the reveal, Pip makes its own guess. Pip only knows what YOU taught
// it: if you already taught Pip this mission, it bets the right answer.
// Otherwise it goes with a gut feeling, picked from the mission id so the
// same mission always gets the same bet (no unfair re-rolling).
export const BET_BONUS = 15;

export function pipBet(mission, taught) {
  const options = mission.predict.options.length;
  if (taught.includes(mission.id)) return mission.predict.correct;
  const hash = [...mission.id].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
  return hash % options;
}

// 'beat' = you were right and Pip wasn't (bonus!), 'tie-right', 'tie-wrong', 'pip' = Pip won.
export function betResult(picked, pipPick, correct) {
  const you = picked === correct;
  const pip = pipPick === correct;
  if (you && !pip) return 'beat';
  if (you && pip) return 'tie-right';
  if (!you && pip) return 'pip';
  return 'tie-wrong';
}
