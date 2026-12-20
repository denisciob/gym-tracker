/* Hand-drawn SVG: dial, bars, lines, muscle map, plates, level bar. */
(function () {
  const GT = window.GT, { h, s, fmt, clamp } = GT;

  const pol = (cx, cy, r, deg) => { const a = (180 - deg) * Math.PI / 180; return [cx + r * Math.cos(a), cy - r * Math.sin(a)]; };
  const arc = (cx, cy, r, a, b) => { const [x1, y1] = pol(cx, cy, r, a), [x2, y2] = pol(cx, cy, r, b); return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`; };
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const RED = [209, 43, 58], YEL = [240, 180, 20], GRN = [31, 158, 90];
  function dialColor(p) { const st = [[0, RED], [14, RED], [27, YEL], [40, GRN], [60, GRN], [73, YEL], [88, RED], [100, RED]]; for (let i = 1; i < st.length; i++) if (p <= st[i][0]) { const [a, ca] = st[i - 1], [b, cb] = st[i]; return `rgb(${mix(ca, cb, (p - a) / (b - a || 1))})`; } return `rgb(${RED})`; }
  GT.dialColor = dialColor;

  /* Semicircular dial. pos 0..100 or null */
  GT.gauge = function (pos, { value = '', unit = '', label = '', small = false, from = 0 } = {}) {
    const W = 300, cx = 150, cy = 150, r = 118, g = s('g'), n = 90;
    for (let i = 0; i < n; i++) g.append(s('path', { d: arc(cx, cy, r, i * 2, (i + 1) * 2 + (i < n - 1 ? 0.4 : 0)), stroke: dialColor((i + 0.5) / n * 100), 'stroke-width': 24, fill: 'none' }));
    const tick = [18, 36, 64, 82].map((p) => { const [a, b] = pol(cx, cy, r - 16, p * 1.8), [c, d] = pol(cx, cy, r + 16, p * 1.8); return s('line', { x1: a, y1: b, x2: c, y2: d, stroke: 'var(--surface)', 'stroke-width': 3 }); });
    const needle = s('g', { class: 'needle', style: `transform-origin:${cx}px ${cy}px;transform:rotate(${from * 1.8 - 90}deg)` }, s('path', { d: `M${cx - 5} ${cy}L${cx} ${cy - r + 4}L${cx + 5} ${cy}Z`, fill: 'var(--ink)' }), s('circle', { cx, cy, r: 9, fill: 'var(--ink)' }), s('circle', { cx, cy, r: 3.5, fill: 'var(--surface)' }));
    const el = h('div.gauge' + (small ? '.small' : ''), s('svg', { viewBox: `0 0 ${W} 166`, role: 'img', 'aria-label': `${label} volume. ${value} ${unit}` }, g, ...tick, pos == null ? null : needle),
      h('div.gauge-val', h('b', value), unit ? h('span', unit) : null), label ? h('div.gauge-lab', { style: { '--c': pos == null ? 'var(--muted)' : GT.ZONE_CSS[GT.zoneOf(pos)] } }, label) : null);
    if (pos != null) requestAnimationFrame(() => requestAnimationFrame(() => { needle.style.transform = `rotate(${clamp(pos, 0, 100) * 1.8 - 90}deg)`; }));
    return el;
  };
  /* thin horizontal version for one muscle */
  GT.zoneBar = function (pos) {
    const stops = [0, 14, 27, 40, 60, 73, 88, 100].map((p) => `${dialColor(p)} ${p}%`).join(',');
    return h('div.zonebar', { style: { '--g': `linear-gradient(90deg,${stops})` } }, h('i', { style: { left: clamp(pos, 1, 99) + '%' } }));
  };

  const nice = (m) => { if (m <= 0) return 1; const e = Math.pow(10, Math.floor(Math.log10(m))); for (const k of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (k * e >= m) return k * e; return 10 * e; };
  const ax = (v) => v >= 1e6 ? fmt(v / 1e6, 1) + 'M' : v >= 10000 ? fmt(v / 1000, 1) + 'k' : fmt(v, v < 10 ? 1 : 0);

  const gridY = (svg, W, L, R, max, y) => [0, 0.5, 1].forEach((k) => svg.append(s('line', { x1: L, x2: W - R, y1: y(max * k), y2: y(max * k), class: k ? 'grid' : 'axis' }), s('text', { x: L - 5, y: y(max * k) + 3.5, class: 'tick', 'text-anchor': 'end' }, ax(max * k))));
  const colPath = (x, w, v, y, y0) => { const yy = y(v), rr = Math.min(4, y0 - yy, w / 2); return `M${x} ${y0}V${yy + rr}Q${x} ${yy} ${x + rr} ${yy}H${x + w - rr}Q${x + w} ${yy} ${x + w} ${yy + rr}V${y0}Z`; };
  const pct = (v, p) => { const x = Math.round((v / p - 1) * 100); return { t: `${x > 0 ? '+' : ''}${fmt(x)}%`, c: x > 0 ? 'up' : x < 0 ? 'dn' : '' }; };

  /* Line over days, weeks, months or years. rows: GT.series. Tapping a point shows its value on top and, next to the point, the change since the moment before.
     A period that is still running is an empty circle on a dotted line, so it does not read as a drop. */
  GT.periodLine = function (rows, { unit = '', d = 0 } = {}) {
    const W = 340, H = 206, L = 36, R = 8, T = 28, B = 42, y0 = H - B, bw = (W - L - R) / rows.length, X = (i) => L + bw * (i + 0.5), at = rows.map((r, i) => i).filter((i) => rows[i].v != null);
    if (!at.length) return h('p.empty', 'No data for this choice yet.');
    const max = nice(Math.max(...at.map((i) => rows[i].v))), Y = (v) => y0 - v / max * (y0 - T), chg = (r) => r.v != null && r.p > 0 ? pct(r.v, r.p) : null;
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart tap', role: 'img', 'aria-label': 'Line chart. The numbers are in the table below.' }), open = !!rows[at[at.length - 1]].open, pt = (i) => `${X(i).toFixed(1)} ${Y(rows[i].v).toFixed(1)}`, full = open ? at.slice(0, -1) : at, path = 'M' + full.map(pt).join('L');
    gridY(svg, W, L, R, max, Y); if (full.length > 1) svg.append(s('path', { d: `${path}L${X(full[full.length - 1])} ${y0}L${X(full[0])} ${y0}Z`, class: 'area' }), s('path', { d: path, class: 'line', pathLength: 1 }));
    if (open && full.length) svg.append(s('path', { d: `M${pt(full[full.length - 1])}L${pt(at[at.length - 1])}`, class: 'line open' }));
    const ticks = rows.map((r, i) => s('text', { x: X(i), y: H - 7, class: 'tick', 'text-anchor': 'middle' }, r.l)), dots = at.map((i) => s('circle', { cx: X(i), cy: Y(rows[i].v), r: 4.5, class: 'cur' + (rows[i].open ? ' open' : '') })), lab = s('text', { class: 'pct', 'text-anchor': 'middle' }), read = h('div.readout.big'); svg.append(...ticks, ...dots, lab);
    const pick = (k) => {
      const i = at[k], r = rows[i], c = chg(r), y = Y(r.v), a = k ? rows[at[k - 1]].v : null, b = k < at.length - 1 ? rows[at[k + 1]].v : null;
      ticks.forEach((t, n) => t.classList.toggle('on', n === i)); dots.forEach((o, n) => o.setAttribute('r', n === k ? 7 : 4.5));
      /* peaks carry the label above, dips below; on a slope it goes above, on the side the line is not coming from */
      const dip = (a == null || a > r.v) && (b == null || b > r.v) && (a != null || b != null), peak = (a == null || a <= r.v) && (b == null || b <= r.v), dx = dip || peak ? 0 : a < r.v ? -15 : 15;
      lab.textContent = c ? c.t : ''; lab.setAttribute('class', 'pct ' + (c ? c.c : '')); lab.setAttribute('x', Math.min(W - 20, Math.max(L + 16, X(i) + dx))); lab.setAttribute('y', dip ? y + 22 : y - 13);
      GT.put(read, h('b', `${fmt(r.v, d)} ${unit}`), h('span', r.full), h('span.sub', c ? [h('b', { class: c.c }, c.t), ` against ${r.pl}`] : 'Nothing earlier to compare with'));
    };
    const move = (e) => { const b = svg.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * W; let n = 0; at.forEach((i, k) => { if (Math.abs(X(i) - x) < Math.abs(X(at[n]) - x)) n = k; }); pick(n); };
    svg.addEventListener('pointerdown', move); svg.addEventListener('pointermove', (e) => { if (e.pressure) move(e); }); pick(at.length - 1);
    return h('div.chartbox', read, svg, h('details.nums', h('summary', 'Show numbers'), h('table', h('tr', h('th', 'Period'), h('th', unit || 'Value'), h('th', 'Change')), at.map((i) => { const r = rows[i], c = chg(r); return h('tr', h('td', r.full), h('td', fmt(r.v, d)), h('td', c ? h('span', { class: c.c }, c.t) : '–')); }))));
  };

  /* One exercise over time: height is the weight, the number in the circle is the reps. Without any weight (pull-ups, hangs) height is the reps.
     The last 13 or so sessions fit; older ones are a swipe away. */
  GT.repTime = function (id) {
    const e = GT.ex(id), P = GT.topSets(id).slice(-80), n = P.length; if (!n) return h('p.empty', 'No sets logged for this exercise yet.');
    const u = e.t === 'time' ? 's' : e.t === 'dist' ? 'm' : 'reps', one = (x) => x === 1 && u === 'reps' ? 'rep' : u, bare = P.every((q) => !q.kg), name = (kg) => kg ? 'with ' + GT.kgText(id, kg) : bare ? '' : e.bw ? 'body weight' : 'no weight', day = (d) => D.show(d, { weekday: 'short', day: 'numeric', month: 'short', year: D.year(d) === D.year(D.key()) ? undefined : 'numeric' }), D = GT.D;
    const val = (q) => bare ? q.reps : q.kg, ws = [...new Set(P.map(val))].sort((a, b) => a - b), lo = ws[0], hi = ws[ws.length - 1];
    const A = 40, V = 300, T = 34, H = hi === lo ? 116 : 212, y0 = H - 44, step = n > 13 ? 22.5 : Math.min(44, (V - 28) / Math.max(1, n - 1)), U = Math.max(V, 28 + step * (n - 1)), X = (i) => 14 + step * i;
    const Y = (kg) => hi === lo ? (T + y0) / 2 : T + (e.as ? kg - lo : hi - kg) / (hi - lo) * (y0 - T);
    const axis = s('svg', { viewBox: `0 0 ${A} ${H}`, class: 'chart', style: 'width:100%' }, s('text', { x: A - 6, y: 11, class: 'tick', 'text-anchor': 'end' }, bare ? u : 'kg')), svg = s('svg', { viewBox: `0 0 ${U} ${H}`, class: 'chart', role: 'group', 'aria-label': 'Weight and reps in each session', style: `width:${U / V * 100}%` });
    let used = []; [hi, lo, ...ws].forEach((kg) => { if (used.some((k) => Math.abs(Y(k) - Y(kg)) < (ws.length > 6 ? 28 : 15))) return; used.push(kg); axis.append(s('text', { x: A - 6, y: Y(kg) + 4, class: 'tick', 'text-anchor': 'end' }, kg || !e.bw || bare ? GT.kg(kg) : 'Body')); svg.append(s('line', { x1: 0, x2: U, y1: Y(kg), y2: Y(kg), class: 'grid' })); });
    svg.append(s('path', { class: 'steps', d: 'M' + P.map((q, i) => `${X(i).toFixed(1)} ${Y(val(q)).toFixed(1)}`).join('L') }));
    let lx = -99; P.forEach((q, i) => { if (i && q.d.slice(0, 7) === P[i - 1].d.slice(0, 7)) return; if (X(i) - lx < 30) return; lx = X(i); svg.append(s('text', { x: X(i), y: H - 8, class: 'tick', 'text-anchor': i || n === 1 ? 'middle' : 'start', dx: i || n === 1 ? 0 : -10 }, D.show(q.d, { month: 'short' }))); });
    const read = h('div.readout.big'), dots = [];
    const pick = (i) => {
      const q = P[i], b = P[i - 1], dk = b ? +(q.kg - b.kg).toFixed(2) : 0, dr = b ? q.reps - b.reps : 0, sg = (x) => x > 0 ? '+' : '-', good = e.as ? dk < 0 : dk > 0;
      dots.forEach((o, k) => o.classList.toggle('on', k === i));
      GT.put(read, h('b', `${q.reps} ${one(q.reps)}`), h('span', name(q.kg)), h('span.sub', day(q.d) + '. ', !b ? 'Your first session here' : dk ? [h('b', { class: good ? 'up' : 'dn' }, `${sg(dk)}${GT.kg(Math.abs(dk))} kg`), dr ? ` and ${sg(dr)}${Math.abs(dr)} ${one(Math.abs(dr))}` : '', ' since last time'] : dr ? [h('b', { class: dr > 0 ? 'up' : 'dn' }, `${sg(dr)}${Math.abs(dr)} ${one(Math.abs(dr))}`), ' since last time'] : 'Same as last time'));
    };
    P.forEach((q, i) => { const o = s('g', { class: 'rep', onclick: () => pick(i) }, s('rect', { x: X(i) - step / 2, y: 0, width: step, height: H, fill: 'transparent' }), s('circle', { cx: X(i), cy: Y(val(q)), r: 10.5 }), s('text', { x: X(i), y: Y(val(q)) + 4, 'text-anchor': 'middle', style: q.reps > 99 ? 'font-size:9.5px' : null }, q.reps)); dots.push(o); svg.append(o); });
    pick(n - 1); const sc = h('div.reps-x', svg), box = h('div.chartbox', read, h('div.reps', h('div', axis), sc), h('p.mutedt', `${bare ? `The ${u === 'reps' ? 'most reps' : u === 's' ? 'longest time' : 'longest distance'} of each session.` : `Height is the weight, the number is the ${u === 'reps' ? 'reps' : u === 's' ? 'seconds' : 'metres'} of your best set.`}${e.as ? ' The weight is assistance, so the line climbs as you need less.' : ''}${n > 13 ? ' Swipe for older sessions.' : ''}`));
    requestAnimationFrame(() => { sc.scrollLeft = sc.scrollWidth; }); return box;
  };

  /* Pairs of bars, a value next to its target. rows: [{l, full, v, p, pl}] */
  GT.bars = function (rows, { unit = '', d = 0, prevName, nowName } = {}) {
    const W = 340, H = 178, L = 34, B = 22, T = 10, pw = W - L - 4, y0 = H - B, max = nice(Math.max(...rows.map((r) => Math.max(r.v, r.p)), 0)), y = (v) => y0 - v / max * (y0 - T), bw = pw / rows.length, w = Math.min(13, bw * 0.36);
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart' }), read = h('div.readout'), groups = [], bar = (x, v, cls) => v > 0 ? s('path', { class: cls, d: colPath(x, w, v, y, y0) }) : null; gridY(svg, W, L, 4, max, y);
    const pick = (i) => { const r = rows[i]; groups.forEach((g, k) => g.classList.toggle('on', k === i)); GT.put(read, h('b', `${fmt(r.v, d)} ${unit}`), h('span', r.full), h('span.sub', `${fmt(r.p, d)} ${unit} ${r.pl}${r.p ? `, ${pct(r.v, r.p).t}` : ''}`)); };
    rows.forEach((r, i) => { const cx = L + bw * (i + 0.5), g = s('g', { class: 'bgrp', onclick: () => pick(i) }, s('rect', { x: L + bw * i, y: T, width: bw, height: H - T, fill: 'transparent' }), bar(cx - w - 1, r.p, 'bprev'), bar(cx + 1, r.v, 'bnow'), s('text', { x: cx, y: H - 7, class: 'tick', 'text-anchor': 'middle' }, r.l)); groups.push(g); svg.append(g); });
    let last = rows.length - 1; while (last > 0 && !rows[last].v) last--; pick(rows[last].v ? last : rows.length - 1);
    return h('div.chartbox', read, svg, h('div.legend', h('span', h('i.k1'), nowName), h('span', h('i.k2'), prevName)), h('details.nums', h('summary', 'Show numbers'), h('table', h('tr', h('th', 'Period'), h('th', nowName), h('th', prevName)), rows.map((r) => h('tr', h('td', r.full), h('td', fmt(r.v, d)), h('td', fmt(r.p, d)))))));
  };

  /* pts: [{d:'YYYY-MM-DD', v}], line2 optional dots, target optional */
  GT.line = function (pts, { unit = '', d = 1, dots = null, target = null, targetName = 'Goal', area = true, dotName = 'Each day', lineName = 'Average' } = {}) {
    if (pts.length < 2) return h('p.empty', 'Two entries are needed to draw a line.');
    const W = 340, H = 170, L = 38, B = 22, T = 12, R = 10, x0 = GT.D.parse(pts[0].d).getTime(), x1 = GT.D.parse(pts[pts.length - 1].d).getTime() || x0 + 1;
    const all = pts.map((p) => p.v).concat(dots ? dots.map((p) => p.v) : [], target != null ? [target] : []); let lo = Math.min(...all), hi = Math.max(...all); const pad = (hi - lo) * 0.12 || Math.max(1, hi * 0.03); lo -= pad; hi += pad;
    const X = (k) => L + (GT.D.parse(k).getTime() - x0) / (x1 - x0 || 1) * (W - L - R), Y = (v) => T + (hi - v) / (hi - lo) * (H - T - B), svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart' });
    for (let i = 0; i < 3; i++) { const v = lo + (hi - lo) * (i + 0.5) / 3; svg.append(s('line', { x1: L, x2: W - R, y1: Y(v), y2: Y(v), class: 'grid' }), s('text', { x: L - 5, y: Y(v) + 3.5, class: 'tick', 'text-anchor': 'end' }, fmt(v, hi - lo < 6 ? 1 : 0))); }
    const path = pts.map((p, i) => `${i ? 'L' : 'M'}${X(p.d).toFixed(1)} ${Y(p.v).toFixed(1)}`).join('');
    if (area && !dots) svg.append(s('path', { d: `${path}L${X(pts[pts.length - 1].d)} ${H - B}L${L} ${H - B}Z`, class: 'area' }));
    if (dots) dots.forEach((p) => svg.append(s('circle', { cx: X(p.d), cy: Y(p.v), r: 2.4, class: 'dot2' })));
    if (target != null) svg.append(s('line', { x1: L, x2: W - R, y1: Y(target), y2: Y(target), class: 'target' }), s('text', { x: W - R, y: Y(target) - 5, class: 'tick', 'text-anchor': 'end' }, `${targetName} ${fmt(target, d)}`));
    svg.append(s('path', { d: path, class: 'line', pathLength: 1 }));
    const cur = s('circle', { r: 4.5, class: 'cur' }), vl = s('line', { y1: T, y2: H - B, class: 'cross' }), read = h('div.readout'); svg.append(vl, cur);
    const pick = (i) => { const p = pts[i]; cur.setAttribute('cx', X(p.d)); cur.setAttribute('cy', Y(p.v)); vl.setAttribute('x1', X(p.d)); vl.setAttribute('x2', X(p.d)); GT.put(read, h('b', `${fmt(p.v, d)} ${unit}`), h('span', GT.D.show(p.d, { day: 'numeric', month: 'short', year: 'numeric' })), p.note ? h('span.sub', p.note) : null); };
    const f = (o) => ({ day: 'numeric', month: 'short', ...o });
    svg.append(s('text', { x: L, y: H - 6, class: 'tick' }, GT.D.show(pts[0].d, f())), s('text', { x: W - R, y: H - 6, class: 'tick', 'text-anchor': 'end' }, GT.D.show(pts[pts.length - 1].d, f())));
    const move = (e) => { const b = svg.getBoundingClientRect(), x = ((e.touches ? e.touches[0] : e).clientX - b.left) / b.width * W; let bi = 0, bd = 1e9; pts.forEach((p, i) => { const q = Math.abs(X(p.d) - x); if (q < bd) { bd = q; bi = i; } }); pick(bi); };
    svg.addEventListener('pointerdown', move); svg.addEventListener('pointermove', (e) => { if (e.pressure || e.pointerType === 'mouse') move(e); }); pick(pts.length - 1);
    return h('div.chartbox', read, svg, dots ? h('div.legend', h('span', h('i.k1'), lineName), h('span', h('i.k3'), dotName)) : null);
  };
  GT.spark = function (vals, w = 64, H = 22) {
    if (vals.length < 2) return null; const lo = Math.min(...vals), hi = Math.max(...vals), y = (v) => 2 + (hi - v) / (hi - lo || 1) * (H - 4);
    return s('svg', { viewBox: `0 0 ${w} ${H}`, class: 'spark', width: w, height: H }, s('path', { d: vals.map((v, i) => `${i ? 'L' : 'M'}${(i / (vals.length - 1) * (w - 6) + 3).toFixed(1)} ${y(v).toFixed(1)}`).join('') }), s('circle', { cx: w - 3, cy: y(vals[vals.length - 1]), r: 2.5 }));
  };
  GT.ring = function (p, inner, color = 'var(--accent)') { const r = 46, c = 2 * Math.PI * r; return h('div.ring', s('svg', { viewBox: '0 0 108 108' }, s('circle', { cx: 54, cy: 54, r, class: 'rt' }), p > 0.005 && s('circle', { cx: 54, cy: 54, r, class: 'rv', stroke: color, 'stroke-dasharray': `${clamp(p, 0, 1) * c} ${c}`, transform: 'rotate(-90 54 54)' })), h('div', inner)); };

  /* ---------- Muscle map, drawn for this app. Left half only, mirrored ---------- */
  const F = {
    neck: ['M90 50L100 53L100 61L87 61Z'], traps: ['M86 59L70 69L93 69L96 62Z'],
    frontdelt: ['M69 71C57 72 50 82 49 97C57 94 64 88 69 79Z'], sidedelt: ['M55 73C46 78 43 90 44 104L48 99C48 88 51 79 57 72Z'],
    chest: ['M98 73L73 72C67 79 64 88 65 97C70 108 86 111 98 104Z'],
    biceps: ['M48 102C43 112 41 124 44 135C48 139 55 138 58 132C61 121 62 109 61 98C57 98 52 99 48 102Z'],
    forearms: ['M43 140C37 153 34 168 33 186C37 189 42 188 45 185C51 171 57 155 58 139C53 143 47 143 43 140Z'],
    abs: ['M98 109C91 111 85 113 83 116L84 127L98 127Z', 'M84 130L85 143L98 143L98 130Z', 'M85 146L86 158L98 158L98 146Z', 'M86 161C88 170 93 177 98 180L98 161Z', 'M80 115C74 113 69 109 67 106C68 126 70 148 74 162L83 166Z'],
    abductors: ['M73 167C68 176 65 187 65 199L73 190L80 171Z'], adductors: ['M98 186L98 236C92 226 87 208 85 193Z'],
    quads: ['M81 178L75 193C67 201 64 214 65 229L72 250C76 232 80 205 81 178Z', 'M82 190C83 210 79 236 74 254L78 274C83 277 89 275 92 270C97 256 98 247 96 238C90 226 85 208 82 190Z'],
    calves: ['M76 294C71 307 70 324 74 344L78 366L88 366C91 344 95 319 92 295C87 298 81 298 76 294Z']
  };
  const K = {
    neck: ['M90 48L100 48L100 58L88 60Z'], traps: ['M98 60L98 120C91 106 87 94 83 84L69 73C79 69 87 65 90 61Z'],
    reardelt: ['M67 74C55 75 47 85 47 101C56 98 65 91 73 81Z'], upperback: ['M75 82L81 86C86 99 91 111 96 124L96 127C87 121 74 113 68 101C70 93 73 87 75 82Z'],
    lats: ['M67 104C74 116 86 125 96 131L96 148C90 154 84 158 78 162C71 147 67 124 67 104Z'],
    triceps: ['M48 103C42 113 41 126 44 137C49 141 56 139 59 133C62 122 65 108 64 97C59 99 53 101 48 103Z'],
    forearms: ['M43 141C37 154 34 169 33 186C37 189 42 188 45 185C51 171 57 156 58 139C53 144 47 144 43 141Z'],
    lowback: ['M98 135L98 174C92 172 86 169 80 165C87 161 93 156 98 150Z'],
    abductors: ['M77 166C71 170 68 177 66 188C70 182 74 177 79 172Z'], glutes: ['M98 178C91 174 82 171 78 175C69 185 65 198 68 209C76 217 90 217 98 209Z'],
    hams: ['M68 214C66 232 69 254 75 272C80 274 82 260 82 246L82 220C77 220 72 218 68 214Z', 'M85 220L85 250C85 262 88 273 92 270C97 252 98 232 97 215C94 218 89 220 85 220Z'],
    calves: ['M76 282C69 295 68 313 73 330C78 334 82 326 82 312L82 287Z', 'M85 287L85 314C85 328 88 334 90 330C94 314 96 298 92 281C90 284 88 286 85 287Z', 'M77 338L89 338L87 368L80 368Z']
  };
  const BODY = ['M100 8C89 8 83 18 84 29C85 40 92 49 100 49Z', 'M34 190C30 196 29 204 32 211C36 214 41 212 42 206L44 189Z', 'M77 277C75 282 75 288 77 291C82 295 88 295 92 291C94 286 93 279 92 274C87 279 82 279 77 277Z', 'M78 369L88 369C90 375 91 380 90 385C86 390 74 391 70 388C71 381 75 375 78 369Z'];
  const BK = ['M100 8C89 8 83 18 84 29C85 38 90 45 100 46Z', BODY[1], 'M78 370L88 370C90 376 91 381 90 386C86 390 75 391 72 388C73 381 76 376 78 370Z'];
  /* col(m) -> css colour or null; onpick(m) */
  GT.bodyMap = function (col, onpick, sides = ['front', 'back']) {
    const draw = (side) => {
      const set = side === 'front' ? F : K, half = () => s('g', null, (side === 'front' ? BODY : BK).map((d) => s('path', { d, class: 'skin' })), Object.keys(set).flatMap((m) => set[m].map((d) => { const c = col(m); return s('path', { d, class: 'mus', fill: c || 'var(--mus)', onclick: onpick ? () => onpick(m) : null, 'data-m': m }, s('title', null, GT.MUSCLES[m])); })));
      const R = half(); R.setAttribute('transform', 'translate(200 0) scale(-1 1)'); return s('svg', { viewBox: '24 4 152 392', class: 'body', role: 'img', 'aria-label': side + ' view' }, half(), R);
    };
    return h('div.bodymap', sides.map((x) => h('figure', draw(x), h('figcaption', x === 'front' ? 'Front' : 'Back'))));
  };
  /* Small picture for exercises without a photo: the trained muscle, lit, on the side of the body where it is. [x, y, width] of the part shown */
  const WIN = { neck: [52, 14, 96], traps: [44, 44, 112], chest: [42, 48, 116], frontdelt: [42, 44, 116], sidedelt: [42, 44, 116], biceps: [36, 72, 128], forearms: [26, 98, 148], abs: [42, 92, 116], abductors: [40, 150, 120], adductors: [44, 166, 112], quads: [44, 176, 112], calves: [44, 284, 112], reardelt: [42, 46, 116], upperback: [42, 54, 116], lats: [42, 82, 116], triceps: [36, 72, 128], lowback: [44, 112, 112], glutes: [44, 148, 112], hams: [44, 198, 112] };
  GT.exThumb = (ex, cls = 'pic') => {
    const p = WIN[ex.p[0]] ? ex.p[0] : 'abs', side = ['reardelt', 'upperback', 'lats', 'lowback', 'triceps', 'glutes', 'hams', 'traps', 'calves'].includes(p) ? 'back' : 'front', svg = GT.bodyMap((m) => ex.p.includes(m) ? 'var(--accent)' : ex.s.includes(m) ? 'var(--accent-soft)' : null, null, [side]).querySelector('svg'), [x, y, w] = WIN[p];
    svg.setAttribute('viewBox', `${x} ${y} ${w} ${Math.round(w * 46 / 60)}`); svg.setAttribute('aria-hidden', 'true'); svg.querySelectorAll('title').forEach((t) => t.remove()); return h('span.' + cls + '.mzoom', svg);
  };
  GT.exMap = (ex) => { const onlyBack = ['reardelt', 'upperback', 'lats', 'lowback', 'triceps', 'glutes', 'hams']; return GT.bodyMap((m) => ex.p.includes(m) ? 'var(--accent)' : ex.s.includes(m) ? 'var(--accent-soft)' : null, null, ex.p.some((m) => onlyBack.includes(m)) && !ex.p.some((m) => F[m] && !K[m]) ? ['back', 'front'] : ['front', 'back']); };

  /* ---------- Plates (IWF colours) ---------- */
  const PL = { 25: ['#d12b3a', 58], 20: ['#1b57c4', 58], 15: ['#f0b414', 52], 10: ['#1f9e5a', 44], 5: ['#f2f5f7', 34], 2.5: ['#2b3a47', 27], 1.25: ['#9fb0bd', 22], 0.5: ['#9fb0bd', 18] };
  GT.plateSvg = function (list, { label = true } = {}) {
    const g = [], cy = 40; let x = 46; g.push(s('rect', { x: 0, y: cy - 3, width: 40, height: 6, rx: 2, class: 'bar' }), s('rect', { x: 36, y: cy - 8, width: 7, height: 16, rx: 2, class: 'bar' }));
    list.forEach((p) => { const [c, hh] = PL[p] || ['#9fb0bd', 24], w = p >= 10 ? 13 : 9; g.push(s('rect', { x, y: cy - hh / 2, width: w, height: hh, rx: 3, fill: c, class: 'plate' })); if (label && p >= 5) g.push(s('text', { x: x + w / 2, y: cy + 3, 'text-anchor': 'middle', class: 'ptx', fill: p === 5 || p === 15 ? '#10202e' : '#fff' }, p)); x += w + 2; });
    g.push(s('rect', { x, y: cy - 4.5, width: 34, height: 9, rx: 2, class: 'bar' })); return s('svg', { viewBox: `0 0 ${x + 38} 80`, class: 'plates', role: 'img', 'aria-label': 'One side: ' + (list.join(', ') || 'no plates') }, g);
  };
  /* the level badge: a whole bar that gets heavier with each level */
  const LV = [[], [10], [15], [20], [25], [25, 20], [25, 20, 15], [25, 25, 20, 15]];
  GT.levelBar = function (i) {
    const g = [s('rect', { x: 4, y: 29.5, width: 152, height: 5, rx: 2.5, class: 'bar' })];
    [1, -1].forEach((d) => { const put = (x, w, hh, a) => g.push(s('rect', { x: d > 0 ? 80 + x : 80 - x - w, y: 32 - hh / 2, width: w, height: hh, rx: 2.5, ...a })); put(24, 5, 15, { class: 'bar' }); let x = 30.5; LV[clamp(i, 0, 7)].forEach((p) => { put(x, 9, PL[p][1], { fill: PL[p][0], class: 'plate' }); x += 10.5; }); });
    return s('svg', { viewBox: '0 0 160 64', class: 'plates', 'aria-hidden': 'true' }, g);
  };
})();
