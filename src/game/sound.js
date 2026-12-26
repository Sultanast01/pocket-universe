// Tiny sound effects made with the Web Audio API: no audio files to download.
// Each sound is a few short notes from an oscillator. Muting is remembered.

const KEY = 'pocket-universe:muted';
let ctx = null;

export function isMuted() {
  try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
}

export function setMuted(muted) {
  try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch { /* ignore */ }
}

function notes(list, type = 'triangle') {
  if (isMuted()) return;
  try {
    // Browsers only allow audio after a click, which is always when we play.
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const start = ctx.currentTime;
    list.forEach(([freq, at, len, vol = 0.12]) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, start + at);
      gain.gain.exponentialRampToValueAtTime(vol, start + at + 0.02); // quick fade in: no click
      gain.gain.exponentialRampToValueAtTime(0.0001, start + at + len); // fade out
      osc.connect(gain).connect(ctx.destination);
      osc.start(start + at);
      osc.stop(start + at + len + 0.05);
    });
  } catch { /* no audio available: play silently */ }
}

export const sfx = {
  tap: () => notes([[660, 0, 0.08, 0.06]]),
  lockIn: () => notes([[523, 0, 0.12], [784, 0.09, 0.16]]),
  nearly: () => notes([[587, 0, 0.14], [494, 0.13, 0.2]]),
  wrong: () => notes([[330, 0, 0.18], [262, 0.15, 0.25]], 'sine'),
  correct: () => notes([[659, 0, 0.1], [988, 0.08, 0.2]]),
  win: () => notes([[523, 0, 0.12], [659, 0.1, 0.12], [784, 0.2, 0.12], [1047, 0.3, 0.4, 0.14]]),
  // A rising "charge up" that climbs faster and faster, for Pip's evolution.
  charge: () => notes(Array.from({ length: 14 }, (_, i) => [330 * 2 ** (i / 9), 1.6 * (1 - 0.92 ** i) * 1.15, 0.09, 0.07])),
  trophy: () => notes([[880, 0, 0.08, 0.12], [1175, 0.08, 0.08, 0.12], [1760, 0.16, 0.25, 0.12]]),
  evolve: () => notes([[784, 0, 0.12, 0.14], [988, 0.1, 0.12, 0.14], [1175, 0.2, 0.12, 0.14], [1568, 0.3, 0.6, 0.16]]),
};

// ── Pip-speak ───────────────────────────────────────────────────────────────
// Pip "talks" in cute babble instead of a robot voice: one short blip per
// syllable, with the pitch chosen from the letters, so the same sentence
// always sounds the same. Questions rise at the end, like a real question.
export function babble(text) {
  if (isMuted() || !text) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const syllables = (text.toLowerCase().match(/[a-z]{1,3}/g) || []).slice(0, 26);
    const asking = /\?\s*$/.test(text);
    const excited = /!\s*$/.test(text);
    const start = ctx.currentTime + 0.02;
    const step = 0.075; // seconds per blip: quick and chirpy
    syllables.forEach((syl, i) => {
      const code = [...syl].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
      let freq = 480 + (code % 9) * 38; // pick from a small scale so it sounds musical
      const last = i >= syllables.length - 3;
      if (asking && last) freq *= 1 + 0.12 * (i - syllables.length + 4); // rise at the end of a question
      if (excited) freq *= 1.12;
      const t = start + i * step;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.18, t + step * 0.7); // tiny upward chirp
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(excited ? 0.1 : 0.075, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + step * 0.85);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + step);
    });
  } catch { /* no audio: Pip stays quiet */ }
}
