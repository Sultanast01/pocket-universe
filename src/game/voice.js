// Voice: the student talks to Pip, and Pip talks back.
// Both use speech features built into the browser (Web Speech API), so there's
// no extra API key or cost. Chrome and Edge support listening; most browsers
// support speaking. Where something isn't supported, we hide it and typing
// still works: the voice is an extra, never a requirement.
import { isMuted, babble } from './sound.js';

// How Pip talks: 'pip' = cute babble (default), 'read' = browser voice reads
// the words aloud (helpful for students who prefer listening), 'off' = silent.
const VOICE_KEY = 'pocket-universe:pip-voice';
export function getPipVoice() {
  try { return ['pip', 'read', 'off'].includes(localStorage.getItem(VOICE_KEY)) ? localStorage.getItem(VOICE_KEY) : 'pip'; } catch { return 'pip'; }
}
export function setPipVoice(mode) {
  try { localStorage.setItem(VOICE_KEY, mode); } catch { /* ignore */ }
}

const Recognition = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;

export const canListen = Boolean(Recognition);
export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

const ERRORS = {
  'not-allowed': 'Pip needs permission to use your microphone. Allow it in the browser’s address bar, then try again.',
  'service-not-allowed': 'Pip needs permission to use your microphone. Allow it in the browser’s address bar, then try again.',
  'no-speech': 'Pip didn’t hear anything. Try again a little closer to the mic.',
  'audio-capture': 'Pip can’t find a microphone on this device.',
  network: 'Listening needs an internet connection in this browser. You can type instead.',
};

// Starts listening. Calls onText(fullText) as words arrive (so the student sees
// them appear live), onEnd() when it stops, onError(message) if it fails.
// Returns a stop() function.
export function listen({ startText = '', onText, onEnd, onError }) {
  if (!Recognition) { onError?.('Voice input isn’t available in this browser. Try Chrome or Edge, or type instead.'); return () => {}; }
  const rec = new Recognition();
  // Use the device's English variant (e.g. en-NG, en-GB) so accents are understood better.
  rec.lang = navigator.language?.toLowerCase().startsWith('en') ? navigator.language : 'en-US';
  rec.continuous = true; // keep listening through short pauses
  rec.interimResults = true; // show words before the sentence is finished
  const prefix = startText.trim() ? startText.trim() + ' ' : '';
  let finalText = '';

  rec.onresult = (e) => {
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i];
      if (r.isFinal) finalText += r[0].transcript.trim() + ' ';
      else interim += r[0].transcript;
    }
    onText?.((prefix + finalText + interim).replace(/\s+/g, ' ').trimStart());
  };
  rec.onerror = (e) => { if (e.error !== 'aborted') onError?.(ERRORS[e.error] || 'Pip couldn’t hear that. You can type instead.'); };
  rec.onend = () => onEnd?.();
  try { rec.start(); } catch { onError?.('Pip couldn’t start listening. Try again.'); }
  return () => { try { rec.stop(); } catch { /* already stopped */ } };
}

// Pip's voice: a little higher and quicker than normal, to sound like a small creature.
export function speak(text) {
  const mode = getPipVoice();
  if (mode === 'off' || isMuted() || !text) return;
  if (mode === 'pip' || !canSpeak) { babble(text); return; }
  try {
    window.speechSynthesis.cancel(); // never talk over itself
    const u = new SpeechSynthesisUtterance(text.replace(/[“”"]/g, ''));
    const voices = window.speechSynthesis.getVoices();
    u.voice = voices.find((v) => /en[-_](NG|GB|US)/i.test(v.lang) && /female|samantha|zira|google/i.test(v.name)) || voices.find((v) => v.lang?.startsWith('en')) || null;
    u.pitch = 1.5;
    u.rate = 1.05;
    window.speechSynthesis.speak(u);
  } catch { /* speaking is optional */ }
}

export function stopSpeaking() {
  if (canSpeak) try { window.speechSynthesis.cancel(); } catch { /* ignore */ }
}
