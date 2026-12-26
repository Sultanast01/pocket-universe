// Checks and cleans a world before the game plays it.
//
// Why this matters: worlds now come from an AI, and AI output is untrusted
// data. It can be missing fields, have a wrong answer index, huge numbers, or
// patterns that aren't valid regular expressions. Instead of hoping, we check
// every field the game relies on, cap every length, and throw a clear error
// if something can't be fixed. The same check runs on the server (before
// sending) and in tests. It never runs any code from the AI.

const MAX = { title: 60, text: 400, option: 120, idea: 160, hint: 160, example: 400, summary: 400 };

function str(v, where, max) {
  if (typeof v !== 'string' || !v.trim()) throw new Error(`Missing text: ${where}`);
  return v.trim().slice(0, max);
}

function slug(v, fallback) {
  const s = String(v || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  return s || fallback;
}

function safePatterns(list, where) {
  // Each pattern must be a valid, short regular expression. We also refuse
  // patterns with nested repetition like (a+)+, which can freeze the browser.
  const out = [];
  for (const p of Array.isArray(list) ? list : []) {
    if (typeof p !== 'string' || !p.trim() || p.length > 60) continue;
    if (/\([^)]*[+*][^)]*\)[+*{]/.test(p)) continue;
    try { new RegExp(p, 'i'); out.push(p.trim().toLowerCase()); } catch { /* skip invalid pattern */ }
  }
  if (out.length === 0) throw new Error(`No usable patterns: ${where}`);
  return out.slice(0, 12);
}

