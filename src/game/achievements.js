// Achievements: small goals that pop up as trophies while you play.
// Each one is a rule over your progress, so checking them is a pure function:
// give it your progress, get back which trophies are newly earned.
import { pipStage } from './progress.js';

// `test(progress, ctx)` → true once earned. ctx: { worlds, stars } where
// stars = stars from the mission just finished (if any).
export const ACHIEVEMENTS = [
  { id: 'first-lesson', icon: '🌱', name: 'First lesson', goal: 'Teach Pip its first idea', test: (p) => p.taught.length >= 1 },
  { id: 'perfect', icon: '⭐', name: 'Perfect mission', goal: 'Get 3 stars on a mission', test: (p) => Object.values(p.stars).some((s) => s >= 3) },
  { id: 'outsmart', icon: '🎯', name: 'Outsmarted Pip', goal: "Beat Pip's bet", test: (p) => (p.score?.you || 0) >= 1 },
  { id: 'on-fire', icon: '🔥', name: 'On fire', goal: 'Reach a x2 combo', test: (p) => (p.bestCombo || 0) >= 2 },
  { id: 'comeback', icon: '💪', name: 'Never give up', goal: 'Finish a mission after a mistake', test: (p, c) => c.stars !== undefined && c.stars < 3 },
  { id: 'streak-2', icon: '📅', name: 'Back again', goal: 'Study 2 days in a row', test: (p) => (p.streak?.count || 0) >= 2 },
  { id: 'world', icon: '🗺️', name: 'World explorer', goal: 'Finish every mission in a world', test: (p, c) => (c.worlds || []).some((w) => w.missions.length > 0 && w.missions.every((m) => p.taught.includes(m.id))) },
  { id: 'boss', icon: '👑', name: 'Boss slayer', goal: 'Win on Boss Island', test: (p) => Object.values(p.bosses || {}).some(Boolean) },
  { id: 'rival', icon: '🥊', name: "Pip's rival", goal: "Beat Pip's bet 3 times", test: (p) => (p.score?.you || 0) >= 3 },
  { id: 'unstoppable', icon: '☄️', name: 'Unstoppable', goal: 'Reach a x3 combo', test: (p) => (p.bestCombo || 0) >= 3 },
  { id: 'scholar', icon: '🦉', name: 'Fully grown', goal: 'Grow Pip into a Scholar', test: (p) => pipStage(p).stage.name === 'Scholar' },
];

// Returns the progress with new trophies added, plus the list just earned
// (in the order above), so the app can pop them up one at a time.
export function checkAchievements(progress, ctx = {}) {
  const have = new Set(progress.achievements || []);
  const unlocked = ACHIEVEMENTS.filter((a) => !have.has(a.id) && a.test(progress, ctx));
  if (unlocked.length === 0) return { progress, unlocked };
  return { progress: { ...progress, achievements: [...have, ...unlocked.map((a) => a.id)] }, unlocked };
}

// ── Daily study streak ─────────────────────────────────────────────────────
// Dates are plain 'YYYY-MM-DD' strings in the student's own time zone, so
// "today" means their today, not the server's.
export function todayString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function dayBefore(day) {
  const [y, m, d] = day.split('-').map(Number);
  return todayString(new Date(y, m - 1, d - 1)); // Date handles month and year rollover
}

// Studying today keeps the streak; skipping a day starts it again at 1.
export function touchStreak(progress, today) {
  const s = progress.streak || { count: 0, last: null };
  if (s.last === today) return progress;
  const count = s.last === dayBefore(today) ? s.count + 1 : 1;
  return { ...progress, streak: { count, last: today, best: Math.max(s.best || 0, count) } };
}
