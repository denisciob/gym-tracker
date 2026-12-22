/* Discuri: every workout has the colour of a competition plate, on every screen. With a barbell you see what to put on each side. */
(function () {
  const GT = window.GT, { h, s, D, S, fmt, btn, icon } = GT, A = GT.arcPath, C = { r: 'var(--red)', y: 'var(--yel)', g: 'var(--grn)' };
  GT.design = 'discuri';
  /* workout -> plate colour, by its place in the list of templates */
  const TONE = ['blue', 'red', 'yel', 'grn', 'vio', 'ora', 'tea'], toneAt = (i) => i < 0 ? 'gry' : TONE[i % TONE.length];
  const toneOf = (id, name) => { const l = S.templates || []; let i = l.findIndex((x) => x.id === id); if (i < 0) i = l.findIndex((x) => x.n === name); return toneAt(i); }, col = (t) => `var(--${t})`, ink = (t) => t === 'yel' || t === 'gry' ? '#17181b' : '#ffffff';
  /* calendar and history use the same colours */
  GT.kindOf = (n) => (S.templates || []).some((x) => x.n === n) ? n : 'Other'; GT.kinds = () => (S.templates || []).map((x) => x.n); GT.kindNo = (k) => { const i = GT.kinds().indexOf(k); return i < 0 ? 0 : i % 5 + 1; };

  const disc = (d) => { const r = 100, bolts = [0, 1, 2, 3, 4].map((i) => { const a = (18 + 72 * i) * Math.PI / 180; return s('circle', { cx: r + 27.5 * Math.cos(a), cy: r + 27.5 * Math.sin(a), r: 2.2, fill: '#6d737c' }); }), c = (q, f, x) => s('circle', { cx: r, cy: r, r: q, fill: f, ...x }), dk = 'rgba(0,0,0,.15)'; return s('svg', { viewBox: '0 0 200 200', class: 'disc', 'aria-hidden': 'true' }, c(98.5, 'none', { stroke: dk, 'stroke-width': 3 }), c(80, dk), c(78.5, 'var(--tone)'), c(46, dk), c(36, '#8b919b'), c(34.5, '#b9bec6'), ...bolts, c(17, '#8b919b'), c(12.5, '#17181b')); };
  const mini = (t, state) => s('svg', { viewBox: '0 0 40 40', class: 'mini', 'aria-hidden': 'true' }, s('circle', { cx: 20, cy: 20, r: 20, fill: col(t) }), s('circle', { cx: 20, cy: 20, r: 14.4, fill: 'none', stroke: 'rgba(0,0,0,.2)', 'stroke-width': 1.5 }), state === 'did' ? s('path', { d: 'M12.4 20.4L18 26L28.4 14.8', fill: 'none', stroke: ink(t), 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) : s('circle', { cx: 20, cy: 20, r: 4, fill: 'var(--bg)' }));
  const hero = (t, cls, ...kids) => h('header.phero.' + cls, { style: { '--tone': col(t), '--tink': ink(t) } }, disc(), h('div.phero-in', kids));

  /* half a plate */
  GT.gauge = (pos, o = {}) => GT.gaugeBox(pos, o, '0 0 330 181', () => [...GT.ZONES5.map(([a, b, k]) => s('path', { d: A(165, 165, 145, 180 + 1.8 * a + (a ? 0.8 : 0), 180 + 1.8 * b - (b < 100 ? 0.8 : 0)), stroke: C[k], 'stroke-width': 32, fill: 'none' })), s('path', { d: A(165, 165, 118, 180, 360), stroke: 'var(--line)', 'stroke-width': 3, fill: 'none' })], () => [s('path', { d: 'M165 0V46', stroke: 'var(--bg)', 'stroke-width': 14 }), s('path', { d: 'M165 5V44', stroke: 'var(--ink)', 'stroke-width': 7, 'stroke-linecap': 'round' })], (p) => p * 1.8 - 90, [165, 165]);
  GT.zoneBar = (pos) => h('div.zonebar', { class: pos >= 36 && pos <= 64 ? 'ok' : pos > 64 ? 'hi' : '' }, h('i', { style: { width: GT.clamp(pos, 3, 100) + '%' } }), h('u'));

  /* total volume is split by workout, in the colours of the plates */
  GT.periodLine = (rows, o = {}) => {
    const q = rows.q || {}, f = q.f || {}, split = q.metric === 'vol' && !f.m && !f.ex; if (!split) return GT.periodBars(rows, o);
    const parts = (r) => { const m = {}; S.workouts.forEach((w) => { if (w.d >= r.r[0] && w.d <= r.r[1]) { const t = toneOf(w.tpl, w.n); m[t] = (m[t] || 0) + GT.stats(w).vol; } }); const l = [...TONE, 'gry'].filter((t) => m[t]).map((t) => [m[t], col(t), t]), sum = GT.sum(l, (x) => x[0]); return Math.abs(sum - r.v) > r.v * 0.02 ? null : l; };
    return GT.periodBars(rows, { ...o, parts, wide: 0.84, legend: (u) => h('div.legend.dk', (S.templates || []).map((x, i) => [toneAt(i), x.n]).filter(([t], i, l) => u.has(t) && l.findIndex((y) => y[0] === t) === i).map(([t, n]) => h('span', mini(t), n)), u.has('gry') ? h('span', mini('gry'), 'Other') : null) });
  };

  const week = () => { const t = D.key(), w0 = D.week(t); return h('section.pweek', { 'aria-label': 'This week' }, [0, 1, 2, 3, 4, 5, 6].map((k) => { const x = GT.dayInfoAt(D.add(w0, k)), lift = x.did || x.tpl; return h('button' + (x.now ? '.now' : ''), { type: 'button', 'aria-label': `${D.show(x.d)}, ${x.n || 'rest'}`, onclick: () => { const w = S.workouts.filter((q) => q.d === x.d).pop(); GT.go(w ? '#/session/' + w.id : '#/train'); } }, h('i', lift ? mini(toneOf(x.tpl, x.n), x.did ? 'did' : '') : h('u' + (x.n ? '.run' : ''))), h('span', D.DAYS[k])); })); };
  GT.remake('today', (old) => {
    const q = GT.todayState(), t = q.kind === 'rest' ? 'gry' : toneOf(q.tpl && q.tpl.id, q.title), { ban, rest } = GT.todayRest(old);
    return h('div.page', hero(t, q.kind === 'rest' ? 'big.calm' : 'big', h('div.phero-top', h('p', q.day + ' ' + q.date), GT.gearBtn()), h('div.phero-b', h('h1', q.title), h('p', q.sub), q.light ? h('p', q.light) : null, h('div.btns.eq', q.acts.slice(0, 2).map(([l, f], i) => btn(l, f, i ? 'glass' : 'plate'))), q.acts.slice(2).map(([l, f]) => btn(l, f, 'glass wide')))), week(), ban, rest);
  });
  GT.remake('session', (old, id) => {
    const el = old(id), w = S.workouts.find((x) => x.id === id), top = el.querySelector(':scope > header.top'), fr = el.querySelector('.done-hero'), t = w && toneOf(w.tpl, w.n); if (!w) return el;
    if (fr) { fr.style.setProperty('--tone', col(t)); fr.style.setProperty('--tink', ink(t)); return el; }
    const [back, , more] = top.children; top.replaceWith(hero(t, 'mid', h('div.phero-top', back, more), h('div.phero-b', h('h1', w.n), h('p', D.show(w.d, { weekday: 'long', day: 'numeric', month: 'long' }))))); return el;
  });

  /* the loaded end of the bar */
  const PL = { 25: ['var(--red)', 104, 25, '#fff'], 20: ['var(--blue)', 104, 23, '#fff'], 15: ['var(--yel)', 98, 19, '#17181b'], 10: ['var(--grn)', 84, 16, '#fff'], 5: ['#f4f4f2', 66, 13, '#17181b'], 2.5: ['#3b3f47', 52, 10], 1.25: ['#a9afb8', 42, 8], 0.5: ['#a9afb8', 34, 7] };
  const sleeve = (list) => { const cy = 56, g = [s('rect', { x: -4, y: cy - 6, width: 70, height: 12, fill: 'var(--steel)' }), s('rect', { x: 58, y: cy - 18, width: 11, height: 36, rx: 3, fill: 'var(--steel2)' }), s('rect', { x: 70, y: cy - 10, width: 274, height: 20, rx: 3, fill: 'var(--steel)' }), s('rect', { x: 70, y: cy + 3, width: 274, height: 7, rx: 3, fill: 'var(--steel2)', 'fill-opacity': 0.5 })]; let x = 73;
    list.forEach((p) => { const [c, hh, w] = PL[p] || ['#a9afb8', 34, 7]; g.push(s('rect', { x, y: cy - hh / 2, width: w, height: hh, rx: 4.5, fill: c, stroke: 'var(--edge)', 'stroke-width': p === 5 || p === 2.5 ? 1 : 0 }), s('rect', { x: x + w - 5, y: cy - hh / 2 + 4, width: 2.4, height: hh - 8, rx: 1, fill: '#000', 'fill-opacity': 0.16 })); x += w + 3; });
    if (list.length) g.push(s('rect', { x: x + 1, y: cy - 16, width: 15, height: 32, rx: 4, fill: 'var(--ink)' })); return s('svg', { viewBox: '0 0 344 112', class: 'sleeve', role: 'img', 'aria-label': 'Each side: ' + (list.join(', ') || 'no plates') }, g); };
  GT.workoutSkin(({ el, here, w, it, e, cur, last }) => {
    const cols = here.querySelectorAll('thead th').length - 1; here.querySelectorAll('.sets td[colspan]').forEach((c) => { if (c.colSpan > cols) c.colSpan = cols; }); // one column is hidden here
    const t = toneOf(w.tpl, w.n), top = el.querySelector('.wtop'); if (top.dataset.t !== t) { top.dataset.t = t; top.style.setProperty('--tone', col(t)); top.style.setProperty('--tink', ink(t)); GT.barColor(getComputedStyle(document.documentElement).getPropertyValue('--' + t).trim()); }
    const bar = e.eq === 'Barbell' && !e.t && !/smith/i.test(e.n), kg = cur ? cur.kg : null, pl = bar && kg != null && kg >= S.settings.bar ? GT.plates(kg) : null, ls = last ? `Last time ${last.kg ? GT.kg(last.kg) + ' × ' : ''}${last.reps}` : '', key = JSON.stringify([ls, pl && pl.out, pl && pl.rest]); let b = here.querySelector('.load'); if (b && b.dataset.k === key) return; if (b) b.remove(); if (!ls && !pl) return;
    const c = {}; if (pl) pl.out.forEach((p) => { c[p] = (c[p] || 0) + 1; }); b = h('div.load', { 'data-k': key }, pl ? sleeve(pl.out) : null, h('div.load-t', h('span', ls), pl ? h('b', pl.out.length ? [h('small', 'Each side '), Object.entries(c).sort((x, y) => y[0] - x[0]).map(([p, n]) => (n > 1 ? n + ' × ' : '') + GT.kg(+p)).join(' + ') + ' kg'] : 'Just the bar') : null)); here.insertBefore(b, here.querySelector('.sets'));
  });
  GT.remake('train', (old, tab) => { const el = old(tab); el.querySelectorAll('.swipe').forEach((x, i) => { const r = x.querySelector('.row'); if ((S.templates || [])[i] && r) r.prepend(mini(toneAt(i))); }); return el; });
  addEventListener('hashchange', () => { if (!location.hash.startsWith('#/workout')) GT.barColor(); });
})();
