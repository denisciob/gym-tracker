/* Anatomie: the body comes first. You see what a workout trains, what the week covered and what is left behind. */
(function () {
  const GT = window.GT, { h, s, D, S, fmt, btn, icon } = GT, A = GT.arcPath, C = { r: 'var(--red)', y: 'var(--fill-am)', g: 'var(--good)' };
  GT.design = 'anatomie';

  GT.gauge = (pos, o = {}) => { const sm = o.small || o.from != null; return GT.gaugeBox(pos, o, '0 0 310 164', () => GT.ZONES5.map(([a, b, k]) => { const g = sm ? 2.4 : 1.7; return s('path', { d: A(155, 155, 141, 180 + 1.8 * (a + (a ? g : 0)), 180 + 1.8 * (b - (b < 100 ? g : 0))), stroke: C[k], 'stroke-width': sm ? 20 : 10, 'stroke-linecap': 'round', fill: 'none' }); }),
    () => [s('circle', { cx: 155, cy: 14, r: sm ? 23 : 13, fill: 'var(--surface)' }), s('circle', { cx: 155, cy: 14, r: sm ? 15 : 8.5, fill: 'var(--ink)' })], (p) => p * 1.8 - 90, [155, 155]); };
  GT.zoneBar = (pos) => h('div.zonebar', { class: pos >= 36 && pos <= 64 ? 'ok' : pos > 64 ? 'hi' : '' }, h('i', { style: { width: GT.clamp(pos, 3, 100) + '%' } }), h('u'));

  /* how strongly a muscle is lit: by its share of the most trained one */
  const shade = (mus) => { const mx = Math.max(...Object.values(mus), 1); return (m) => { const v = (mus[m] || 0) / mx; return v >= 0.72 ? 'var(--m3)' : v >= 0.42 ? 'var(--m2)' : v >= 0.12 ? 'var(--m1)' : null; }; };
  const sideOf = { quads: 'f', chest: 'f', abs: 'f', biceps: 'f', frontdelt: 'f', sidedelt: 'f', glutes: 'b', hams: 'b', lats: 'b', upperback: 'b', triceps: 'b', reardelt: 'b', lowback: 'b', traps: 'b', calves: 'b' };
  /* the body with the main muscles named beside it */
  const figure = (mus, dir) => {
    const top = Object.keys(sideOf).filter((m) => (dir[m] || 0) >= 1).sort((a, b) => mus[b] - mus[a]), l = (k) => top.filter((m) => sideOf[m] === k).slice(0, 3), Y = { traps: 60, frontdelt: 82, sidedelt: 90, chest: 100, biceps: 118, reardelt: 84, upperback: 100, lats: 128, triceps: 116, abs: 146, lowback: 152, glutes: 194, quads: 226, hams: 242, calves: 320 }, NM = { hams: 'Hams', frontdelt: 'Front delts', sidedelt: 'Side delts', reardelt: 'Rear delts', upperback: 'Upper back', lowback: 'Lower back' };
    const side = (k) => { const x = l(k).sort((a, b) => Y[a] - Y[b]); let last = -99; return h('div.fig-l.' + k, x.map((m) => { const y = Math.max(last + 44, (Y[m] - 4) / 392 * 301 - 18); last = y; return h('p', { style: { top: y + 'px' } }, h('span', NM[m] || GT.MUSCLES[m]), h('b', fmt(mus[m], 1) + (mus[m] === 1 ? ' set' : ' sets'))); })); };
    return h('div.fig', side('f'), GT.bodyMap(shade(mus)), side('b'));
  };
  GT.remake('today', (old) => {
    const q = GT.todayState(), { ban, rest } = GT.todayRest(old), wk = () => { const x = GT.musBetween(D.add(q.t, -6), q.t); return [x.mus, x.direct]; };
    let mus, dir; if (q.kind === 'done') { const x = GT.stats(q.w); mus = x.mus; dir = x.direct; } else if (q.tpl) { const x = GT.planMus(q.tpl); mus = x.mus; dir = x.dir; } else if (q.next) { const x = GT.planMus(q.next); mus = x.mus; dir = x.dir; } else [mus, dir] = wk();
    const has = Object.keys(mus).length > 0, ex = q.kind === 'plan' && q.tpl ? h('ul.exl', q.tpl.items.slice(0, q.tpl.items.length > 5 ? 4 : 5).map((i) => { const x = GT.itemPlan(i); return h('li', h('span.grow', x.e.n), h('span', `${x.kg ? GT.kg(x.kg) + ' kg × ' : ''}${x.reps}${x.u}`)); }), q.tpl.items.length > 5 ? h('li', h('span', { style: { color: 'var(--muted)' } }, `and ${q.tpl.items.length - 4} more`)) : null) : null;
    return h('div.page', h('section.ahero' + (has ? '' : '.none'), h('header.top', h('div.grow', h('p', q.day + ' ' + q.date), h('h1', q.title), q.kind === 'plan' ? null : h('p.sub', q.sub)), GT.gearBtn()), has ? figure(mus, dir) : null), h('section.asheet', q.kind === 'plan' ? h('div.asum', h('b', `${GT.pl(q.tpl.items.length, 'exercise')}, ${GT.pl(GT.sum(q.tpl.items, (i) => i.sets), 'set')}`), h('span', `about ${GT.planMins(q.tpl)} min`)) : null, ex, q.light ? h('p.mutedt', q.light) : null, h('div.btns.eq', q.acts.slice(0, 2).map(([l, f], i) => btn(l, f, i ? 'ghost' : ''))), q.acts.slice(2).map(([l, f]) => btn(l, f, 'ghost wide'))), ban, rest);
  });
  GT.remake('session', (old, id) => {
    const el = old(id), w = S.workouts.find((x) => x.id === id); if (!w) return el; const st = GT.stats(w), g = [...el.querySelectorAll('.card')].find((c) => c.querySelector('.gauge')); if (g) g.insertBefore(h('div.sbody', GT.bodyMap(shade(st.mus))), g.querySelector('.stats') || g.lastElementChild); return el;
  });

  GT.workoutSkin(({ here, it, e, now, last, rows }) => {
    const hd = here.querySelector('.exh'); if (!hd.querySelector('.wmap')) { const m = GT.bodyMap((x) => e.p.includes(x) ? 'var(--m3)' : e.s.includes(x) ? 'var(--m1)' : null); m.classList.add('wmap'); hd.append(m); }
    const r = rows[now]; if (r) { const t = last ? `Last time ${last.kg ? GT.kg(last.kg) + ' × ' : ''}${last.reps}` : 'First time with this set', c = r.children[1]; if (c.dataset.t !== t) c.dataset.t = t; }
    const n = GT.clamp(rows.length, 3, 5), b = here.querySelector('.sets'); b.style.setProperty('--grid', `repeat(${n * 2}, 1fr)`); b.style.setProperty('--half', 'span ' + n); b.classList.toggle('many', rows.length > 4);
  }, { pick: true });
})();
