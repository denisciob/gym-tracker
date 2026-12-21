/* Train tab: week plan, templates, exercise library, history, cardio */
(function () {
  const GT = window.GT, { h, D, S, fmt, icon, mat, btn, field, row } = GT;

  /* ---------- Exercise picker and library ---------- */
  const EQ = ['Barbell', 'Dumbbell', 'Machine', 'Cable', 'Bodyweight', 'EZ bar', 'Kettlebell', 'Band', 'Other'];
  const flt = { q: '', m: '', eq: '', kind: 'lift' };
  function library(onpick, st = flt) {
    const list = h('div.rows'), count = h('p.mutedt'); let lim = 40;
    const draw = () => { const r = GT.searchEx(st.q, { muscle: st.m, eq: st.eq, kind: st.kind }); count.textContent = GT.pl(r.length, 'exercise'); GT.put(list, ...r.slice(0, lim).map((e) => h('button.row', { type: 'button', onclick: () => onpick(e) }, GT.exPic(e), h('span.grow', h('b', e.n), h('small', [GT.musText(e), e.eq].filter(Boolean).join(', '))), e.h >= 4 ? h('span.tag.good', e.h === 5 ? 'Top pick' : 'Good') : null))); if (r.length > lim) list.append(btn('Show more', () => { lim += 60; draw(); }, 'ghost wide')); if (!r.length) list.append(h('p.empty', 'No match. Try fewer words, or add your own exercise.')); };
    let tm; const box = h('div.search', icon('search'), h('input', { type: 'search', placeholder: 'Search, for example incline press', value: st.q, oninput: (e) => { st.q = e.target.value; lim = 40; clearTimeout(tm); tm = setTimeout(draw, 90); } }));
    const el = h('div', { class: 'stack', style: { gap: '12px' } }, box, h('div.grid2', GT.select([['', 'All muscles'], ...Object.entries(GT.MUSCLES)], st.m, (v) => { st.m = v; lim = 40; draw(); }), GT.select([['', 'All equipment'], ...EQ.map((e) => [e, e])], st.eq, (v) => { st.eq = v; lim = 40; draw(); })), GT.chips([['lift', 'Lifts'], ['stretch', 'Stretches'], ['plyo', 'Jumps'], ['olympic', 'Olympic'], ['strongman', 'Strongman']], st.kind, (v) => { st.kind = v; lim = 40; draw(); }), count, list); draw(); return el;
  }
  GT.pickExercise = function (title, cb, muscle) { const st = { q: '', m: muscle || '', eq: '', kind: 'lift' }; const sh = GT.sheet(title, () => [library((e) => { sh.close(); cb(e.id); }, st), btn('Add my own exercise', () => { sh.close(); GT.customSheet(null, cb); }, 'ghost', 'plus')], { full: true }); };

  GT.customSheet = function (ex, cb) {
    const e = ex ? JSON.parse(JSON.stringify(ex)) : { n: '', p: [], s: [], eq: 'Machine', m: 'i', k: 'lift', h: 3, img: 0, lv: 'i' }; const n = GT.textIn(e.n, { ph: 'For example, belt-loaded calf raise', max: 60 });
    const mus = (key) => { const el = h('div.seg.chips', { style: { 'flex-wrap': 'wrap' } }); for (const m in GT.MUSCLES) el.append(h('button', { type: 'button', 'aria-selected': String(e[key].includes(m)), onclick: (ev) => { const on = !e[key].includes(m); e[key] = on ? e[key].concat(m) : e[key].filter((x) => x !== m); ev.currentTarget.setAttribute('aria-selected', String(on)); } }, GT.MUSCLES[m])); return el; };
    GT.sheet(ex ? 'Edit exercise' : 'New exercise', [field('Name', n), h('div.field', h('span', 'Main muscles'), mus('p')), h('div.field', h('span', 'Helping muscles, counted as half a set'), mus('s')), h('div.grid2', field('Equipment', GT.select(EQ.map((x) => [x, x]), e.eq, (v) => { e.eq = v; })), field('Type', GT.select([['i', 'Isolation'], ['c', 'Compound']], e.m, (v) => { e.m = v; }))),
      field('Track', GT.select([['', 'Weight and reps'], ['time', 'Time'], ['dist', 'Distance']], e.t || '', (v) => { e.t = v || undefined; })), GT.toggle('One side at a time', !!e.u, (v) => { e.u = v ? 1 : undefined; }, 'Reps are entered per side'), GT.toggle('Two dumbbells or handles', !!e.x2, (v) => { e.x2 = v ? 1 : undefined; }, 'Enter the weight of one; both count'), GT.toggle('Uses body weight', !!e.bw, (v) => { e.bw = v ? 1 : undefined; }, 'Your weight is added to the load')],
      { full: true, foot: (api) => [ex ? btn('Delete', async () => { api.close(); if (await GT.ask('Delete this exercise?', 'Past workouts keep their sets, but the exercise leaves the list.', 'Delete', true)) { const q = S.customEx.find((x) => x.id === ex.id); if (q) q.hidden = 1; GT.save('customEx'); GT.go('#/train/library'); } }, 'ghost') : null, btn('Save exercise', () => { e.n = n.value.trim(); if (!e.n) return GT.toast('Give the exercise a name.', 'bad'); if (!e.p.length) return GT.toast('Pick at least one main muscle.', 'bad'); e.s = e.s.filter((m) => !e.p.includes(m)); if (ex) Object.assign(S.customEx.find((x) => x.id === ex.id), e); else { e.id = 'c_' + GT.uid(); e.own = 1; S.customEx.push(e); } GT.save('customEx'); api.close(); GT.toast('Exercise saved.', 'good'); if (cb) cb(e.id); else GT.refresh(); })] });
  };

  /* ---------- Templates ---------- */
  const tplLine = (t) => { const mus = {}; t.items.forEach((i) => { const e = GT.ex(i.ex); e.p.forEach((m) => { mus[m] = (mus[m] || 0) + i.sets; }); }); return `${GT.pl(t.items.length, 'exercise')}, ${GT.pl(GT.sum(t.items, (i) => i.sets), 'set')}. ${Object.entries(mus).sort((a, b) => b[1] - a[1]).slice(0, 3).map((x) => GT.MUSCLES[x[0]]).join(', ')}`; };
  GT.page('template', { tab: 'train' }, function (id) {
    let t = (S.templates || []).find((x) => x.id === id); if (!t) return h('div.page', GT.head('Template not found', { back: '#/train' }));
    const save = () => { GT.save('templates'); }, list = h('div.rows'), dialBox = h('div.stack'), musBox = h('div');
    /* the needle is an average, so name the muscles it can hide */
    const outside = (d) => { const pick = (f) => d.rows.filter((r) => r.direct >= 1 && f(GT.zoneOf(r.p))).map((r) => GT.MUSCLES[r.m]).join(', '), lo = pick((z) => z < 2), hi = pick((z) => z > 2); return !d.any ? null : h('div', { style: { 'text-align': 'center', display: 'grid', gap: '6px' } }, lo ? h('p', h('span.tag.warn', 'Low'), ' ' + lo) : null, hi ? h('p', h('span.tag.warn', 'High'), ' ' + hi) : null, !lo && !hi ? h('p.mutedt', 'Every muscle you train directly is in its green zone.') : null); };
    const draw = () => {
      const mus = {}, dir = {}; t.items.forEach((i) => { const e = GT.ex(i.ex); if (e.h === 1) return; e.p.forEach((m) => { mus[m] = (mus[m] || 0) + i.sets; dir[m] = (dir[m] || 0) + i.sets; }); e.s.forEach((m) => { mus[m] = (mus[m] || 0) + i.sets / 2; }); });
      const d = GT.dial(mus, dir, 'session'); GT.put(dialBox, GT.gauge(d.any ? d.pos : null, { value: fmt(GT.sum(t.items, (i) => i.sets)), unit: 'sets', label: d.any ? GT.ZONE[d.zone] + ' volume for one session' : 'Add exercises' }), outside(d));
      const rows = d.rows.filter((r) => r.v >= 0.5); GT.put(musBox, rows.length ? mat('Sets per muscle', h('div', rows.map((r) => h('div.mrow', h('b', GT.MUSCLES[r.m]), GT.zoneBar(r.p), h('span', GT.pl(r.v, 'set'))))), h('p.mutedt', 'Helping muscles count as half a set. A low bar is fine if you also train that muscle on another day.')) : null);
      GT.put(list, ...t.items.map((i, k) => { const e = GT.ex(i.ex), u = e.t === 'time' ? 's' : e.t === 'dist' ? 'm' : 'reps'; return h('button.row', { type: 'button', onclick: () => edit(i, k) }, GT.exPic(e), h('span.grow', h('b', e.n), h('small', [`${i.sets} × ${i.lo}-${i.hi} ${u}`, GT.kgText(i.ex, GT.planKg(i).kg), i.g ? `superset ${i.g}` : ''].filter(Boolean).join(', '))), icon('edit', 'dim')); }));
      if (!t.items.length) list.append(h('p.empty', 'No exercises yet. Add the first one below.'));
    };
    const edit = (i, k) => {
      const e = GT.ex(i.ex), pk = GT.planKg(i), a = GT.numIn(i.sets, { int: 1 }), b = GT.numIn(i.lo, { int: 1 }), c = GT.numIn(i.hi, { int: 1 }), kg = GT.numIn(pk.mine ? i.kg : null, { unit: 'kg', ph: pk.auto != null ? GT.kg(pk.auto) : '' });
      const commit = () => {
        const v = GT.val(kg); if (v != null && (v < 0 || v > 600)) { GT.toast('Enter a weight between 0 and 600 kg.', 'bad'); return false; }
        i.sets = GT.clamp(Math.round(GT.val(a) || 3), 1, 12); i.lo = Math.max(1, Math.round(GT.val(b) || 8)); i.hi = Math.max(i.lo, Math.round(GT.val(c) || 12));
        if (v == null) { delete i.kg; delete i.kgAt; } else if (!pk.mine || v !== i.kg) { i.kg = v; i.kgAt = Date.now(); }
        save(); return true;
      };
      const act = (ic, label, f, cls = '') => h('button' + cls, { onclick: () => { if (!commit()) return; sh.close(); f(); } }, icon(ic), label);
      const sh = GT.sheet(e.n, [
        h('div.grid3', field('Sets', a), field(e.t ? 'From' : 'Min reps', b), field(e.t ? 'To' : 'Max reps', c)),
        field(e.as ? 'Assistance' : e.bw ? 'Added weight' : e.x2 ? 'Weight of one dumbbell' : 'Weight', kg, GT.hist(i.ex).length && !e.t ? 'Leave empty and the app sets it from your last session' : e.t ? 'Optional' : 'Optional. After your first session the app suggests the next weight'),
        field('Superset', GT.select([['', 'None'], ['A', 'Group A'], ['B', 'Group B'], ['C', 'Group C']], i.g || '', (v) => { i.g = v || null; }), 'Exercises in the same group are done back to back'),
        h('div.menu', act('up', 'Move up', () => { if (k) t.items.splice(k - 1, 0, t.items.splice(k, 1)[0]); save(); draw(); }), act('down', 'Move down', () => { if (k < t.items.length - 1) t.items.splice(k + 1, 0, t.items.splice(k, 1)[0]); save(); draw(); }),
          act('swap', 'Swap exercise', () => { draw(); GT.swapSheet(i.ex, (id2) => { i.ex = id2; delete i.kg; delete i.kgAt; save(); draw(); }); }), act('info', 'Open exercise page', () => GT.go('#/exercise/' + encodeURIComponent(i.ex))),
          h('button.danger', { onclick: () => { t.items.splice(k, 1); save(); sh.close(); draw(); } }, icon('trash'), 'Remove'))],
        { foot: (api) => btn('Save', () => { if (commit()) { api.close(); draw(); } }) });
    };
    draw();
    return h('div.page', GT.head(t.n, { back: '#/train', right: h('button.iconbtn', { 'aria-label': 'More', onclick: () => GT.menu(t.n, [{ label: 'Rename', icon: 'edit', f: () => rename(t) }, { label: 'Duplicate', icon: 'copy', f: () => { const c = JSON.parse(JSON.stringify(t)); c.id = GT.uid(); c.n += ' copy'; S.templates.push(c); save(); GT.go('#/template/' + c.id); } }, { label: 'Delete', icon: 'trash', danger: 1, f: async () => { if (await GT.ask('Delete this template?', 'Your past workouts stay.', 'Delete', true)) { dropTpl(t); GT.go('#/train'); } } }]) }, icon('more')) }),
      mat(null, dialBox), mat('Exercises', list, btn('Add exercise', () => GT.pickExercise('Add exercise', (ex) => { const e = GT.ex(ex); t.items.push({ ex, sets: 3, lo: e.t === 'time' ? 30 : e.t === 'dist' ? 20 : e.m === 'c' ? 8 : 10, hi: e.t === 'time' ? 60 : e.t === 'dist' ? 40 : e.m === 'c' ? 12 : 15, g: null }); save(); draw(); }), 'ghost', 'plus')), musBox, h('div.pad', btn('Start workout', () => GT.startWorkout(t), 'wide')));
  });
  /* Takes a template out of the list and the week. Returns the function that puts it back where it was. */
  const dropTpl = (t) => {
    const at = S.templates.findIndex((x) => x.id === t.id), was = { ...S.schedule };
    S.templates = S.templates.filter((x) => x.id !== t.id); for (const k in S.schedule) S.schedule[k] = S.schedule[k].filter((x) => x !== t.id); GT.save('templates', 'schedule');
    return () => {
      if (S.templates.some((x) => x.id === t.id)) return; S.templates.splice(at, 0, t); S.schedule = S.schedule || {};
      for (const k in was) { const i = was[k].indexOf(t.id); if (i >= 0) { const day = [...(S.schedule[k] || [])]; day.splice(i, 0, t.id); S.schedule[k] = day; } }
      GT.save('templates', 'schedule'); if (['train', 'today'].includes(document.body.dataset.page)) GT.refresh();
    };
  };
  const rename = (t) => { const i = GT.textIn(t.n, { max: 40 }); GT.sheet('Name', field('Template name', i), { foot: (api) => btn('Save', () => { t.n = i.value.trim() || t.n; GT.save('templates'); api.close(); GT.refresh(); }) }); };
  const newTpl = () => { const i = GT.textIn('', { ph: 'For example, Arms and shoulders', max: 40 }); GT.sheet('New template', field('Template name', i), { foot: (api) => btn('Create', () => { const t = { id: GT.uid(), n: i.value.trim() || 'New template', items: [] }; S.templates = S.templates || []; S.templates.push(t); GT.save('templates'); api.close(); GT.go('#/template/' + t.id); }) }); };
  GT.pickStart = () => GT.menu('Start a workout', [...(S.templates || []).map((t) => ({ label: t.n, sub: tplLine(t), icon: 'train', f: () => GT.startWorkout(t) })), { label: 'Empty workout', sub: 'Add exercises as you go', icon: 'plus', f: () => GT.startWorkout(null) }]);

  GT.swapSheet = function (id, cb) {
    const e = GT.ex(id), sw = GT.swapFor(id), alts = GT.alternatives(id, 8), r = (x, tag) => h('button.row', { type: 'button', onclick: () => { sh.close(); cb(x.id); } }, GT.exPic(x), h('span.grow', h('b', x.n), h('small', `${x.eq}, ${GT.musText(x)}`)), tag || (x.h === 5 ? h('span.tag.good', 'Top pick') : null));
    const sh = GT.sheet('Swap ' + e.n, [h('p.mutedt', 'Same muscle, different equipment first.'), sw ? h('div', r(GT.ex(sw.to), h('span.tag.info', 'Better')), h('p.mutedt', sw.why)) : null, h('div.rows', alts.filter((x) => !sw || x.id !== sw.to).map((x) => r(x))), btn('Pick another exercise', () => { sh.close(); GT.pickExercise('Swap ' + e.n, cb, e.p[0]); }, 'ghost')]);
  };

  /* ---------- Cardio ---------- */
  GT.cardioSheet = function (edit) {
    const c = edit ? { ...edit } : { type: 'run', d: D.key() }, body = h('div', { class: 'stack' }), res = h('p.mutedt'); let ins = {};
    const read = () => { const o = { type: c.type, d: c.d }; for (const k in ins) { const v = k === 'min' ? GT.parseMin(ins[k].value) : k === 'best' ? GT.num(ins[k].value) : GT.val(ins[k]); if (v != null && v > 0) o[k] = v; } const a = GT.CARDIO[c.type]; if (a.fixedMin) o.min = a.fixedMin; return o; };
    const calc = () => { const o = read(), r = GT.cardioCalc(o); res.textContent = o.min ? [r.pace && ['run', 'treadmill', 'cooper', 'walk', 'hike'].includes(c.type) ? `${GT.mmss(r.pace * 60)} per km` : r.kmh && c.type !== 'sprint' ? `${fmt(r.kmh, 1)} km/h` : '', `About ${fmt(r.kcal)} kcal`, r.max ? `VO2max from this effort: ${fmt(r.max, 1)}` : '', r.est].filter(Boolean).join('. ') + '.' : 'Fill in the fields to see pace and calories.'; };
    const L = { km: ['Distance', 'km'], m: ['Distance', 'm'], min: ['Time', ''], incline: ['Incline', '%'], kmh: ['Speed', 'km/h'], watts: ['Average power', 'W'], hr: ['Average heart rate', 'bpm'], reps: ['Sprints', '×'], best: ['Best time', 's'] };
    const draw = () => { ins = {}; const a = GT.CARDIO[c.type]; const f = a.f.map((k) => { const [n, u] = L[k]; let i; if (k === 'min') { i = GT.textIn(c.min ? GT.mmss(c.min * 60) : '', { ph: '38:20' }); i.inputMode = 'text'; } else i = GT.numIn(c[k], { unit: k === 'm' && c.type === 'sprint' ? 'm each' : u, int: k === 'hr' || k === 'watts' || k === 'reps' }); i.addEventListener('input', calc); ins[k] = i; return field(k === 'min' && c.type === 'sprint' ? 'Total time with rests' : n, i, k === 'min' ? 'Minutes, or mm:ss' : k === 'watts' ? 'Optional. Makes the estimate much better' : k === 'hr' || k === 'best' ? 'Optional' : k === 'km' && c.type === 'bike' ? 'Optional' : null); }); GT.put(body, h('div.grid2', { style: { 'align-items': 'start' } }, f), c.type === 'cooper' ? h('p.mutedt', 'Run as far as you can in 12 minutes on flat ground. Warm up first.') : ''); calc(); };
    draw(); const note = GT.textIn(c.note, { ph: 'Optional', max: 120 });
    GT.sheet(edit ? 'Edit cardio' : 'Log cardio', [field('Activity', GT.select(Object.entries(GT.CARDIO).map(([k, a]) => [k, a.n]), c.type, (v) => { Object.assign(c, read()); c.type = v; draw(); })), body, res, h('div.grid2', field('Date', GT.dateIn(c.d, (v) => { c.d = v; })), field('Note', note))], { foot: (api) => [edit ? btn('Delete', () => { S.cardio = S.cardio.filter((x) => x.id !== edit.id); GT.save('cardio'); api.close(); GT.refresh(); }, 'ghost') : null, btn('Save cardio', () => {
      const o = read(); o.d = c.d; if (!o.min) return GT.toast('Enter the time, for example 38:20.', 'bad'); const r = GT.cardioCalc(o); if (['run', 'cooper'].includes(o.type) && (r.kmh > 24 || !o.km)) return GT.toast(o.km ? 'That pace is faster than the world record. Check distance and time.' : 'Enter the distance in kilometres.', 'bad');
      o.id = edit ? edit.id : GT.uid(); if (note.value.trim()) o.note = note.value.trim(); o.kcal = r.kcal; const b = GT.level(), bi = b.provisional ? -1 : b.idx, bm = GT.aerobicBest(); S.cardio = S.cardio.filter((x) => x.id !== o.id).concat(o).sort((x, y) => x.d < y.d ? -1 : 1); GT.save('cardio'); api.close();
      const n = GT.level(); if (bi >= 0 && n.idx > bi) { GT.confetti(); GT.toast(`Level up: ${GT.LEVELS[n.idx]}`, 'good'); } else if (bm && r.max > bm.max) GT.toast('New aerobic best.', 'good'); else GT.toast('Cardio saved.', 'good'); GT.celebrate(GT.checkAch()); GT.refresh(); })] });
  };
  GT.cardioRow = (c) => { const r = GT.cardioCalc(c), run = ['run', 'treadmill', 'cooper'].includes(c.type); return row(GT.CARDIO[c.type].n, [c.type === 'sprint' ? `${c.reps || 1} × ${c.m || '?'} m` : r.km ? fmt(r.km, 2) + ' km' : '', c.min ? GT.mmss(c.min * 60) : '', run && r.pace ? GT.mmss(r.pace * 60) + '/km' : r.watts ? fmt(r.watts) + ' W' : ''].filter(Boolean).join(', '), h('span.r', D.rel(c.d), h('small', { style: { display: 'block' } }, fmt(r.kcal) + ' kcal')), () => GT.cardioSheet(c), icon('run')); };
  GT.page('cardio', { tab: 'train' }, function () {
    const c = [...S.cardio].sort((a, b) => a.d < b.d ? 1 : -1), pts = S.cardio.map((x) => ({ d: x.d, v: GT.cardioCalc(x).max, note: GT.CARDIO[x.type].n })).filter((x) => x.v), b = GT.aerobicBest();
    return h('div.page', GT.head('Cardio', { back: '#/train' }), mat(null, btn('Log cardio', () => GT.cardioSheet(), 'wide', 'plus')), b ? mat('VO2max by effort', GT.line(pts, { unit: 'ml/kg/min' }), h('p.mutedt', `Best: ${fmt(b.max, 1)}, estimated from pace or power. Easy sessions come out low on purpose. A hard 5 km or the 12-minute test shows your real number.`)) : null,
      b ? mat('What that means for races', h('div.stats', [1, 3, 5, 10, 21.0975].map((k) => h('div', h('b', GT.mmss(GT.timeFor(k, b.max) * 60)), h('span', k > 21 ? 'Half marathon' : k + ' km'))))) : null, mat('History', h('div.rows', c.length ? c.slice(0, 60).map(GT.cardioRow) : h('p.empty', 'Runs, rides, rows and incline walks show up here.'))));
  });

  /* ---------- Train tab ---------- */
  GT.page('train', function (tab = 'plan') {
    const out = [GT.head('Train'), h('div.tabs', GT.seg([['plan', 'Plan'], ['library', 'Exercises'], ['history', 'History']], tab, (v) => GT.go('#/train/' + v)))];
    if (tab === 'plan') {
      const t = D.key(), w0 = D.week(t), sch = S.schedule || {};
      out.push(mat('Your week', h('div.days7', D.DAYS.map((n, i) => { const d = D.add(w0, i), did = S.workouts.filter((w) => w.d === d), run = S.cardio.filter((c) => c.d === d), pl = (sch[i] || []).map((id) => (S.templates || []).find((x) => x.id === id)).filter(Boolean); return h('button' + (d === t ? '.now' : '') + (did.length ? '.did' : ''), { type: 'button', 'aria-label': `${D.LONG[i]}, ${pl.map((x) => x.n).join(', ') || 'rest'}`, onclick: () => daySheet(i) }, n, h('b', did.length ? did[0].n : pl.length ? pl[0].n : run.length ? GT.CARDIO[run[0].type].n : 'Rest')); })), h('p.mutedt', 'Tap a day to choose what you train.')));
      const recs = GT.recs(); if (recs.length) out.push(mat(null, GT.recsRow(recs)));
      out.push(mat(['Templates', GT.link('New', newTpl)], h('div.rows', (S.templates || []).length ? S.templates.map((x) => GT.swipe(h('div.row', h('button.grow', { type: 'button', onclick: () => GT.go('#/template/' + x.id) }, h('b', x.n), h('small', tplLine(x))), btn('Start', () => GT.startWorkout(x), 'small')), 'Remove', () => { const undo = dropTpl(x); GT.refresh(); GT.toast(`${x.n} removed`, '', { label: 'Undo', f: undo }); })) : h('p.empty', 'No templates yet. Create one, or add a ready-made plan.')), h('div.btns.two', btn('Empty workout', () => GT.startWorkout(null), 'ghost'), btn('Add ready-made plan', () => GT.menu('Ready-made plans', GT.PROGRAMS.slice(0, 3).map((p) => ({ label: p.n, sub: p.t, icon: 'plus', f: async () => { if (await GT.ask(p.n, 'Adds its templates and replaces your weekly schedule. Your own templates stay.', 'Add plan')) { S.templates = S.templates || []; const map = {}; p.use.forEach((k) => { const tp = GT.makeTemplate(k); if (S.templates.some((x) => x.id === k)) tp.id = GT.uid(); map[k] = tp.id; S.templates.push(tp); }); S.schedule = {}; for (const k in p.plan) S.schedule[k] = p.plan[k].map((x) => map[x]); GT.save('templates', 'schedule'); GT.refresh(); } } }))), 'ghost'))));
      const cs = [...S.cardio].sort((a, b) => a.d < b.d ? 1 : -1).slice(0, 3); out.push(mat(['Cardio', cs.length ? GT.link('All cardio', () => GT.go('#/cardio')) : null], cs.length ? h('div.rows', cs.map(GT.cardioRow)) : null, btn('Log cardio', () => GT.cardioSheet(), 'ghost', 'plus')));
    }
    if (tab === 'library') out.push(mat(null, library((e) => GT.go('#/exercise/' + encodeURIComponent(e.id))), btn('Add my own exercise', () => GT.customSheet(), 'ghost', 'plus')));
    if (tab === 'history') {
      const by = {}; [...S.workouts].sort((a, b) => b.start - a.start).forEach((w) => { const m = D.month(w.d); (by[m] = by[m] || []).push(w); });
      const months = Object.keys(by), box = h('div.page'); let lim = 3; if (!months.length) out.push(mat(null, h('p.empty', 'Finished workouts show up here.')));
      const day = (w) => { const s = GT.stats(w), pr = w.prs || 0; return h('button.hrow', { type: 'button', 'aria-label': `${w.n}, ${D.show(w.d)}`, onclick: () => GT.go('#/session/' + w.id) }, h('span.hday.w' + GT.kindNo(GT.kindOf(w.n)), h('b', +w.d.slice(8)), h('i', D.DAYS[D.dow(w.d)])), h('span.grow', h('b', w.n), h('small', `${GT.big(s.vol)} kg, ${GT.pl(s.sets, 'set')}${s.min ? `, ${s.min} min` : ''}`)), pr ? h('span.hpr', { 'aria-label': GT.pl(pr, 'record') }, icon('cup'), pr) : icon('next', 'dim')); };
      const draw = () => GT.put(box, ...months.slice(0, lim).map((m) => { const L = by[m], pr = GT.sum(L, (w) => w.prs || 0); return h('section.mat', h('div.mhead', h('h2', D.show(m + '-01', { month: 'long', year: 'numeric' })), h('span', `${GT.pl(L.length, 'workout')}, ${GT.big(GT.sum(L, (w) => GT.stats(w).vol))} kg${pr ? `, ${GT.pl(pr, 'record')}` : ''}`)), h('div.card.hrows', L.map(day))); }), months.length > lim ? h('div.pad', btn('Show older months', () => { lim += 6; draw(); }, 'ghost wide')) : null);
      draw(); out.push(box);
    }
    return h('div.page', out);
  });
  const daySheet = function (i) {
    const cur = new Set((S.schedule || {})[i] || []);
    GT.sheet(D.LONG[i], (S.templates || []).length ? h('div.checks', S.templates.map((t) => h('button.checkrow', { type: 'button', 'aria-pressed': String(cur.has(t.id)), onclick: (e) => { const on = !cur.has(t.id); on ? cur.add(t.id) : cur.delete(t.id); e.currentTarget.setAttribute('aria-pressed', String(on)); } }, h('span.box', icon('check')), h('span.grow', t.n)))) : h('p.empty', 'Create a template first.'), { foot: (api) => btn('Save day', () => { S.schedule = S.schedule || {}; S.schedule[i] = [...cur]; GT.save('schedule'); api.close(); GT.refresh(); }) });
  };

  /* ---------- Exercise page ---------- */
  GT.page('exercise', { tab: 'train' }, function (id) {
    const e = GT.ex(id), hs = GT.hist(id), how = h('ol.how', h('li', 'Loading')), out = []; if (e.gone) return h('div.page', GT.head('Exercise not found', { back: '#/train/library' }));
    GT.script('js/data/exercise-text.js').then(() => { const t = window.GT_EX_TEXT[id]; GT.put(how, ...(t || ['No instructions for your own exercises.']).map((x) => h('li', x))); }).catch(() => GT.put(how, h('li', 'Instructions could not load. Open this page once while online.')));
    out.push(GT.head(e.n, { back: '#/train/library', right: e.own ? h('button.iconbtn', { onclick: () => GT.customSheet(e), 'aria-label': 'Edit' }, icon('edit')) : null }));
    if (e.img) out.push(h('div.exphotos', [0, 1].slice(0, e.img).map((i) => h('img', { src: `img/ex/${encodeURIComponent(id)}-${i}.webp`, alt: i ? 'End position' : 'Start position', loading: 'lazy', onerror: (ev) => ev.target.remove() }))));
    const sw = GT.swapFor(id), lf = GT.lifts().find((l) => l.ex === id), pl = GT.plateau(id);
    out.push(mat(null, h('div.stats', h('div', h('b', e.eq), h('span', 'Equipment')), h('div', h('b', e.k === 'stretch' ? 'Stretch' : e.m === 'c' ? 'Compound' : 'Isolation'), h('span', 'Type')), e.h ? h('div', h('b.dots', { 'aria-label': `${e.h} of 5` }, [1, 2, 3, 4, 5].map((i) => h('i' + (i <= e.h ? '.on' : '')))), h('span', { style: { display: 'block' } }, 'For growth')) : null), h('p', h('b', 'Works: '), GT.musText(e), e.s.length ? h('span.mutedt', `. Helps: ${e.s.map((m) => GT.MUSCLES[m]).join(', ')}`) : null), e.x2 ? h('p.mutedt', 'Enter the weight of one dumbbell or handle. Both count towards volume.') : null, e.u ? h('p.mutedt', 'Enter reps per side.') : null, e.bw ? h('p.mutedt', `About ${fmt(e.bw * 100)}% of your body weight counts as load${e.as ? ', minus the assistance' : ', plus any weight you add'}.`) : null, GT.exMap(e)));
    if (sw) out.push(mat(null, h('div.tip', h('h3', h('span.tag.info', 'Better option')), h('h3', GT.ex(sw.to).n), h('p', sw.why), sw.ref ? GT.ref(sw.ref) : null, h('div.btns', btn('See it', () => GT.go('#/exercise/' + encodeURIComponent(sw.to)), 'small ghost')))));
    if (hs.length) {
      const b = GT.bestE(id), tops = e.as ? Math.min(...GT.topSets(id).map((x) => x.kg)) : Math.max(...hs.map((x) => x.top)), rg = GT.rangeOf(id), tgt = GT.nextTarget(id, rg.lo, rg.hi, rg.sets), u = e.t === 'time' ? 's' : e.t === 'dist' ? 'm' : 'reps';
      out.push(mat('Your progress', h('div.stats', e.t ? h('div', h('b', `${Math.max(...hs.flatMap((x) => x.sets.map((q) => q.reps)))} ${u}`), h('span', 'Best set')) : h('div', h('b', b && b.best ? fmt(b.best, 1) + ' kg' : '–'), h('span', 'Best 1RM, estimated')), h('div', h('b', GT.kg(tops) + ' kg'), h('span', e.as ? 'Least assistance' : e.bw ? 'Most added' : 'Heaviest')), h('div', h('b', hs.length), h('span', hs.length === 1 ? 'Session' : 'Sessions'))), GT.repTime(id), tgt ? h('p', h('b', `Next time: ${GT.kg(tgt.kg)} kg × ${tgt.reps}. `), h('span.mutedt', tgt.why)) : null, pl ? h('p', h('span.tag.warn', 'Stalled'), h('span.mutedt', ` No new best since ${D.show(pl.since, { day: 'numeric', month: 'long' })}.`)) : null, lf ? GT.levelScale(lf) : null));
      const rx = GT.recs().filter((r) => r.ex === id); if (rx.length) out.push(mat('Suggested change', h('div', rx.map(GT.recCard))));
      out.push(mat('History', h('div.rows', [...hs].reverse().slice(0, 12).map((x) => row(D.rel(x.d), x.sets.map((q) => `${q.kg ? GT.kg(q.kg) + ' × ' : ''}${q.reps}${q.rir != null ? ` (${q.rir})` : ''}`).join(',  '), x.best ? h('span.r', fmt(x.best, 1), h('small', { style: { display: 'block' } }, '1RM')) : null, () => GT.go('#/session/' + x.w))), hs.some((x) => x.sets.some((q) => q.rir != null)) ? h('p.mutedt', 'Reps in reserve in brackets.') : null)));
    }
    out.push(mat('How to do it', how)); const alt = GT.alternatives(id, 5); if (alt.length) out.push(mat('Alternatives', h('div.rows', alt.map((x) => h('button.row', { type: 'button', onclick: () => GT.go('#/exercise/' + encodeURIComponent(x.id)) }, GT.exPic(x), h('span.grow', h('b', x.n), h('small', x.eq)), x.h === 5 ? h('span.tag.good', 'Top pick') : null)))));
    return h('div.page', out);
  });
  GT.levelScale = function (l) { const i = GT.levelOf(l.score), ex = GT.ex(l.ex), std = GT.stdFor(l.ex, GT.bwAt(D.key())), add = ex.bw ? ex.bw * GT.bwAt(D.key()) : 0, nx = i < 7 ? std * GT.STRENGTH_STEPS[i] - add : null; return h('div', h('div', { style: { display: 'flex', 'justify-content': 'space-between' } }, h('b', GT.LEVELS[i]), nx != null ? h('span.mutedt', `${GT.LEVELS[i + 1]} at ${nx >= 0 && add ? '+' : ''}${fmt(nx, 1)} kg`) : null), h('div.lvlbar', h('i', { style: { width: (i >= 7 ? 100 : (l.score / 12.5 - i) * 100) + '%' } }))); };
})();
