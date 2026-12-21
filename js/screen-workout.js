/* Live workout, rest timer, plates, warm-up, summary of a finished session */
(function () {
  const GT = window.GT, { h, D, S, fmt, icon, mat, btn, field, row } = GT;
  const SET = { N: 'Normal set', W: 'Warm-up', D: 'Drop set', F: 'To failure' };

  /* ---------- Start ---------- */
  const blankSets = function (it, tpl) { // fills weights from the template, or from the next target
    const pk = tpl ? GT.planKg(tpl) : null; let tg = GT.nextTarget(it.ex, it.lo, it.hi, it.plan), n = it.plan;
    if (pk && pk.mine && !(tg && tg.kg === pk.kg)) { const light = GT.deloadOn(), kg = light ? GT.round(pk.kg * 0.9, GT.step(GT.ex(it.ex))) : pk.kg; tg = { kg, reps: it.lo, why: light ? `Your template says ${GT.kg(pk.kg)} kg. About 10% lighter in a deload week.` : '', down: light }; }
    if (GT.deloadOn()) n = Math.max(1, Math.ceil(n / 2));
    it.tg = tg ? { kg: tg.kg, reps: tg.reps, why: tg.why, dir: tg.up ? 1 : tg.down ? -1 : 0 } : null; it.sets = [...Array(n)].map(() => ({ t: 'N', kg: tg ? tg.kg : null, reps: null, rir: null, done: false }));
  };
  const mkItem = (ex, sets = 3, lo, hi, g, tpl) => { const e = GT.ex(ex), it = { ex, plan: sets, lo: lo || (e.t === 'time' ? 30 : e.t === 'dist' ? 20 : e.m === 'c' ? 8 : 10), hi: hi || (e.t === 'time' ? 60 : e.t === 'dist' ? 40 : e.m === 'c' ? 12 : 15), g: g || null, sets: [] }; blankSets(it, tpl); return it; };
  GT.startWorkout = async function (tpl) {
    if (S.active) { if (!(await GT.ask('A workout is already running', `${S.active.n} is still open. Continue it, or finish it first.`, 'Continue'))) return; return GT.go('#/workout'); }
    const hr = new Date().getHours(); S.active = { id: GT.uid(), d: D.key(), start: Date.now(), n: tpl ? tpl.n : hr < 12 ? 'Morning workout' : hr < 18 ? 'Afternoon workout' : 'Evening workout', tpl: tpl ? tpl.id : null, items: tpl ? tpl.items.map((i) => mkItem(i.ex, i.sets, i.lo, i.hi, i.g, i)) : [] };
    GT.save('active'); GT.go('#/workout');
  };
  const sv = () => GT.save('active');

  /* ---------- Rest timer. Counts down and stops at 0:00. Three, two, one, go, then a timer beep and three flashes. ---------- */
  let ctx = null, restEl = null, tick = null, lock = null, cd = null, voice, primed = false;
  const talk = () => 'speechSynthesis' in window && S.settings.sound && S.settings.voice !== false;
  const NOVELTY = /Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Eddy|Flo|Fred|Good News|Grandma|Grandpa|Jester|Junior|Kathy|Organ|Ralph|Reed|Rocko|Sandy|Shelley|Superstar|Trinoids|Whisper|Wobble|Zarvox/;
  const pickVoice = () => { const vs = speechSynthesis.getVoices().filter((v) => /^en[-_]/i.test(v.lang) && !NOVELTY.test(v.name)); voice = ['Samantha', 'Daniel', 'Karen', 'Moira', 'Tessa', 'Serena', 'Arthur', 'Martha', 'Aaron', 'Nicky', 'Google US English', 'Google UK English Female'].map((n) => vs.find((v) => v.name.startsWith(n))).find(Boolean) || vs.find((v) => v.default) || vs.find((v) => /^en[-_]US/i.test(v.lang)) || vs[0] || null; };
  if ('speechSynthesis' in window) speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', pickVoice);
  const say = (t) => { if (!talk()) return false; try { if (!voice) pickVoice(); const u = new SpeechSynthesisUtterance(t); u.lang = voice ? voice.lang : 'en-US'; if (voice) u.voice = voice; u.rate = 1.05; speechSynthesis.speak(u); return true; } catch (e) { return false; } };
  const audio = () => { // called from a tap: iPhone only lets sound and speech start after one
    if (!S.settings.sound) return; try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch (e) {}
    if (talk() && !primed) { primed = true; try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) {} }
  };
  const tone = (at, f, dur, type, vol) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.008); g.gain.setValueAtTime(vol, at + dur - 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + dur); o.connect(g).connect(ctx.destination); o.start(at); o.stop(at + dur + 0.02); };
  const canBeep = () => ctx && S.settings.sound && ctx.state === 'running';
  const count = (n) => { if (!say(['One', 'Two', 'Three'][n - 1]) && canBeep()) tone(ctx.currentTime, 880, 0.09, 'sine', 0.4); };
  const ring = () => { // the rest is over
    const spoke = say('Go!'), lag = spoke ? 0.45 : 0;
    if (canBeep()) for (let i = 0; i < 3; i++) { const t = ctx.currentTime + lag + i * 0.5; tone(t, 2093, 0.075, 'square', 0.13); tone(t + 0.12, 2093, 0.075, 'square', 0.13); }
    if (S.settings.vibrate && navigator.vibrate) navigator.vibrate([200, 300, 200, 300, 200]);
    if (restEl) { restEl.style.setProperty('--lag', lag + 's'); restEl.classList.remove('rbell'); void restEl.offsetWidth; restEl.classList.add('rbell'); }
    const fl = h('div.rflash', { style: { 'animation-delay': lag + 's' } }); document.body.append(fl); setTimeout(() => fl.remove(), 1700 + lag * 1000);
  };
  GT.startRest = function (sec, name) { if (!S.settings.rest || !S.active) return; S.active.rest = { end: Date.now() + sec * 1000, total: sec, name }; sv(); drawRest(); };
  function drawRest() {
    const r = S.active && S.active.rest; if (!r || !location.hash.startsWith('#/workout')) { if (restEl) { restEl.remove(); restEl = null; } return; }
    const now = Date.now(), left = (r.end - now) / 1000; if (left < -120) { S.active.rest = null; sv(); return drawRest(); }
    if (!restEl) { const stop = () => { S.active.rest = null; sv(); drawRest(); }, mv = (n) => () => { audio(); const q = S.active.rest; q.end = n > 0 ? Math.max(Date.now(), q.end) + n * 1000 : Math.max(Date.now() + 600, q.end + n * 1000); q.total = Math.max(q.total, (q.end - Date.now()) / 1000); sv(); drawRest(); }; restEl = h('div.rest', { role: 'timer' }, h('div.prog'), h('b', h('small'), h('span')), h('button.rm', { onclick: mv(-15), 'aria-label': '15 seconds less' }, '\u221215'), h('button', { onclick: mv(15), 'aria-label': '15 seconds more' }, '+15'), h('button.rs', { onclick: stop }, 'Skip')); document.body.append(restEl); }
    const over = left <= 0, t = over ? '0:00' : GT.mmss(Math.ceil(left)), lab = over ? 'Rest over' : 'Rest';
    if (restEl.dataset.t !== t + lab) { restEl.dataset.t = t + lab; restEl.querySelector('small').textContent = lab; restEl.querySelector('span').textContent = t; restEl.classList.toggle('rdone', over); restEl.querySelector('.rm').hidden = over; restEl.querySelector('.rs').textContent = over ? 'Done' : 'Skip'; }
    restEl.querySelector('.prog').style.width = GT.clamp(left / r.total, 0, 1) * 100 + '%';
    if (!cd || cd.end !== r.end) cd = { end: r.end, next: over ? -1 : Math.min(3, Math.floor(left)) }; // a new or changed rest
    while (cd.next >= 0 && left <= cd.next + 0.12) { const n = cd.next--; if (now - (r.end - n * 1000) < 1500) n ? count(n) : ring(); } // nothing is played for a rest that ended while the app was closed
  }
  const wake = async () => { try { if (S.active && !lock && navigator.wakeLock && document.visibilityState === 'visible') { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } } catch (e) {} };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && location.hash.startsWith('#/workout')) { wake(); drawRest(); } });
  GT.drawActive = function (page) {
    clearInterval(tick); document.querySelectorAll('.resume').forEach((x) => x.remove());
    if (page === 'workout') { wake(); drawRest(); tick = setInterval(() => { drawRest(); const c = document.getElementById('clock'); if (c && S.active) { const t = clock(); if (c.textContent !== t) c.textContent = t; } }, 100); }
    else { drawRest(); if (lock) lock.release().catch(() => {}); if (S.active && !document.getElementById('nav').hidden) document.body.append(h('button.resume', { onclick: () => GT.go('#/workout') }, h('span', S.active.edit ? 'Editing ' + S.active.n : S.active.n + ' is running'), h('span', 'Open'))); }
  };
  const clock = () => S.active.edit ? 'Editing' : GT.mmss((Date.now() - S.active.start) / 1000);

  /* ---------- Workout page ---------- */
  GT.page('workout', { tab: 'train', bare: 1 }, function () {
    const w = S.active; if (!w) { setTimeout(() => GT.go('#/train'), 0); return h('div'); }
    const bw = w.bw || GT.bwAt(w.d), dialBox = h('div.wdial'), blocks = h('div.pager'), strip = h('div.wstrip'), foot = h('div.wfoot'); let pos = 0;
    const drawDial = () => { const d = GT.sessionDial(w); GT.put(dialBox, GT.gauge(d.any ? d.pos : null, { small: true, from: pos, label: d.any ? GT.ZONE[d.zone] : 'No', value: fmt(d.s.vol), unit: 'kg' }), h('div', h('strong', fmt(d.s.vol) + ' kg'), h('span.mutedt', d.any ? `${GT.pl(Math.round(d.s.hard * 2) / 2, 'hard set')}, ` : 'Tick a set to start'), d.any ? h('b', { style: { color: GT.ZONE_CSS[d.zone] } }, GT.ZONE[d.zone].toLowerCase() + ' volume') : null)); pos = d.any ? d.pos : 0; };

    /* One exercise per screen. Move with the buttons only, no swiping; the height follows the exercise you are on. */
    let cur = w.cur || 0; const openSets = (it) => it.sets.filter((q) => !q.done && q.t !== 'W').length, ro = window.ResizeObserver && new ResizeObserver(() => fit());
    const fit = () => { const el = blocks.children[cur]; if (el && el.offsetHeight) blocks.style.height = el.offsetHeight + 'px'; };
    const settle = () => {
      const n = w.items.length, it = w.items[cur], nx = w.items[cur + 1]; w.cur = cur; fit(); strip.hidden = !n; if (!n) return GT.put(foot, h('p.empty', 'Nothing here yet.'), btn('Add exercise', add, 'wide', 'plus'));
      GT.put(strip, h('div.wbars', w.items.map((x, i) => h('button' + (i === cur ? '.cur' : '') + (openSets(x) ? x.sets.some((q) => q.done) ? '.part' : '' : '.full'), { type: 'button', 'aria-label': `${GT.ex(x.ex).n}, ${i + 1} of ${n}`, 'aria-current': i === cur ? 'true' : null, onclick: () => moveTo(i) }, h('i')))), h('button.link', { type: 'button', onclick: listSheet }, `${cur + 1} of ${n}`));
      const ready = !openSets(it), go = nx ? btn(nx.g && nx.g === it.g ? 'Superset: ' : 'Next: ', () => moveTo(cur + 1), ready ? '' : 'ghost') : btn(w.edit ? 'Save changes' : 'Finish workout', finish, ready && !w.items.some(openSets) ? '' : 'ghost'); if (nx) go.append(h('span.cut', GT.ex(nx.ex).n), icon('next'));
      GT.put(foot, cur ? h('button.btn.ghost.sq', { type: 'button', 'aria-label': 'Previous exercise', onclick: () => show(cur - 1) }, icon('back')) : null, go, nx ? null : btn('Add exercise', add, 'ghost wide', 'plus'));
    };
    const show = (k, smooth = true) => { cur = GT.clamp(k, 0, Math.max(0, w.items.length - 1)); blocks.scrollTo({ left: cur * blocks.clientWidth, behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant' }); settle(); sv(); if (smooth && window.scrollY > 120) window.scrollTo({ top: 0, behavior: 'smooth' }); };
    const moveTo = async (k) => { // moving on with sets left asks first, unless the next one is in the same superset
      const it = w.items[cur], n = it ? openSets(it) : 0; if (k > cur && n && !w.edit && !(it.g && w.items.slice(cur + 1, k + 1).every((x) => x.g === it.g)) && !(await GT.ask(`Skip ${GT.pl(n, 'set')}?`, `You still have ${GT.pl(n, 'set')} of ${GT.ex(it.ex).n}. You can come back to ${n > 1 ? 'them' : 'it'} later.`, 'Skip', false, 'Stay'))) return; show(k);
    };
    const add = () => GT.pickExercise('Add exercise', (id) => { w.items.push(mkItem(id)); cur = w.items.length - 1; drawAll(); });
    const listSheet = () => { const sh = GT.sheet('Exercises', h('div.rows', w.items.map((x, i) => { const d = x.sets.filter((q) => q.done && q.t !== 'W').length, t = x.sets.filter((q) => q.t !== 'W').length; return row(GT.ex(x.ex).n, `${d} of ${GT.pl(t, 'set')}${x.g ? `, superset ${x.g}` : ''}`, d >= t ? icon('check', 'up') : i === cur ? h('span.tag.info', 'Here') : null, () => { sh.close(); moveTo(i); }, GT.exPic(GT.ex(x.ex))); })), { foot: () => [btn(w.edit ? 'Cancel editing' : 'Discard', () => { sh.close(); discard(); }, 'ghost'), btn('Add exercise', () => { sh.close(); add(); }, '', 'plus')] }); };
    const discard = async () => { if (await GT.ask(w.edit ? 'Cancel editing?' : 'Discard this workout?', w.edit ? 'Your changes are dropped. The saved workout stays.' : 'All sets from this session are lost.', w.edit ? 'Drop changes' : 'Discard', true)) { S.active = null; sv(); drawRest(); GT.go('#/train'); } };
    const warm = (it) => { const e = GT.ex(it.ex), top = Math.max(0, ...it.sets.map((q) => q.kg || 0)); if (e.bw || !top) it.sets.unshift({ t: 'W', kg: e.bw ? 0 : null, reps: null, pr: 8, done: false }); else it.sets.unshift(...GT.warmups(top, e).map((x) => ({ t: 'W', kg: x.kg, reps: null, pr: x.reps, rir: null, done: false }))); drawAll(); };

    const lastInGroup = (k) => !w.items[k].g || !w.items[k + 1] || w.items[k + 1].g !== w.items[k].g;
    const firstInGroup = (k) => !w.items[k].g || !w.items[k - 1] || w.items[k - 1].g !== w.items[k].g;

    function block(it, k) {
      const e = GT.ex(it.ex), hs = GT.hist(it.ex).filter((x) => x.w !== w.id), prev = hs.length ? hs[hs.length - 1] : null, pw = prev ? prev.sets.filter((s) => s.t !== 'W') : [], uR = e.t === 'time' ? 'sec' : e.t === 'dist' ? 'm' : e.u ? 'reps/side' : 'reps', rir = S.settings.rir && !e.t;
      const el = h('section.exb' + (it.g ? '.ss' : '') + (firstInGroup(k) ? '' : '.linked')), re = () => { const n = block(it, k); if (ro) { ro.unobserve(el); ro.observe(n); } el.replaceWith(n); drawDial(); settle(); sv(); };
      const body = h('tbody'); let wn = 0;
      it.sets.forEach((s, i) => {
        if (s.t !== 'W') wn++; const pv = s.t === 'W' ? null : pw[wn - 1], tr = h('tr' + (s.done ? '.done' : '')), tgR = it.tg ? it.tg.reps : it.lo;
        const kg = GT.numIn(s.kg, { ph: e.bw && !e.as ? '+0' : '0', label: `Set ${i + 1} weight`, on: (v) => { const old = s.kg; s.kg = v; it.sets.slice(i + 1).forEach((q, j) => { if (!q.done && q.t === s.t && (q.kg == null || q.kg === old || q.auto)) { q.kg = v; q.auto = 1; const inp = body.children[i + 1 + j] && body.querySelectorAll('tr.sr')[i + 1 + j]; if (inp) inp.querySelector('input').value = v == null ? '' : v; } }); if (s.done) { upd(); } sv(); } });
        const reps = GT.numIn(s.reps, { ph: String(s.t === 'W' ? s.pr || 8 : tgR), int: 1, label: `Set ${i + 1} ${uR}`, on: (v) => { s.reps = v == null ? null : Math.round(v); if (s.done) { if (!s.reps) { s.done = false; tr.classList.remove('done'); } upd(); } sv(); } });
        const rs = rir ? GT.select([['', '–'], ...[0, 1, 2, 3, 4].map((x) => [x, String(x)]), [5, '5+']], s.rir, (v) => { s.rir = v === '' ? null : +v; if (s.done) upd(); sv(); }) : null; if (rs) { rs.className = 'rirb'; rs.setAttribute('aria-label', 'Reps in reserve'); rs.style.cssText = 'background-image:none;padding:0;text-align-last:center;border-color:transparent;background-color:var(--sunk);min-height:56px;font-size:18px'; }
        const pr = h('td.prb', { colspan: 6 }), prTr = h('tr', { hidden: true }, pr);
        const prLine = (got) => 'PR: ' + got.map((x) => ({ weight: 'heaviest weight', '1RM': `1RM ${fmt(GT.e1rm(GT.liftLoad(e, s, bw), s.reps, s.rir), 1)} kg`, reps: 'most reps at this weight', longest: 'longest set' }[x])).join(', ');
        const upd = () => { const same = it.sets.slice(0, i).some((q) => q.done && q.t !== 'W' && (q.kg || 0) >= (s.kg || 0) && q.reps >= s.reps), got = s.done && !same ? GT.prFor(it.ex, s, bw, hs) : []; s.pr1 = got.length ? got : undefined; prTr.hidden = !got.length; if (got.length) pr.textContent = prLine(got); drawDial(); settle(); };
        const done = h('button.tickb', { type: 'button', 'aria-label': `Finish set ${i + 1}`, onclick: () => {
          audio(); if (s.done) { s.done = false; tr.classList.remove('done'); upd(); sv(); return; }
          if (!s.reps) { s.reps = +reps.placeholder || null; reps.value = s.reps || ''; } if (!s.reps) return GT.toast('Enter the reps first.', 'bad'); if (s.kg == null && !e.bw && !e.t) { kg.focus(); return GT.toast('Enter the weight first. Use 0 for none.', 'bad'); } if (s.kg == null) s.kg = 0;
          s.done = true; tr.classList.add('done', 'pop'); upd(); sv(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); if (s.pr1 && navigator.vibrate) navigator.vibrate(40);
          if (w.edit) return; const nxt = it.sets.findIndex((q, j) => j > i && !q.done), nextT = nxt >= 0 ? it.sets[nxt].t : null;
          if (!lastInGroup(k)) setTimeout(() => show(k + 1), 350); else if (nextT !== 'D') { GT.startRest(s.t === 'W' ? 45 : it.rest || (e.m === 'c' ? S.settings.restCompound : S.settings.restIso), e.n); if (it.g) { let a = k; while (a > 0 && w.items[a - 1].g === it.g) a--; if (w.items[a].sets.some((q) => !q.done)) setTimeout(() => show(a), 350); } }
        } }, icon('check'));
        tr.className += ' sr'; GT.add(tr, h('td', h('button.stype.' + s.t, { type: 'button', 'aria-label': SET[s.t] + ', change', onclick: () => GT.menu(`Set ${i + 1}`, [...Object.entries(SET).map(([t, n]) => ({ label: n, sub: { N: 'Counts as one hard set', W: 'Not counted in volume', D: 'Counts as half a hard set', F: 'No reps left, RIR 0' }[t], icon: s.t === t ? 'check' : 'next', f: () => { s.t = t; if (t === 'F') s.rir = 0; re(); } })), { label: 'Delete set', icon: 'trash', danger: 1, f: () => { it.sets.splice(i, 1); re(); } }]) }, s.t === 'N' ? wn : s.t)), h('td.mutedt', { style: { width: '62px' } }, pv ? `${pv.kg ? GT.kg(pv.kg) + '×' : ''}${pv.reps}` : '–'), h('td', kg), h('td', reps), rs ? h('td.rirc', rs) : null, h('td', done)); body.append(tr, prTr); if (s.done) { const got = s.pr1; if (got) { prTr.hidden = false; pr.textContent = prLine(got); } }
      });
      const t = it.tg;
      GT.add(el, h('div.exh', h('button', { type: 'button', onclick: () => GT.go('#/exercise/' + encodeURIComponent(it.ex)), 'aria-label': 'About ' + e.n }, GT.exPic(e)), h('button.nm', { type: 'button', onclick: () => GT.go('#/exercise/' + encodeURIComponent(it.ex)) }, h('b', e.n), h('small', `${it.lo}-${it.hi} ${uR}${it.g ? `, superset ${it.g}` : ''}${e.x2 ? ', per dumbbell' : ''}`)), h('button.iconbtn', { type: 'button', 'aria-label': 'Exercise options', onclick: () => exMenu(it, k) }, icon('more'))),
        w.edit ? null : e.t ? h('div.target-line', h('b', `Aim for at least ${Math.max(it.lo, ...hs.flatMap((x) => x.sets.filter((q) => q.t !== 'W').map((q) => q.reps || 0)))} ${e.t === 'time' ? 'seconds' : 'metres'}${t && t.kg ? ` with ${GT.kg(t.kg)} kg` : ''}`)) : t ? h('div.target-line', h('b', { class: t.dir > 0 ? 'up' : t.dir < 0 ? 'dn' : '' }, `Aim for ${t.kg ? GT.kg(t.kg) + ' kg × ' : ''}${t.reps}`), t.why && t.why !== 'The weight you set in the template.' ? h('span.mutedt', t.why) : null) : null, it.note ? h('div.note', it.note) : null,
        h('table.sets', h('thead', h('tr', h('th', 'Set'), h('th', 'Last'), h('th', e.as ? 'assist kg' : e.bw ? '+kg' : 'kg'), h('th', uR), rir ? h('th', h('button', { type: 'button', style: { 'text-decoration': 'underline dotted' }, onclick: () => GT.sheet('Reps in reserve (RIR)', [h('p.lead', 'How many more clean reps you could have done.'), h('p', '0 means failure. 1-3 is the sweet spot for growth on most sets. From 5 up, the set counts as half, because growth drops the further you stop from failure.'), GT.ref('robinson'), GT.ref('refalo')]) }, 'RIR')) : null, h('th', ''))), body),
        h('div.exf', btn('Set', () => { const l = it.sets[it.sets.length - 1]; it.sets.push({ t: l && l.t === 'D' ? 'D' : 'N', kg: l ? l.kg : null, reps: null, rir: null, done: false }); re(); }, 'small ghost', 'plus'), e.t === 'time' ? btn('Stopwatch', () => watch(it, re), 'small ghost', 'timer') : null));
      return el;
    }
    const swap = (it, id, re) => { const done = it.sets.filter((s) => s.done); if (done.length) { const n = mkItem(id, Math.max(1, it.sets.length - done.length), it.lo, it.hi, it.g); it.sets = done; w.items.splice(w.items.indexOf(it) + 1, 0, n); sv(); drawAll(); GT.toast('Finished sets stay with the old exercise.'); } else { const o = GT.ex(it.ex), e = GT.ex(id); it.ex = id; it.rest = undefined; if (o.t !== e.t) { it.lo = e.t === 'time' ? 30 : e.t === 'dist' ? 20 : 8; it.hi = e.t === 'time' ? 60 : e.t === 'dist' ? 40 : 12; } blankSets(it); re(); } };
    const watch = (it, re) => { let t0 = null, iv; const b = h('b', { style: { 'font-size': '54px', 'text-align': 'center', display: 'block', 'font-weight': 820 } }, '0:00'), go = btn('Start', () => { if (!t0) { audio(); t0 = Date.now(); GT.put(go, 'Stop'); iv = setInterval(() => { b.textContent = GT.mmss((Date.now() - t0) / 1000); }, 200); } else { const s = it.sets.find((x) => !x.done) || (it.sets.push({ t: 'N', kg: 0, reps: null, done: false }), it.sets[it.sets.length - 1]); s.reps = Math.round((Date.now() - t0) / 1000); sh.close(); re(); } }, 'wide'); const sh = GT.sheet('Stopwatch', [b, go], { onclose: () => clearInterval(iv) }); };
    const exMenu = (it, k) => { const e = GT.ex(it.ex), bar = e.eq === 'Barbell' || e.eq === 'EZ bar' || (e.eq === 'Machine' && /smith/i.test(e.n)); return GT.menu(e.n, [
      { label: 'Swap exercise', sub: 'When the machine is busy', icon: 'swap', f: () => GT.swapSheet(it.ex, (id) => swap(it, id, () => drawAll())) },
      !e.t && !it.sets.some((q) => q.t === 'W') ? { label: 'Add warm-up sets', sub: 'Lighter sets before the first one', icon: 'fire', f: () => warm(it) } : null,
      bar ? { label: 'Plate calculator', sub: 'What to load on each side', icon: 'plate', f: () => GT.plateSheet(Math.max(S.settings.bar, ...it.sets.filter((q) => !q.done && q.t !== 'W').map((q) => q.kg || 0))) } : null,
      { label: 'Note', sub: 'Seat height, grip, how it felt', icon: 'note', f: () => { const i = h('textarea', { maxlength: 200 }); i.value = it.note || ''; GT.sheet('Note', i, { foot: (a) => btn('Save', () => { it.note = i.value.trim() || undefined; sv(); a.close(); drawAll(); }) }); } },
      { label: 'Rest time', sub: GT.mmss(it.rest || (GT.ex(it.ex).m === 'c' ? S.settings.restCompound : S.settings.restIso)), icon: 'timer', f: () => GT.menu('Rest after each set', [45, 60, 90, 120, 150, 180, 240].map((x) => ({ label: GT.mmss(x), icon: 'timer', f: () => { it.rest = x; sv(); } }))) },
      k < w.items.length - 1 ? { label: it.g && w.items[k + 1].g === it.g ? 'Unlink superset' : 'Superset with the next exercise', icon: 'link', f: () => { const n = w.items[k + 1]; if (it.g && n.g === it.g) { const g = it.g; w.items.forEach((x) => { if (x.g === g) x.g = null; }); } else { const g = it.g || n.g || ['A', 'B', 'C', 'D', 'E', 'F'].find((x) => !w.items.some((y) => y.g === x)) || 'G'; it.g = g; n.g = g; } sv(); drawAll(); } } : null,
      k ? { label: 'Do it earlier', icon: 'up', f: () => { w.items.splice(k - 1, 0, w.items.splice(k, 1)[0]); cur = k - 1; drawAll(); } } : null, k < w.items.length - 1 ? { label: 'Do it later', icon: 'down', f: () => { w.items.splice(k + 1, 0, w.items.splice(k, 1)[0]); cur = k + 1; drawAll(); } } : null,
      { label: 'Remove', icon: 'trash', danger: 1, f: async () => { if (it.sets.some((s) => s.done) && !(await GT.ask('Remove this exercise?', 'Its finished sets are removed too.', 'Remove', true))) return; w.items.splice(w.items.indexOf(it), 1); sv(); drawAll(); } }]); };
    const drawAll = () => { cur = GT.clamp(cur, 0, Math.max(0, w.items.length - 1)); if (ro) ro.disconnect(); GT.put(blocks, ...w.items.map(block)); blocks.hidden = !w.items.length; if (ro) [...blocks.children].forEach((x) => ro.observe(x)); drawDial(); sv(); const at = () => show(cur, false); if (blocks.isConnected) at(); else { settle(); requestAnimationFrame(at); } };

    const finish = async function () {
      const open = GT.sum(w.items, (i) => i.sets.filter((s) => !s.done && s.t !== 'W').length), any = w.items.some((i) => GT.done(i).length); if (!any) { if (await GT.ask('No sets ticked yet', 'Discard this workout?', 'Discard', true)) { S.active = null; sv(); GT.go('#/train'); } return; }
      if (open && !(await GT.ask('Finish now?', `${GT.pl(open, 'set')} not ticked. They will not be saved.`, 'Finish'))) return;
      const before = GT.level(), nw = { id: w.id, d: w.d, start: w.start, end: w.edit ? w.end : Date.now(), n: w.n, tpl: w.tpl, bw, items: w.items.map((i) => ({ ex: i.ex, g: i.g || undefined, note: i.note, lo: i.lo, hi: i.hi, sets: GT.done(i).map((s) => ({ t: s.t, kg: s.kg || 0, reps: s.reps, rir: s.rir == null ? undefined : s.rir, done: true })) })).filter((i) => i.sets.length) };
      if (!w.edit && nw.end - nw.start > 5 * 36e5) nw.end = nw.start + 90 * 6e4; const edit = w.edit;
      S.workouts = S.workouts.filter((x) => x.id !== nw.id).concat(nw).sort((a, b) => a.start - b.start); S.active = null; GT.rev++; nw.prs = GT.workoutPRs(nw).length; GT.save('workouts', 'active'); await GT.flush(); drawRest();
      const after = GT.level(); GT.fresh = edit ? null : { id: nw.id, up: before.idx != null && !before.provisional && after.idx > before.idx ? after.idx : null }; location.replace('#/session/' + nw.id); const a = GT.checkAch(); if (!edit) setTimeout(() => { if (GT.fresh && GT.fresh.up != null) { GT.confetti(); GT.toast('Level up: ' + GT.LEVELS[GT.fresh.up], 'good'); } else GT.celebrate(a); }, 900);
    };
    drawAll();
    return h('div.page.wpage', h('div.wtop', h('button.iconbtn', { onclick: () => GT.go('#/today'), 'aria-label': 'Minimise' }, icon('down')), h('button.grow', { type: 'button', onclick: () => { const i = GT.textIn(w.n, { max: 40 }); GT.sheet('Workout name', field('Name', i), { foot: (a) => btn('Save', () => { w.n = i.value.trim() || w.n; sv(); a.close(); GT.render(true); }) }); } }, h('h1', w.n), h('p', { id: 'clock' }, clock())), btn(w.edit ? 'Save' : 'Finish', finish, 'ghost')), strip, dialBox, blocks, foot);
  });

  /* ---------- Plates ---------- */
  GT.plateSheet = function (kg) {
    const box = h('div'), inp = GT.numIn(kg, { unit: 'kg', on: (v) => { kg = v || 0; draw(); } }); let bar = S.settings.bar;
    const draw = () => { const p = GT.plates(kg, bar), c = {}; p.out.forEach((x) => { c[x] = (c[x] || 0) + 1; }); GT.put(box, GT.plateSvg(p.out), h('p.lead', p.out.length ? h('b', 'Each side: ' + Object.entries(c).sort((a, b) => b[0] - a[0]).map(([k, n]) => (n > 1 ? n + ' × ' : '') + GT.kg(+k)).join(' + ')) : h('b', kg < bar ? 'Lighter than the bar.' : 'Just the bar.')), p.rest > 0.01 && kg > bar ? h('p.mutedt', `Closest you can load is ${GT.kg(kg - p.rest)} kg.`) : ''); }; draw();
    GT.sheet('Plate calculator', [field('Total weight', inp), field('Bar', GT.select([[20, 'Olympic, 20 kg'], [15, 'Women\u2019s, 15 kg'], [10, 'EZ or light, 10 kg'], [7.5, 'EZ, 7.5 kg'], [25, 'Trap bar, 25 kg'], [0, 'No bar weight']], bar, (v) => { bar = +v; draw(); })), box, h('p.mutedt', 'Choose which plates your gym has in Settings.')]);
  };

  /* ---------- Picture of a workout, to send or post. 1080 x 1350, always dark ---------- */
  GT.workoutPicture = async function (w) {
    const W = 1080, H = 1350, P = 84, c = document.createElement('canvas'), x = c.getContext('2d'), d = GT.sessionDial(w), st = d.s, prs = GT.workoutPRs(w), ink = '#eaf1f6', mut = '#9db0be'; c.width = W; c.height = H;
    const load = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
    const [logo] = await Promise.all([load('icons/icon-512.png'), document.fonts.load('800 80px Archivo'), document.fonts.load('500 40px Archivo')]);
    const tx = (s, X, Y, size, o = {}) => { x.font = `${o.w || 500} ${size}px Archivo, system-ui, sans-serif`; x.fillStyle = o.c || ink; x.textAlign = o.a || 'left'; let t = String(s), n = t.length; if (o.max) while (n > 2 && x.measureText(t).width > o.max) t = String(s).slice(0, --n).trimEnd() + '\u2026'; x.fillText(t, X, Y); return x.measureText(t).width; };
    const box = (X, Y, w2, h2, q, f) => { x.beginPath(); x.roundRect ? x.roundRect(X, Y, w2, h2, q) : x.rect(X, Y, w2, h2); x.fillStyle = f; x.fill(); };
    x.fillStyle = '#0e1922'; x.fillRect(0, 0, W, H);
    if (logo) { x.save(); x.beginPath(); x.roundRect ? x.roundRect(P, 72, 76, 76, 17) : x.rect(P, 72, 76, 76); x.clip(); x.drawImage(logo, P, 72, 76, 76); x.restore(); } tx('Gym Tracker', P + 96, 123, 40, { w: 760 }); tx(D.show(w.d, { day: 'numeric', month: 'long', year: 'numeric' }), W - P, 122, 34, { c: mut, a: 'right' });
    tx(w.n, P, 268, 92, { w: 820, max: W - 2 * P });
    const cx = W / 2, cy = 600, r = 250; for (let i = 0; i < 90; i++) { const a = Math.PI + i * Math.PI / 90; x.beginPath(); x.arc(cx, cy, r, a, a + Math.PI / 90 + (i < 89 ? 0.008 : 0)); x.strokeStyle = GT.dialColor((i + 0.5) / 0.9); x.lineWidth = 50; x.stroke(); }
    [18, 36, 64, 82].forEach((p) => { const a = Math.PI + p / 100 * Math.PI; x.beginPath(); x.moveTo(cx + (r - 34) * Math.cos(a), cy + (r - 34) * Math.sin(a)); x.lineTo(cx + (r + 34) * Math.cos(a), cy + (r + 34) * Math.sin(a)); x.strokeStyle = '#0e1922'; x.lineWidth = 7; x.stroke(); });
    if (d.any) { x.save(); x.translate(cx, cy); x.rotate(GT.clamp(d.pos, 0, 100) / 100 * Math.PI - Math.PI / 2); x.beginPath(); x.moveTo(-11, 0); x.lineTo(0, -r + 12); x.lineTo(11, 0); x.closePath(); x.fillStyle = ink; x.fill(); x.restore(); x.beginPath(); x.arc(cx, cy, 20, 0, 7); x.fillStyle = ink; x.fill(); x.beginPath(); x.arc(cx, cy, 8, 0, 7); x.fillStyle = '#0e1922'; x.fill(); }
    x.font = '820 104px Archivo, system-ui, sans-serif'; const vw = x.measureText(fmt(st.vol)).width, sx = cx - (vw + 74) / 2; tx(fmt(st.vol), sx, 738, 104, { w: 820 }); tx('kg', sx + vw + 18, 738, 46, { w: 600, c: mut }); if (d.any) tx(GT.ZONE[d.zone] + ' volume', cx, 792, 38, { w: 700, a: 'center', c: ['#ff7482', '#eeb437', '#46c585', '#eeb437', '#ff7482'][d.zone] });
    const cells = [[st.sets, 'sets'], [st.min ? st.min + ' min' : fmt(st.reps), st.min ? 'duration' : 'reps'], [prs.length, prs.length === 1 ? 'record' : 'records']], cw = (W - 2 * P - 48) / 3; cells.forEach(([v, l], i) => { const X = P + i * (cw + 24); box(X, 838, cw, 128, 26, '#182632'); tx(v, X + cw / 2, 900, 50, { w: 780, a: 'center' }); tx(l, X + cw / 2, 942, 30, { c: mut, a: 'center' }); });
    const best = GT.bestLifts(w);
    if (best.length) tx('Best lifts', P, 1024, 30, { w: 700, c: mut });
    let Y = 1074; best.forEach((q) => { // one line per lift, a second one for a record
      const s = q.s, e = q.e, u = e.t === 'time' ? ' s' : e.t === 'dist' ? ' m' : '', t = `${s.kg ? (e.as ? '\u2212' : e.bw ? '+' : '') + GT.kg(s.kg) + ' kg × ' : ''}${s.reps}${u}`;
      x.font = '700 36px Archivo, system-ui, sans-serif'; const tw = x.measureText(t).width; tx(t, W - P, Y, 36, { w: 700, a: 'right' }); tx(e.n, P, Y, 36, { w: 600, max: W - 2 * P - tw - 40 });
      if (q.pr) { if (q.gain) tx(`+${q.gain}%`, P, Y + 40, 28, { c: '#46c585', w: 700 }); x.font = '760 24px Archivo, system-ui, sans-serif'; const pw = x.measureText('PR').width + 32; box(W - P - pw, Y + 13, pw, 38, 19, '#ffc933'); tx('PR', W - P - pw / 2, Y + 40, 24, { w: 760, a: 'center', c: '#2b2000' }); }
      Y += q.pr ? 92 : 60;
    });
    return new Promise((ok) => c.toBlob(ok, 'image/png'));
  };
  /* Picture of a year, in the same look */
  GT.yearPicture = async function (y) {
    const W = 1080, H = 1350, P = 84, c = document.createElement('canvas'), x = c.getContext('2d'), d = GT.year(y), ink = '#eaf1f6', mut = '#9db0be'; c.width = W; c.height = H;
    const logo = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = 'icons/icon-512.png'; }); await Promise.all([document.fonts.load('800 80px Archivo'), document.fonts.load('500 40px Archivo')]);
    const tx = (s, X, Y, size, o = {}) => { x.font = `${o.w || 500} ${size}px Archivo, system-ui, sans-serif`; x.fillStyle = o.c || ink; x.textAlign = o.a || 'left'; let t = String(s), n = t.length; if (o.max) while (n > 2 && x.measureText(t).width > o.max) t = String(s).slice(0, --n).trimEnd() + '\u2026'; x.fillText(t, X, Y); return x.measureText(t).width; };
    const box = (X, Y, w2, h2, q, f) => { x.beginPath(); x.roundRect ? x.roundRect(X, Y, w2, h2, q) : x.rect(X, Y, w2, h2); x.fillStyle = f; x.fill(); };
    x.fillStyle = '#0e1922'; x.fillRect(0, 0, W, H);
    if (logo) { x.save(); x.beginPath(); x.roundRect ? x.roundRect(P, 72, 76, 76, 17) : x.rect(P, 72, 76, 76); x.clip(); x.drawImage(logo, P, 72, 76, 76); x.restore(); } tx('Gym Tracker', P + 96, 123, 40, { w: 760 });
    if (d.first && +d.first.slice(5, 7) > 1) tx(`Since ${D.show(d.first, { day: 'numeric', month: 'long' })}`, W - P, 122, 34, { c: mut, a: 'right' });
    tx(`Your ${y}`, P, 268, 92, { w: 820 });
    const B = d.bars, mx = Math.max(...B.map((b) => b.v), 1), top = B.findIndex((b) => b.v === mx), cw = Math.min((W - 2 * P) / B.length, 130), x0 = W / 2 - cw * B.length / 2, bw = Math.min(64, cw * 0.64), y0 = 640, hh = 290;
    B.forEach((b, i) => { const X = x0 + i * cw + (cw - bw) / 2, h2 = b.v ? Math.max(18, b.v / mx * hh) : 8; box(X, y0 - h2, bw, h2, b.v ? Math.min(12, bw / 4) : 4, !b.v ? '#21313f' : i === top ? '#6e9fff' : '#33528c'); tx(b.l, X + bw / 2, y0 + 42, B.length > 14 ? 24 : 28, { c: i === top ? ink : mut, w: i === top ? 760 : 500, a: 'center' }); });
    x.font = '820 104px Archivo, system-ui, sans-serif'; const t = fmt(d.vol), vw = x.measureText(t).width, sx = W / 2 - (vw + 74) / 2; tx(t, sx, 798, 104, { w: 820 }); tx('kg', sx + vw + 18, 798, 46, { w: 600, c: mut });
    tx(d.kind === 'week' ? `Best week: from ${B[top].n}` : `Best ${d.kind}: ${B[top].n}`, W / 2, 850, 36, { w: 700, a: 'center', c: '#6e9fff' });
    const cells = [[d.n, d.n === 1 ? 'workout' : 'workouts'], [fmt(d.min / 60) + ' h', 'in the gym'], [d.prs, d.prs === 1 ? 'PR' : 'PRs']], w3 = (W - 2 * P - 48) / 3; cells.forEach(([v, l], i) => { const X = P + i * (w3 + 24); box(X, 894, w3, 128, 26, '#182632'); tx(v, X + w3 / 2, 956, 50, { w: 780, a: 'center' }); tx(l, X + w3 / 2, 998, 30, { c: mut, a: 'center' }); });
    /* gains need about six weeks of one lift; until then, the best lifts */
    const G = d.gains.length === 3 ? d.gains.map((g) => [GT.ex(g.id).n, `+${Math.round(g.p)}%`, '#46c585']) : d.best.map((q) => { const e = GT.ex(q.id); return [e.n, `${q.s.kg ? (e.as ? '\u2212' : e.bw ? '+' : '') + GT.kg(q.s.kg) + ' kg × ' : ''}${q.s.reps}`, ink]; });
    if (G.length) tx(d.gains.length === 3 ? 'Biggest strength gains' : 'Best lifts', P, 1088, 30, { w: 700, c: mut });
    G.forEach(([n, p, col], i) => { const Y = 1144 + i * 62; x.font = '760 38px Archivo, system-ui, sans-serif'; const pw = x.measureText(p).width; tx(p, W - P, Y, 38, { w: 760, a: 'right', c: col }); tx(n, P, Y, 36, { w: 600, max: W - 2 * P - pw - 40 }); });
    return new Promise((ok) => c.toBlob(ok, 'image/png'));
  };
  const picSheet = async function (title, alt, make, name) {
    const im = h('img.sharepic', { alt }), sh = GT.sheet(title, [im], { onclose: () => URL.revokeObjectURL(im.src) }), blob = await make(), file = new File([blob], name, { type: 'image/png' }); im.src = URL.createObjectURL(blob);
    const can = navigator.canShare && navigator.canShare({ files: [file] }), save = () => h('a', { href: im.src, download: name }).click();
    sh.foot([btn('Save', save, can ? 'ghost' : ''), can ? btn('Share', () => navigator.share({ files: [file] }).catch(() => {}), '', 'share') : null]);
  };
  GT.shareYear = (y) => picSheet(`Your ${y}`, `Picture of ${y}`, () => GT.yearPicture(y), `gym-tracker-${y}.png`);
  GT.shareWorkout = async function (w) {
    const im = h('img.sharepic', { alt: 'Picture of this workout' }), sh = GT.sheet('Share workout', [im], { onclose: () => URL.revokeObjectURL(im.src) }), blob = await GT.workoutPicture(w), name = `${w.n.replace(/[^\p{L}\d]+/gu, '-')}-${w.d}.png`, file = new File([blob], name, { type: 'image/png' }); im.src = URL.createObjectURL(blob);
    const can = navigator.canShare && navigator.canShare({ files: [file] }), save = () => h('a', { href: im.src, download: name }).click();
    sh.foot([btn('Save', save, can ? 'ghost' : ''), can ? btn('Share', () => navigator.share({ files: [file] }).catch(() => {}), '', 'share') : null]);
  };

  /* ---------- Finished session ---------- */
  GT.page('session', { tab: 'train' }, function (id) {
    const w = S.workouts.find((x) => x.id === id); if (!w) return h('div.page', GT.head('Workout not found', { back: '#/train/history' }));
    const d = GT.sessionDial(w), st = d.s, prs = GT.workoutPRs(w), fresh = GT.fresh && GT.fresh.id === id, prev = S.workouts.filter((x) => x.start < w.start && (w.tpl ? x.tpl === w.tpl : x.n === w.n)).pop(), pv = prev ? GT.stats(prev) : null, diff = pv && pv.vol ? (st.vol / pv.vol - 1) * 100 : null;
    const acts = () => GT.menu(w.n, [{ label: 'Share as a picture', icon: 'share', f: () => GT.shareWorkout(w) }, { label: 'Edit sets', icon: 'edit', f: () => { if (S.active) return GT.toast('Finish the running workout first.', 'bad'); S.active = { ...JSON.parse(JSON.stringify(w)), edit: 1, items: w.items.map((i) => ({ ...JSON.parse(JSON.stringify(i)), plan: i.sets.length, lo: i.lo || 8, hi: i.hi || 12 })) }; GT.save('active'); GT.go('#/workout'); } },
      { label: 'Change date', icon: 'list', f: () => { let v = w.d; GT.sheet('Change date', field('Date', GT.dateIn(w.d, (x) => { v = x; })), { foot: (a) => btn('Save', () => { const n = D.diff(v, w.d) * 864e5; w.d = v; w.start += n; if (w.end) w.end += n; S.workouts.sort((x, y) => x.start - y.start); GT.save('workouts'); a.close(); GT.refresh(); }) }); } },
      { label: 'Save as template', icon: 'copy', f: () => { const t = { id: GT.uid(), n: w.n, items: w.items.map((i) => ({ ex: i.ex, sets: i.sets.filter((s) => s.t !== 'W').length || 1, lo: i.lo || 8, hi: i.hi || 12, g: i.g || null })) }; S.templates = (S.templates || []).concat(t); GT.save('templates'); GT.toast('Template saved.', 'good', { label: 'Open', f: () => GT.go('#/template/' + t.id) }); } },
      { label: 'Delete workout', icon: 'trash', danger: 1, f: async () => { if (await GT.ask('Delete this workout?', 'It disappears from your history and charts. This cannot be undone.', 'Delete', true)) { S.workouts = S.workouts.filter((x) => x.id !== id); GT.save('workouts'); GT.go('#/train/history'); } } }]);
    const dial = GT.gauge(d.any ? d.pos : null, { value: fmt(st.vol), unit: 'kg', label: d.any ? GT.ZONE[d.zone] + ' volume' : 'No hard sets' }), min = st.min ? st.min + ' min' : '–', vs = diff != null ? ` against ${prev.n} on ${D.show(prev.d, { day: 'numeric', month: 'short' })}` : '', dt = `${diff >= 0 ? '+' : ''}${fmt(diff, 1)}%`;
    const tail = [prs.length ? mat('Records', h('div.rows', prs.map((p) => row(GT.ex(p.ex).n, { weight: 'Heaviest weight', '1RM': 'Estimated 1RM', reps: 'Most reps at this weight', longest: 'Longest set' }[p.k], p.k === '1RM' ? fmt(p.e, 1) + ' kg' : `${p.s.kg ? GT.kg(p.s.kg) + ' × ' : ''}${p.s.reps}`, null, icon('cup', 'up'))))) : null,
      d.rows.length ? mat('Sets per muscle', h('div', d.rows.filter((r) => r.v >= 0.5).map((r) => h('div.mrow', h('b', GT.MUSCLES[r.m]), GT.zoneBar(r.p), h('span', GT.pl(r.v, 'set'))))), h('p.mutedt', 'Helping muscles count as half a set.')) : null,
      mat('Exercises', h('div.rows', w.items.map((i) => { const e = GT.ex(i.ex); return row(e.n, i.sets.map((s) => `${s.t !== 'N' ? s.t + ' ' : ''}${s.kg ? GT.kg(s.kg) + ' × ' : ''}${s.reps}${e.t === 'time' ? ' s' : e.t === 'dist' ? ' m' : ''}${s.rir != null ? ` (${s.rir})` : ''}`).join(',  ') + (i.note ? `. ${i.note}` : ''), null, () => GT.go('#/exercise/' + encodeURIComponent(i.ex)), GT.exPic(e)); })))];
    const rx = fresh ? GT.recs().filter((r) => w.items.some((i) => i.ex === r.ex)) : []; if (rx.length) tail.unshift(mat(['For next time', rx.filter((r) => !r.auto).length > 2 ? GT.link(`All ${rx.length}`, () => GT.go('#/changes')) : null], ...GT.recsNext(rx)));
    const why = h('p.mutedt', 'Kilograms are reps × sets × weight. The needle follows hard sets per muscle, because that is what studies link to growth. ', GT.link('Why?', () => GT.go('#/science')));
    if (fresh) return h('div.page', h('section.done-hero', h('span.done-tick', icon('check')), h('h1', 'Workout done'), h('p', `${w.n}, ${D.show(w.d, { weekday: 'long', day: 'numeric', month: 'long' })}`), h('div.done-vol', GT.countUp(h('b'), st.vol), h('span', 'kg')), diff != null ? h('p', h('b', dt), vs) : null,
      h('div.done-stats', h('div', GT.countUp(h('b'), st.sets), h('span', 'sets')), h('div', h('b', min), h('span', 'duration')), h('div', GT.countUp(h('b'), prs.length), h('span', prs.length === 1 ? 'record' : 'records'))), h('div.btns.eq', btn('Share', () => GT.shareWorkout(w), 'glass', 'share'), btn('Done', () => { GT.fresh = null; GT.go('#/today'); }, 'white'))), mat(null, dial, why), ...tail);
    const out = [GT.head(w.n, { back: '#/train/history', sub: D.show(w.d, { weekday: 'long', day: 'numeric', month: 'long' }), right: h('button.iconbtn', { onclick: acts, 'aria-label': 'More' }, icon('more')) }),
      mat(null, dial, diff != null ? h('p', { style: { 'text-align': 'center' } }, h('b', { class: diff >= 0 ? 'up' : 'dn' }, dt), h('span.mutedt', vs)) : null, h('div.stats', h('div', h('b', st.sets), h('span', 'Sets')), h('div', h('b', fmt(st.reps)), h('span', 'Reps')), h('div', h('b', min), h('span', 'Duration'))), why), ...tail];
    return h('div.page', out);
  });
})();