// Squash spacing, quotes and case so "The  cell's" and "the cell’s" match.
const norm = (t) => String(t || '').toLowerCase().replace(/[’‘`]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();

// The AI must quote the sentence from the notes that a mission is built on.
// We only show that quote if it REALLY appears in the notes, so a student can
// always check the mission against their own material. If the AI invented or
// changed the quote, we drop it rather than show something false.
export function groundSource(source, notes) {
  if (!notes || typeof source !== 'string') return '';
  const q = norm(source).replace(/^"|"$/g, '');
  if (q.length < 12) return '';
  return norm(notes).includes(q) ? source.trim().replace(/^["“]|["”]$/g, '').slice(0, 240) : '';
}

// Lighter AI models make small format slips. These helpers repair what can be
// repaired safely (we never invent content), so one slip doesn't lose a world.
const firstText = (...vals) => vals.find((v) => typeof v === 'string' && v.trim());
const shortOf = (t) => t.split(/\s+/).slice(0, 4).join(' ');

function readOption(o) {
  if (typeof o === 'string') return { text: o };                          // "Prices rise"
  return { text: firstText(o?.text, o?.option, o?.label, o?.answer), short: firstText(o?.short, o?.label) };
}

// The correct answer may come as 0-3, "2", "B", 1-4 by mistake, or the option's own text.
function readCorrect(c, options) {
  if (typeof c === 'string' && /^[A-Da-d]$/.test(c.trim())) return c.trim().toUpperCase().charCodeAt(0) - 65;
  const n = Number(c);
  if (Number.isInteger(n) && n >= 0 && n < options.length) return n;
  if (typeof c === 'string') { const k = options.findIndex((o) => norm(o.text) === norm(c)); if (k >= 0) return k; }
  return NaN;
}

// The chart is only an illustration: if it can't be read, the mission goes without one.
function readChart(chart) {
  try {
    const groups = (chart?.groups || []).slice(0, 2).map((g, j) => ({
      label: str(g?.label || g?.name, 'chart group', 24),
      tone: ['slow', 'bad', 'good'].includes(g?.tone) ? g.tone : j === 1 ? 'good' : 'slow',
      values: (Array.isArray(g?.values) ? g.values : []).slice(0, 6).map((v) => Math.max(0, Math.min(128, Math.round(Number(v) || 0)))),
    }));
    if (groups.length !== 2 || groups.some((g) => g.values.length < 3)) return null;
    return {
      title: str(chart.title || 'What happened', 'chart title', 60),
      groups,
      // Optional short names for each bar (e.g. Assets, Owed, Equity).
      barLabels: Array.isArray(chart.barLabels) ? chart.barLabels.slice(0, 6).map((l) => String(l).slice(0, 10)) : undefined,
    };
  } catch { return null; }
}

// Keyword patterns for a key idea; if the AI gave none usable, use the idea's own words.
function readPatterns(k, where) {
  try { return safePatterns(k?.patterns, where); } catch {
    const words = String(k?.label || '').toLowerCase().match(/[a-z]{4,}/g) || [];
    return safePatterns([...new Set(words)].slice(0, 6), where);
  }
}

export function validateMission(m, i, notes = '') {
  const where = `mission ${i + 1}`;
  if (!m || typeof m !== 'object') throw new Error(`${where} is not an object`);
  const options = (Array.isArray(m.predict?.options) ? m.predict.options : []).slice(0, 4).map((raw, j) => {
    const o = readOption(raw);
    const text = str(o.text, `${where} option ${j + 1}`, MAX.option);
    return { text, short: str(o.short || shortOf(text), `${where} option ${j + 1} short`, 40) };
  });
  if (options.length < 3) throw new Error(`${where} needs 3–4 prediction options`);
  const correct = readCorrect(m.predict?.correct ?? m.predict?.answer, options);
  if (!Number.isInteger(correct) || correct < 0 || correct >= options.length) throw new Error(`${where} has no valid correct option`);

  const chart = readChart(m.reveal?.chart);

  const keyIdeas = (m.teach?.keyIdeas || []).slice(0, 3).map((k, j) => ({
    id: slug(k?.id || k?.label, `idea-${j + 1}`),
    label: str(k?.label, `${where} key idea ${j + 1}`, MAX.idea),
    patterns: readPatterns(k, `${where} key idea ${j + 1}`),
    hint: str(k?.hint || `What does ${k?.label} have to do with it?`, `${where} key idea ${j + 1} hint`, MAX.hint),
  }));
  if (keyIdeas.length === 0) throw new Error(`${where} needs at least one key idea`);

  return {
    id: slug(m.id || m.title, `m${i + 1}`),
    title: str(m.title, `${where} title`, MAX.title),
    minutes: Math.max(2, Math.min(10, Math.round(Number(m.minutes) || 4))),
    scenario: {
      title: str(m.scenario?.title || m.title, `${where} scenario title`, MAX.title),
      villain: str(m.scenario?.villain || 'this', `${where} villain`, 30),
      text: str(m.scenario?.text || m.predict?.question, `${where} scenario`, MAX.text),
    },
    predict: { question: str(m.predict?.question, `${where} question`, MAX.option), options, correct },
    reveal: {
      actual: str(m.reveal?.actual || options[correct].short, `${where} actual`, 80),
      chart, // null when the AI's chart couldn't be read: the mission shows without it
      takeaway: str(m.reveal?.takeaway || m.reveal?.actual, `${where} takeaway`, MAX.text),
    },
    teach: {
      question: str(m.teach?.question, `${where} teach question`, MAX.option),
      keyIdeas,
      examples: {
        weak: str(m.teach?.examples?.weak || 'It just happens that way.', `${where} weak example`, MAX.example),
        strong: str(m.teach?.examples?.strong, `${where} strong example`, MAX.example),
      },
    },
    source: groundSource(m.source, notes),
    learned: {
      title: str(m.learned?.title || m.title, `${where} learned title`, MAX.title),
      summary: str(m.learned?.summary || m.reveal?.takeaway, `${where} learned summary`, MAX.summary),
    },
    reward: null,
  };
}

export function validateWorld(w, notes = '') {
  if (!w || typeof w !== 'object') throw new Error('World is not an object');
  // A broken mission is skipped rather than failing the whole world, as long
  // as at least one good mission is left.
  const missions = [];
  let firstError = null;
  (Array.isArray(w.missions) ? w.missions : []).slice(0, 5).forEach((m, i) => {
    try { missions.push(validateMission(m, i, notes)); } catch (err) { firstError ||= err; }
  });
  if (missions.length < 1) throw firstError || new Error('World has no missions');
  // Mission ids must be unique, or progress would mix them up.
  const seen = new Set();
  missions.forEach((m, i) => { while (seen.has(m.id)) m.id = `${m.id}-${i}`; seen.add(m.id); });
  return {
    id: slug(w.id || w.title, 'world') + '-' + Math.random().toString(36).slice(2, 7),
    course: str(w.course || 'My notes', 'course', 24),
    title: str(w.title || w.course || 'My world', 'world title', MAX.title),
    missions,
    boss: { title: 'Boss Island', subtitle: 'Exam-style mix' },
  };
}
