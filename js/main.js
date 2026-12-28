import { WORLDS, HATS, AVATARS } from './data.js';
import { character, icon, SCENES } from './art.js';
import { say, sfx, unlock, hush, praise, voices, voiceLabel, currentVoice, hasEnglishVoice } from './audio.js';
import { state, save, coins, totalStars, playedToday, streak, worldOpen, levelOpen, NEED, replace, clean, merge } from './store.js';
import * as cloud from './cloud.js';
import { runGame } from './games.js';

const app = document.getElementById('app');
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const me = (cls = '') => character(state.avatar, { hat: state.hat, cls });
const starsRow = n => `<span class="stars" role="img" aria-label="${n} כוכבים מתוך 3">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}">${icon.star}</i>`).join('')}</span>`;
let stop = null, current = 0;
document.addEventListener('pointerdown', unlock, { passive: true });

function screen(html, cls, theme = '') { stop?.(); stop = null; hush(); app.className = cls; app.dataset.theme = theme; app.innerHTML = html; scrollTo(0, 0); }

function welcome() {
  let pick = state.avatar;
  screen(`${SCENES.letters}<main class="panel welcome"><h1>המסע לאנגלית</h1><p>מי יוצא למסע?</p>
    <form><label for="nm">השם שלי</label><input id="nm" maxlength="14" autocomplete="off" value="${esc(state.name)}" required>
    <fieldset><legend>הדמות שלי</legend><div class="avatars">${AVATARS.map(([id, n]) => `<button type="button" class="avatar" data-a="${id}" aria-pressed="${id === pick}">${character(id)}<span>${n}</span></button>`).join('')}</div></fieldset>
    <button class="btn huge">יוצאים לדרך!</button></form></main>`, 'full center');
  $$('.avatar').forEach(b => b.addEventListener('click', () => { pick = b.dataset.a; $$('.avatar').forEach(x => x.setAttribute('aria-pressed', x === b)); sfx.tap(); }));
  $('form').addEventListener('submit', e => { e.preventDefault(); const n = $('#nm').value.trim(); if (!n) return; state.name = n; state.avatar = pick; save(); say(`Let's go!`); map(0); });
}

// מתחילים ליד המארח, ומטפסים בשלוש שורות עד המפלצת
const SPOTS = [[50, 76], [70, 73], [90, 77], [91, 45], [74, 41], [57, 45], [40, 40], [23, 45], [7, 40], [8, 11], [23, 8], [38, 12], [53, 8], [68, 12]];
function map(w = current) {
  current = w;
  const world = WORLDS[w], open = worldOpen(w), st = streak();
  const next = world.levels.findIndex((_, l) => levelOpen(w, l) && !state.stars[`${world.id}-${l}`]);
  const here = next < 0 ? world.levels.length - 1 : next;
  const spots = SPOTS.slice(0, world.levels.length);
  screen(`${SCENES[world.id]}
    <header class="top"><button class="me" data-shop aria-label="הדמות והכובעים שלי">${me()}<b>${esc(state.name)}</b></button>
      <div class="chips"><span class="chip">${icon.coin}<b>${coins()}</b><span class="sr">מטבעות</span></span><span class="chip gold">${icon.star}<b>${totalStars()}</b><span class="sr">כוכבים</span></span>${st > 1 ? `<span class="chip">${st} ימים ברצף</span>` : ''}</div>
      <button class="round" data-parent aria-label="פינת ההורים">${icon.parent}</button></header>
    <main class="map"><h1>${world.name}</h1>
      <svg class="trail" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M${spots.map(p => p.join(' ')).join('L')}"/></svg>
      ${world.levels.map((lv, l) => { const n = state.stars[`${world.id}-${l}`] || 0, ok = levelOpen(w, l); return `<button class="node ${ok ? '' : 'locked'} ${n ? 'done' : ''} ${ok && l === here ? 'here' : ''} ${lv.game === 'boss' ? 'boss' : ''}" style="left:${SPOTS[l][0]}%;top:${SPOTS[l][1]}%" data-l="${l}" ${ok ? '' : 'aria-disabled="true"'}><span class="disc">${!ok ? icon.lock : lv.game === 'boss' ? character('monster') : l + 1}</span><span class="tag">${lv.title}${n ? starsRow(n) : ''}</span></button>`; }).join('')}
      <div class="host">${character(world.host, { label: world.hostName })}<p class="bubble">${open ? world.hello : `כדי להגיע אליי צריך לנצח את המפלצת או לסיים ${NEED} שלבים. מקום: ${WORLDS[w - 1].name}.`}</p></div>
    </main>
    <nav class="worlds" aria-label="עולמות">${WORLDS.map((x, i) => `<button data-w="${i}" aria-current="${i === w}" class="${worldOpen(i) ? '' : 'locked'}">${character(x.host)}<span>${x.name}</span>${worldOpen(i) ? '' : `<em>${icon.lock}</em>`}</button>`).join('')}</nav>`, 'full home', world.id);
  $$('[data-w]').forEach(b => b.addEventListener('click', () => { sfx.tap(); map(+b.dataset.w); }));
  $$('.node').forEach(b => b.addEventListener('click', () => { if (b.classList.contains('locked')) { sfx.oops(); return; } sfx.tap(); play(w, +b.dataset.l); }));
  $('[data-shop]').addEventListener('click', shop); $('[data-parent]').addEventListener('click', gate);
}

