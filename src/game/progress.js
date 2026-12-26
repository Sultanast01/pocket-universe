// Everything the player has earned, and the rules for earning it.
// These are PURE functions (same input → same output, no side effects), so
// they're easy to test. Saving to the browser is kept separate, at the bottom.
import { nextCombo, comboBonus, BET_BONUS } from './pipGames.js';

export const PIP_STAGES = [
  { name: 'Egg', needs: 0 },
  { name: 'Sprout', needs: 1 },
  { name: 'Explorer', needs: 3 },
  { name: 'Scholar', needs: 5 },
];

export function newProgress() {
  return {
    xp: 0,
    stars: {}, // missionId → 1..3
    taught: [], // missionIds Pip has learned
    items: ['hat'], // Pip starts with the explorer hat
    wearing: { hat: true, goggles: false },
    bosses: {}, // worldId → true once Boss Island is beaten
    weak: [], // ideas you missed: { missionId, ideaId, label } — Pip turns these into practice
    combo: 0, // clean missions in a row
    bestCombo: 0,
    score: { you: 0, pip: 0 }, // bets: rounds you beat Pip vs rounds Pip beat you
  };
}

// Stars: start at 3, lose one for a wrong prediction, one for needing a retry.
export function starsFor({ predictedRight, retries }) {
  return Math.max(1, 3 - (predictedRight ? 0 : 1) - (retries > 0 ? 1 : 0));
}

export function xpFor(stars) {
  return 40 + stars * 40;
}

export function completeMission(progress, mission, { predictedRight, retries, bet = null }) {
  const stars = starsFor({ predictedRight, retries });
  const best = Math.max(stars, progress.stars[mission.id] || 0);
  const firstTime = !progress.taught.includes(mission.id);
  const item = mission.reward?.id;

  // Combo and bet bonuses only count the first time, so replays can't farm XP.
  const combo = nextCombo(progress.combo || 0, { predictedRight, retries });
  const bonus = { combo: firstTime ? comboBonus(combo) : 0, bet: firstTime && bet === 'beat' ? BET_BONUS : 0 };
  const score = { ...(progress.score || { you: 0, pip: 0 }) };
  if (bet === 'beat') score.you += 1;
  if (bet === 'pip') score.pip += 1;

  const baseXp = firstTime ? xpFor(stars) : Math.max(0, xpFor(best) - xpFor(progress.stars[mission.id] || 0));
  const next = {
    ...progress,
    // Replaying only adds XP for the stars you improved, so you can't farm it.
    xp: progress.xp + baseXp + bonus.combo + bonus.bet,
    stars: { ...progress.stars, [mission.id]: best },
    taught: firstTime ? [...progress.taught, mission.id] : progress.taught,
    items: item && !progress.items.includes(item) ? [...progress.items, item] : progress.items,
    combo,
    bestCombo: Math.max(progress.bestCombo || 0, combo),
    score,
  };

  // Did Pip grow into a new form? The app plays the hatching scene if so.
  const before = pipStage(progress).index;
  const after = pipStage(next).index;
  const evolved = after > before ? { from: PIP_STAGES[before].name, to: PIP_STAGES[after].name } : null;

  return {
    progress: next, stars, gainedXp: next.xp - progress.xp, baseXp, bonus, combo, comboBroken: (progress.combo || 0) > 0 && combo === 0,
    evolved, newItem: item && !progress.items.includes(item) ? mission.reward : null,
  };
}

export function pipStage(progress) {
  const n = progress.taught.length;
  let index = 0;
  PIP_STAGES.forEach((s, i) => { if (n >= s.needs) index = i; });
  const next = PIP_STAGES[index + 1] || null;
  return { index, stage: PIP_STAGES[index], next, toNext: next ? next.needs - n : 0 };
}

// Remember which key ideas the student missed, so Pip can bring them back later.
// This is the "Primer" part: the game adapts to what YOU don't know yet.
export function recordMissed(progress, mission, missingIds) {
  const add = mission.teach.keyIdeas
    .filter((k) => missingIds.includes(k.id))
    .filter((k) => !progress.weak.some((w) => w.missionId === mission.id && w.ideaId === k.id))
    .map((k) => ({ missionId: mission.id, ideaId: k.id, label: k.label }));
  return add.length ? { ...progress, weak: [...progress.weak, ...add] } : progress;
}

// Finishing a practice round clears the weak spot it was made for.
export function clearWeak(progress, missionId, ideaId) {
  return { ...progress, weak: progress.weak.filter((w) => !(w.missionId === missionId && w.ideaId === ideaId)) };
}

// A mission is open if it's the first one, or the one before it is done.
export function missionState(world, missionIndex, progress) {
  const m = world.missions[missionIndex];
  if (progress.taught.includes(m.id)) return 'done';
  if (missionIndex === 0 || progress.taught.includes(world.missions[missionIndex - 1].id)) return 'open';
  return 'locked';
}

// ── Saving (browser only) ──────────────────────────────────────────────────
// localStorage can be missing or full (private mode), so every call is wrapped.
const KEY = 'pocket-universe:v1';

export function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return saved && typeof saved.xp === 'number' ? { ...newProgress(), ...saved } : newProgress();
  } catch {
    return newProgress();
  }
}

export function saveProgress(progress) {
  try { localStorage.setItem(KEY, JSON.stringify(progress)); } catch { /* playing still works, it just won't be saved */ }
}
