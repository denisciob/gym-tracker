/* Trial copies of the app in other designs. They run the same code on the same data as the app itself; only the look and a few
   pieces of the main screens differ. Loaded after js/ui.js and before the screens. */
(function () {
  const GT = window.GT, { h, s, D, S, fmt, clamp } = GT;

  /* ---------- Hooks ---------- */
  const pages = {}, reg = GT.page;
  GT.page = (n, o, f) => { pages[n] = { o: f ? o : {}, f: f || o }; reg(n, o, f); };
  GT.remake = (n, fn) => { const p = pages[n]; reg(n, p.o, (...a) => fn(p.f, ...a)); };
  const load = GT.load; GT.load = async function () {
    await load(); let seen = '1'; try { seen = localStorage.getItem('gt-demo'); } catch (e) {}
    if (!S.profile && !GT.demo && seen === null) { try { localStorage.setItem('gt-demo', '1'); } catch (e) {} location.reload(); return new Promise(() => {}); } // nothing here yet: show the demo instead of the questions
    const th = GT.theme; GT.theme = () => { th(); GT.barColor(); };
  };
  GT.barColor = (c) => { document.querySelector('meta[name=theme-color]').content = c || getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(); };

  /* ---------- Today: what the top of the screen says ---------- */
  const tpl = (id) => (S.templates || []).find((x) => x.id === id);
  GT.planOn = (i) => ((S.schedule || {})[i] || []).map(tpl).filter(Boolean);
  GT.planMins = (t) => { const m = S.workouts.filter((w) => w.tpl === t.id && w.end).slice(-4).map((w) => (w.end - w.start) / 6e4).filter((x) => x > 10 && x < 180); return Math.max(10, Math.round((m.length ? GT.sum(m) / m.length : GT.sum(t.items, (i) => i.sets) * 3.4) / 5) * 5); };
  GT.planMus = (t) => { const mus = {}, dir = {}; t.items.forEach((i) => { const e = GT.ex(i.ex); if (e.h === 1) return; e.p.forEach((m) => { mus[m] = (mus[m] || 0) + i.sets; dir[m] = (dir[m] || 0) + i.sets; }); e.s.forEach((m) => { mus[m] = (mus[m] || 0) + i.sets / 2; }); }); return { mus, dir, dial: GT.dial(mus, dir, 'session') }; };
  GT.itemPlan = (i) => { const e = GT.ex(i.ex), kg = GT.planKg(i).kg, tg = !e.t ? GT.nextTarget(i.ex, i.lo, i.hi, i.sets) : null; return { e, sets: i.sets, kg, reps: tg && tg.kg === kg ? tg.reps : i.lo, u: e.t === 'time' ? ' s' : e.t === 'dist' ? ' m' : '' }; };
  GT.todayState = function () {
    const t = D.key(), dow = D.dow(t), plan = GT.planOn(dow), done = S.workouts.filter((w) => w.d === t), left = plan.filter((p) => !done.some((w) => w.tpl === p.id)), o = { t, dow, day: D.LONG[dow], date: D.show(t, { day: 'numeric', month: 'long' }), streak: GT.dayStreak() };
    if (S.active) return { ...o, kind: 'run', title: S.active.n, tpl: tpl(S.active.tpl), sub: S.active.edit ? 'You are editing this workout' : 'Running now', acts: [['Continue', () => GT.go('#/workout')]] };
    if (done.length) { const w = done[done.length - 1], st = GT.stats(w); return { ...o, kind: 'done', w, title: w.n, tpl: tpl(w.tpl), sub: `Done today. ${fmt(st.vol)} kg, ${GT.pl(st.sets, 'set')}${st.min ? `, ${st.min} min` : ''}`, acts: [['See the workout', () => GT.go('#/session/' + w.id)], ...done.slice(0, -1).map((x) => [x.n, () => GT.go('#/session/' + x.id)]), ...left.map((p) => [`Start ${p.n}`, () => GT.startWorkout(p)])] }; }
    if (plan.length) { const p = plan[0]; return { ...o, kind: 'plan', title: p.n, tpl: p, sub: `${GT.pl(p.items.length, 'exercise')}, ${GT.pl(GT.sum(p.items, (i) => i.sets), 'set')}, about ${GT.planMins(p)} min`, acts: [['Start workout', () => GT.startWorkout(p)], ...plan.slice(1).map((q) => [`Start ${q.n}`, () => GT.startWorkout(q)])], light: GT.deloadOn() ? `Deload week until ${D.show(S.settings.deload, { weekday: 'long' })}.` : '' }; }
    let nx = null; for (let i = 1; i < 8 && !nx; i++) { const q = GT.planOn((dow + i) % 7)[0]; if (q) nx = [q, i === 1 ? 'tomorrow' : 'on ' + D.LONG[(dow + i) % 7]]; }
    return { ...o, kind: 'rest', next: nx && nx[0], title: nx ? 'Rest day' : 'Nothing planned', sub: nx ? `Next: ${nx[0].n} ${nx[1]}` : 'Plan your week in Train, or just start.', acts: [['Start anyway', () => GT.pickStart()], ['Log cardio', () => GT.cardioSheet()]] };
  };
  /* the days around today: what was done, or what is planned */
  GT.dayInfoAt = (d) => { const did = S.workouts.filter((w) => w.d === d), run = S.cardio.filter((c) => c.d === d), pl = GT.planOn(D.dow(d)); return { d, did: did.length > 0, past: d < D.key(), now: d === D.key(), n: did.length ? did[0].n : d < D.key() && run.length ? GT.CARDIO[run[0].type].n : pl.length && d >= D.key() ? pl[0].n : '', tpl: did.length ? did[0].tpl : pl.length && d >= D.key() ? pl[0].id : null }; };
  /* the original Today without its title, plan card and, if wanted, other parts */
  GT.todayRest = function (old, drop = []) {
    const kids = [...old().children], ban = kids.filter((x) => x.matches('.banner')); return { ban, rest: kids.filter((x) => !(ban.includes(x) || x.matches('header.top') || x.querySelector('.plan-now') || (x.querySelector('h2') || {}).textContent === 'Done today' || drop.some((q) => x.querySelector(q)))) };
  };
  GT.gearBtn = () => h('button.iconbtn', { onclick: () => GT.go('#/settings'), 'aria-label': 'Settings' }, GT.icon('gear'));

  /* ---------- Workout: marks the set you are on, adds a one-tap reps-in-reserve row, lets a design add its own pieces ---------- */
  const RIR = [0, 1, 2, 3, 4, 5];
  const nav = GT.nav; GT.nav = () => { const n = nav(); n.querySelectorAll('a').forEach((a) => { a.href = location.pathname + location.search + a.getAttribute('href'); }); return n; }; // <base> would send a plain #link to the app itself
  GT.workoutSkin = function (paint, { pick = false } = {}) {
    GT.remake('workout', (old, ...a) => {
      const el = old(...a); if (!el.matches('.wpage')) return el; let busy = false;
      const run = () => {
        const here = el.querySelector('.exb.here'), w = S.active; if (!here || !w) return; const it = w.items[w.cur || 0]; if (!it) return;
        const e = GT.ex(it.ex), rows = [...here.querySelectorAll('tr.sr')], names = [...here.querySelectorAll('thead th')].map((x) => x.textContent), open = rows.findIndex((r) => !r.classList.contains('done')), sel = here._pick != null && rows[here._pick] ? here._pick : -1, now = sel >= 0 ? sel : open >= 0 ? open : pick ? rows.length - 1 : -1; let n = 0;
        rows.forEach((r, i) => {
          const q = it.sets[i] || {}; if (q.t !== 'W') n++; const lab = q.t === 'W' ? 'Warm-up' : q.t === 'D' ? 'Drop set' : q.t === 'F' ? 'To failure' : 'Set ' + n; r.classList.toggle('now', i === now); r.classList.toggle('later', i !== now && !r.classList.contains('done'));
          [...r.children].forEach((c, k) => { if (names[k] && c.dataset.n !== names[k]) c.dataset.n = names[k]; }); const ty = r.querySelector('.stype'), tk = r.querySelector('.tickb'), tl = r.classList.contains('done') ? lab + ' is done' : lab + ' done'; if (ty.dataset.l !== lab) ty.dataset.l = lab; if (tk.dataset.l !== tl) tk.dataset.l = tl; if (pick) ty.dataset.s = q.reps ? `${q.kg ? GT.kg(q.kg) + ' × ' : ''}${q.reps}` : '';
          const box = r.querySelector('.rirc'), se = box && box.querySelector('select'); if (se) { let g = box.querySelector('.rirseg'); if (!g) { g = h('div.rirseg', { role: 'group', 'aria-label': 'Reps in reserve' }, RIR.map((v) => h('button', { type: 'button', 'data-v': v, onclick: () => { se.value = se.value === String(v) ? '' : String(v); se.dispatchEvent(new Event('change')); mark(); } }, v === 5 ? '5+' : v))); box.append(g); } const mark = () => [...g.children].forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === se.value))); mark(); }
          if (pick && !r._p) { r._p = 1; ty.addEventListener('click', (ev) => { if (r.classList.contains('now')) return; ev.stopImmediatePropagation(); ev.preventDefault(); here._pick = i; go(); }, true); }
        });
        if (pick && !here._t) { here._t = 1; here.addEventListener('click', (ev) => { if (ev.target.closest('.tickb')) here._pick = null; }, true); }
        const cur = now >= 0 ? it.sets[now] : null, prev = GT.hist(it.ex).filter((x) => x.w !== w.id).pop(), pw = prev ? prev.sets.filter((q) => q.t !== 'W') : [], k = now >= 0 ? it.sets.slice(0, now + 1).filter((q) => q.t !== 'W').length - 1 : -1;
        paint({ el, here, w, it, e, rows, now, cur, last: pw[k] || null, no: (w.cur || 0) + 1, of: w.items.length });
      };
      const go = () => { if (busy) return; busy = true; queueMicrotask(() => { busy = false; run(); mo.takeRecords(); }); }, mo = new MutationObserver(go);
      const top = el.querySelector('.wtop'); top.insertBefore(el.querySelector('.wdial'), top.lastElementChild); // the live volume stays in sight while you scroll
      run(); mo.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] }); el.addEventListener('input', go); return el;
    });
  };

  /* ---------- Bars over days, weeks, months or years, with the same reading on top as the line of the app ---------- */
  const series = GT.series; GT.series = function (span, metric, f, t = D.key()) {
    const l = series(span, metric, f, t), n = l.length, first = (k) => { const x = D.parse(t); x.setDate(1); x.setMonth(x.getMonth() + k); return D.key(x); };
    l.forEach((r, i) => { const b = n - 1 - i; r.r = span === 'day' ? [r.d, r.d] : span === 'week' ? [D.add(D.week(t), -7 * b), D.add(D.week(t), -7 * b + 6)] : span === 'month' ? [first(-b), D.add(first(1 - b), -1)] : [r.l + '-01-01', r.l + '-12-31']; }); l.q = { span, metric, f }; return l;
  };
  const nice = (m) => { if (m <= 0) return 1; const e = Math.pow(10, Math.floor(Math.log10(m))); for (const k of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (k * e >= m) return k * e; return 10 * e; }, ax = (v) => v >= 1e6 ? fmt(v / 1e6, 1) + 'M' : v >= 10000 ? fmt(v / 1000, 1) + 'k' : fmt(v, v < 10 ? 1 : 0);
  GT.periodBars = function (rows, { unit = '', d = 0, parts = null, legend = null, rx = 2, wide = 0.64 } = {}) {
    const W = 340, H = 214, L = 36, R = 4, T = 26, B = 26, y0 = H - B, bw = (W - L - R) / rows.length, w = Math.min(34, bw * wide), at = rows.map((r, i) => i).filter((i) => rows[i].v != null); if (!at.length) return h('p.empty', 'No data for this choice yet.');
    const max = nice(Math.max(...at.map((i) => rows[i].v))), Y = (v) => y0 - v / max * (y0 - T), X = (i) => L + bw * (i + 0.5), svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart tap', role: 'img', 'aria-label': 'Bar chart. The numbers are in the table below.' }), read = h('div.readout.big'), G = [], used = new Set();
    [0, 0.5, 1].forEach((k) => svg.append(s('line', { x1: L, x2: W - R, y1: Y(max * k), y2: Y(max * k), class: k ? 'grid' : 'axis' }), s('text', { x: L - 6, y: Y(max * k) + 4, class: 'tick', 'text-anchor': 'end' }, ax(max * k))));
    rows.forEach((r, i) => { const g = s('g', { class: 'pbar' }); if (r.v) { const l = (parts && parts(r)) || [[r.v, null]]; let y = y0; l.forEach(([v, c, k], j) => { const hh = v / max * (y0 - T); if (k) used.add(k); y -= hh; g.append(s('rect', { x: X(i) - w / 2, y: y, width: w, height: Math.max(1.5, hh - (j < l.length - 1 ? 2 : 0)), rx: Math.min(rx, hh / 2), style: c ? `fill:${c}` : null })); }); } g.append(s('text', { x: X(i), y: H - 6, class: 'tick' + (rows.length > 7 && r.l.length > 3 && (rows.length - 1 - i) % 2 ? ' skip' : ''), 'text-anchor': 'middle' }, r.l)); G.push(g); svg.append(g); });
    const lab = s('text', { class: 'pct', 'text-anchor': 'middle' }), chg = (r) => { if (r.v == null || !(r.p > 0)) return null; const x = Math.round((r.v / r.p - 1) * 100); return { t: `${x > 0 ? '+' : ''}${fmt(x)}%`, c: x > 0 ? 'up' : x < 0 ? 'dn' : '' }; }; svg.append(lab);
    const pick = (k) => { const i = at[k], r = rows[i], c = chg(r); G.forEach((g, n) => g.classList.toggle('on', n === i)); lab.textContent = c ? c.t : ''; lab.setAttribute('class', 'pct ' + (c ? c.c : '')); lab.setAttribute('x', Math.min(W - 20, X(i))); lab.setAttribute('y', Y(r.v) - 8); GT.put(read, h('b', `${fmt(r.v, d)} ${unit}`), h('span', r.full), h('span.sub', c ? [h('b', { class: c.c }, c.t), ` against ${r.pl}`] : 'Nothing earlier to compare with')); };
    const move = (e) => { const b = svg.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * W; let n = 0; at.forEach((i, k) => { if (Math.abs(X(i) - x) < Math.abs(X(at[n]) - x)) n = k; }); pick(n); }; svg.addEventListener('pointerdown', move); svg.addEventListener('pointermove', (e) => { if (e.pressure) move(e); }); pick(at.length - 1);
    return h('div.chartbox', read, svg, legend && used.size ? legend(used) : null, h('details.nums', h('summary', 'Show numbers'), h('table', h('tr', h('th', 'Period'), h('th', unit || 'Value'), h('th', 'Change')), at.map((i) => { const r = rows[i], c = chg(r); return h('tr', h('td', r.full), h('td', fmt(r.v, d)), h('td', c ? h('span', { class: c.c }, c.t) : '\u2013')); }))));
  };

  /* ---------- Drawing ---------- */
  GT.arcPath = (cx, cy, r, a, b) => { const p = (d) => { const x = d * Math.PI / 180; return `${(cx + r * Math.cos(x)).toFixed(2)} ${(cy + r * Math.sin(x)).toFixed(2)}`; }; return `M${p(a)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${p(b)}`; };
  GT.ZONES5 = [[0, 18, 'r'], [18, 36, 'y'], [36, 64, 'g'], [64, 82, 'y'], [82, 100, 'r']];
  /* the frame of every volume gauge: drawing, number, verdict. turn(p) gives the rotation of the pointer */
  GT.gaugeBox = function (pos, { value = '', unit = '', label = '', small = false, from = 0 }, vb, draw, hand, turn, c) {
    const nd = pos == null ? null : s('g', { class: 'needle', style: `transform-origin:${c[0]}px ${c[1]}px;transform:rotate(${turn(from)}deg)` }, ...hand());
    const el = h('div.gauge' + (small ? '.small' : ''), s('svg', { viewBox: vb, role: 'img', 'aria-label': `${label} volume. ${value} ${unit}` }, ...draw(), nd), h('div.gauge-val', h('b', value), unit ? h('span', unit) : null), label ? h('div.gauge-lab', { style: { '--c': pos == null ? 'var(--muted)' : GT.ZONE_CSS[GT.zoneOf(pos)] } }, label) : null);
    if (pos != null) requestAnimationFrame(() => requestAnimationFrame(() => { nd.style.transform = `rotate(${turn(clamp(pos, 0, 100))}deg)`; })); return el;
  };
})();