function play(w, l) {
  const world = WORLDS[w], level = world.levels[l];
  screen(`<header class="gamebar"><button class="round" data-exit aria-label="חזרה למפה">${icon.close}</button><div class="bar" role="progressbar" aria-label="התקדמות בשלב" aria-valuemin="0" aria-valuemax="100"><i></i></div><b class="lvname">${level.title}</b></header>
    <main class="game" data-game="${level.game}"></main><aside class="buddy" aria-live="polite">${me()}<span class="say"></span></aside>`, 'full play', world.id);
  $('[data-exit]').addEventListener('click', () => map(w));
  const bar = $('.bar'), buddy = $('.buddy'); let t;
  const yes = ['יש!', 'מצוין!', 'איזה יופי!', 'בול!'], no = ['כמעט!', 'ננסה שוב', 'לא נורא!'];
  stop = runGame({ world, level, root: $('.game'),
    onProgress: p => { $('i', bar).style.width = `${p * 100}%`; bar.setAttribute('aria-valuenow', Math.round(p * 100)); },
    cheer: ok => { const a = ok ? yes : no; $('.say').textContent = a[Math.floor(Math.random() * a.length)]; buddy.className = `buddy talk ${ok ? 'jump' : ''}`; clearTimeout(t); t = setTimeout(() => { buddy.className = 'buddy'; }, 1100); },
    onDone: r => result(w, l, r) });
}

function result(w, l, { mistakes, passed }) {
  const world = WORLDS[w], key = `${world.id}-${l}`, before = state.stars[key] || 0;
  const n = !passed ? 0 : mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
  const won = passed ? 10 + n * 5 + (n > before ? 10 : 0) : 5;
  const wasOpen = !!WORLDS[w + 1] && worldOpen(w + 1);
  if (n > before) state.stars[key] = n;
  state.earned += won; playedToday(); save();
  const more = passed && l < world.levels.length - 1, opened = !!WORLDS[w + 1] && !wasOpen && worldOpen(w + 1);
  screen(`${SCENES[world.id]}<main class="panel result">${passed ? '<div class="confetti" aria-hidden="true">' + Array.from({ length: 26 }, (_, i) => `<i style="--x:${(i * 37) % 100};--d:${(i % 9) * .12}s;--c:${['#ff5d6c', '#ffc83d', '#25a878', '#2f8fe0'][i % 4]}"></i>`).join('') + '</div>' : ''}
    ${me(passed ? 'jumping' : '')}<h1>${passed ? `כל הכבוד, ${esc(state.name)}!` : world.levels[l].game === 'boss' ? 'המפלצת ניצחה הפעם' : 'הזמן נגמר!'}</h1>${passed ? starsRow(n) : `<p>${world.levels[l].game === 'boss' ? 'צריך 7 תשובות נכונות. היא כבר עייפה, עוד ניסיון?' : 'צריך לפחות 4 תשובות נכונות. ננסה שוב?'}</p>`}
    <p class="won">${icon.coin} עוד ${won} מטבעות</p>${opened ? `<p class="news">נפתח עולם חדש: ${WORLDS[w + 1].name}!</p>` : ''}
    <div class="actions">${more ? '<button class="btn huge" data-next>לשלב הבא</button>' : ''}<button class="btn ${more ? 'soft' : 'huge'}" data-again>${passed ? 'לשחק שוב' : 'ננסה שוב'}</button><button class="btn soft" data-map>למפה</button></div></main>`, 'full center', world.id);
  if (passed) { sfx.win(); setTimeout(() => { if ($('.result')) praise(); }, 900); }
  $('[data-next]')?.addEventListener('click', () => play(w, l + 1));
  $('[data-again]').addEventListener('click', () => play(w, l)); $('[data-map]').addEventListener('click', () => map(w));
}

