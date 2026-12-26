// Offline explanation checker. Used when the AI is off, busy or slow, and as a
// second opinion next to the AI. It returns the same shape as the AI check:
//   { verdict: 'correct' | 'nearly' | 'off', found: [ids], missing: [ids], hint }
//
// It judges MEANING loosely, not exact words, in three ways:
//  1. word endings are ignored ("rises", "rising", "rose" all count as "rise"),
//  2. everyday words for "goes up" / "goes down" count the same,
//  3. an idea also counts if the answer uses most of the idea's own key words.

const MIN_WORDS = 4;

// Words that mean "more" or "less". Each group becomes one token, so
// "the price goes up" and "prices increase" both contain "UP" and "price".
const SAME_MEANING = [
  ['UP', /\b(go(es|ing)? up|went up|ris(e|es|ing)|rose|risen|increas\w*|higher|grow\w*|grew|more|climb\w*|jump\w*|soar\w*|boost\w*)\b/g],
  ['DOWN', /\b(go(es|ing)? down|went down|fall\w*|fell|drop\w*|decreas\w*|lower\w*|less|fewer|reduc\w*|shrink\w*|declin\w*|cut\w*)\b/g],
  ['BECAUSE', /\b(because|since|due to|so that|therefore|so|cause[sd]?|lead[s]? to|led to|result\w*)\b/g],
];

const STOP = new Set(['the', 'and', 'for', 'are', 'was', 'were', 'that', 'this', 'with', 'they', 'them', 'their', 'its', 'into',
  'from', 'what', 'when', 'then', 'than', 'have', 'has', 'had', 'will', 'would', 'can', 'not', 'but', 'its', 'all', 'any', 'out',
  'one', 'very', 'just', 'also', 'some', 'each', 'about', 'there', 'which', 'who', 'how', 'why', 'does', 'did', 'get', 'gets']);

// Cut common endings so different forms of a word compare equal.
function stem(w) {
  return w.replace(/(ies)$/, 'y').replace(/(ing|ed|es|s)$/, '').replace(/(.)\1$/, '$1');
}

// Text → a set of meaning tokens: same-meaning groups first, then word stems.
export function tokens(text) {
  let t = String(text || '').toLowerCase().replace(/[’‘`]/g, "'");
  const out = new Set();
  for (const [name, re] of SAME_MEANING) {
    if (t.match(re)) out.add(name);
    t = t.replace(re, ' ');
  }
  for (const w of t.match(/[a-z]{3,}/g) || []) if (!STOP.has(w)) out.add(stem(w));
  return out;
}

// Is this key idea in the answer? Any one of these counts:
//  - one of its patterns matches as written (as before),
//  - all the meaning tokens of one pattern appear in the answer,
//  - at least 60% of the idea's own label tokens appear in the answer.
export function ideaPresent(idea, answerText, answerTokens = tokens(answerText)) {
  const lower = String(answerText || '').toLowerCase();
  for (const p of idea.patterns || []) {
    try { if (new RegExp(p, 'i').test(lower)) return true; } catch { /* bad pattern: try the next way */ }
    const need = [...tokens(p.replace(/\\[a-z]|[\\^$.*+?()[\]{}|]/gi, ' '))];
    if (need.length && need.every((n) => answerTokens.has(n))) return true;
  }
  const labelTokens = [...tokens(idea.label)].filter((t) => t !== 'BECAUSE');
  if (labelTokens.length >= 2) {
    const hits = labelTokens.filter((t) => answerTokens.has(t)).length;
    if (hits / labelTokens.length >= 0.6) return true;
  }
  return false;
}

export function checkExplanation(text, keyIdeas) {
  const answer = String(text || '');
  const words = answer.split(/\s+/).filter(Boolean);

  if (words.length < MIN_WORDS) {
    return { verdict: 'off', found: [], missing: keyIdeas.map((k) => k.id), hint: 'Tell me a bit more! Use a full sentence.' };
  }

  const answerTokens = tokens(answer);
  const found = [];
  const missing = [];
  for (const idea of keyIdeas) (ideaPresent(idea, answer, answerTokens) ? found : missing).push(idea.id);

  if (missing.length === 0) return { verdict: 'correct', found, missing, hint: '' };

  const firstMissing = keyIdeas.find((k) => k.id === missing[0]);
  return { verdict: found.length > 0 ? 'nearly' : 'off', found, missing, hint: firstMissing.hint };
}
