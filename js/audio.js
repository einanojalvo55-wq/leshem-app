import { state } from './store.js';
let ctx;
const speechOK = 'speechSynthesis' in window;
// שמות הקולות מתורגמים במכשיר בעברית, לכן מזהים אותם בשתי השפות
const NICE = [
  [/\bAva\b|אווה/i, 'אווה'], [/\bZoe\b|זואי/i, 'זואי'], [/Samantha|סמנת/i, 'סמנתה'], [/Google US English/i, 'גוגל'], [/Aria|Jenny/i, 'ג׳ני'],
  [/Allison|אליסון/i, 'אליסון'], [/Joelle|ג׳ואל/i, 'ג׳ואל'], [/Nicky|ניקי/i, 'ניקי'], [/Serena|סרינה/i, 'סרינה'], [/Karen|קארן/i, 'קארן'],
  [/Moira|מוירה/i, 'מוירה'], [/Tessa|טסה/i, 'טסה'], [/Daniel|דניאל/i, 'דניאל'],
];
const id = v => `${v.name} ${v.voiceURI}`;
const rank = v => NICE.findIndex(([r]) => r.test(id(v)));
// קולות בדיחה ורובוט, לא מתאימים ללימוד הגייה
const ODD = /eloquence|speech\.synthesis\.voice|eSpeak|Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Good News|Jester|Junior|Kathy|Organ|Ralph|Fred|Superstar|Trinoids|Whisper|Wobble|Zarvox|Eddy|Flo |Grandma|Grandpa|Reed|Rocko|Sandy|Shelley|אוף|אלברט|בוינג|בועות|ג׳וניור|התנודדות|זארווקס|חדשות|טרינואה|לחישה|ליצן|סופרסטאר|עוגב|פעמונים|פרד|צ׳לו|קאת׳י|ראלף/i;
const isBetter = v => /premium|natural|neural|enhanced|משופר|פרימיום|איכות/i.test(id(v));
const score = v => (isBetter(v) ? 40 : 0) + (rank(v) < 0 ? 0 : 20 - rank(v)) + (/US/i.test(v.lang) ? 15 : 0);
const REGION = { US: 'אמריקאית', GB: 'בריטית', AU: 'אוסטרלית', IE: 'אירית', ZA: 'דרום אפריקאית' };
export const voiceLabel = v => `${rank(v) < 0 ? v.name.replace(/\s*\(.*$/, '') : NICE[rank(v)][1]}, ${REGION[v.lang.slice(-2).toUpperCase()] || 'אנגלית'}${isBetter(v) ? ' (איכותי)' : ''}`;
export const voices = () => (speechOK ? speechSynthesis.getVoices().filter(v => /^en[-_]/i.test(v.lang) && (rank(v) >= 0 || !ODD.test(id(v)))).sort((a, b) => score(b) - score(a)).slice(0, 8) : []);
export const currentVoice = () => { const all = voices(); return all.find(v => v.name === state.settings.voice) || all[0] || null; };
if (speechOK) speechSynthesis.getVoices();
export const hasEnglishVoice = () => !!currentVoice();

export function say(text, slow = false) {
  if (!speechOK) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  const voice = currentVoice();
  if (voice) u.voice = voice;
  u.pitch = 1.12;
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
export const praise = () => say(['Great job!', 'Well done!', 'You did it!', 'Amazing!'][Math.floor(Math.random() * 4)]);