function shop() {
  screen(`${SCENES.castle}<main class="panel shop"><button class="round exit" data-exit aria-label="חזרה למפה">${icon.close}</button><h1>הארון של ${esc(state.name)}</h1>
    <div class="shopgrid"><div class="mirror">${me()}<span class="chip">${icon.coin}<b>${coins()}</b></span></div>
    <div class="hats">${HATS.map(h => { const own = state.owned.includes(h.id), on = state.hat === h.id; return `<button class="hat ${on ? 'on' : ''}" data-h="${h.id}" ${!own && coins() < h.price ? 'aria-disabled="true"' : ''}>${character(state.avatar, { hat: h.id })}<b>${h.name}</b><span>${on ? 'עליי עכשיו' : own ? 'ללבוש' : `${icon.coin} ${h.price}`}</span></button>`; }).join('')}</div></div>
    <h2>להחליף דמות</h2><div class="avatars">${AVATARS.map(([id, n]) => `<button class="avatar" data-a="${id}" aria-pressed="${id === state.avatar}">${character(id)}<span>${n}</span></button>`).join('')}</div></main>`, 'full center');
  $('[data-exit]').addEventListener('click', () => map());
  $$('[data-a]').forEach(b => b.addEventListener('click', () => { state.avatar = b.dataset.a; save(); sfx.tap(); shop(); }));
  $$('[data-h]').forEach(b => b.addEventListener('click', () => {
    const h = HATS.find(x => x.id === b.dataset.h), own = state.owned.includes(h.id);
    if (!own && coins() < h.price) { sfx.oops(); $('span', b).textContent = `חסרים ${h.price - coins()}`; return; }
    if (!own) { state.owned.push(h.id); sfx.win(); } else sfx.tap();
    state.hat = own && state.hat === h.id ? '' : h.id; save(); shop();
  }));
}

function gate() {
  const a = 6 + Math.floor(Math.random() * 4), b = 12 + Math.floor(Math.random() * 7);
  screen(`${SCENES.castle}<main class="panel gate"><button class="round exit" data-exit aria-label="חזרה למפה">${icon.close}</button><h1>פינת ההורים</h1><p>כמה זה <span dir="ltr">${a} × ${b}</span>?</p><form><label class="sr" for="ans">תשובה</label><input id="ans" inputmode="numeric" autocomplete="off"><button class="btn">כניסה</button></form><p class="err" role="alert"></p></main>`, 'full center');
  $('[data-exit]').addEventListener('click', () => map()); $('#ans').focus();
  $('form').addEventListener('submit', e => { e.preventDefault(); if (+$('#ans').value === a * b) parents(); else { $('.err').textContent = 'לא מדויק, נסו שוב.'; $('#ans').select(); } });
}

