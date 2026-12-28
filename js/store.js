import { HATS, WORLDS } from './data.js';
const KEY = 'english-quest-v2';
const fresh = () => ({ v: 1, name: '', avatar: 'fox', hat: '', owned: [], earned: 0, stars: {}, words: {}, days: [], code: '', updated: 0,
  settings: { sfx: true, timer: true, rate: .8, openAll: false, voice: '' } });
const obj = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const num = (x, max = 1e6) => Math.min(max, Math.max(0, Math.floor(Number(x) || 0)));

// כל נתון שנטען (מהמכשיר, מקובץ או מהענן) עובר ניקוי לפני שמשתמשים בו
export function clean(raw) {
  const r = obj(raw), f = fresh(), s = obj(r.settings);
  const ids = new Set(WORLDS.flatMap(w => w.items.map(i => i.id)));
  f.name = String(r.name || '').slice(0, 14);
  if (['fox', 'robot', 'boy', 'girl', 'panda', 'penguin'].includes(r.avatar)) f.avatar = r.avatar;
  f.owned = HATS.map(h => h.id).filter(id => Array.isArray(r.owned) && r.owned.includes(id));
  if (f.owned.includes(r.hat)) f.hat = r.hat;
  f.earned = num(r.earned);
  WORLDS.forEach(w => w.levels.forEach((_, i) => { const k = `${w.id}-${i}`, n = num(obj(r.stars)[k], 3); if (n) f.stars[k] = n; }));
  for (const [k, v] of Object.entries(obj(r.words))) if (ids.has(k)) f.words[k] = { r: num(obj(v).r), w: num(obj(v).w) };
  f.days = [...new Set((Array.isArray(r.days) ? r.days : []).filter(d => /^\d{4}-\d\d-\d\d$/.test(d)))].sort().slice(-400);
  f.code = /^[A-Z2-9]{20}$/.test(r.code) ? r.code : '';
  f.updated = num(r.updated, 1e14);
  f.settings = { sfx: s.sfx !== false, timer: s.timer !== false, openAll: s.openAll === true, rate: [.6, .8, 1].includes(s.rate) ? s.rate : .8, voice: typeof s.voice === 'string' ? s.voice.slice(0, 80) : '' };
  return f;
}
// מיזוג שני מכשירים: אף פעם לא מאבדים כוכב או מטבע
export function merge(a, b) {
  const [older, newer] = a.updated <= b.updated ? [a, b] : [b, a];
  const out = clean({ ...older, ...newer, name: newer.name || older.name });
  out.owned = HATS.map(h => h.id).filter(id => a.owned.includes(id) || b.owned.includes(id));
  if (out.owned.includes(newer.hat)) out.hat = newer.hat;
  out.earned = Math.max(a.earned, b.earned);
  for (const src of [a, b]) {
    for (const [k, n] of Object.entries(src.stars)) out.stars[k] = Math.max(out.stars[k] || 0, n);
    for (const [k, v] of Object.entries(src.words)) { const o = out.words[k] || { r: 0, w: 0 }; out.words[k] = { r: Math.max(o.r, v.r), w: Math.max(o.w, v.w) }; }
  }
  out.days = [...new Set([...a.days, ...b.days])].sort();
  return out;
}
function load() { try { return clean(JSON.parse(localStorage.getItem(KEY))); } catch { return fresh(); } }
export const state = load();
const listeners = [];
export const onSave = f => listeners.push(f);
export function save({ quiet = false } = {}) {
  if (!quiet) state.updated = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* מצב פרטי */ }
  if (!quiet) listeners.forEach(f => f());
}
export function replace(next) { Object.assign(state, next); save({ quiet: true }); }

export const coins = () => Math.max(0, state.earned - HATS.filter(h => state.owned.includes(h.id)).reduce((s, h) => s + h.price, 0));
export const totalStars = () => Object.values(state.stars).reduce((a, b) => a + b, 0);
export function mark(item, ok) { const w = (state.words[item.id] ||= { r: 0, w: 0 }); ok ? w.r++ : w.w++; }
const day = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function playedToday() { const t = day(new Date()); if (!state.days.includes(t)) state.days.push(t); }
export function streak() {
  const d = new Date(); let n = 0;
  if (!state.days.includes(day(d))) d.setDate(d.getDate() - 1);
  while (state.days.includes(day(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
// כמה שלבים פותחים את העולם הבא, אם לא ניצחו את המפלצת
export const NEED = 6;
export const worldOpen = i => i === 0 || state.settings.openAll || !!state.stars[`${WORLDS[i - 1].id}-${WORLDS[i - 1].levels.length - 1}`] || WORLDS[i - 1].levels.filter((_, l) => state.stars[`${WORLDS[i - 1].id}-${l}`]).length >= NEED;
export const levelOpen = (w, l) => worldOpen(w) && (l === 0 || l === WORLDS[w].levels.length - 1 || state.settings.openAll || !!state.stars[`${WORLDS[w].id}-${l - 1}`]);
// מילים שטעו בהן חוזרות יותר
export const need = it => { const w = state.words[it.id]; return w ? (w.w + 1) / (w.r + w.w + 1) : .8; };
