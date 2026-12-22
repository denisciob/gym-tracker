/* Cockpit: read at a glance, like an instrument panel. White is the value now, cyan is what you set or aim for, green is done or right, amber needs attention. */
(function () {
  const GT = window.GT, { h, s, D, fmt, btn, icon } = GT, A = GT.arcPath, C = { r: 'var(--fill-r)', y: 'var(--fill-y)', g: 'var(--fill-g)' };
  GT.design = 'cockpit';

  const at = (p) => 150 + 2.4 * p, tip = (r, a) => [150 + r * Math.cos(a * Math.PI / 180), 150 + r * Math.sin(a * Math.PI / 180)];
  GT.gauge = (pos, o = {}) => GT.gaugeBox(pos, o, '0 0 300 226', () => {
    const w = o.thin || 13, out = GT.ZONES5.map(([a, b, k]) => s('path', { d: A(150, 150, 140, at(a) + (a ? 1.1 : 0), at(b) - (b < 100 ? 1.1 : 0)), stroke: C[k], 'stroke-width': w, fill: 'none' }));
    for (let i = 0; i <= 40; i++) { const big = i % 10 === 0, a = at(i * 2.5), [x, y] = tip(127, a), [u, v] = tip(127 - (big ? 15 : 8), a); out.push(s('path', { d: `M${x.toFixed(1)} ${y.toFixed(1)}L${u.toFixed(1)} ${v.toFixed(1)}`, stroke: 'var(--ink)', 'stroke-opacity': big ? 0.9 : 0.4, 'stroke-width': 2 })); } return out;
  }, () => [s('path', { d: 'M145 154L150 30L155 154L150 170Z', fill: 'var(--ink)' }), s('circle', { cx: 150, cy: 150, r: 10, fill: 'var(--surface)', stroke: 'var(--ink)', 'stroke-width': 2.6 })], (p) => p * 2.4 - 120, [150, 150]);
  GT.zoneBar = (pos) => h('div.zonebar', h('u'), h('i', { style: { left: GT.clamp(pos, 1, 99) + '%' } }));
  GT.periodLine = (rows, o) => GT.periodBars(rows, { ...o, rx: 0, wide: 0.62 });

  /* the week as a compass tape, today in the middle */
  const tape = () => { const t = D.key(); return h('div.tape', h('i.tp-ticks'), h('i.tp-bug'), [-3, -2, -1, 0, 1, 2, 3].map((k) => { const x = GT.dayInfoAt(D.add(t, k)); return h('button' + (x.now ? '.now' : '') + (x.did ? '.did' : ''), { type: 'button', 'aria-label': `${D.show(x.d)}, ${x.n || 'rest'}`, onclick: () => { const w = GT.S.workouts.filter((q) => q.d === x.d).pop(); GT.go(w ? '#/session/' + w.id : '#/train'); } }, h('b', D.DAYS[D.dow(x.d)]), h('span', x.n || 'Rest')); })); };
  GT.remake('today', (old) => {
    const q = GT.todayState(), p = q.tpl, { rest, ban } = GT.todayRest(old), dl = p && q.kind === 'plan' ? GT.planMus(p).dial : q.kind === 'done' ? GT.sessionDial(q.w) : null;
    const items = q.kind === 'plan' && p ? h('ul.exl', p.items.map((i) => { const x = GT.itemPlan(i); return h('li', h('span.grow', x.e.n), h('span.mutedt', `${x.sets} × ${x.reps}${x.u}`), h('b', x.kg ? GT.kg(x.kg) + ' kg' : '\u2013')); })) : null;
    return h('div.page', h('header.top.day', h('p.grow', h('b', q.day), ' ' + q.date), GT.gearBtn()), tape(), ban,
      h('section.hero', h('div.hero-t', h('div.grow', h('h1', q.title), h('p.mutedt', q.sub.replace(/^\d+ exercises?, /, '')), dl && dl.any ? h('p.verdict', { style: { color: GT.ZONE_CSS[dl.zone] } }, GT.ZONE[dl.zone] + ' volume') : null, q.light ? h('p.mutedt', q.light) : null), dl && dl.any ? GT.gauge(dl.pos, { small: true, thin: 16 }) : null), items, h('div.btns.eq', q.acts.slice(0, q.kind === 'rest' ? 2 : 1).map(([l, f], i) => btn(l, f, i || q.kind === 'rest' ? 'ghost' : ''))), q.kind === 'rest' ? null : q.acts.slice(1).map(([l, f]) => btn(l, f, 'ghost wide'))), rest);
  });

  GT.workoutSkin(({ el, here, w, now, last, cur }) => {
    if (!el._c) { el._c = 1; const fr = h('p.wlast'); el._l = fr; }
    const r = here.querySelector('tr.now'), t = last ? `Last time ${last.kg ? GT.kg(last.kg) + ' × ' : ''}${last.reps}` : ''; if (r) { const c = r.children[1]; if (c.dataset.t !== t) c.dataset.t = t; }
  });
})();
