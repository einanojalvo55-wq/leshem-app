import { state } from './store.js';
let ctx;
const speechOK = 'speechSynthesis' in window;
let voice = null;
function pickVoice() {
  const all = speechSynthesis.getVoices().filter(v => /^en[-_]/i.test(v.lang));
  voice = all.find(v => /Samantha|Ava|Allison/i.test(v.name) && /US/i.test(v.lang)) || all.find(v => /en[-_]US/i.test(v.lang)) || all[0] || null;
}
if (speechOK) { pickVoice(); speechSynthesis.addEventListener?.('voiceschanged', pickVoice); }
export const hasEnglishVoice = () => speechOK && !!voice;

export function say(text, slow = false) {
  if (!speechOK) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  if (voice) u.voice = voice;
  u.rate = slow ? .5 : state.settings.rate;
  speechSynthesis.speak(u);
}
export const sayItem = (it, slow) => say(it.letter ? `The letter ${it.letter}, as in ${it.word}` : it.en, slow);
export const hush = () => speechOK && speechSynthesis.cancel();

// באייפד צליל מתחיל רק אחרי נגיעה ראשונה
export function unlock() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!ctx && AC) ctx = new AC();
  ctx?.resume?.();
}
function tone(freq, at, len, type = 'triangle', vol = .16) {
  if (!ctx || !state.settings.sfx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len);
}
export const sfx = {
  tap: () => tone(520, 0, .07),
  good: () => [660, 880, 1175].forEach((f, i) => tone(f, i * .07, .2)),
  oops: () => { tone(260, 0, .16, 'sine'); tone(215, .12, .22, 'sine'); },
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * .12, .32)),
};
