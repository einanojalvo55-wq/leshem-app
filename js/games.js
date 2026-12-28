import { character, icon } from './art.js';
import { say, sayItem, sfx } from './audio.js';
import { state, mark, need } from './store.js';

const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pickWeak = (items, n) => [...items].sort((a, b) => need(b) + Math.random() * .7 - need(a) - Math.random() * .7).slice(0, n);
const others = (it, pool, n) => shuffle(pool.filter(x => x.id !== it.id && x.pic !== it.pic)).slice(0, n);
const listenBtn = big => `<button class="listen ${big ? 'big' : ''}" data-say aria-label="לשמוע שוב">${icon.sound}</button><button class="slow" data-slow>לאט</button>`;

export function runGame({ level, world, root, onProgress, onDone, cheer }) {
  const items = world.items.slice(level.from, level.to);
  const timers = new Set();
  let dead = false, mistakes = 0, shadow = false;
  const face = x => x.letter || x.pic;
  const later = (f, ms) => { const t = setTimeout(() => { timers.delete(t); if (!dead) f(); }, ms); timers.add(t); };
  const show = html => { root.innerHTML = html; };
  const finish = (passed = true) => { if (!dead) later(() => onDone({ mistakes, passed }), 500); };
  const wireSound = it => {
    root.querySelector('[data-say]')?.addEventListener('click', () => sayItem(it));
    root.querySelector('[data-slow]')?.addEventListener('click', () => sayItem(it, true));
  };
  const right = it => { mark(it, true); sfx.good(); cheer(true); };
  const wrong = it => { mistakes++; mark(it, false); sfx.oops(); cheer(false); };

  // סדרת שאלות אחת אחרי השנייה
  const rounds = (list, ask) => {
    let i = 0;
    const next = () => { onProgress(i / list.length); if (i >= list.length) return finish(); ask(list[i++], () => later(next, 750)); };
    next();
  };
  const choices = (sel, isRight, it, next) => {
    let locked = false, missed = false;
    root.querySelectorAll(sel).forEach(b => b.addEventListener('click', () => {
      if (locked || b.disabled) return;
      if (isRight(b)) { locked = true; b.classList.add('ok'); if (!missed) right(it); else { sfx.good(); cheer(true); } next(true, !missed); }
      else { b.disabled = true; b.classList.add('no'); if (!missed) wrong(it); else sfx.oops(); missed = true; sayItem(it); }
    }));
  };

  const games = {
    listen() {
      const n = level.n || 4;
      rounds(shuffle([...items, ...pickWeak(items, 2)]), (it, next) => {
        show(`<p class="ask">${shadow ? 'מי מסתתר בצל?' : 'על מה ללחוץ?'}</p><div class="soundrow">${listenBtn(true)}</div>
          <div class="cards c${n} ${shadow ? 'dark' : ''}">${shuffle([it, ...others(it, items, n - 1)]).map(x => `<button class="card pic" data-id="${x.id}" aria-label="${shadow ? 'צללית' : x.he}"><span>${x.pic}</span></button>`).join('')}</div>`);
        wireSound(it); later(() => sayItem(it), 250);
        choices('.card', b => b.dataset.id === it.id, it, () => { root.querySelector('.ok').insertAdjacentHTML('beforeend', `<b dir="ltr">${it.en}</b>`); sayItem(it); later(next, 500); });
      });
    },
    shadow() { shadow = true; games.listen(); },
    truth() {
      rounds(shuffle([...items, ...pickWeak(items, 2)]), (it, next) => {
        const yes = Math.random() < .5, shown = yes ? it : others(it, items, 1)[0];
        show(`<p class="ask">זה מה ששמעת?</p><div class="soundrow">${listenBtn()}</div><div class="bigpic" dir="ltr">${face(shown)}</div><p class="reveal" dir="ltr" aria-live="polite"></p>
          <div class="actions"><button class="btn huge" data-v="1">נכון</button><button class="btn huge nope" data-v="0">לא נכון</button></div>`);
        wireSound(it); later(() => sayItem(it), 250);
        let over = false;
        root.querySelectorAll('[data-v]').forEach(b => b.addEventListener('click', () => {
          if (over) return; over = true;
          const ok = (b.dataset.v === '1') === yes;
          if (ok) right(it); else wrong(it);
          root.querySelector('.bigpic').innerHTML = face(it); root.querySelector('.reveal').textContent = it.en || it.word; sayItem(it);
          later(next, ok ? 500 : 1300);
        }));
      });
    },
    catch() {
      rounds(shuffle(items).slice(0, 8), (it, next) => {
        const n = level.n || 4;
        show(`<p class="ask">תפוס את מה ששמעת!</p><div class="soundrow">${listenBtn()}</div>
          <div class="field">${shuffle([it, ...others(it, items, n - 1)]).map((x, i) => `<button class="runner" data-id="${x.id}" aria-label="${x.he || x.letter}" style="top:${i * 100 / n}%;left:${i * 22}%;animation-duration:${5 + Math.random() * 3.5}s;animation-delay:${-Math.random() * 6}s" dir="ltr">${face(x)}</button>`).join('')}</div>`);
        wireSound(it); later(() => sayItem(it), 250);
        choices('.runner', b => b.dataset.id === it.id, it, () => next());
      });
    },
    peek() {
      const n = level.n || 4;
      rounds(pickWeak(items, 7), (it, next) => {
        show(`<p class="ask">תזכור איפה כל אחד...</p><div class="soundrow hide">${listenBtn()}</div>
          <div class="cards c${n} peek">${shuffle([it, ...others(it, items, n - 1)]).map((x, i) => `<button class="card pic" data-id="${x.id}" aria-label="קלף ${i + 1}" dir="ltr"><span>${face(x)}</span><i>?</i></button>`).join('')}</div>`);
        wireSound(it);
        const box = root.querySelector('.peek'); box.inert = true;
        later(() => {
          box.classList.add('down'); box.inert = false; root.querySelector('.soundrow').classList.remove('hide');
          root.querySelector('.ask').textContent = 'איפה הוא מתחבא?'; sayItem(it);
          choices('.card', b => b.dataset.id === it.id, it, () => next());
        }, 1400 + n * 500);
      });
    },
    sequence() {
      let turn = 0;
      rounds(pickWeak(items, 6), (it, next) => {
        const len = turn++ < 3 ? 2 : 3, rest = others(it, items, 5), list = shuffle([it, ...rest.slice(0, len - 1)]);
        const play = slow => say(list.map(x => x.en).join('. '), slow);
        show(`<p class="ask">לחץ על ${len === 2 ? 'שניהם' : 'שלושתם'} לפי הסדר ששמעת</p><div class="soundrow">${listenBtn(true)}</div>
          <div class="cards c6">${shuffle([it, ...rest]).map(x => `<button class="card pic" data-id="${x.id}" aria-label="${x.he}"><span>${x.pic}</span></button>`).join('')}</div>`);
        root.querySelector('[data-say]').addEventListener('click', () => play()); root.querySelector('[data-slow]').addEventListener('click', () => play(true));
        later(() => play(), 250);
        let pos = 0, missed = false;
        root.querySelectorAll('.card').forEach(b => b.addEventListener('click', () => {
          if (pos >= len || b.classList.contains('ok')) return;
          if (b.dataset.id === list[pos].id) {
            b.classList.add('ok'); b.insertAdjacentHTML('beforeend', `<b>${++pos}</b>`); sfx.tap();
            if (pos === len) { if (!missed) right(it); else { sfx.good(); cheer(true); } next(); }
          } else {
            if (!missed) wrong(it); else sfx.oops(); missed = true; pos = 0;
            root.querySelectorAll('.card.ok').forEach(c => { c.classList.remove('ok'); c.querySelector('b').remove(); });
            b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); later(() => play(true), 500);
          }
        }));
      });
    },
    rush() {
      const SEC = 40, timed = state.settings.timer; let hits = 0, asked = 0, last = null, over = false;
      const end = () => { if (over) return; over = true; mistakes = hits >= 10 ? 0 : hits >= 7 ? 2 : 4; finish(hits >= 4); };
      show(`<p class="ask">כמה תספיק ב־${SEC} שניות?</p>${timed ? `<div class="clock"><i style="animation-duration:${SEC}s"></i></div>` : ''}<p class="score" aria-live="polite">0</p><div class="stage"></div>`);
      if (!timed) root.querySelector('.ask').textContent = '12 שאלות ברצף';
      const stage = root.querySelector('.stage');
      const ask = () => {
        if (over) return;
        if (!timed) { onProgress(asked / 12); if (asked >= 12) return end(); }
        asked++;
        const it = pickWeak(items.filter(x => x !== last), 1)[0]; last = it;
        stage.innerHTML = `<div class="soundrow">${listenBtn()}</div><div class="cards c4">${shuffle([it, ...others(it, items, 3)]).map(x => `<button class="card pic" data-id="${x.id}" aria-label="${x.he || x.letter}" dir="ltr"><span>${face(x)}</span></button>`).join('')}</div>`;
        wireSound(it); sayItem(it);
        let done = false;
        stage.querySelectorAll('.card').forEach(b => b.addEventListener('click', () => {
          if (done || over) return; done = true;
          const ok = b.dataset.id === it.id; mark(it, ok);
          stage.querySelector(`.card[data-id="${CSS.escape(it.id)}"]`).classList.add('ok');
          if (ok) { hits++; sfx.good(); root.querySelector('.score').textContent = hits; } else { b.classList.add('no'); sfx.oops(); }
          later(ask, ok ? 350 : 900);
        }));
      };
      if (timed) later(end, SEC * 1000);
      ask();
    },
    pop() {
      rounds(shuffle(items), (it, next) => {
        const low = Math.random() < .5, f = l => (low ? l.toLowerCase() : l);
        const colors = ['#ff5d6c', '#2f8fe0', '#ffb01f', '#25a878', '#8d5bd1', '#ff7ab0'];
        show(`<p class="ask">פוצץ את הבלון של האות ששמעת</p><div class="soundrow">${listenBtn()}</div>
          <div class="sky">${shuffle([it, ...others(it, items, (level.n || 6) - 1)]).map((x, i) => `<button class="balloon" data-id="${x.id}" style="--c:${colors[i]};--x:${i};--d:${-Math.random() * 3}s" dir="ltr"><span>${f(x.letter)}</span></button>`).join('')}</div>`);
        wireSound(it); later(() => sayItem(it), 250);
        choices('.balloon', b => b.dataset.id === it.id, it, () => next());
      });
    },
    memory() {
      const six = pickWeak(items, 6), isL = world.kind === 'letters';
      const deck = shuffle(six.flatMap(it => (isL ? [[it, it.letter, 1], [it, it.letter.toLowerCase(), 1]] : [[it, it.pic, 0], [it, it.en, 1]])));
      show(`<p class="ask">${isL ? 'מצא לכל אות גדולה את האות הקטנה שלה' : 'מצא לכל תמונה את המילה שלה'}</p>
        <div class="memory">${deck.map(([it, face, text], i) => `<button class="flip" data-i="${i}" aria-label="קלף ${i + 1}"><i>?</i><b class="${text ? 'txt' : 'emo'}" dir="ltr">${face}</b></button>`).join('')}</div>`);
      let open = [], found = 0, turns = 0;
      root.querySelectorAll('.flip').forEach(b => b.addEventListener('click', () => {
        if (open.length === 2 || b.classList.contains('up')) return;
        const it = deck[b.dataset.i][0];
        b.classList.add('up'); sfx.tap(); sayItem(it); open.push([b, it]);
        if (open.length < 2) return;
        turns++;
        const [[b1, i1], [b2, i2]] = open;
        if (i1 === i2) { mark(it, true); later(() => { b1.classList.add('ok'); b2.classList.add('ok'); sfx.good(); cheer(true); open = []; onProgress(++found / 6); if (found === 6) { mistakes = Math.max(0, Math.floor((turns - 9) / 3)); finish(); } }, 350); }
        else later(() => { b1.classList.remove('up'); b2.classList.remove('up'); open = []; }, 1000);
      }));
      onProgress(0);
    },
    build() {
      rounds(shuffle(items), (it, next) => {
        const letters = [...it.en], extra = shuffle([...'abdegimnoprstu'].filter(c => !letters.includes(c))).slice(0, 2);
        show(`<p class="ask">סדר את האותיות למילה</p><div class="bigpic">${it.pic}</div><div class="soundrow">${listenBtn()}</div>
          <div class="slots" dir="ltr">${letters.map(() => '<span class="slot"></span>').join('')}</div>
          <div class="tiles" dir="ltr">${shuffle([...letters, ...extra]).map(c => `<button class="tile">${c}</button>`).join('')}</div>`);
        wireSound(it); later(() => sayItem(it), 250);
        let pos = 0, missed = false;
        root.querySelectorAll('.tile').forEach(b => b.addEventListener('click', () => {
          if (pos >= letters.length) return;
          if (b.textContent === letters[pos]) {
            const s = root.querySelectorAll('.slot')[pos++]; s.textContent = b.textContent; s.classList.add('full'); b.disabled = true; sfx.tap();
            if (pos === letters.length) { sayItem(it); if (!missed) right(it); else { sfx.good(); cheer(true); } later(next, 500); }
          } else { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); if (!missed) wrong(it); else sfx.oops(); missed = true; }
        }));
      });
    },
    order() {
      rounds(pickWeak(items, 6), (it, next) => {
        const parts = it.en.split(' ');
        let mixed; do mixed = shuffle(parts); while (mixed.join(' ') === it.en);
        show(`<p class="ask">סדר את המילים למשפט</p><div class="bigpic">${it.pic}</div><div class="soundrow">${listenBtn()}</div>
          <div class="line" dir="ltr" aria-live="polite"></div><div class="tiles" dir="ltr">${mixed.map(c => `<button class="tile wide">${c}</button>`).join('')}</div>`);
        wireSound(it); later(() => sayItem(it), 250);
        let pos = 0, missed = false;
        root.querySelectorAll('.tile').forEach(b => b.addEventListener('click', () => {
          if (b.textContent === parts[pos]) {
            pos++; b.disabled = true; sfx.tap(); root.querySelector('.line').textContent = parts.slice(0, pos).join(' ') + (pos === parts.length ? '.' : '');
            if (pos === parts.length) { sayItem(it); if (!missed) right(it); else { sfx.good(); cheer(true); } later(next, 1500); }
          } else { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); if (!missed) wrong(it); else sfx.oops(); missed = true; }
        }));
      });
    },
    gap() {
      const last = x => x.en.split(' ').pop();
      rounds(shuffle(items), (it, next) => {
        const start = it.en.slice(0, it.en.lastIndexOf(' '));
        show(`<p class="ask">איזו מילה ברחה מהמשפט?</p><div class="bigpic">${it.pic}</div><div class="line" dir="ltr">${start} <u>?</u></div>
          <div class="tiles" dir="ltr">${shuffle([it, ...others(it, items, 3)]).map(x => `<button class="tile wide">${last(x)}</button>`).join('')}</div>`);
        later(() => say(start), 250);
        choices('.tile', b => b.textContent === last(it), it, () => { root.querySelector('.line u').textContent = last(it); sayItem(it); later(next, 1000); });
      });
    },
    missing() {
      rounds(shuffle(items), (it, next) => {
        const at = Math.floor(Math.random() * it.en.length), good = it.en[at];
        const opts = shuffle([good, ...shuffle([...'abcdefghiklmnoprstuw'].filter(c => c !== good)).slice(0, 3)]);
        show(`<p class="ask">איזו אות ברחה מהמילה?</p><div class="bigpic">${it.pic}</div><div class="soundrow">${listenBtn()}</div>
          <div class="slots" dir="ltr">${[...it.en].map((c, i) => `<span class="slot ${i === at ? 'gap' : 'full'}">${i === at ? '' : c}</span>`).join('')}</div>
          <div class="tiles" dir="ltr">${opts.map(c => `<button class="tile">${c}</button>`).join('')}</div>`);
        wireSound(it); later(() => sayItem(it), 250);
        choices('.tile', b => b.textContent === good, it, () => { const g = root.querySelector('.gap'); g.textContent = good; g.classList.add('full'); next(); });
      });
    },
    dictation() {
      rounds(pickWeak(items, 7), (it, next) => {
        const n = it.en.length; let typed = '', tries = 0, hinted = false, done = false;
        show(`<p class="ask">תקשיב ותכתוב את המילה</p><div class="soundrow">${listenBtn(true)}</div><div class="hintpic" aria-live="polite"></div>
          <div class="slots" dir="ltr">${'<span class="slot"></span>'.repeat(n)}</div>
          <div class="keys" dir="ltr">${['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].map(r => `<div>${[...r].map(c => `<button data-k="${c}">${c}</button>`).join('')}</div>`).join('')}</div>
          <div class="actions"><button class="btn soft" data-hint>${icon.hint} רמז</button><button class="btn soft" data-del>${icon.back} מחיקה</button><button class="btn" data-check disabled>בדיקה</button></div>`);
        wireSound(it); later(() => sayItem(it), 250);
        const slots = [...root.querySelectorAll('.slot')], check = root.querySelector('[data-check]');
        const draw = () => { slots.forEach((s, i) => { s.textContent = typed[i] || ''; s.className = `slot ${typed[i] ? 'full' : ''} ${i === typed.length ? 'cur' : ''}`; }); check.disabled = typed.length < n; };
        const key = c => { if (done || typed.length >= n) return; typed += c; sfx.tap(); draw(); };
        root.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => key(b.dataset.k)));
        root.querySelector('[data-del]').addEventListener('click', () => { if (!done) { typed = typed.slice(0, -1); draw(); } });
        root.querySelector('[data-hint]').addEventListener('click', () => { root.querySelector('.hintpic').innerHTML = hinted ? `<span>${it.pic}</span> ${it.he}` : `<span>${it.pic}</span>`; hinted = true; });
        check.addEventListener('click', () => {
          if (done || typed.length < n) return;
          if (typed === it.en) { done = true; slots.forEach(s => s.classList.add('good')); if (!tries) right(it); else { sfx.good(); cheer(true); } root.querySelector('.hintpic').innerHTML = `<span>${it.pic}</span> ${it.he}`; later(next, 700); return; }
          if (!tries++) wrong(it); else sfx.oops();
          slots.forEach((s, i) => s.classList.add(typed[i] === it.en[i] ? 'good' : 'bad'));
          let keep = 0; while (typed[keep] === it.en[keep]) keep++;
          done = true;
          later(() => { done = false; typed = typed.slice(0, keep); draw(); if (tries >= 2) root.querySelector('.hintpic').innerHTML = `<span>${it.pic}</span> <b dir="ltr">${it.en}</b> עכשיו תעתיק`; sayItem(it, true); }, 1100);
        });
        draw();
      });
    },
    trace() {
      rounds(pickWeak(items, 6), (it, next) => {
        const S = 360, R = 26, ch = Math.random() < .5 ? it.letter : it.letter.toLowerCase();
        show(`<p class="ask">עבור עם האצבע על האות</p><div class="soundrow">${listenBtn()}<span class="tinypic">${it.pic}</span></div>
          <canvas class="trace" width="${S * 2}" height="${S * 2}" aria-label="לוח כתיבה לאות ${ch}"></canvas><div class="actions"><button class="btn soft" data-clear>להתחיל מחדש</button></div>`);
        wireSound(it); later(() => sayItem(it), 250);
        const cv = root.querySelector('canvas'), g = cv.getContext('2d', { willReadFrequently: true });
        g.scale(2, 2);
        let pts, bad = 0, total = 0, last = null, done = false, missed = false;
        const paintGuide = () => { g.clearRect(0, 0, S, S); g.fillStyle = '#d5deee'; g.font = `600 ${/[gjpqy]/.test(ch) ? 270 : 300}px Fredoka, "Arial Rounded MT Bold", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(ch, S / 2, /[gjpqy]/.test(ch) ? 235 : 285); };
        const reset = () => { paintGuide(); const d = g.getImageData(0, 0, S * 2, S * 2).data; pts = []; for (let y = 4; y < S; y += 8) for (let x = 4; x < S; x += 8) if (d[(y * 2 * S * 2 + x * 2) * 4 + 3] > 120) pts.push({ x, y, hit: false }); bad = total = 0; last = null; };
        const at = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * S / r.width, y: (e.clientY - r.top) * S / r.height }; };
        const dot = p => { let near = false; for (const q of pts) if (Math.hypot(q.x - p.x, q.y - p.y) < R) { q.hit = true; near = true; } total++; if (!near) bad++; };
        const move = e => {
          if (!last || done) return; e.preventDefault(); const p = at(e), len = Math.hypot(p.x - last.x, p.y - last.y);
          g.strokeStyle = '#ff5d6c'; g.lineWidth = 30; g.lineCap = 'round'; g.beginPath(); g.moveTo(last.x, last.y); g.lineTo(p.x, p.y); g.stroke();
          for (let d = 0; d <= len; d += 8) dot({ x: last.x + (p.x - last.x) * (len ? d / len : 0), y: last.y + (p.y - last.y) * (len ? d / len : 0) });
          last = p;
        };
        cv.addEventListener('pointerdown', e => { if (done) return; try { cv.setPointerCapture(e.pointerId); } catch { /* */ } last = at(e); move(e); });
        cv.addEventListener('pointermove', move);
        const up = () => {
          if (!last || done) return; last = null;
          if (total > 25 && bad / total > .4) { if (!missed) wrong(it); else sfx.oops(); missed = true; later(reset, 300); return; }
          if (pts.filter(p => p.hit).length / pts.length > .86) { done = true; cv.classList.add('ok'); if (!missed) right(it); else { sfx.good(); cheer(true); } sayItem(it); later(next, 700); }
        };
        cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
        root.querySelector('[data-clear]').addEventListener('click', () => { if (!done) reset(); });
        document.fonts.load('600 300px Fredoka', ch).catch(() => {}).then(() => { if (!dead && cv.isConnected) reset(); });
        reset();
      });
    },
    boss() {
      const N = 10, SEC = 14, isL = world.kind === 'letters';
      const list = shuffle([...pickWeak(items, N), ...shuffle(items)].slice(0, N));
      let i = 0, hits = 0;
      const ask = () => {
        onProgress(i / N);
        if (i >= N) return finish(hits >= 7);
        const it = list[i++], kind = i % 2, opts = shuffle([it, ...others(it, items, 3)]);
        const prompt = isL ? (kind ? `<div class="soundrow">${listenBtn(true)}</div>` : `<div class="bigpic">${it.pic}</div>`) : (kind ? `<div class="soundrow">${listenBtn(true)}</div>` : `<div class="bigpic">${it.pic}</div>`);
        const q = isL ? (kind ? 'איזו אות שמעת?' : it.letter === 'X' ? 'איזו אות נמצאת בסוף המילה?' : 'באיזו אות המילה מתחילה?') : (kind ? 'איזו תמונה שמעת?' : 'איך כותבים את זה?');
        const face = x => (isL ? (kind ? x.letter.toLowerCase() : x.letter) : (kind ? `<span>${x.pic}</span>` : x.en));
        show(`<div class="arena"><div class="foe">${character('monster')}<div class="hp" role="img" aria-label="נשארו למפלצת ${Math.max(0, 7 - hits)} לבבות"><i style="width:${Math.max(0, 7 - hits) / 7 * 100}%"></i></div></div>
          <div class="quiz"><p class="ask">${q}</p>${prompt}<div class="cards four ${!isL && kind ? '' : 'text'}">${opts.map(x => `<button class="card ${!isL && kind ? 'pic' : world.kind === 'sentences' ? 'long' : 'word'}" data-id="${x.id}" dir="ltr">${face(x)}</button>`).join('')}</div>
          ${state.settings.timer ? `<div class="clock"><i style="animation-duration:${SEC}s"></i></div>` : ''}</div></div>`);
        wireSound(it); if (kind) later(() => sayItem(it), 250); else if (isL) later(() => say(it.word), 250);
        let over = false;
        const end = (ok, b) => {
          if (over) return; over = true; clearTimeout(clock); timers.delete(clock);
          root.querySelector('.clock i')?.style.setProperty('animation-play-state', 'paused');
          const good = root.querySelector(`.card[data-id="${CSS.escape(it.id)}"]`); good.classList.add('ok');
          if (ok) { hits++; right(it); root.querySelector('.foe').classList.add('hit'); root.querySelector('.hp i').style.width = `${Math.max(0, 7 - hits) / 7 * 100}%`; }
          else { b?.classList.add('no'); wrong(it); sayItem(it); }
          later(ask, ok ? 900 : 1700);
        };
        const clock = state.settings.timer ? setTimeout(() => { if (!dead) end(false); }, SEC * 1000) : 0; timers.add(clock);
        root.querySelectorAll('.card').forEach(b => b.addEventListener('click', () => end(b.dataset.id === it.id, b)));
      };
      ask();
    },
  };
  games[level.game]();
  return () => { dead = true; timers.forEach(clearTimeout); };
}
