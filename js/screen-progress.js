/* Progress tab: compare charts, calendar, muscles, strength, weekly reports */
(function () {
  const GT = window.GT, { h, D, S, fmt, icon, mat, btn, row } = GT;
  const st = { span: 'week', metric: 'vol', scope: 'all', m: 'chest', ex: null, cal: null };

  const usedEx = () => Object.keys(GT.useCount()).map((id) => [id, GT.ex(id).n]).sort((a, b) => a[1] < b[1] ? -1 : 1);

  function compare() {
    const box = h('div', { class: 'stack' });
    const draw = () => {
      const lift = st.metric !== 'min' && st.metric !== 'km', f = lift && st.scope === 'm' ? { m: st.m } : lift && st.scope === 'ex' && st.ex ? { ex: st.ex } : {}, [, unit] = GT.METRICS[st.metric];
      GT.put(box, GT.seg([['day', 'Days'], ['week', 'Weeks'], ['month', 'Months'], ['year', 'Years']], st.span, (v) => { st.span = v; draw(); }), GT.chips(['vol', 'min', 'km'].map((k) => [k, GT.METRICS[k][0]]), st.metric, (v) => { st.metric = v; draw(); }),
        lift ? h('div.grid2', GT.select([['all', 'Everything'], ['m', 'One muscle'], ['ex', 'One exercise']], st.scope, (v) => { st.scope = v; if (v === 'ex' && !st.ex) st.ex = GT.activeLifts()[0] || Object.keys(GT.useCount())[0]; draw(); }), st.scope === 'm' ? GT.select(Object.entries(GT.MUSCLES), st.m, (v) => { st.m = v; draw(); }) : st.scope === 'ex' ? GT.select(usedEx(), st.ex, (v) => { st.ex = v; draw(); }) : h('span')) : null,
        GT.periodLine(GT.series(st.span, st.metric, f), { unit, d: st.metric === 'km' ? 1 : 0 }), st.metric === 'vol' ? h('p.mutedt', 'Volume is reps × sets × kg, without warm-ups.') : null);
    }; draw(); return box;
  }

  /* Weight and reps of one exercise */
  function exercise() {
    const ids = usedEx(), box = h('div', { class: 'stack' }); if (!ids.length) return h('p.empty', 'Log a workout to see this chart.');
    if (!GT.useCount()[st.wr]) st.wr = GT.activeLifts().find((id) => { const e = GT.ex(id); return !e.t && !e.bw; }) || ids[0][0];
    const draw = () => GT.put(box, GT.select(ids, st.wr, (v) => { st.wr = v; draw(); }), GT.repTime(st.wr)); draw(); return box;
  }

  /* Calendar, coloured by workout. "Upper 1" and "Upper 2" share a colour; colours go by the order the workouts first appeared, so they never change. */
  const kind = (n) => /^(Morning|Afternoon|Evening) workout$/.test(n) ? 'Other' : n.replace(/ copy$/i, '').replace(/[\s-]+(\d+|[A-D]|I{1,3}|IV)$/, '').trim() || n;
  function calendar() {
    const box = h('div', { class: 'stack', style: { gap: '10px' } }), t = D.key(), run = new Set(S.cardio.map((c) => c.d)), byD = {}, order = []; st.cal = st.cal || D.month(t);
    [...S.workouts].sort((a, b) => a.start - b.start).forEach((w) => { const k = kind(w.n); if (k !== 'Other' && !order.includes(k)) order.push(k); const l = byD[w.d] = byD[w.d] || []; if (!l.includes(k)) l.push(k); });
    const no = (k) => { const i = order.indexOf(k); return i < 0 || i > 4 ? 0 : i + 1; };
    const draw = () => {
      const first = st.cal + '-01', n = new Date(+st.cal.slice(0, 4), +st.cal.slice(5), 0).getDate(), mv = (k) => { const d = D.parse(first); d.setMonth(d.getMonth() + k); st.cal = D.month(D.key(d)); draw(); }, cells = [...Array(D.dow(first))].map(() => h('span')), seen = new Set(); let ran = false;
      for (let i = 0; i < n; i++) { const d = D.add(first, i), ks = byD[d] || []; ks.forEach((k) => seen.add(k)); ran = ran || run.has(d); cells.push(h('button' + (ks.length ? '.w' + no(ks[0]) : '') + (run.has(d) ? '.run' : '') + (d === t ? '.now' : ''), { disabled: d > t, style: ks.length > 1 ? { background: `linear-gradient(135deg, var(--w${no(ks[0])}) 50%, var(--w${no(ks[1])}) 50%)` } : null, 'aria-label': [D.show(d), ...ks, run.has(d) ? 'cardio' : ''].filter(Boolean).join(', '), onclick: () => dayInfo(d) }, i + 1)); }
      const named = order.filter((k) => seen.has(k) && no(k)), rest = [...seen].some((k) => !no(k)), key = (bg, l, r) => h('span', h('i', { style: { background: bg, 'border-radius': r || null } }), l);
      GT.put(box, h('div', { style: { display: 'flex', 'align-items': 'center' } }, h('button.iconbtn', { onclick: () => mv(-1), 'aria-label': 'Previous month' }, icon('back')), h('b.grow', { style: { 'text-align': 'center' } }, D.show(first, { month: 'long', year: 'numeric' })), h('button.iconbtn', { onclick: () => mv(1), 'aria-label': 'Next month', disabled: st.cal >= D.month(t) }, icon('next'))), h('div.cal', D.DAYS.map((x) => h('span', x[0])), cells),
        named.length || rest || ran ? h('div.legend', named.map((k) => key(`var(--w${no(k)})`, k)), rest ? key('var(--w0)', 'Other') : null, ran ? key('var(--c2)', 'Cardio', '6px') : null) : null);
    }; draw();
    return box;
  }
  const dayInfo = (d) => { const ws = S.workouts.filter((w) => w.d === d), cs = S.cardio.filter((c) => c.d === d), f = GT.dayFood(d); GT.sheet(D.show(d, { weekday: 'long', day: 'numeric', month: 'long' }), [ws.map((w) => row(w.n, `${fmt(GT.stats(w).vol)} kg, ${GT.pl(GT.stats(w).sets, 'set')}`, null, () => { GT.closeSheets(); GT.go('#/session/' + w.id); }, icon('train'))), cs.map(GT.cardioRow), f.kcal ? row('Food', `${fmt(f.kcal)} kcal, ${fmt(f.p)} g protein`, null, () => { GT.closeSheets(); GT.go('#/fuel/food/' + d); }, icon('fuel')) : null, S.checkins[d] ? row('Check-in', `Slept ${S.checkins[d].sleep} h, readiness ${GT.readiness(d)}`, null, null, icon('moon')) : null, !ws.length && !cs.length && !f.kcal && !S.checkins[d] ? h('p.empty', 'Nothing logged.') : null]); };

  /* ---------- Muscles ---------- */
  const COL = { lag: 'var(--fill-r)', low: 'var(--fill-y)', high: 'var(--c2)', strong: 'var(--accent)', ok: 'var(--fill-g)' };
  GT.muscleSheet = function (m) {
    const q = GT.muscles()[m], pf = GT.personalFactor(m), ids = GT.activeLifts().filter((id) => GT.ex(id).p.includes(m)), best = (GT.BEST[m] || []).filter((x) => !ids.includes(x)).slice(0, 3);
    GT.sheet(GT.MUSCLES[m], [h('div', h('span.tag.' + ({ lag: 'bad', low: 'warn', high: 'warn', strong: 'info', ok: 'good' }[q.st] || ''), GT.STATUS[q.st])), GT.gauge(q.v ? q.pos : null, { value: fmt(q.v, 1), unit: 'sets a week', label: q.v ? GT.ZONE[q.zone] : 'Not trained' }), h('p.mutedt', `Your green zone: ${fmt(q.z.optLow)} to ${fmt(q.z.optHigh)} hard sets a week.`, pf.n && Math.abs(pf.f - 1) > 0.03 ? ` Tuned ${pf.f > 1 ? 'up' : 'down'} by ${fmt(Math.abs(pf.f - 1) * 100)}% from your own progress.` : ''),
      GT.periodLine(GT.series('week', 'sets', { m }), { unit: 'sets', d: 1 }), q.lift ? h('div', h('h3', 'Strength'), h('p', `${GT.ex(q.lift.ex).n}: ${GT.LEVELS[GT.levelOf(q.lift.score)]}`, q.gap != null ? h('span.mutedt', Math.abs(q.gap) < 4 ? ', in line with your other muscles.' : q.gap > 0 ? ', ahead of your other muscles.' : ', behind your other muscles.') : null)) : null, q.trend != null ? h('p', h('b', { class: q.trend >= 0.3 ? 'up' : q.trend <= -0.3 ? 'dn' : '' }, `${q.trend >= 0 ? '+' : ''}${fmt(q.trend, 1)}%`), h('span.mutedt', ' strength per 4 weeks, recent trend')) : null,
      ids.length ? h('div', h('h3', 'You train it with'), h('div.rows', ids.map((id) => row(GT.ex(id).n, GT.ex(id).eq, null, () => { GT.closeSheets(); GT.go('#/exercise/' + encodeURIComponent(id)); }, GT.exPic(GT.ex(id)))))) : null, best.length ? h('div', h('h3', 'Best for growth'), h('div.rows', best.map((id) => row(GT.ex(id).n, GT.ex(id).eq, null, () => { GT.closeSheets(); GT.go('#/exercise/' + encodeURIComponent(id)); }, GT.exPic(GT.ex(id)))))) : null], { full: true });
  };
  function muscles() {
    const M = GT.muscles(), wa = GT.weeklyAvg(), d = GT.dial(wa.mus, wa.direct, 'week'); if (!S.workouts.length) return [mat(null, h('p.empty', 'Finish your first workout to see which muscles get enough work.'))];
    const ord = { lag: 0, low: 1, high: 2, ok: 3, strong: 4, none: 5 }, list = Object.values(M).filter((q) => q.main || q.v > 0.4).sort((a, b) => ord[a.st] - ord[b.st] || a.pos - b.pos);
    return [mat(null, GT.gauge(d.any ? d.pos : null, { value: fmt(GT.metricBetween('vol', D.add(D.key(), -27), D.key()) / wa.weeks), unit: 'kg a week', label: d.any ? GT.ZONE[d.zone] + ' weekly volume' : '' }), h('p.mutedt', { style: { 'text-align': 'center' } }, wa.weeks < 4 ? `Average of your first ${fmt(wa.weeks, 1)} weeks.` : 'Average of the last 4 weeks.')),
      mat('Where you stand', GT.bodyMap((m) => { const q = M[m]; return q.v ? COL[q.st] || null : null; }, GT.muscleSheet), h('div.legend', { style: { 'flex-wrap': 'wrap', 'justify-content': 'center' } }, [['lag', 'Lagging'], ['low', 'Needs volume'], ['ok', 'On track'], ['strong', 'Strong'], ['high', 'Too much']].map(([k, n]) => h('span', h('i', { style: { background: COL[k] } }), n))), h('p.mutedt', 'Lagging means your lifts for that muscle are weaker than the rest, compared with standards for your body weight, sex and age.')),
      mat('Weekly hard sets', h('div', list.map((q) => h('button.mrow', { type: 'button', style: { 'min-height': '44px' }, onclick: () => GT.muscleSheet(q.m) }, h('b', GT.MUSCLES[q.m]), GT.zoneBar(q.pos), h('span', fmt(q.v, 1) + ' sets'))))), mat('Balance', h('div.rows', GT.balance().map((b) => row(b.n, b.msg || 'Not enough data yet.', b.r != null ? h('span.tag.' + (b.ok ? 'good' : 'warn'), `${fmt(b.va)} vs ${fmt(b.vb)}`) : null)))), GT.coach().length ? mat('What to change', h('div', GT.coach().slice(0, 5).map((x) => GT.tipCard(x)))) : null];
  }

  /* ---------- Strength ---------- */
  function strength() {
    const l = GT.lifts(), out = [], pl = GT.activeLifts().map(GT.plateau).filter(Boolean); out.push(mat(['Level per lift', GT.link('Add record', () => GT.recordSheet())], l.length ? h('div.rows', l.map((x) => { const i = GT.levelOf(x.score), e = GT.ex(x.ex), sub = e.bw ? e.bw * x.bw : 0; return h('button.row', { type: 'button', onclick: () => GT.go('#/exercise/' + encodeURIComponent(x.ex)) }, h('span.grow', h('b', e.n), h('small', `${sub && x.e - sub >= 0 ? '+' : ''}${fmt(x.e - sub, 1)} kg 1RM, ${fmt(x.e / x.bw, 2)}× body weight`), h('span.lvlbar', { style: { display: 'block' } }, h('i', { style: { width: x.score + '%' } }))), h('span.tag.info', GT.LEVELS[i])); })) : h('p.empty', 'Train a standard lift such as bench press, squat or pull-up, or add a record you already have.'), h('p.mutedt', 'Compared with approximate standards for your body weight, sex and age.')));
    const tr = GT.activeLifts().map((id) => [id, GT.trend(id), GT.hist(id).slice(-10).map((x) => x.best).filter(Boolean)]).filter((x) => x[1] != null).sort((a, b) => b[1] - a[1]); if (tr.length) out.push(mat('Trend per 4 weeks', h('div.rows', tr.map(([id, t, v]) => row(GT.ex(id).n, pl.some((p) => p.id === id) ? 'Stalled' : t > 0.3 ? 'Going up' : t < -0.3 ? 'Going down' : 'Steady', h('span', { style: { display: 'flex', gap: '10px', 'align-items': 'center' } }, GT.spark(v), h('b', { class: t > 0.3 ? 'up' : t < -0.3 ? 'dn' : '', style: { 'min-width': '52px', 'text-align': 'right' } }, `${t >= 0 ? '+' : ''}${fmt(t, 1)}%`)), () => GT.go('#/exercise/' + encodeURIComponent(id)))))));
    return out;
  }
  GT.recordSheet = function () {
    let kind = 'lift', ex = 'Barbell_Bench_Press_-_Medium_Grip', act = 'run', d = D.key(); const body = h('div', { class: 'stack' }); let ins = {};
    const draw = () => { if (kind === 'lift') { ins = { kg: GT.numIn(null, { unit: 'kg' }), reps: GT.numIn(1, { unit: 'reps', int: 1 }) }; GT.put(body, field('Exercise', GT.select(Object.keys(GT.STD).map((id) => [id, GT.ex(id).n]).sort((a, b) => a[1] < b[1] ? -1 : 1), ex, (v) => { ex = v; draw(); })), h('div.grid2', field(GT.ex(ex).bw ? 'Added weight' : GT.ex(ex).x2 ? 'One dumbbell' : 'Weight', ins.kg), field('Reps', ins.reps))); } else if (kind === 'aero') { ins = { km: GT.numIn(5, { unit: 'km' }), min: GT.textIn('', { ph: '25:30' }), watts: GT.numIn(null, { unit: 'W' }) }; GT.put(body, field('Activity', GT.select([['run', 'Run'], ['cycle', 'Road cycling'], ['row', 'Rowing machine'], ['cooper', 'Cooper test, 12 min']], act, (v) => { act = v; draw(); })), h('div.grid2', field(act === 'row' ? 'Distance in km' : 'Distance', ins.km), act !== 'cooper' ? field('Time', ins.min) : h('span')), act === 'cycle' ? field('Average power, optional', ins.watts) : ''); } else { ins = { m: GT.numIn(100, { unit: 'm', int: 1 }), best: GT.numIn(null, { unit: 's' }) }; GT.put(body, h('div.grid2', field('Distance', ins.m), field('Time', ins.best)), h('p.mutedt', 'From 30 to 400 m, from a standing start.')); } };
    const field = GT.field; draw();
    GT.sheet('Add a record', [GT.seg([['lift', 'Lift'], ['aero', 'Endurance'], ['sprint', 'Sprint']], kind, (v) => { kind = v; draw(); }), body, field('Date', GT.dateIn(d, (v) => { d = v; }))], { foot: (a) => btn('Save record', () => {
      const r = { id: GT.uid(), type: kind, d }; if (kind === 'lift') { r.ex = ex; r.kg = GT.val(ins.kg) || 0; r.reps = Math.round(GT.val(ins.reps) || 1); r.bw = GT.bwAt(d); if (!r.kg && !GT.ex(ex).bw) return GT.toast('Enter the weight.', 'bad'); if (r.reps > 12) return GT.toast('Use a set of 12 reps or fewer, so the 1RM estimate holds.', 'bad'); } else if (kind === 'aero') { r.act = act; r.km = GT.val(ins.km); r.min = act === 'cooper' ? 12 : GT.parseMin(ins.min.value); if (act === 'cycle' && GT.val(ins.watts)) r.watts = GT.val(ins.watts); if (!r.km || !r.min) return GT.toast('Enter distance and time.', 'bad'); if (act === 'row') r.m = r.km * 1000; if (!GT.cardioCalc({ ...r, type: act }).max) return GT.toast('That result looks off. Check distance and time.', 'bad'); } else { r.m = GT.val(ins.m); r.best = GT.val(ins.best); if (!r.m || !r.best || r.m / r.best > 12.5) return GT.toast('Check the distance and the time in seconds.', 'bad'); }
      S.records.push(r); GT.save('records'); a.close(); GT.toast('Record saved.', 'good'); GT.celebrate(GT.checkAch()); GT.refresh(); }) });
  };

  /* ---------- Reports ---------- */
  const reports = () => { const f = GT.firstDay() || D.key(), out = []; let w = D.week(D.key()); while (w >= D.week(f) && out.length < 60) { const r = GT.report(w); if (!r.empty) out.push(r); w = D.add(w, -7); } return [mat('Weekly reports', out.length ? h('div.rows', out.map((r) => row((r.wk === D.week(D.key()) ? 'This week so far' : 'Week of ' + D.show(r.wk, { day: 'numeric', month: 'short', year: 'numeric' })), `${GT.pl(r.n, 'workout')}, ${GT.big(r.vol)} kg${r.prs.length ? `, ${GT.pl(r.prs.length, 'record')}` : ''}`, null, () => GT.go('#/report/' + r.wk)))) : h('p.empty', 'A report appears for every week you train.'))]; };
  GT.page('report', { tab: 'progress' }, function (wk) {
    const r = GT.report(wk), dv = r.pvol ? (r.vol / r.pvol - 1) * 100 : null, d = GT.dial(r.mus.mus, r.mus.direct, 'week'), L = [];
    if (r.n) L.push(`You trained ${GT.pl(r.n, 'time')}${r.pn ? `, ${r.n === r.pn ? 'the same as' : r.n > r.pn ? `${r.n - r.pn} more than` : `${r.pn - r.n} fewer than`} the week before` : ''}.`); if (dv != null) L.push(`Volume ${dv >= 0 ? 'rose' : 'fell'} ${fmt(Math.abs(dv))}%.`); if (r.low.length && r.low.length < 8) L.push(`Below the green zone: ${r.low.map((m) => GT.MUSCLES[m].toLowerCase()).join(', ')}.`); if (r.high.length) L.push(`Above what studies support: ${r.high.map((m) => GT.MUSCLES[m].toLowerCase()).join(', ')}.`); if (r.kcal) { const t = GT.targets(r.end); L.push(`Average food: ${fmt(r.kcal)} kcal and ${fmt(r.protein)} g protein (target ${fmt(t.p)} g) on ${GT.pl(r.foodDays, 'logged day')}.`); } if (r.dwt != null) L.push(`Body weight ${Math.abs(r.dwt) < 0.1 ? 'held steady' : (r.dwt > 0 ? 'went up ' : 'went down ') + fmt(Math.abs(r.dwt), 1) + ' kg'}.`); if (r.sleep) L.push(`You slept ${fmt(r.sleep, 1)} h a night.${r.sleep < 7 ? ' More sleep is the cheapest fix you have.' : ''}`);
    return h('div.page', GT.head('Week of ' + D.show(wk, { day: 'numeric', month: 'long' }), { back: '#/progress/reports', sub: `${D.show(wk, { day: 'numeric', month: 'short' })} to ${D.show(r.end, { day: 'numeric', month: 'short' })}` }), mat(null, GT.gauge(d.any ? d.pos : null, { value: GT.big(r.vol), unit: 'kg', label: d.any ? GT.ZONE[d.zone] + ' weekly volume' : 'No lifting' }), h('div.stats', h('div', h('b', r.n), h('span', 'Workouts')), h('div', h('b', r.prs.length), h('span', 'Records')), h('div', h('b', fmt(GT.sum(r.cardio, (c) => c.min)) + ' min'), h('span', 'Cardio')))), mat('In short', h('div', { class: 'stack', style: { gap: '8px' } }, L.length ? L.map((x) => h('p', x)) : h('p.empty', 'Little was logged this week.'))),
      r.prs.length ? mat('Records', h('div.rows', r.prs.slice(0, 12).map((p) => row(GT.ex(p.ex).n, { weight: 'Heaviest weight', '1RM': 'Estimated 1RM', reps: 'Most reps', longest: 'Longest set' }[p.k], p.k === '1RM' ? fmt(p.e, 1) + ' kg' : `${p.s.kg ? GT.kg(p.s.kg) + ' × ' : ''}${p.s.reps}`)))) : null, d.rows.length ? mat('Sets per muscle', h('div', d.rows.filter((q) => q.v >= 0.5).map((q) => h('div.mrow', h('b', GT.MUSCLES[q.m]), GT.zoneBar(q.p), h('span', fmt(q.v, 1) + ' sets'))))) : null);
  });

  GT.page('progress', function (tab = 'charts') {
    const out = [GT.head('Progress'), h('div.tabs', GT.seg([['charts', 'Charts'], ['muscles', 'Muscles'], ['strength', 'Strength'], ['reports', 'Reports']], tab, (v) => GT.go('#/progress/' + v)))];
    if (tab === 'charts') out.push(mat('Compare', compare()), mat('Weight and reps', exercise()), mat('Training days', calendar())); if (tab === 'muscles') out.push(...muscles()); if (tab === 'strength') out.push(...strength()); if (tab === 'reports') out.push(...reports());
    return h('div.page', out);
  });
})();
