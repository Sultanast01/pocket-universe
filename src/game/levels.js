// Player levels from XP. Each level needs a bit more XP than the last
// (100, then 150, 200, …), so early levels come fast and later ones feel earned.
export function xpForLevel(level) {
  // Total XP needed to REACH `level` (level 1 starts at 0).
  let total = 0;
  for (let l = 1; l < level; l++) total += 100 + 50 * (l - 1);
  return total;
}

export function levelFor(xp) {
  let level = 1;
  while (xp >= xpForLevel(level + 1)) level++;
  const start = xpForLevel(level);
  const need = xpForLevel(level + 1) - start;
  return { level, into: xp - start, need }; // `into` of `need` XP done in this level
}

// Toast-shaped objects for each level crossed, so they use the same pop-up as trophies.
export function levelUps(xpBefore, xpAfter) {
  const out = [];
  for (let l = levelFor(xpBefore).level + 1; l <= levelFor(xpAfter).level; l++) {
    out.push({ id: `level-${l}`, icon: '⬆️', name: `Level ${l}!`, goal: 'Keep teaching Pip to level up', kind: 'level' });
  }
  return out;
}
