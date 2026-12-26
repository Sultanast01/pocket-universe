// Boss Island: Pip has picked up myths and states them confidently.
// The player must name which concept proves Pip wrong.
//
// The myths come from data we already have: every mission's WRONG prediction
// options are realistic misconceptions. So the boss works for every world,
// including ones the AI builds from a student's notes, with no extra AI call.
// Picking the right concept tests whether you can connect an idea to where it
// applies, which is harder than recalling it.

export const BOSS_HEARTS = 3;

function shuffle(list, rand) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function canFightBoss(world) {
  return world.missions.length >= 2;
}

export function buildBoss(world, rand = Math.random, perMission = 2, max = 6) {
  if (!canFightBoss(world)) return [];
  const concepts = world.missions.map((m) => ({ id: m.id, title: m.learned.title }));
  const questions = world.missions.flatMap((m) =>
    m.predict.options
      .map((o, i) => ({ o, i }))
      .filter(({ i }) => i !== m.predict.correct)
      .slice(0, perMission)
      .map(({ o }) => ({
        about: m.predict.question,
        myth: o.text,
        answerId: m.id,
        truth: m.predict.options[m.predict.correct].text,
        lesson: m.learned.summary,
        choices: shuffle(concepts, rand),
      })),
  );
  return shuffle(questions, rand).slice(0, max);
}

export function completeBoss(progress, world, heartsLeft) {
  const first = !progress.bosses?.[world.id];
  const xp = first ? 150 + heartsLeft * 25 : 0;
  return {
    progress: { ...progress, xp: progress.xp + xp, bosses: { ...(progress.bosses || {}), [world.id]: true } },
    gainedXp: xp,
  };
}