function parents(note = '') {
  const all = [...new Map(WORLDS.flatMap(w => w.items).map(i => [i.id, i])).values()];
  const seen = all.filter(i => state.words[i.id]), hard = seen.filter(i => state.words[i.id].w).sort((x, y) => state.words[y.id].w / (state.words[y.id].r + 1) - state.words[x.id].w / (state.words[x.id].r + 1)).slice(0, 8);
  const known = seen.filter(i => state.words[i.id].r >= 2 && state.words[i.id].r > state.words[i.id].w * 2).length, s = state.settings;
  const toggle = (k, t, d) => `<label class="set"><span><b>${t}</b><small>${d}</small></span><input type="checkbox" role="switch" data-set="${k}" ${s[k] ? 'checked' : ''}></label>`;
  screen(`<main class="parents"><header><button class="round" data-exit aria-label="חזרה למפה">${icon.close}</button><h1>איך ${esc(state.name)} מתקדם</h1></header>
    <section class="facts"><p><b>${known}</b> מילים ואותיות שהוא כבר יודע, מתוך ${all.length}</p><p><b>${Object.keys(state.stars).length}</b> שלבים שסיים, מתוך ${WORLDS.reduce((s, x) => s + x.levels.length, 0)}</p><p><b>${state.days.length}</b> ימים שבהם תרגל</p></section>
    <section><h2>כדאי לחזור עליהן</h2>${hard.length ? `<ul class="hard">${hard.map(i => `<li><span>${i.pic}</span><b dir="ltr">${i.letter || i.en}</b><small>${state.words[i.id].w} טעויות</small></li>`).join('')}</ul>` : '<p>עוד אין טעויות להציג. המילים הקשות יופיעו כאן אחרי כמה משחקים.</p>'}</section>
    <section><h2>הגדרות</h2>${toggle('timer', 'שעון במבחנים', '14 שניות לכל שאלה')}${toggle('sfx', 'צלילים', 'צלילי הצלחה ולחיצה')}${toggle('openAll', 'לפתוח את כל השלבים', 'אם החומר קל לו מדי')}
      <label class="set"><span><b>מהירות הדיבור</b><small>${hasEnglishVoice() ? 'באנגלית אמריקאית' : 'לא נמצא קול באנגלית במכשיר הזה'}</small></span><select data-rate><option value="0.6">איטית</option><option value="0.8">רגילה</option><option value="1">מהירה</option></select></label>
      ${voices().length > 1 ? `<label class="set"><span><b>הקול</b><small>בוחרים, ושומעים דוגמה מיד</small></span><select data-voice>${voices().map(v => `<option value="${esc(v.name)}" ${v.name === currentVoice().name ? 'selected' : ''}>${esc(voiceLabel(v))}</option>`).join('')}</select></label>` : ''}</section>
    <section><h2>גיבוי</h2><p>${esc(cloud.status.text)}</p>
      ${cloud.enabled ? `<p>קוד השחזור הסודי. שמרו אותו בצד, מי שמחזיק בו יכול לראות את ההתקדמות:</p><p class="code" dir="ltr">${cloud.pretty(state.code)}</p><form><label for="code">שחזור מקוד קיים</label><input id="code" dir="ltr" autocomplete="off"><button class="btn soft">שחזור</button></form>` : ''}
      <div class="actions"><button class="btn soft" data-export>שמירת גיבוי לקובץ</button><label class="btn soft">טעינה מקובץ<input class="sr" type="file" accept="application/json,.json" data-import></label></div><p class="err" role="alert">${esc(note)}</p></section></main>`, 'plain');
  $('[data-exit]').addEventListener('click', () => map());
  $$('[data-set]').forEach(i => i.addEventListener('change', () => { s[i.dataset.set] = i.checked; save(); }));
  const rate = $('[data-rate]'); rate.value = String(s.rate); rate.addEventListener('change', () => { s.rate = +rate.value; save(); say('Hello, how are you?'); });
  $('[data-voice]')?.addEventListener('change', e => { s.voice = e.target.value; save(); say('Hello! Let\'s learn English together!'); });
  $('form')?.addEventListener('submit', async e => { e.preventDefault(); const err = await cloud.restore($('#code').value); parents(err || 'ההתקדמות שוחזרה.'); });
  $('[data-export]').addEventListener('click', () => { const { code: _secret, ...data } = state; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' })); a.download = 'english-backup.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); });
  $('[data-import]').addEventListener('change', async e => { const f = e.target.files[0]; if (!f) return; try { if (f.size > 1e6) throw 0; const d = JSON.parse(await f.text()); if (!d || d.v !== 1) throw 0; replace({ ...merge(state, clean(d)), code: state.code }); save(); parents('הגיבוי נטען.'); } catch { parents('הקובץ הזה הוא לא גיבוי של המשחק.'); } });
}

state.name ? map(Math.max(0, WORLDS.findLastIndex((_, i) => worldOpen(i) && !state.settings.openAll))) : welcome();
cloud.sync();
if ('serviceWorker' in navigator && (location.protocol === 'https:')) navigator.serviceWorker.register('./sw.js');
