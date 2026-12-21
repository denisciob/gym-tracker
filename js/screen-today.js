/* Welcome flow and the Today screen */
(function () {
  const GT = window.GT, { h, D, S, fmt, icon, mat, btn, seg, field, row } = GT;

  /* ---------- Welcome ---------- */
  const W = { step: 0, goal: 'muscle', sex: 'm', birth: '', cm: null, kg: null, act: 1.55, exp: 'some', prog: 'ul', rec: {} };
  const QUICK = [['Barbell_Bench_Press_-_Medium_Grip', 'Bench press'], ['Barbell_Squat', 'Back squat'], ['Barbell_Deadlift', 'Deadlift'], ['Standing_Military_Press', 'Overhead press']];
  const pickList = (opts, val, on) => { const el = h('div.choice'); opts.forEach(([v, t, sub]) => el.append(h('button', { type: 'button', 'aria-pressed': String(v === val), onclick: (e) => { el.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', 'false')); e.currentTarget.setAttribute('aria-pressed', 'true'); on(v); } }, h('b', t), sub ? h('small', sub) : null))); return el; };
  GT.pickList = pickList;

  /* Three screens about what the app does, before the questions */
  const intro = function () {
    let k = 0; const ex = h('span.tag', 'Example'), rows = [38, 41, 40, 45, 47, 52].map((v, i, a) => ({ l: ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][i], full: ['July', 'August', 'September', 'October', 'November', 'December'][i], v: v * 1000, p: i ? a[i - 1] * 1000 : 0, pl: 'the month before' }));
    const slides = [[() => GT.gauge(51, { value: '12,480', unit: 'kg', label: 'Optimal volume' }), 'Know when you did enough', 'Tick your sets and the dial shows if the workout was too little, right, or too much. The zones come from muscle growth studies.'],
      [() => { const c = GT.periodLine(rows, { unit: 'kg' }); c.querySelector('details').remove(); return c; }, 'Watch yourself get stronger', 'Volume, weight and reps over days, weeks, months and years. The app also finds the muscles that lag and says what to change.'],
      [() => h('div.fsum', GT.ring(0.62, [h('b', '820'), h('small', 'kcal left')]), h('div', GT.meter('Protein', 112, 150, 'g', 'var(--accent)'), GT.meter('Carbs', 160, 260, 'g', 'var(--c2)'), GT.meter('Fat', 48, 75, 'g', 'var(--c3)'))), 'Food and supplements too', 'Calories and macros for your goal, and what each supplement really does. Everything stays on your phone, with no account.']];
    const dots = h('div.idots', slides.map(() => h('i'))), go = btn('Continue', () => k < 2 ? pg.scrollTo({ left: (k + 1) * pg.clientWidth, behavior: 'smooth' }) : end(), 'wide'), demo = h('button.link', { onclick: () => GT.setDemo(true) }, 'Look around with demo data first'), end = () => { W.intro = 1; GT.render(); window.scrollTo(0, 0); };
    const pg = h('div.ipager', slides.map(([, t, p], i) => h('section', h('div.ivis'), h('h1', t), h('p.lead', p)))), draw = () => { [...dots.children].forEach((d, i) => d.classList.toggle('on', i === k)); go.textContent = k < 2 ? 'Continue' : 'Set up my app'; demo.style.visibility = k < 2 ? 'hidden' : ''; const v = pg.children[k].firstChild; if (!v.firstChild) GT.put(v, slides[k][0](), ex.cloneNode(true)); };
    pg.addEventListener('scroll', () => { const n = Math.round(pg.scrollLeft / (pg.clientWidth || 1)); if (n !== k && slides[n]) { k = n; draw(); } }, { passive: true }); draw();
    return h('div.welcome.intro', h('div.ihead', h('img', { src: 'icons/icon-192.png', alt: '', width: 34, height: 34 }), h('b', 'Gym Tracker'), h('button.link', { onclick: end }, 'Skip')), pg, dots, go, demo);
  };
  GT.page('welcome', { bare: 1 }, function () {
    if (!W.intro) return intro();
    const next = () => { W.step++; GT.render(); window.scrollTo(0, 0); }, back = () => { W.step--; GT.render(); }, out = [];
    const foot = (label, f, skip) => h('div.btns.eq', W.step ? btn('Back', back, 'ghost') : null, skip || null, btn(label, f));
    if (W.step === 0) out.push(h('h1', 'What are you training for?'), h('p.mutedt', 'This sets your calories, protein and supplement advice. You can change it any time.'), pickList(Object.entries(GT.GOALS).map(([k, g]) => [k, g.n, g.t]), W.goal, (v) => { W.goal = v; }), foot('Next', next), h('button.link', { onclick: () => GT.setDemo(true) }, 'Look around with demo data first'));
    if (W.step === 1) {
      const b = GT.dateIn(W.birth, (v) => { W.birth = v; }), c = GT.numIn(W.cm, { unit: 'cm', ph: '180' }), k = GT.numIn(W.kg, { unit: 'kg', ph: '80' });
      out.push(h('h1', 'About your body'), h('p.mutedt', 'Used for your calories and to compare your lifts fairly. It stays on this phone.'), field('Sex, for the formulas', seg([['m', 'Male'], ['f', 'Female']], W.sex, (v) => { W.sex = v; })), field('Date of birth', b), h('div.grid2', field('Height', c), field('Weight', k)),
        foot('Next', () => { W.cm = GT.val(c); W.kg = GT.val(k); W.birth = b.value; const a = W.birth ? D.diff(D.key(), W.birth) / 365.25 : 0; if (!W.birth || a < 14 || a > 100) return GT.toast('Enter your date of birth. The app is for ages 14 and up.', 'bad'); if (!(W.cm > 120 && W.cm < 230)) return GT.toast('Enter your height in centimetres, for example 183.', 'bad'); if (!(W.kg > 35 && W.kg < 250)) return GT.toast('Enter your weight in kilograms, for example 82.5.', 'bad'); next(); }));
    }
    if (W.step === 2) out.push(h('h1', 'How active are you?'), pickList(GT.ACTIVITY, W.act, (v) => { W.act = v; }), h('h2', 'How long have you been lifting?'), pickList([['new', 'Less than 6 months'], ['some', '6 months to 2 years'], ['trained', 'More than 2 years']], W.exp, (v) => { W.exp = v; }), h('p.mutedt', 'Newer lifters grow from fewer sets, so the volume zones start lower.'), foot('Next', next));
    if (W.step === 3) out.push(h('h1', 'Pick a plan'), h('p.mutedt', 'Every template can be edited later.'), pickList(GT.PROGRAMS.map((p) => [p.id, p.n, p.t]), W.prog, (v) => { W.prog = v; }), foot('Next', next));
    if (W.step === 4) {
      const ins = {}, t5 = GT.textIn(W.rec.t5, { ph: '25:30' });
      out.push(h('h1', 'Your best lifts and run'), h('p.mutedt', 'Optional. With these, the app works out your level right away. Leave out anything you do not know.'),
        ...QUICK.map(([id, n]) => { const a = GT.numIn((W.rec[id] || [])[0], { unit: 'kg', label: n + ' weight' }), b = GT.numIn((W.rec[id] || [])[1], { unit: 'reps', int: 1, label: n + ' reps' }); ins[id] = [a, b]; return h('div', h('h3', { style: { 'margin-bottom': '6px' } }, n), h('div.grid2', a, b)); }),
        field('5 km run, best time', t5, 'Minutes and seconds, like 25:30'),
        foot('Finish', () => {
          const t = D.key(); S.profile = { goal: W.goal, sex: W.sex, birth: W.birth, cm: W.cm, kg: W.kg, act: W.act, exp: W.exp, since: t }; S.weights = [{ d: t, kg: W.kg }];
          const pr = GT.PROGRAMS.find((p) => p.id === W.prog); S.templates = pr.use.map(GT.makeTemplate); S.schedule = JSON.parse(JSON.stringify(pr.plan));
          for (const id in ins) { const kg = GT.val(ins[id][0]), r = GT.val(ins[id][1]); if (kg && kg < 600) S.records.push({ id: GT.uid(), type: 'lift', ex: id, kg, reps: r || 1, bw: W.kg, d: t }); }
          const m = GT.parseMin(t5.value); if (m && m > 12 && m < 80) S.records.push({ id: GT.uid(), type: 'aero', act: 'run', km: 5, min: m, d: t });
          GT.save('profile', 'weights', 'templates', 'schedule', 'records'); GT.checkAch(); GT.go('#/today'); if (S.records.length) setTimeout(() => GT.go('#/level'), 50);
        }));
    }
    return h('div.welcome', h('div.steps', [0, 1, 2, 3, 4].map((i) => h('i' + (i <= W.step ? '.on' : '')))), ...out);
  });

  /* ---------- Shared bits ---------- */
  GT.levelStrip = function (link = true) {
    const L = GT.level();
    if (L.total == null) return GT.row('Find your level', 'Add a record or finish a workout', null, () => GT.go('#/level'), icon('target'));
    const pct = L.idx >= 7 ? 100 : (L.total / 12.5 - L.idx) * 100;
    return h(link ? 'button.lvl' : 'div.lvl', { onclick: link ? () => GT.go('#/level') : null }, GT.levelBar(L.idx), h('span.grow', h('small', L.provisional ? 'Level, provisional' : 'Level ' + (L.idx + 1)), h('b', GT.LEVELS[L.idx]), h('span.lvlbar', { style: { display: 'block' } }, h('i', { style: { width: pct + '%' } }))));
  };
  GT.tipCard = function (t, dismiss = true) {
    const ic = { bad: 'info', warn: 'info', info: 'swap', good: 'check' }[t.kind], lab = { bad: 'Do this first', warn: 'Worth fixing', info: 'Idea' }[t.kind];
    const act = t.act && (() => { if (t.act.deload) { S.settings.deload = D.add(D.key(), 6); S.dismissed[t.id] = D.add(D.key(), 35); GT.save('settings', 'dismissed'); GT.toast('Deload week is on for 7 days. Targets are lighter.', 'good'); GT.refresh(); } else if (t.act.go) GT.go(t.act.go); else if (t.act.ex) GT.go('#/exercise/' + encodeURIComponent(t.act.ex)); });
    return h('div.tip', h('h3', h('span.tag.' + t.kind, lab), null), h('h3', t.title), h('p', t.text), t.act && t.act.ref ? GT.ref(t.act.ref) : null, h('div.btns', t.act ? btn(t.act.label, act, 'small ghost') : null, t.act && t.act.swap ? btn('Swap in my templates', () => { let n = 0; (S.templates || []).forEach((tp) => tp.items.forEach((i) => { if (i.ex === t.act.swap[0]) { i.ex = t.act.swap[1]; delete i.kg; delete i.kgAt; n++; } })); S.dismissed[t.id] = D.add(D.key(), 60); GT.save('templates', 'dismissed'); GT.toast(n ? `Swapped in ${GT.pl(n, 'template')}.` : 'It is not in any template.', n ? 'good' : ''); GT.refresh(); }, 'small ghost') : null, dismiss ? h('button.link', { onclick: () => { S.dismissed[t.id] = D.add(D.key(), 14); GT.save('dismissed'); GT.refresh(); } }, 'Hide for 2 weeks') : null));
  };
  GT.meter = (name, v, t, unit, color, over) => h('div.meter', h('div', h('span', name), h('span', `${fmt(v)} of ${fmt(t)} ${unit}`)), h('div.bar0', { style: { '--k': over && v > t ? 'var(--bad)' : color } }, h('i', { style: { width: GT.clamp(v / (t || 1), 0, 1) * 100 + '%' } })));

  GT.addWater = (ml) => { const d = D.key(); S.water[d] = Math.max(0, (S.water[d] || 0) + ml); GT.save('water'); GT.refresh(); };
  GT.weightSheet = function () {
    const last = S.weights.length ? [...S.weights].sort((a, b) => a.d < b.d ? 1 : -1)[0] : null, i = GT.numIn(last && last.kg, { unit: 'kg' }); let day = D.key();
    GT.sheet('Body weight', [field('Weight', i), field('Date', GT.dateIn(day, (v) => { day = v; })), h('p.mutedt', 'Weigh in the morning, before breakfast, for the steadiest trend.')], { foot: (api) => btn('Save weight', () => { const kg = GT.val(i); if (!(kg > 30 && kg < 300)) return GT.toast('Enter a weight in kilograms, for example 82.5.', 'bad'); S.weights = S.weights.filter((w) => w.d !== day).concat({ d: day, kg }).sort((a, b) => a.d < b.d ? -1 : 1); GT.save('weights'); api.close(); GT.toast('Weight saved.', 'good'); GT.checkAch(); GT.refresh(); }, 'wide') });
  };

  /* ---------- Today ---------- */
  GT.page('today', function () {
    const t = D.key(), dow = D.dow(t), plan = ((S.schedule || {})[dow] || []).map((id) => (S.templates || []).find((x) => x.id === id)).filter(Boolean), doneW = S.workouts.filter((w) => w.d === t), out = [];
    out.push(GT.head(D.LONG[dow], { sub: D.show(t, { day: 'numeric', month: 'long' }) + (GT.dayStreak() > 1 ? `, ${GT.dayStreak()} days in a row` : ''), right: h('button.iconbtn', { onclick: () => GT.go('#/settings'), 'aria-label': 'Settings' }, icon('gear')) }));
    if (GT.updateReady) out.push(h('div.banner', h('span', 'A new version is ready.'), btn('Reload', () => GT.reloadApp(), 'small')));
    if (GT.demo) out.push(h('div.banner', h('span', 'You are looking at demo data.'), btn('Use my data', () => GT.setDemo(false), 'small')));
    else if (S.workouts.length >= 5 && D.diff(t, S.settings.backupAt || S.profile.since || t) >= 14) out.push(h('div.banner', h('span', 'Your last backup is more than two weeks old.'), btn('Back up', () => GT.go('#/settings'), 'small')));

    /* plan */
    if (!S.active) {
      if (doneW.length) { const st = doneW.map(GT.stats); out.push(mat('Done today', ...doneW.map((w, i) => row(w.n, `${GT.big(st[i].vol)} kg, ${GT.pl(st[i].sets, 'set')}${st[i].min ? `, ${st[i].min} min` : ''}`, null, () => GT.go('#/session/' + w.id), icon('check', 'up'))), plan.filter((p) => !doneW.some((w) => w.tpl === p.id)).map((p) => btn(`Start ${p.n}`, () => GT.startWorkout(p), 'ghost')))); }
      else if (plan.length) out.push(mat(null, h('div.plan-now', plan.map((p) => h('div', h('p.big', p.n), h('p.mutedt', p.items.slice(0, 4).map((i) => GT.ex(i.ex).n).join(', ') + (p.items.length > 4 ? ` and ${p.items.length - 4} more` : '')), h('div', { style: { 'margin-top': '12px' } }, btn('Start workout', () => GT.startWorkout(p), 'wide')))), GT.deloadOn() ? h('p.mutedt', `Deload week until ${D.show(S.settings.deload, { weekday: 'long' })}.`) : null)));
      else { let nx = null; for (let i = 1; i < 8 && !nx; i++) { const id = ((S.schedule || {})[(dow + i) % 7] || [])[0], tp = (S.templates || []).find((x) => x.id === id); if (tp) nx = [tp, D.LONG[(dow + i) % 7]]; } out.push(mat(null, h('div.plan-now', h('p.big', nx ? 'Rest day' : 'Nothing planned'), h('p.mutedt', nx ? `Next up: ${nx[0].n} on ${nx[1]}.` : 'Plan your week in Train, or just start.'), h('div.btns.eq', btn('Start anyway', () => GT.pickStart(), 'ghost'), btn('Log cardio', () => GT.cardioSheet(), 'ghost'))))); }
    }
    /* progress over the last month, only when there is some */
    const pg = GT.progress30(); if (pg.show) {
      const info = h('p.pgc-info', { 'aria-live': 'polite' }), big = Math.round(pg.gain) >= 1;
      const chips = pg.lifts.map((l) => { const e = GT.ex(l.id), c = h('button.pgc-chip', { type: 'button', 'aria-pressed': 'false', onclick: () => { const on = c.getAttribute('aria-pressed') !== 'true'; chips.forEach((x) => x.setAttribute('aria-pressed', 'false')); c.setAttribute('aria-pressed', String(on)); GT.put(info, on ? [h('b', e.n), `: ${fmt(l.from, 1)} \u2192 ${fmt(l.to, 1)} kg estimated 1RM, best set ${l.set.kg ? GT.kg(l.set.kg) + ' kg × ' : ''}${l.set.reps}.`, l.pr ? h('span.pgc-pr', 'PR') : null] : []); } }, e.n, h('em', `+${Math.max(1, Math.round(l.ch * 100))}%`)); return c; });
      out.push(mat(['Your progress', h('span.mutedt', 'Last 30 days')], h('div.pgc-top', h('div.pgc-big', h('b', big ? `+${Math.round(pg.gain)}%` : GT.pl(pg.prs, 'PR')), h('small', big ? 'vs the month before' : 'this month')), GT.spark(pg.line, 220, 48)),
        h('p.pgc-sub', `Estimated 1RM, last 12 weeks.${big && pg.prs ? ` ${GT.pl(pg.prs, 'PR')} this month.` : ''}`), chips.length ? h('div.pgc-chips', chips) : null, info));
    }

    /* year in review: from 20 December to 10 January */
    const yr = t.slice(5) >= '12-20' ? t.slice(0, 4) : t.slice(5) <= '01-10' ? String(+t.slice(0, 4) - 1) : null; if (yr && GT.year(yr).n >= 3) out.push(mat(null, row(`Your ${yr} in the gym`, 'A picture you can save or share', null, () => GT.shareYear(yr), icon('cup'))));

    /* suggested changes to weight, reps and sets */
    const recs = GT.recs(); if (recs.length) out.push(mat(null, GT.recsRow(recs)));

    /* level */
    out.push(mat(null, GT.levelStrip()));

    /* week volume */
    const a7 = D.add(t, -6), wk = GT.musBetween(a7, t), dl = GT.dial(wk.mus, wk.direct, 'week'), vol = GT.metricBetween('vol', a7, t), pv = GT.metricBetween('vol', D.add(t, -13), D.add(t, -7)), pct = pv ? (vol / pv - 1) * 100 : null;
    if (S.workouts.length) out.push(mat(['Last 7 days', GT.link('Muscles', () => GT.go('#/progress/muscles'))], GT.gauge(dl.any ? dl.pos : null, { value: GT.big(vol), unit: 'kg lifted', label: dl.any ? GT.ZONE[dl.zone] + ' weekly volume' : 'No sets in the last 7 days' }), pct != null ? h('p.mutedt', { style: { 'text-align': 'center' } }, h('b', { class: pct >= 0 ? 'up' : 'dn' }, `${pct >= 0 ? '+' : ''}${fmt(pct)}%`), ' against the 7 days before') : null));

    /* food, water, supplements */
    const f = GT.dayFood(t), g = GT.targets(t);
    out.push(mat(['Food', GT.link('Add food', () => GT.go('#/fuel'))], h('div.fsum', GT.ring(f.kcal / g.kcal, [h('b', fmt(Math.abs(g.kcal - f.kcal))), h('small', f.kcal <= g.kcal ? 'kcal left' : 'kcal over')]), h('div', GT.meter('Protein', f.p, g.p, 'g', 'var(--accent)'), GT.meter('Carbs', f.c, g.c, 'g', 'var(--c2)'), GT.meter('Fat', f.f, g.f, 'g', 'var(--c3)'))),
      h('div.water', icon('drop'), h('span.grow', h('b', `${fmt((S.water[t] || 0) / 1000, 2)} l`), h('small', ` of ${fmt(GT.waterGoal(t) / 1000, 1)} l water`)), btn('+250', () => GT.addWater(250), 'small ghost'), btn('+500', () => GT.addWater(500), 'small ghost'))));
    if (S.supps.length) out.push(mat(['Supplements', GT.link('Manage', () => GT.go('#/fuel/supps'))], GT.suppChecks(t)));

    /* coach */
    const tips = GT.coach(); if (tips.length) out.push(mat(['Coach', tips.length > 2 ? GT.link(`All ${tips.length}`, () => GT.go('#/coach')) : null], h('div', tips.slice(0, 2).map((x) => GT.tipCard(x)))));
    const lw = D.add(D.week(t), -7), rp = GT.report(lw); if (dow < 3 && !rp.empty) out.push(mat(null, row('Last week\u2019s report is ready', `${GT.pl(rp.n, 'workout')}, ${GT.pl(rp.prs.length, 'record')}`, null, () => GT.go('#/report/' + lw), icon('list'))));
    if (S.goals.length) out.push(mat(['Goals', GT.link('All goals', () => GT.go('#/goals'))], h('div.rows', S.goals.slice(0, 3).map(GT.goalRow))));
    return h('div.page', out);
  });
  /* ---------- Suggested changes ---------- */
  const KIND = { up: ['More weight', 'good'], down: ['Less weight', 'warn'], reps: ['More reps', 'good'], more: ['Longer', 'good'], sets: ['More sets', 'info'], fewer: ['Fewer sets', 'warn'], range: ['New rep range', 'info'] };
  GT.recsRow = (l) => row(`${GT.pl(l.length, 'suggested change')}`, 'From your last sessions', null, () => GT.go('#/changes'), icon('target'));
  GT.recCard = function (r, k, all) { // the study link is left out where several cards share one list
    const n = [...new Set(r.use.map(([t]) => t.n))].join(', '), hide = () => { S.dismissed[r.id] = D.add(D.key(), 14); GT.save('dismissed'); GT.refresh(); };
    return h('div.tip', h('h3', h('span.tag.' + KIND[r.kind][1], KIND[r.kind][0])), h('h3', GT.ex(r.ex).n), h('p', h('b', r.to)), h('p', r.why), h('p.mutedt', r.auto ? 'Already set for your next workout.' : `Changes ${n}.`), r.ref && !(all && all.length > 1) ? GT.ref(r.ref) : null,
      h('div.btns', r.auto ? null : btn('Apply', () => { const back = GT.applyRec(r); GT.toast(`${GT.ex(r.ex).n}: changed.`, 'good', { label: 'Undo', f: back }); GT.refresh(); }, 'small'), GT.link('Hide for 2 weeks', hide)));
  };
  /* the ones that need a yes as cards, the weights the app already moved as short rows */
  const autoRows = (l) => h('div.rows', l.map((r) => row(GT.ex(r.ex).n, r.why, r.to, () => GT.go('#/exercise/' + encodeURIComponent(r.ex)))));
  GT.recsNext = (l) => { const a = l.filter((r) => r.auto), b = l.filter((r) => !r.auto); return [b.length ? h('div', b.slice(0, 2).map(GT.recCard)) : null, a.length ? autoRows(a) : null]; };
  GT.page('changes', { tab: 'train' }, () => { const l = GT.recs(), a = l.filter((r) => r.auto), b = l.filter((r) => !r.auto), refs = [...new Set(l.map((r) => r.ref).filter(Boolean))]; return h('div.page', GT.head('Suggestions', { back: '#/train', sub: 'From your last sessions' }), b.length ? mat('Your call', h('div', b.map((r) => GT.recCard(r, 0, [1, 2])))) : null, a.length ? mat('Already set for next time', autoRows(a)) : null, refs.length ? mat('Based on', h('div', refs.map((x) => h('p', GT.ref(x))))) : null, l.length ? null : mat(null, h('p.empty', 'Nothing to change right now. After two sessions of an exercise with the same rep range, suggestions show up here.')), h('p.mutedt', { style: { padding: '0 20px 8px' } }, 'One suggestion per exercise, for the exercises in your templates. They are rules of thumb from your own numbers, so skip one that does not fit how you felt.')); });
  GT.page('coach', { tab: 'progress' }, () => { const tips = GT.coach(); return h('div.page', GT.head('Coach', { back: '#/today', sub: 'Built from your last 4 weeks' }), mat(null, tips.length ? h('div', tips.map((x) => GT.tipCard(x))) : h('p.empty', S.workouts.length ? 'Nothing to fix right now. Keep going.' : 'Finish a few workouts and advice shows up here.')), mat(null, row('How the advice works', 'Studies, formulas and our own conventions', null, () => GT.go('#/science'), icon('book')))); });
})();
