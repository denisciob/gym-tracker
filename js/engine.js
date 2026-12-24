/* Training maths: volume, hard sets, 1RM, records, progression, coach, level. No DOM in here. */
(function () {
  const GT = window.GT, { D, S, sum, mean, median, clamp } = GT;

  /* ---------- Exercise lookup ---------- */
  let exMap = null, exN = -1;
  GT.allEx = () => GT.memo('allEx', () => window.GT_EXERCISES.concat(S.customEx || []));
  GT.ex = function (id) {
    const n = (S.customEx || []).length;
    if (!exMap || exN !== n) { exMap = new Map(window.GT_EXERCISES.concat(S.customEx || []).map((e) => [e.id, e])); exN = n; }
    return exMap.get(id) || { id, n: 'Deleted exercise', p: [], s: [], eq: 'Other', k: 'lift', m: 'i', h: 2, img: 0, gone: 1 };
  };
  const exText = new Map();
  GT.searchEx = function (q, f = {}) {
    const words = GT.norm(q || '').split(' ').filter(Boolean).map((w) => w.length > 3 ? w.replace(/s$/, '') : w); // "raises" also finds "raise"
    const out = [];
    for (const e of GT.allEx()) {
      if (e.hidden) continue;
      if (f.muscle && !e.p.includes(f.muscle) && !(f.sec && e.s.includes(f.muscle))) continue;
      if (f.eq && e.eq !== f.eq) continue;
      if (f.kind === 'lift' ? ['stretch', 'cardio'].includes(e.k) : f.kind && e.k !== f.kind) continue;
      let t = exText.get(e.id);
      if (!t) exText.set(e.id, t = [GT.norm(e.n), GT.norm((e.a || '') + ' ' + e.eq + ' ' + e.p.map((m) => GT.MUSCLES[m]).join(' '))]);
      let sc = e.h * 4 + (e.img ? 1 : 0) + (GT.STD[e.id] ? 8 : 0), ok = true;
      for (const w of words) {
        if ((' ' + t[0]).includes(' ' + w)) sc += 12; else if ((' ' + t[1]).includes(' ' + w)) sc += 7; else if (t[0].includes(w)) sc += 4; else { ok = false; break; }
      }
      if (!ok) continue;
      if (words.length) { sc -= t[0].length * 0.12; if (t[0].startsWith(words.join(' '))) sc += 3; }
      sc += Math.min(8, (GT.useCount()[e.id] || 0) * 1.5);
      out.push([sc, e]);
    }
    return out.sort((a, b) => b[0] - a[0] || (a[1].n < b[1].n ? -1 : 1)).map((x) => x[1]);
  };
  GT.useCount = () => GT.memo('useCount', () => { const c = {}; S.workouts.forEach((w) => w.items.forEach((i) => { c[i.ex] = (c[i.ex] || 0) + 1; })); return c; });

  /* ---------- Body weight on a date ---------- */
  GT.bwAt = function (day) {
    const w = S.weights; let best = null;
    for (const x of w) if (x.d <= day && (!best || x.d > best.d)) best = x;
    return (best || w[0] || {}).kg || (S.profile && S.profile.kg) || 75;
  };
  GT.age = () => S.profile && S.profile.birth ? Math.max(14, Math.floor(D.diff(D.key(), S.profile.birth) / 365.25)) : 25;
  GT.sex = () => (S.profile && S.profile.sex) || 'm';

  /* ---------- One set ---------- */
  /* load used for 1RM: one dumbbell, or body weight + extra */
  GT.liftLoad = (ex, set, bw) => { const w = set.kg || 0; return ex.as ? Math.max(0, bw - w) : ex.bw ? ex.bw * bw + w : w; };
  GT.setVolume = function (ex, set, bw) { // reps x kg actually moved
    if (set.t === 'W' || ex.t || !set.reps) return 0;
    return GT.liftLoad(ex, set, bw) * (ex.x2 ? 2 : 1) * set.reps * (ex.u ? 2 : 1);
  };
  /* how much of a "hard set" it counts as */
  GT.hardSet = function (ex, set) {
    if (set.t === 'W' || ['stretch', 'cardio'].includes(ex.k) || ex.h === 1) return 0;
    if (!set.reps) return 0;
    let v = ex.k === 'plyo' || ex.k === 'olympic' || ex.k === 'strongman' || ex.t === 'dist' ? 0.5 : 1;
    if (set.t === 'D') v *= 0.5;
    if (set.rir != null && set.rir >= 5) v *= 0.5;
    if (!ex.t && (set.reps < 4 || set.reps > 35)) v *= 0.5;
    return v;
  };
  GT.e1rm = function (load, reps, rir) {
    if (!load || !reps) return 0;
    const r = reps + (rir != null ? Math.min(rir, 4) : 0);
    if (r <= 1) return load;
    if (r > 15) return 0;
    const ep = load * (1 + r / 30), br = load * 36 / (37 - r);
    return r <= 10 ? (ep + br) / 2 : ep;
  };
  /* estimated 1RM of a logged set; pointless for light body-weight moves such as leg raises */
  GT.orm = (ex, set, bw) => ex.t || (ex.bw && ex.bw < 0.6) ? 0 : GT.e1rm(GT.liftLoad(ex, set, bw), set.reps, set.rir);
  GT.done = (it) => it.sets.filter((s) => s.done && s.reps);

  /* ---------- One workout ---------- */
  GT.wStats = function (w) {
    const day = w.d, bw = w.bw || GT.bwAt(day), mus = {}, direct = {};
    let vol = 0, sets = 0, reps = 0, hard = 0, top = 0;
    for (const it of w.items) {
      const ex = GT.ex(it.ex);
      for (const st of GT.done(it)) {
        if (st.t === 'W') continue;
        const hs = GT.hardSet(ex, st); vol += GT.setVolume(ex, st, bw); sets++;
        if (!ex.t) { reps += st.reps * (ex.u ? 2 : 1); top = Math.max(top, GT.liftLoad(ex, st, bw)); }
        hard += hs;
        ex.p.forEach((m) => { mus[m] = (mus[m] || 0) + hs; direct[m] = (direct[m] || 0) + hs; });
        ex.s.forEach((m) => { mus[m] = (mus[m] || 0) + hs * 0.5; });
      }
    }
    return { vol, sets, reps, hard, top, mus, direct, min: w.end ? Math.round((w.end - w.start) / 6e4) : 0 };
  };
  GT.stats = (w) => GT.memo('ws' + w.id, () => GT.wStats(w));

  /* ---------- Volume zones and gauge ---------- */
  GT.expFactor = () => ({ new: 0.7, some: 0.9, trained: 1 }[(S.profile && S.profile.exp) || 'some']);
  GT.zones = function (m, kind) {
    const z = kind === 'week' ? GT.WEEK_ZONES : GT.SESSION_ZONES;
    let f = GT.expFactor();
    if (m && !GT.MAIN_MUSCLES.includes(m)) f *= 0.6; // small or mostly indirect muscles need less
    if (m) f *= GT.personalFactor(m).f;
    return { low: z.low * f, optLow: z.optLow * f, optHigh: z.optHigh * Math.max(f, 0.6), high: z.high * Math.max(f, 0.65) };
  };
  /* sets -> 0..100 on the dial; 36..64 is the green part */
  GT.gaugePos = function (v, z) {
    const pts = [[0, 0], [z.low, 18], [z.optLow, 36], [z.optHigh, 64], [z.high, 82], [z.high * 1.4, 100]];
    for (let i = 1; i < pts.length; i++) if (v <= pts[i][0]) { const [a, pa] = pts[i - 1], [b, pb] = pts[i]; return pa + (pb - pa) * (v - a) / (b - a || 1); }
    return 100;
  };
  GT.zoneOf = (p) => p < 18 ? 0 : p < 36 ? 1 : p <= 64 ? 2 : p <= 82 ? 3 : 4;
  GT.ZONE = ['Very low', 'Low', 'Optimal', 'High', 'Very high'];
  GT.ZONE_CSS = ['var(--bad)', 'var(--warn)', 'var(--good)', 'var(--warn)', 'var(--bad)'];
  /* needle for a set of muscles: average position, weighted by the sets done directly */
  GT.dial = function (sets, direct, kind) {
    let a = 0, b = 0; const rows = [];
    for (const m in sets) {
      const p = GT.gaugePos(sets[m], GT.zones(m, kind));
      if (direct[m] >= 1) { a += p * direct[m]; b += direct[m]; }
      rows.push({ m, v: sets[m], p, direct: direct[m] || 0 });
    }
    rows.sort((x, y) => y.direct - x.direct || y.v - x.v);
    const pos = b ? a / b : 0;
    return { pos, zone: GT.zoneOf(pos), rows, any: b > 0 };
  };
  GT.sessionDial = (w) => { const s = GT.wStats(w); return Object.assign(GT.dial(s.mus, s.direct, 'session'), { s }); };

  /* ---------- Weekly sets per muscle ---------- */
  GT.musBetween = (from, to) => GT.memo('mb' + from + to, () => {
    const mus = {}, direct = {};
    S.workouts.forEach((w) => { if (w.d >= from && w.d <= to) { const s = GT.stats(w); for (const m in s.mus) mus[m] = (mus[m] || 0) + s.mus[m]; for (const m in s.direct) direct[m] = (direct[m] || 0) + s.direct[m]; } });
    return { mus, direct };
  });
  GT.firstDay = () => GT.memo('first', () => S.workouts.reduce((a, w) => (!a || w.d < a ? w.d : a), null));
  /* average weekly sets over the last 28 days (shorter if you just started) */
  GT.weeklyAvg = (end = D.key()) => GT.memo('wa' + end, () => {
    const f = GT.firstDay(); if (!f) return { mus: {}, direct: {}, weeks: 0 };
    const weeks = clamp((D.diff(end, f) + 1) / 7, 1, 4), { mus, direct } = GT.musBetween(D.add(end, -27), end);
    const a = {}, b = {}; for (const m in mus) a[m] = mus[m] / weeks; for (const m in direct) b[m] = direct[m] / weeks;
    return { mus: a, direct: b, weeks };
  });
  GT.thisWeek = () => { const d = D.key(); return GT.musBetween(D.week(d), d); };

  /* ---------- Exercise history ---------- */
  GT.hist = (id) => GT.memo('h' + id, () => {
    const out = [], ex = GT.ex(id);
    for (const w of [...S.workouts].sort((a, b) => a.start - b.start)) {
      const its = w.items.filter((i) => i.ex === id); if (!its.length) continue;
      const bw = w.bw || GT.bwAt(w.d), sets = its.flatMap(GT.done).filter((s) => s.t !== 'W'); if (!sets.length) continue;
      const e = { d: w.d, w: w.id, s: w.start, sets, vol: 0, hard: 0, best: 0, top: 0, topReps: 0, reps: 0, note: its[0].note };
      for (const s of sets) {
        e.vol += GT.setVolume(ex, s, bw); e.hard += GT.hardSet(ex, s); e.reps += s.reps;
        if (s.t !== 'D') e.best = Math.max(e.best, GT.orm(ex, s, bw));
        if ((s.kg || 0) > e.top) { e.top = s.kg || 0; e.topReps = s.reps; } else if ((s.kg || 0) === e.top) e.topReps = Math.max(e.topReps, s.reps);
      }
      out.push(e);
    }
    return out;
  });
  GT.bestE = (id, days) => { const from = days ? D.add(D.key(), -days) : ''; return GT.hist(id).filter((h) => h.d >= from).reduce((a, h) => h.best > (a ? a.best : 0) ? h : a, null); };

  /* records a set would break. before = history without the current workout */
  GT.prFor = function (id, set, bw, before) {
    const ex = GT.ex(id); if (set.t === 'W' || set.t === 'D' || !set.reps || !before.length) return [];
    if (ex.t) { const m = Math.max(...before.flatMap((h) => h.sets.map((s) => s.reps))); return set.reps > m ? ['longest'] : []; }
    const all = before.flatMap((h) => h.sets), out = [], kg = set.kg || 0;
    const e = GT.orm(ex, set, bw);
    if (!ex.as && kg > Math.max(...all.map((s) => s.kg || 0))) out.push('weight');
    if (e && e > Math.max(...before.map((h) => h.best)) * 1.002) out.push('1RM');
    const same = all.filter((s) => ex.as ? (s.kg || 0) <= kg : (s.kg || 0) >= kg);
    if (same.length && set.reps > Math.max(...same.map((s) => s.reps)) && !out.length) out.push('reps');
    return out;
  };
  GT.workoutPRs = function (w) {
    const out = [];
    for (const it of w.items) {
      const before = GT.hist(it.ex).filter((h) => h.w !== w.id && (h.d < w.d || (h.d === w.d && h.w < w.id))), bw = w.bw || GT.bwAt(w.d);
      const got = {}; GT.done(it).forEach((s) => GT.prFor(it.ex, s, bw, before).forEach((k) => {
        const e = GT.orm(GT.ex(it.ex), s, bw); if (!got[k] || e > got[k].e) got[k] = { s, e };
      }));
      for (const k in got) out.push({ ex: it.ex, k, s: got[k].s, e: got[k].e });
    }
    return out;
  };
  /* The most impressive lifts of a workout: best set rated against the strength standards of the average lifter
     (the same scores as your level, adjusted for body weight, sex and age). A PR shows how much its estimated 1RM beat the best one before. */
  GT.bestLifts = function (w, n = 3) {
    const bw = w.bw || GT.bwAt(w.d), prs = GT.workoutPRs(w), by = {};
    for (const it of w.items) {
      const e = GT.ex(it.ex), sets = GT.done(it).filter((s) => s.t !== 'W' && s.t !== 'D'); if (!sets.length) continue;
      const std = GT.stdFor(it.ex, bw), sc = (s) => GT.orm(e, s, bw), top = sets.reduce((a, s) => sc(s) > sc(a) ? s : a), score = std && sc(top) ? GT.xScore(sc(top) / std) : null;
      const mine = prs.filter((p) => p.ex === it.ex); let s = top, gain = null;
      if (mine.length) { // any record counts as a PR; the percent is how much the estimated 1RM beat your best one before
        s = mine.slice().sort((a, b) => b.e - a.e)[0].s;
        const before = GT.hist(it.ex).filter((h) => h.w !== w.id && (h.d < w.d || (h.d === w.d && h.w < w.id))), mx = (a) => Math.max(...a, 0), all = before.flatMap((h) => h.sets), kg = s.kg || 0;
        const now = sc(s), old = now ? mx(before.map((h) => h.best)) : mx((e.t ? all : all.filter((q) => e.as ? (q.kg || 0) <= kg : (q.kg || 0) >= kg)).map((q) => q.reps)); // no 1RM for timed or light body-weight moves: reps or seconds
        const v = now || s.reps; if (old > 0 && v > old) gain = Math.max(1, Math.round((v / old - 1) * 100));
      }
      const q = { ex: it.ex, e, s, score, pr: mine.length > 0, gain }; if (!by[it.ex] || (q.score || 0) > (by[it.ex].score || 0)) by[it.ex] = q;
    }
    const all = Object.values(by), rated = all.filter((q) => q.score != null).sort((a, b) => b.score - a.score);
    return rated.concat(all.filter((q) => q.score == null && q.pr)).slice(0, n); // lifts without a standard only make it with a record
  };



  /* Progress card on Today. For every lift with a load: best estimated 1RM of the last 30 days against the best of days 31 to 90.
     The line is the mean of each lift's 30-day best, as a share of its best now, week by week for 12 weeks. */
  GT.progress30 = () => GT.memo('prog30', () => {
    const today = D.key(), a = D.add(today, -30), b = D.add(today, -90), lifts = [], weeks = [...Array(12)].map((_, k) => D.add(today, -7 * (11 - k)));
    for (const id of Object.keys(GT.useCount())) {
      const hs = GT.hist(id).filter((h) => h.best > 0), now = hs.filter((h) => h.d > a), pre = hs.filter((h) => h.d > b && h.d <= a); if (!now.length || !pre.length) continue;
      const top = now.reduce((x, h) => h.best > x.best ? h : x), from = Math.max(...pre.map((h) => h.best)), e = GT.ex(id), bw = GT.bwAt(top.d), set = top.sets.reduce((x, s) => GT.orm(e, s, bw) > GT.orm(e, x, bw) ? s : x);
      let v = weeks.map((t) => { const w = hs.filter((h) => h.d <= t && h.d > D.add(t, -30)); return w.length ? Math.max(...w.map((h) => h.best)) : null; });
      v = v.map((x, i) => x != null ? x : v.slice(0, i).reverse().find((y) => y != null) ?? v.slice(i).find((y) => y != null)); // carry the last value forward, the first one back
      lifts.push({ id, from, to: top.best, ch: top.best / from - 1, set, pr: top.best > Math.max(...hs.filter((h) => h.d <= a).map((h) => h.best)) * 1.002, v: v.map((x) => x / top.best) });
    }
    const prs = S.workouts.filter((w) => w.d > a).reduce((n, w) => n + new Set(GT.workoutPRs(w).map((p) => p.ex)).size, 0);
    const gain = lifts.length ? GT.sum(lifts, (l) => l.ch) / lifts.length * 100 : 0, line = weeks.map((_, k) => GT.sum(lifts, (l) => l.v[k]) / (lifts.length || 1));
    return { all: lifts, lifts: lifts.filter((l) => l.ch > 0.005).sort((x, y) => y.ch - x.ch).slice(0, 3), gain, prs, line, show: (gain >= 1 && lifts.some((l) => l.ch > 0.005)) || prs > 0 };
  });

  /* ---------- Next target (double progression) ---------- */
  const BIG = ['squat', 'hinge'];
  GT.step = function (ex) {
    const std = GT.STD[ex.id], big = std && BIG.includes(std[2]);
    if (ex.eq === 'Dumbbell') return ex.m === 'c' ? 2 : 1;
    if (ex.bw) return 2.5;
    if (ex.m === 'i') return 2.5;
    return big ? 5 : 2.5;
  };
  /* the rep range you use for an exercise: from a template, else from the last workout with it */
  GT.rangeOf = function (id) { for (const t of S.templates || []) { const i = t.items.find((x) => x.ex === id); if (i) return i; } for (let k = S.workouts.length - 1; k >= 0; k--) { const i = S.workouts[k].items.find((x) => x.ex === id && x.lo); if (i) return { lo: i.lo, hi: i.hi, sets: i.plan || 3 }; } return { lo: 8, hi: 12, sets: 3 }; };
  /* Reps you need on every set before the next weight, when that weight is over 10% heavier (small dumbbells, light cables); 0 when you can just add weight */
  GT.repsFirst = function (ex, kg, lo) { const load = GT.liftLoad(ex, { kg }, GT.bwAt(D.key())), jump = load > 0 ? GT.step(ex) / load : 0; return jump > 0.1 ? Math.min(20, Math.ceil(30 * ((1 + lo / 30) * (1 + jump) - 1))) : 0; };
  GT.nextTarget = function (id, lo = 8, hi = 12, nsets = 3) {
    const ex = GT.ex(id), h = GT.hist(id); if (!h.length || ex.t) return null;
    const last = h[h.length - 1], work = last.sets.filter((s) => s.t === 'N' || s.t === 'F' || !s.t); if (!work.length) return null;
    const kg = Math.max(...work.map((s) => s.kg || 0)), at = work.filter((s) => (s.kg || 0) === kg), minR = Math.min(...at.map((s) => s.reps)), maxR = Math.max(...at.map((s) => s.reps));
    const st = GT.step(ex), dir = ex.as ? -1 : 1; let t;
    const need = GT.repsFirst(ex, kg, lo);
    if (minR >= hi && minR < need) t = { kg, reps: minR + 1, why: `The next weight is ${GT.fmt(st / kg * 100)}% heavier. Get ${need} reps on every set first.` };
    else if (minR >= hi && at.length >= Math.min(2, nsets)) t = { kg: Math.max(0, kg + dir * st), reps: lo, why: `You hit ${hi}+ reps on every set, so add weight.`, up: 1 };
    else if (maxR < lo && h.length > 1 && Math.max(...h[h.length - 2].sets.map((s) => s.reps)) < lo) t = { kg: GT.round(kg * 0.925, st), reps: hi - 2, why: `Two sessions below ${lo} reps. Drop a little and build back up.`, down: 1 };
    else t = { kg, reps: Math.min(hi, minR + 1), why: minR < hi ? `Same weight, one more rep than last time (${minR}).` : `Same weight. Get ${hi} reps on at least 2 sets, then add weight.` };
    const dl = GT.deloadOn();
    if (dl) t = { kg: GT.round(kg * 0.9, st), reps: lo, why: 'Deload week: about 10% lighter, half the sets, nothing near failure.', down: 1 };
    return t;
  };
  /* weight for a template item: the one you typed, until you train the exercise after typing it; then the app's own target */
  GT.planKg = function (i) {
    const h = GT.hist(i.ex), last = h[h.length - 1], mine = i.kg != null && (!last || GT.ex(i.ex).t || (i.kgAt || 0) > last.s), tg = GT.nextTarget(i.ex, i.lo, i.hi, i.sets);
    return mine ? { kg: i.kg, mine: true, auto: tg ? tg.kg : null } : { kg: tg ? tg.kg : null, mine: false, auto: tg ? tg.kg : null };
  };
  GT.kgText = (id, kg) => { const e = GT.ex(id); return !kg ? '' : e.as ? `${GT.kg(kg)} kg assistance` : `${e.bw ? '+' : ''}${GT.kg(kg)} kg${e.x2 ? ' each' : ''}`; };
  GT.deloadOn = () => S.settings.deload && D.key() <= S.settings.deload;

  /* ---------- Suggested changes: weight, reps and sets, from what you logged ----------
     One suggestion per exercise and rep range, the most useful one. Weight rule: ACSM 2009, add 2-10% once you beat the top of the range.
     Reps instead of weight when the next jump is bigger than that (Plotkin 2022 found both grow muscle alike). */
  /* sets a week your plan gives a muscle, helpers at half; null without a weekly plan */
  GT.planned = () => GT.memo('planned', () => { const o = {}; let any = false; Object.values(S.schedule || {}).forEach((ids) => (ids || []).forEach((id) => { const t = (S.templates || []).find((x) => x.id === id); if (!t) return; any = true; t.items.forEach((i) => { const e = GT.ex(i.ex); if (e.h === 1) return; e.p.forEach((m) => { o[m] = (o[m] || 0) + i.sets; }); e.s.forEach((m) => { o[m] = (o[m] || 0) + i.sets / 2; }); }); })); return any ? o : null; });
  GT.recs = () => GT.memo('recs', () => {
    if (GT.deloadOn() || !S.workouts.length) return [];
    const day = D.key(), M = GT.muscles(), G = {}, out = [], by = {}, plan = GT.planned(), short = (m) => !plan || (plan[m] || 0) < M[m].z.optLow; S.workouts.forEach((w) => { by[w.id] = w; });
    (S.templates || []).forEach((tp) => tp.items.forEach((i) => { const k = `${i.ex}|${i.lo}-${i.hi}`; (G[k] = G[k] || { key: k, ex: i.ex, lo: i.lo, hi: i.hi, use: [] }).use.push([tp, i]); }));
    const top = (h) => { const w = h.sets.filter((q) => q.t !== 'D'), kg = Math.max(0, ...w.map((q) => q.kg || 0)), at = w.filter((q) => (q.kg || 0) === kg), r = at.map((q) => q.reps), rir = at.map((q) => q.rir).filter((x) => x != null); return { d: h.d, kg, r, n: r.length, min: Math.min(...r), max: Math.max(...r), drop: r.length > 2 ? (r[0] - r[r.length - 1]) / r[0] : 0, last: r[r.length - 1], rir: rir.length >= 2 ? mean(rir) : null }; };
    const when = (x) => D.show(x.d, { day: 'numeric', month: 'short' }), list = (x) => x.r.join(', ');
    for (const k in G) {
      const g = G[k], e = GT.ex(g.ex), it = g.use[0][1]; if (e.gone || e.k === 'stretch' || e.t === 'dist') continue;
      const ch = Math.max(0, ...g.use.map((u) => u[1].chAt || 0)), hs = GT.hist(g.ex).filter((h) => { const j = by[h.w] && by[h.w].items.find((x) => x.ex === g.ex); return h.d > D.add(day, -45) && h.s > ch && j && (j.lo || g.lo) === g.lo && (j.hi || g.hi) === g.hi && h.sets.some((q) => q.t !== 'D'); }).slice(-4).map(top);
      if (hs.length < 2 || D.diff(day, hs[hs.length - 1].d) > 21) continue;
      const L = hs[hs.length - 1], P = hs[hs.length - 2], st = GT.step(e), dir = e.as ? -1 : 1, need = GT.repsFirst(e, L.kg, g.lo), u = e.x2 ? ' each' : e.as ? ' assistance' : '', q = M[e.p[0]], mus = e.p[0] ? GT.MUSCLES[e.p[0]].toLowerCase() : '';
      const add = (kind, pr, to, why, set, ref) => out.push({ id: `rec-${kind}-${k}`, kind, pr, ex: g.ex, lo: g.lo, hi: g.hi, use: g.use, to, why, set, ref }), kgs = (a, b) => `${e.bw && !e.as ? '+' : ''}${GT.kg(a)} \u2192 ${e.bw && !e.as ? '+' : ''}${GT.kg(b)} kg${u}`;
      if (e.t === 'time') { if (L.n >= 1 && L.min >= g.hi && P.max >= g.lo) add('more', 70, `${g.lo}-${g.hi} \u2192 ${g.hi}-${g.hi + 20} sec`, `You held ${list(L)} seconds on ${when(L)}, past the top of your range.`, { lo: g.hi, hi: g.hi + 20 }); continue; }
      const full = L.n >= Math.min(2, it.sets), easy = L.rir != null && P.rir != null && L.rir >= 3.5 && P.rir >= 3.5 && L.min >= g.lo;
      if (full && (L.min >= g.hi || easy)) {
        const why = L.min >= g.hi ? `${list(L)} reps on ${when(L)}, the top of your ${g.lo}-${g.hi} range on every set.` : `You kept about ${GT.fmt(mean([L.rir, P.rir]))} reps in reserve two sessions in a row, so the weight is too light to do much.`;
        if (need > g.hi && L.min < need) add('reps', 84, `${g.lo}-${g.hi} \u2192 ${g.lo}-${need} reps`, `${why} The next weight is ${GT.fmt(st / L.kg * 100)}% heavier and would drop you under ${g.lo} reps, so build reps at ${GT.kg(L.kg)} kg${u} first.`, { lo: g.lo, hi: need }, 'plotkin');
        else add('up', 90, kgs(L.kg, Math.max(0, L.kg + dir * st)), why, { kg: Math.max(0, L.kg + dir * st) }, 'acsm'); continue;
      }
      if (L.max < g.lo && P.max < g.lo && L.kg > 0) { const kg = e.as ? L.kg + st : Math.min(L.kg - st, GT.round(L.kg * 0.925, st)); if (kg > 0) { add('down', 95, kgs(L.kg, kg), `Best set ${P.max} reps on ${when(P)} and ${L.max} on ${when(L)}, both under ${g.lo}. Go lighter, hit the range, then build back up.`, { kg }); continue; } }
      if (it.sets > 2 && L.n > 2 && P.n > 2 && L.drop >= 0.35 && P.drop >= 0.35 && L.last < g.lo) { add('fewer', 74, `${it.sets} \u2192 ${it.sets - 1} sets`, `Your reps fall from ${L.r[0]} to ${L.last} by the last set, two sessions in a row. Drop that set, or rest longer before it.`, { sets: it.sets - 1 }, 'singer'); continue; }
      const pl = GT.plateau(g.ex); if (pl) {
        const since = `No new best since ${D.show(pl.since, { day: 'numeric', month: 'short' })}.`;
        if (q && q.zone < 2 && !short(e.p[0])) continue; // the plan has enough sets, they were just not done
        if (q && q.zone < 2 && it.sets < 5) add('sets', 78, `${it.sets} \u2192 ${it.sets + 1} sets`, `${since} You average ${GT.fmt(q.v, 1)} hard sets a week for ${mus}, below the green zone, so add work before changing anything else.`, { sets: it.sets + 1 }, 'pelland');
        else {
          const [lo, hi] = e.m === 'c' ? (g.lo >= 8 ? [5, 8] : [8, 12]) : g.hi <= 12 ? [12, 15] : [8, 12], best = Math.max(...GT.hist(g.ex).slice(-4).map((h) => h.best)), bw = GT.bwAt(day); let kg = null;
          if (best > 0 && !e.as) for (let x = GT.round(L.kg * 1.5, st); x >= st; x -= st) if (GT.e1rm(GT.liftLoad(e, { kg: x }, bw), lo + 1, lo < 8 ? 1 : 2) <= best) { kg = x; break; }
          if (kg && kg !== L.kg && !(lo === g.lo && hi === g.hi)) add('range', 72, `${g.lo}-${g.hi} at ${GT.kg(L.kg)} kg \u2192 ${lo}-${hi} at ${GT.kg(kg)} kg${u}`, `${since} Volume for ${mus} is fine, so try a different rep range for 4-6 weeks.`, { lo, hi, kg });
        }
      }
    }
    /* muscles outside their green zone: one set more or less on the best exercise for it */
    if (D.diff(day, GT.firstDay()) >= 13) for (const m in M) {
      const q = M[m], more = q.main && q.zone < 2 && short(m), less = q.zone > 3; if (!more && !less) continue;
      const c = Object.values(G).filter((g) => GT.ex(g.ex).p.includes(m) && !GT.ex(g.ex).t && !out.some((r) => r.ex === g.ex) && (more ? g.use[0][1].sets < 5 : g.use[0][1].sets > 2) && Math.max(0, ...g.use.map((u) => u[1].chAt || 0)) < D.parse(D.add(day, -14)).getTime()).sort((a, b) => (GT.ex(b.ex).h || 0) - (GT.ex(a.ex).h || 0) || a.use[0][1].sets - b.use[0][1].sets)[0]; if (!c) continue;
      const n = c.use[0][1].sets, to = n + (more ? 1 : -1); out.push({ id: `rec-${more ? 'sets' : 'fewer'}-${c.key}`, kind: more ? 'sets' : 'fewer', pr: more ? 60 + (q.zone === 0 ? 8 : 0) : 58, ex: c.ex, lo: c.lo, hi: c.hi, use: c.use, to: `${n} \u2192 ${to} sets`, why: more ? `You average ${GT.fmt(q.v, 1)} hard sets a week for ${GT.MUSCLES[m].toLowerCase()}. Growth is better from about ${GT.fmt(q.z.optLow)}.` : `You average ${GT.fmt(q.v, 1)} hard sets a week for ${GT.MUSCLES[m].toLowerCase()}. Past about ${GT.fmt(q.z.high)}, studies find no measurable extra growth.`, set: { sets: to }, ref: 'pelland' });
    }
    out.forEach((r) => { r.auto = r.set.kg != null && Object.keys(r.set).length === 1 && r.use.every(([, i]) => { const p = GT.planKg(i); return !p.mine && p.kg === r.set.kg; }); });
    let ns = 0; return out.filter((r) => (S.dismissed[r.id] || '') < day).sort((a, b) => b.pr - a.pr).filter((r) => r.kind !== 'sets' || ++ns <= 2).slice(0, 8); // extra sets come two at a time, so weekly volume grows slowly
  });
  /* writes a suggestion into every template that uses the exercise with that rep range; returns the way back */
  GT.applyRec = function (r) {
    const was = r.use.map(([, i]) => ({ ...i })); r.use.forEach(([, i]) => { if (r.set.sets) i.sets = r.set.sets; if (r.set.lo) { i.lo = r.set.lo; i.hi = r.set.hi; } if (r.set.kg != null) { i.kg = r.set.kg; i.kgAt = Date.now(); } i.chAt = Date.now(); }); GT.save('templates');
    return () => { r.use.forEach(([, i], k) => { Object.keys(i).forEach((x) => delete i[x]); Object.assign(i, was[k]); }); GT.save('templates'); GT.refresh(); };
  };

  /* ---------- Warm-up and plates ---------- */
  GT.warmups = function (kg, ex) {
    const bar = ex.eq === 'Barbell' ? S.settings.bar : 0, st = ex.eq === 'Dumbbell' ? 2 : 2.5;
    const raw = kg < 30 ? [[0.6, 8]] : kg < 60 ? [[0.5, 8], [0.75, 4]] : [[0.4, 8], [0.6, 5], [0.8, 3]];
    const out = []; raw.forEach(([f, r]) => { const w = Math.max(bar, GT.round(kg * f, st)); if (w < kg && !out.some((o) => o.kg === w)) out.push({ kg: w, reps: r }); });
    if (bar && kg > 80 && out[0].kg > bar) out.unshift({ kg: bar, reps: 10 });
    return out;
  };
  GT.plates = function (kg, bar = S.settings.bar, have = S.settings.plates) {
    let side = (kg - bar) / 2; const out = [];
    if (side < 0) return { out, rest: kg - bar };
    for (const p of [...have].sort((a, b) => b - a)) while (side >= p - 1e-9) { out.push(p); side -= p; }
    return { out, rest: side * 2 };
  };

  /* ---------- Strength standards ---------- */
  GT.stdFor = function (id, bw) {
    const st = GT.STD[id]; if (!st) return null;
    const f = GT.sex() === 'f', ref = f ? 62 : 80, age = GT.age();
    let v = st[f ? 1 : 0] * ref * Math.pow(bw / ref, 0.67);
    if (age > 35) v *= 1 - 0.0065 * Math.min(45, age - 35); else if (age < 18) v *= 0.92;
    return v; // in the same unit as liftLoad
  };
  GT.xScore = function (x, steps = GT.STRENGTH_STEPS) { // 0..100, each level is 12.5 wide
    if (x <= 0) return 0; let prev = 0;
    for (let i = 0; i < steps.length; i++) { if (x < steps[i]) return 12.5 * (i + (x - prev) / (steps[i] - prev)); prev = steps[i]; }
    return Math.min(100, 87.5 + 12.5 * (x - prev) / (prev * 0.25));
  };
  GT.levelOf = (score) => clamp(Math.floor(score / 12.5 + 1e-9), 0, 7);

  /* every rated lift: best from workouts and from manual records */
  GT.lifts = (days) => GT.memo('lifts' + (days || 0), () => {
    const out = {}, from = days ? D.add(D.key(), -days) : '';
    const put = (ex, e, bw, d, manual) => { const std = GT.stdFor(ex, bw); if (!std || !e || d < from) return; const x = e / std; if (!out[ex] || x > out[ex].x) out[ex] = { ex, e, x, bw, d, score: GT.xScore(x), manual, pat: GT.STD[ex][2] }; };
    Object.keys(GT.useCount()).forEach((id) => { if (GT.STD[id]) GT.hist(id).forEach((h) => put(id, h.best, GT.bwAt(h.d), h.d)); });
    S.records.filter((r) => r.type === 'lift').forEach((r) => { const bw = r.bw || GT.bwAt(r.d); put(r.ex, GT.e1rm(GT.liftLoad(GT.ex(r.ex), r, bw), r.reps), bw, r.d, true); });
    return Object.values(out).sort((a, b) => b.score - a.score);
  });

  /* ---------- Cardio ---------- */
  const pctMax = (t) => 0.8 + 0.1894393 * Math.exp(-0.012778 * t) + 0.2989558 * Math.exp(-0.1932605 * t); // Daniels & Gilbert: share of VO2max you can hold for t minutes
  GT.cardioCalc = function (c, kg = GT.bwAt(c.d || D.key())) {
    const a = GT.CARDIO[c.type] || {}, min = c.min || a.fixedMin || 0; let vo2 = null, max = null, watts = c.watts || null, est = '';
    const km = c.km || (c.type === 'incline' && c.kmh ? c.kmh * min / 60 : c.m ? (c.type === 'sprint' ? c.m * (c.reps || 1) : c.m) / 1000 : 0);
    const v = min && km ? km * 1000 / min : 0, G = (c.incline || 0) / 100;
    if (c.type === 'run' && v) { vo2 = -4.6 + 0.182258 * v + 0.000104 * v * v; if (min >= 4 && km >= 1) max = vo2 / pctMax(min); }
    else if (c.type === 'cooper' && v) { vo2 = -4.6 + 0.182258 * v + 0.000104 * v * v; max = (km * 1000 - 504.9) / 44.73; }
    else if ((c.type === 'treadmill' || c.type === 'incline') && v) { vo2 = v > 125 ? 0.2 * v + 0.9 * v * G + 3.5 : 0.1 * v + 1.8 * v * G + 3.5; if (min >= 5) max = vo2 / pctMax(min); }
    else if (c.type === 'cycle' || c.type === 'bike') {
      if (!watts && c.type === 'cycle' && v) { const ms = v / 60; watts = (0.5 * 1.2 * 0.36 * ms ** 3 + 0.005 * (kg + 9) * 9.81 * ms) / 0.97; est = 'Power estimated for a flat road without wind.'; }
      if (watts) { vo2 = 10.8 * watts / kg + 7; if (min >= 5) max = vo2 / pctMax(min); }
    } else if (c.type === 'row' && c.m && min) { const w = 2.8 / Math.pow(min * 60 / c.m, 3); watts = Math.round(w); vo2 = (w * 4 * 0.8604 + 300) / 60 / 5 * 1000 / kg; if (min >= 5) max = vo2 / pctMax(min); }
    const active = c.type === 'sprint' ? min * 0.55 : min;
    const kcal = Math.round(vo2 ? vo2 * kg / 1000 * 5 * min : (a.met || 5) * 3.5 * kg / 200 * active);
    return { km, pace: km && min ? min / km : null, kmh: min ? km / min * 60 : null, vo2, max: max && max > 10 && max < 95 ? max : null, watts, kcal, est };
  };
  GT.aerobicSteps = function () {
    const i = clamp(Math.floor(GT.age() / 10) - 2, 0, 5), p = GT.VO2[GT.sex()][i];
    return [p[1], p[2], p[3], p[4], p[5], p[6], p[6] + (p[6] - p[5]) * 1.2];
  };
  GT.aeroScore = (v) => { const st = GT.aerobicSteps(); if (v < st[0]) return Math.max(0, 12.5 * (v - st[0] * 0.5) / (st[0] * 0.5)); return GT.xScore(v, st); };
  GT.sprint100 = function (m, sec) { // rough 100 m equivalent
    if (!m || !sec) return null; const k = { 30: 2.9, 40: 2.25, 50: 1.83, 60: 1.54, 80: 1.2, 100: 1, 150: 0.65, 200: 0.48, 300: 0.305, 400: 0.212 };
    const near = Object.keys(k).map(Number).reduce((a, b) => Math.abs(b - m) < Math.abs(a - m) ? b : a); return sec * k[near] * near / m;
  };
  GT.sprintScore = (t) => { const st = GT.SPRINT_STEPS[GT.sex()]; let prev = st[0] * 1.35; if (t >= prev) return 0; for (let i = 0; i < 7; i++) { if (t > st[i]) return 12.5 * (i + (prev - t) / (prev - st[i])); prev = st[i]; } return Math.min(100, 87.5 + 12.5 * (prev - t) / 0.7); };
  /* minutes needed for a distance at a given VO2max */
  GT.timeFor = function (km, vmax) { let lo = km * 2, hi = km * 15; for (let i = 0; i < 40; i++) { const t = (lo + hi) / 2, v = km * 1000 / t, need = (-4.6 + 0.182258 * v + 0.000104 * v * v) / pctMax(t); if (need > vmax) lo = t; else hi = t; } return (lo + hi) / 2; };

  GT.aerobicBest = () => GT.memo('aero', () => {
    const all = S.cardio.concat(S.records.filter((r) => r.type === 'aero').map((r) => ({ ...r, type: r.act, rec: true })));
    let best = null; all.forEach((c) => { const r = GT.cardioCalc(c); if (r.max && (!best || r.max > best.max)) best = { max: r.max, c, r }; }); return best;
  });
  GT.sprintBest = () => GT.memo('sprintb', () => {
    let b = null; S.cardio.filter((c) => c.type === 'sprint' && c.best).concat(S.records.filter((r) => r.type === 'sprint')).forEach((c) => { const t = GT.sprint100(c.m, c.best); if (t && (!b || t < b.t)) b = { t, c }; }); return b;
  });

  /* ---------- Level: 60% anaerobic (strength and sprint records), 40% aerobic ---------- */
  GT.level = () => GT.memo('level', () => {
    const pats = {}; GT.lifts().forEach((l) => { if (l.pat && (!pats[l.pat] || l.score > pats[l.pat].score)) pats[l.pat] = l; });
    const sp = GT.sprintBest(); if (sp) pats.sprint = { score: GT.sprintScore(sp.t), sprint: sp, pat: 'sprint' };
    const list = Object.values(pats), nLift = list.filter((p) => p.pat !== 'sprint').length;
    const an = list.length ? mean(list.map((p) => p.score)) : null;
    const ab = GT.aerobicBest(), ae = ab ? GT.aeroScore(ab.max) : null;
    const total = an != null && ae != null ? an * 0.6 + ae * 0.4 : an != null ? an : ae;
    const missing = []; if (nLift < 3) missing.push(`${3 - nLift} more lift ${3 - nLift === 1 ? 'pattern' : 'patterns'}`); if (ae == null) missing.push('one run, ride or row');
    return { pats, an, ae, ab, total, idx: total == null ? null : GT.levelOf(total), anIdx: an == null ? null : GT.levelOf(an), aeIdx: ae == null ? null : GT.levelOf(ae), provisional: missing.length > 0, missing };
  });
  /* what it takes to reach the next level in each pattern */
  GT.nextSteps = function () {
    const L = GT.level(), out = [], bw = GT.bwAt(D.key());
    for (const p in L.pats) {
      const q = L.pats[p], i = GT.levelOf(q.score); if (i >= 7) continue;
      if (p === 'sprint') out.push({ p, i, text: `100 m in ${GT.fmt(GT.SPRINT_STEPS[GT.sex()][i], 1)} s`, now: `${GT.fmt(q.sprint.t, 1)} s`, gap: 1 - GT.SPRINT_STEPS[GT.sex()][i] / q.sprint.t });
      else { const ex = GT.ex(q.ex), need = GT.stdFor(q.ex, bw) * GT.STRENGTH_STEPS[i], add = ex.bw ? ex.bw * bw : 0; out.push({ p, i, ex: q.ex, text: ex.bw ? `${ex.n} with ${need - add >= 0 ? '+' : ''}${GT.fmt(need - add, 1)} kg for 1 rep` : `${ex.n} 1RM of ${GT.fmt(need, 1)} kg${ex.x2 ? ' per dumbbell' : ''}`, now: ex.bw ? `${q.e - ex.bw * q.bw >= 0 ? '+' : ''}${GT.fmt(q.e - ex.bw * q.bw, 1)} kg` : `${GT.fmt(q.e, 1)} kg`, gap: need / q.e - 1 }); }
    }
    if (L.ab) { const i = GT.levelOf(L.ae); if (i < 7) { const need = GT.aerobicSteps()[i]; out.push({ p: 'aerobic', i, text: `5 km in ${GT.mmss(GT.timeFor(5, need) * 60)}`, now: `VO2max ${GT.fmt(L.ab.max, 1)}`, gap: need / L.ab.max - 1 }); } }
    return out.sort((a, b) => a.gap - b.gap);
  };

  /* ---------- Plateau, balance, muscle status ---------- */
  GT.plateau = (id) => GT.memo('pl' + id, () => {
    const from = D.add(D.key(), -70), h = GT.hist(id).filter((x) => x.d >= from && x.best); if (h.length < 6) return null;
    if (D.diff(D.key(), h[h.length - 1].d) > 21) return null;
    const last = h.slice(-4), prev = h.slice(0, -4), b = Math.max(...prev.map((x) => x.best)), l = Math.max(...last.map((x) => x.best));
    const sl = GT.slope(h.map((x) => [D.diff(x.d, h[0].d), x.best])) * 28 / b * 100; // % per 4 weeks
    return D.diff(last[3].d, last[0].d) >= 14 && l <= b * 1.005 && sl < 0.6 && (GT.trend(id) || 0) < 0.6 ? { id, since: prev.reduce((a, x) => x.best === b ? x.d : a, prev[0].d), best: b } : null;
  });
  GT.activeLifts = () => GT.memo('active', () => { const from = D.add(D.key(), -42), c = {}; S.workouts.forEach((w) => { if (w.d >= from) w.items.forEach((i) => { c[i.ex] = (c[i.ex] || 0) + 1; }); }); return Object.entries(c).sort((a, b) => b[1] - a[1]).map((x) => x[0]); });
  GT.trend = (id, days = 56) => GT.memo('tr' + id + days, () => { const from = D.add(D.key(), -days), h = GT.hist(id).filter((x) => x.d >= from && x.best); if (h.length < 4) return null; const a = mean(h.slice(0, 2).map((x) => x.best)); return GT.slope(h.map((x) => [D.diff(x.d, h[0].d), x.best])) * 28 / a * 100; }); // % per 4 weeks

  /* learns from your own history: do weeks with more sets give you faster progress? */
  GT.personalFactor = (m) => GT.memo('pf' + m, () => {
    const none = { f: 1, n: 0 }, first = GT.firstDay(); if (!first || !S.settings || S.settings.personal === false) return none;
    const t0 = D.week(D.key()), weeks = Math.floor(D.diff(t0, first) / 7); if (weeks < 10) return none;
    const ids = Object.keys(GT.useCount()).filter((id) => GT.ex(id).p[0] === m && !GT.ex(id).t); if (!ids.length) return none;
    const win = [];
    for (let k = 0; k + 4 <= Math.min(weeks, 52); k += 2) {
      const from = D.add(t0, -7 * (k + 4)), to = D.add(t0, -7 * k - 1), sl = [];
      ids.forEach((id) => { const h = GT.hist(id).filter((x) => x.d >= from && x.d <= to && x.best); if (h.length >= 3) sl.push(GT.slope(h.map((x) => [D.diff(x.d, from), x.best])) * 28 / h[0].best * 100); });
      if (sl.length) { const b = GT.S.workouts.filter((w) => w.d >= from && w.d <= to).reduce((s, w) => s + (GT.stats(w).mus[m] || 0), 0) / 4; win.push([b, mean(sl)]); }
    }
    if (win.length < 5) return none;
    const xs = win.map((w) => w[0]), spread = Math.max(...xs) - Math.min(...xs); if (spread < 3) return none;
    const mx = mean(xs), my = mean(win.map((w) => w[1])), sx = Math.sqrt(sum(win, (w) => (w[0] - mx) ** 2)), sy = Math.sqrt(sum(win, (w) => (w[1] - my) ** 2));
    if (!sx || !sy) return none; const r = sum(win, (w) => (w[0] - mx) * (w[1] - my)) / sx / sy;
    if (Math.abs(r) < 0.3) return { f: 1, n: win.length, r };
    return { f: 1 + 0.25 * r * Math.min(1, win.length / 16), n: win.length, r };
  });

  GT.muscles = () => GT.memo('muscles', () => {
    const wa = GT.weeklyAvg(), lifts = GT.lifts(120), str = {};
    lifts.forEach((l) => { const e = GT.ex(l.ex); e.p.forEach((m) => { if (!str[m] || l.score > str[m].score) str[m] = l; }); });
    const keys = Object.keys(str), med = keys.length >= 4 ? median(keys.map((m) => str[m].score)) : null, out = {};
    for (const m in GT.MUSCLES) {
      const z = GT.zones(m, 'week'), v = wa.mus[m] || 0, pos = GT.gaugePos(v, z), zone = GT.zoneOf(pos), main = GT.MAIN_MUSCLES.includes(m), gap = med != null && str[m] ? str[m].score - med : null;
      const tr = GT.activeLifts().filter((id) => GT.ex(id).p.includes(m)).map((id) => GT.trend(id)).filter((x) => x != null);
      let st = 'ok'; if (!wa.weeks || (!v && !main)) st = 'none'; else if (gap != null && gap <= (main ? -8 : -13)) st = 'lag'; else if (zone < 2 && (main || v > 0)) st = 'low'; else if (zone > 3) st = 'high'; else if (gap != null && gap >= 8) st = 'strong';
      out[m] = { m, v, direct: wa.direct[m] || 0, z, pos, zone, gap, lift: str[m], trend: tr.length ? mean(tr) : null, st, main };
    }
    return out;
  });
  GT.STATUS = { lag: 'Lagging', low: 'Needs volume', high: 'Too much volume', strong: 'Strong point', ok: 'On track', none: 'No data' };

  GT.balance = () => GT.memo('balance', () => {
    const wa = GT.weeklyAvg().mus, L = {}; GT.lifts(180).forEach((l) => { if (l.pat && (!L[l.pat] || l.score > L[l.pat].score)) L[l.pat] = l; });
    const r = (a, b) => b ? a / b : null, g = (...k) => sum(k, (m) => wa[m] || 0);
    return [
      { n: 'Push vs pull', a: 'Push sets', b: 'Pull sets', va: g('chest', 'frontdelt', 'triceps'), vb: g('lats', 'upperback', 'reardelt', 'biceps'), lo: 0.6, hi: 1.1, low: 'You pull far more than you push.', high: 'You push more than you pull. Add rows, pulldowns or rear delt work.' },
      { n: 'Quads vs hamstrings', a: 'Quad sets', b: 'Hamstring sets', va: g('quads'), vb: g('hams'), lo: 0.7, hi: 1.6, low: 'Hamstrings get more work than quads.', high: 'Quads get much more work than hamstrings. Add leg curls or Romanian deadlifts.' },
      { n: 'Upper vs lower', a: 'Upper-body sets', b: 'Lower-body sets', va: g('chest', 'lats', 'upperback', 'sidedelt', 'reardelt', 'frontdelt', 'biceps', 'triceps'), vb: g('quads', 'hams', 'glutes', 'calves'), lo: 1, hi: 3.2, low: 'Lower body dominates your week.', high: 'Lower body gets a small share of your week.' }
    ].map((x) => { x.r = r(x.va, x.vb); x.ok = x.r != null && x.r >= x.lo && x.r <= x.hi; x.msg = x.r == null ? null : x.r < x.lo ? x.low : x.r > x.hi ? x.high : 'Balanced.'; return x; });
  });

  /* ---------- Coach ---------- */
  GT.alternatives = function (id, n = 6, eqOther = false) {
    const e = GT.ex(id); if (!e.p.length) return [];
    return GT.allEx().filter((x) => x.id !== id && !x.hidden && x.k === 'lift' && x.p.includes(e.p[0]) && (!eqOther || x.eq !== e.eq))
      .map((x) => [x.h * 3 + (x.m === e.m ? 5 : 0) + (x.p[0] === e.p[0] ? 3 : 0) + sum(x.p, (m) => e.p.includes(m) ? 1 : -1) + sum(x.s, (m) => e.s.includes(m) ? 0.5 : 0) + (x.img ? 1 : 0) + Math.min(3, GT.useCount()[x.id] || 0) - (x.eq === e.eq ? 2 : 0), x])
      .sort((a, b) => b[0] - a[0]).slice(0, n).map((a) => a[1]);
  };
  GT.swapFor = function (id) { // a better exercise for growth, with the reason
    const e = GT.ex(id), sw = GT.SWAPS[id], act = GT.activeLifts();
    if (sw) return act.includes(sw[0]) ? null : { to: sw[0], why: GT.SWAP_WHY[sw[1]], ref: sw[1] };
    if (e.k !== 'lift' || e.h > 2 || e.t) return null;
    const to = (GT.BEST[e.p[0]] || []).find((x) => !act.includes(x) && GT.ex(x).m === e.m) || (GT.BEST[e.p[0]] || []).find((x) => !act.includes(x));
    return to ? { to, why: 'It is more stable and easier to load and push close to failure. This is a reasoned pick, not a result from a direct trial.' } : null;
  };
  GT.coach = () => GT.memo('coach', () => {
    const out = [], M = GT.muscles(), wa = GT.weeklyAvg(), add = (pr, id, kind, title, text, act) => out.push({ pr, id, kind, title, text, act });
    if (!S.workouts.length) return out;
    const weeks = wa.weeks, pickFor = (m) => { const act = GT.activeLifts(); return (GT.BEST[m] || []).find((x) => !act.includes(x)) || (GT.BEST[m] || [])[0]; };
    const enough = D.diff(D.key(), GT.firstDay()) >= 6;
    if (enough) for (const m in M) {
      const q = M[m], name = GT.MUSCLES[m], need = Math.max(1, Math.round(q.z.optLow - q.v)), ex = pickFor(m);
      if (q.st === 'lag') {
        if (q.zone < 2) add(90 - q.gap, 'lag' + m, 'bad', `${name} are lagging`, `Your ${GT.ex(q.lift.ex).n} sits well below your other lifts for your body weight, and you average only ${GT.fmt(q.v, 1)} hard sets a week. Add about ${need} sets.`, { ex, label: 'See ' + GT.ex(ex).n });
        else add(78 - q.gap, 'lag' + m, 'warn', `${name} are lagging`, `Your ${GT.ex(q.lift.ex).n} sits well below your other lifts, though volume is fine (${GT.fmt(q.v, 1)} sets a week). Train them first in the session, take sets to 0-2 reps in reserve, or change the exercise.`, { ex, label: 'Try ' + GT.ex(ex).n });
      } else if (q.st === 'low' && q.main) add(60 + (q.z.optLow - q.v) * 2 + (q.zone === 0 ? 6 : 0), 'low' + m, q.zone === 0 ? 'bad' : 'warn', `${name} need more volume`, `${GT.fmt(q.v, 1)} hard sets a week on average. Growth is better from about ${GT.fmt(q.z.optLow)} up. Add ${need} ${need === 1 ? 'set' : 'sets'}, for example ${GT.ex(ex).n}.`, { ex, label: 'See ' + GT.ex(ex).n });
      else if (q.st === 'high') add(58, 'high' + m, 'warn', `${name} get more than they can use`, `${GT.fmt(q.v, 1)} hard sets a week. Past about ${GT.fmt(q.z.high)} sets, studies find no measurable extra growth. Move a few sets to a lagging muscle.`);
    }
    const pl = GT.activeLifts().map(GT.plateau).filter(Boolean);
    if (!GT.deloadOn() && pl.length >= 3) add(95, 'deload', 'bad', 'Time for a deload week', `${pl.length} lifts have stalled. One week with half the sets and about 10% less weight lets fatigue drop.`, { deload: true, label: 'Start deload week' });
    const rx = GT.recs(); if (rx.length) add(76, 'recs', 'info', `${GT.pl(rx.length, 'suggested change')} for your templates`, `Weight, reps or sets for ${rx.slice(0, 3).map((r) => GT.ex(r.ex).n).join(', ')}${rx.length > 3 ? ` and ${rx.length - 3} more` : ''}, from your last sessions.`, { go: '#/changes', label: 'See them' });
    pl.filter((p) => !rx.some((r) => r.ex === p.id)).slice(0, 3).forEach((p) => {
      const e = GT.ex(p.id), q = M[e.p[0]], sw = GT.swapFor(p.id), act = GT.activeLifts(), alt = sw ? sw.to : (GT.alternatives(p.id, 12).find((x) => !act.includes(x.id) && x.m === e.m) || GT.alternatives(p.id, 1)[0] || {}).id;
      if (q && q.zone < 2) add(74, 'pl' + p.id, 'warn', `${e.n} has stalled`, `No new best since ${D.show(p.since, { day: 'numeric', month: 'short' })}. Volume for ${GT.MUSCLES[e.p[0]].toLowerCase()} is low, so add 1-2 sets before you change anything else.`, { ex: p.id, label: 'See history' });
      else add(72, 'pl' + p.id, 'warn', `${e.n} has stalled`, `No new best since ${D.show(p.since, { day: 'numeric', month: 'short' })}. Try ${GT.ex(alt).n} for 6-8 weeks, or change the rep range.`, { ex: alt, label: 'See ' + GT.ex(alt).n });
    });
    GT.activeLifts().slice(0, 14).forEach((id) => { const sw = GT.swapFor(id); if (sw) add(52, 'sw' + id, 'info', `Swap ${GT.ex(id).n}`, `${GT.ex(sw.to).n} is the better growth exercise. ${sw.why}`, { ex: sw.to, label: 'See ' + GT.ex(sw.to).n, ref: sw.ref, swap: [id, sw.to] }); });
    if (enough) GT.balance().forEach((b) => { if (b.r != null && !b.ok && b.va + b.vb > 8) add(50, 'bal' + b.n, 'warn', b.n, `${b.msg} (${GT.fmt(b.va)} vs ${GT.fmt(b.vb)} sets a week)`); });
    if (GT.nutritionTips) GT.nutritionTips().forEach((t) => out.push(t));
    const day = D.key(), c14 = S.cardio.filter((c) => c.d > D.add(day, -14)).length;
    if (!c14 && weeks >= 1.5) add(30, 'cardio', 'info', 'No cardio in two weeks', 'Two or three sessions a week keep your heart fit and your aerobic level moving. Easy work after weights barely touches muscle growth.', { go: '#/cardio', label: 'Log cardio' });
    return out.filter((x) => (S.dismissed[x.id] || '') < day).sort((a, b) => b.pr - a.pr);
  });

  /* ---------- Compare charts ---------- */
  GT.METRICS = { vol: ['Volume', 'kg'], sets: ['Hard sets', 'sets'], reps: ['Reps', 'reps'], top: ['Top weight', 'kg'], orm: ['Best 1RM', 'kg'], n: ['Workouts', ''], min: ['Cardio time', 'min'], km: ['Cardio distance', 'km'] };
  GT.metricBetween = function (metric, from, to, f = {}) {
    return GT.memo(['mt', metric, from, to, f.ex, f.m].join('|'), () => {
      if (metric === 'min' || metric === 'km') return sum(S.cardio.filter((c) => c.d >= from && c.d <= to), (c) => metric === 'min' ? (c.min || 0) : GT.cardioCalc(c).km);
      let v = 0, top = 0; const ws = S.workouts.filter((w) => w.d >= from && w.d <= to);
      if (metric === 'n' && !f.ex && !f.m) return ws.length;
      for (const w of ws) {
        const bw = w.bw || GT.bwAt(w.d); let hit = false;
        for (const it of w.items) {
          const ex = GT.ex(it.ex); if (f.ex && it.ex !== f.ex) continue; const k = f.m ? (ex.p.includes(f.m) ? 1 : ex.s.includes(f.m) ? 0.5 : 0) : 1; if (!k) continue;
          for (const st of GT.done(it)) {
            if (st.t === 'W') continue; hit = true;
            if (metric === 'vol') v += GT.setVolume(ex, st, bw) * k; else if (metric === 'sets') v += GT.hardSet(ex, st) * k;
            else if (metric === 'reps') { if (!ex.t && k === 1) v += st.reps * (ex.u ? 2 : 1); } else if (metric === 'top') { if (k === 1 && !ex.t) top = Math.max(top, f.ex ? (st.kg || 0) : GT.liftLoad(ex, st, bw)); } else if (metric === 'orm') { if (k === 1 && st.t !== 'D') top = Math.max(top, GT.orm(ex, st, bw)); }
          }
        }
        if (metric === 'n' && hit) v++;
      }
      return metric === 'top' || metric === 'orm' ? top : v;
    });
  };
  /* Points for the chosen span. v is null where there is nothing to draw (rest days, time before your first entry, a new week you have not trained in yet).
     p is the moment before: the previous day with an entry, or the previous week, month or year. The one still running (open) is measured against the same stretch of the one before. */
  GT.series = function (span, metric, f, t = D.key()) {
    const out = [], g = (a, b) => GT.metricBetween(metric, a, b, f), first = (d, k) => { const x = D.parse(d); x.setDate(1); x.setMonth(x.getMonth() + k); return D.key(x); }, dm = (d) => D.show(d, { day: 'numeric', month: 'short' });
    if (span === 'day') {
      for (let i = 6; i >= 0; i--) { const d = D.add(t, -i); out.push({ d, l: D.DAYS[D.dow(d)], full: D.show(d), v: g(d, d) || null }); }
      let last = null; for (let i = 34; i > 6 && !last; i--) { const d = D.add(t, i - 41), v = g(d, d); if (v) last = { v, d }; }
      for (const r of out) if (r.v) { if (last) { r.p = last.v; r.pl = D.show(last.d); } last = r; }
      return out;
    }
    if (span === 'week') for (let i = 7; i >= 0; i--) { const a = D.add(D.week(t), -7 * i), p = D.add(a, -7); out.push({ l: D.show(a, { day: 'numeric', month: 'numeric' }), full: 'Week of ' + dm(a), v: g(a, D.add(a, 6)), p: i ? g(p, D.add(p, 6)) : g(p, D.add(t, -7)), pl: i ? 'the week before' : 'the same days last week' }); }
    if (span === 'month') for (let i = 11; i >= 0; i--) { const a = first(t, -i), p = first(t, -i - 1), end = D.add(a, -1), part = p.slice(0, 8) + t.slice(8); out.push({ l: D.show(a, { month: 'narrow' }), full: D.show(a, { month: 'long', year: 'numeric' }), v: g(a, D.add(first(t, 1 - i), -1)), p: g(p, i || part > end ? end : part), pl: i ? 'the month before' : 'the same days last month' }); }
    if (span === 'year') { const y = +D.year(t), fy = GT.firstDay() ? +D.year(GT.firstDay()) : y; for (let i = Math.max(Math.min(fy, y - 2), y - 7); i <= y; i++) out.push({ l: String(i), full: String(i), v: g(i + '-01-01', i + '-12-31'), p: g(i - 1 + '-01-01', i - 1 + (i === y ? t.slice(4) : '-12-31')), pl: i === y ? 'the same stretch last year' : 'the year before' }); }
    const now = out[out.length - 1]; now.open = true; now.full = { week: 'This week', month: 'This month', year: 'This year' }[span] + ' so far'; if (!now.v) now.v = null;
    for (const r of out) { if (r.v) break; r.v = null; }
    return out;
  };
  /* "Upper 1" and "Upper 2" are the same kind of workout and share a colour. Colours go by the order the kinds first appeared, so they never change; 0 is "Other". */
  GT.kindOf = (n) => /^(Morning|Afternoon|Evening) workout$/.test(n) ? 'Other' : n.replace(/ copy$/i, '').replace(/[\s-]+(\d+|[A-D]|I{1,3}|IV)$/, '').trim() || n;
  GT.kinds = () => GT.memo('kinds', () => { const o = []; [...S.workouts].sort((a, b) => a.start - b.start).forEach((w) => { const k = GT.kindOf(w.n); if (k !== 'Other' && !o.includes(k)) o.push(k); }); return o; });
  GT.kindNo = (k) => { const i = GT.kinds().indexOf(k); return i < 0 || i > 4 ? 0 : i + 1; };
  /* One entry per session: the heaviest weight used (for assisted exercises the least help) and the most reps done with it */
  GT.topSets = (id) => { const as = GT.ex(id).as; return GT.hist(id).map((x) => { const w = x.sets.map((q) => q.kg || 0), kg = as ? Math.min(...w) : Math.max(...w); return { d: x.d, kg, reps: Math.max(...x.sets.filter((q) => (q.kg || 0) === kg).map((q) => q.reps)) }; }); };

  /* ---------- Streaks ---------- */
  GT.activeDays = () => GT.memo('adays', () => { const s = new Set(); S.workouts.forEach((w) => s.add(w.d)); S.cardio.forEach((c) => s.add(c.d)); Object.keys(S.meals).forEach((d) => S.meals[d].length && s.add(d)); Object.keys(S.checkins).forEach((d) => s.add(d)); return s; });
  GT.dayStreak = () => { const a = GT.activeDays(); let d = D.key(), n = 0; if (!a.has(d)) d = D.add(d, -1); while (a.has(d)) { n++; d = D.add(d, -1); } return n; };
  GT.trainGoal = () => S.schedule ? Math.max(1, Object.values(S.schedule).filter((x) => x && x.length).length) : 3;
  GT.weekStreak = () => GT.memo('wstreak', () => { const c = {}; S.workouts.forEach((w) => { (c[D.week(w.d)] = c[D.week(w.d)] || new Set()).add(w.d); }); S.cardio.forEach((x) => { (c[D.week(x.d)] = c[D.week(x.d)] || new Set()).add(x.d); }); const g = Math.min(3, GT.trainGoal()); let w = D.week(D.key()), n = 0; if ((c[w] ? c[w].size : 0) < g) w = D.add(w, -7); while (c[w] && c[w].size >= g) { n++; w = D.add(w, -7); } return n; });

  /* ---------- Year in review ---------- */
  GT.year = (y) => GT.memo('year' + y, () => {
    const ws = S.workouts.filter((w) => w.d.startsWith(y)), months = Array(12).fill(0); ws.forEach((w) => { months[+w.d.slice(5, 7) - 1] += GT.stats(w).vol; });
    /* bars: months for a longer stretch, weeks for the first months, single workouts for the first weeks */
    const last = ws.length ? ws[ws.length - 1].d : null, span = ws.length ? D.diff(last, ws[0].d) : 0, sh = (d) => D.show(d, { day: 'numeric', month: 'short' }); let bars, kind;
    if (span > 125) { kind = 'month'; bars = months.map((v, i) => ({ v, l: 'JFMAMJJASOND'[i], n: D.show(`${y}-${String(i + 1).padStart(2, '0')}-01`, { month: 'long' }) })); }
    else if (span > 41) { kind = 'week'; bars = []; for (let k = D.week(ws[0].d); k <= last; k = D.add(k, 7)) bars.push({ v: sum(ws.filter((w) => D.week(w.d) === k), (w) => GT.stats(w).vol), l: String(+k.slice(8)), n: sh(k) }); }
    else { kind = 'workout'; bars = ws.slice(-18).map((w) => ({ v: GT.stats(w).vol, l: String(+w.d.slice(8)), n: `${w.n}, ${sh(w.d)}` })); }
    const best = {}; ws.forEach((w) => GT.bestLifts(w, 9).forEach((q) => { if (q.score != null && (!best[q.ex] || q.score > best[q.ex].score)) best[q.ex] = { id: q.ex, score: q.score, s: q.s }; }));
    /* gain of a lift: best estimated 1RM of the year against the best of its first two sessions that year; needs 8 sessions over 6 weeks */
    const gains = Object.keys(GT.useCount()).map((id) => { const h = GT.hist(id).filter((x) => x.best > 0 && x.d.startsWith(y)); if (h.length < 8 || D.diff(h[h.length - 1].d, h[0].d) < 42) return null; const a = Math.max(h[0].best, h[1].best), b = Math.max(...h.map((x) => x.best)); return { id, from: a, to: b, p: (b / a - 1) * 100 }; }).filter((x) => x && x.p >= 1).sort((a, b) => b.p - a.p).slice(0, 3);
    return { y, n: ws.length, first: ws.length ? ws[0].d : null, vol: sum(months), bars, kind, best: Object.values(best).sort((a, b) => b.score - a.score).slice(0, 3), min: sum(ws, (w) => GT.stats(w).min || 0), prs: sum(ws, (w) => new Set(GT.workoutPRs(w).map((p) => p.ex)).size), gains };
  });

  /* ---------- Weekly report ---------- */
  GT.report = (wk) => GT.memo('rep' + wk, () => {
    const end = D.add(wk, 6), pw = D.add(wk, -7), pe = D.add(wk, -1), ws = S.workouts.filter((w) => w.d >= wk && w.d <= end), pws = S.workouts.filter((w) => w.d >= pw && w.d <= pe);
    const vol = sum(ws, (w) => GT.stats(w).vol), pvol = sum(pws, (w) => GT.stats(w).vol), mb = GT.musBetween(wk, end), cardio = S.cardio.filter((c) => c.d >= wk && c.d <= end);
    const days = [...Array(7)].map((_, i) => D.add(wk, i)), food = days.map((d) => GT.dayFood ? GT.dayFood(d) : null).filter((f) => f && f.kcal > 800);
    const wt = S.weights.filter((x) => x.d >= wk && x.d <= end).map((x) => x.kg), pwt = S.weights.filter((x) => x.d >= pw && x.d <= pe).map((x) => x.kg);
    const low = GT.MAIN_MUSCLES.filter((m) => (mb.mus[m] || 0) < GT.zones(m, 'week').optLow), high = Object.keys(mb.mus).filter((m) => mb.mus[m] > GT.zones(m, 'week').high);
    return { wk, end, n: ws.length, pn: pws.length, vol, pvol, mus: mb, prs: ws.flatMap(GT.workoutPRs), cardio, kcal: food.length ? mean(food.map((f) => f.kcal)) : null, protein: food.length ? mean(food.map((f) => f.p)) : null, foodDays: food.length, wt: wt.length ? mean(wt) : null, dwt: wt.length && pwt.length ? mean(wt) - mean(pwt) : null, low, high, empty: !ws.length && !cardio.length && !food.length };
  });

  /* ---------- Goals ---------- */
  GT.goalNow = function (g) {
    if (g.type === 'lift') { // the weight really lifted for a rep, never an estimated 1RM; added weight for body-weight moves, assistance (less is better) on assisted machines
      const ex = GT.ex(g.ex), up = !ex.as, best = (a) => up ? Math.max(...a) : Math.min(...a), all = GT.hist(g.ex).map((x) => [x.d, best(x.sets.map((s) => s.kg || 0))]).concat(S.records.filter((r) => r.type === 'lift' && r.ex === g.ex).map((r) => [r.d, r.kg || 0]));
      const pts = all.filter((p) => p[1] || ex.bw).sort((a, c) => a[0] < c[0] ? -1 : 1), was = pts.filter((p) => g.at && p[0] <= g.at).map((p) => p[1]);
      return { pts, now: pts.length ? best(pts.map((p) => p[1])) : null, unit: 'kg', up, from: g.real ? g.from : was.length ? best(was) : up ? 0 : pts.length ? pts[0][1] : 0 }; // goals made before v23 stored an estimate as their start
    }
    if (g.type === 'weight') { const pts = GT.smoothW().map((p) => [p.d, p.avg]); return { pts, now: pts.length ? pts[pts.length - 1][1] : null, unit: 'kg', up: g.target > g.from }; }
    if (g.type === 'run') { const pts = S.cardio.filter((c) => ['run', 'treadmill'].includes(c.type) && c.km >= g.km * 0.98 && c.km <= g.km * 1.15 && c.min).map((c) => [c.d, c.min / c.km * g.km]).sort((a, c) => a[0] < c[0] ? -1 : 1); return { pts, now: pts.length ? Math.min(...pts.map((p) => p[1])) : null, unit: 'min', up: false }; }
    if (g.type === 'measure') { const pts = S.measures.filter((m) => m[g.key]).map((m) => [m.d, m[g.key]]).sort((a, c) => a[0] < c[0] ? -1 : 1); return { pts, now: pts.length ? pts[pts.length - 1][1] : null, unit: 'cm', up: g.target > g.from }; }
    return { pts: [], now: null };
  };
  GT.goalInfo = function (g) {
    const q = { from: g.from, ...GT.goalNow(g) }, from = q.from, now = q.now; if (now == null) return { ...q, pct: 0, msg: 'Log some data to see progress.' };
    const pct = clamp((now - from) / ((g.target - from) || 1), 0, 1), hit = q.up ? now >= g.target : now <= g.target;
    if (hit) return { ...q, pct: 1, hit: true, msg: 'Reached.' };
    const rec = q.pts.filter((p) => p[0] >= D.add(D.key(), -90)), sl = rec.length >= 3 ? GT.slope(rec.map((p) => [D.diff(p[0], rec[0][0]), p[1]])) : 0, left = D.diff(g.by, D.key());
    if (left < 0) return { ...q, pct, msg: 'The date has passed. Set a new one.' };
    if (!sl || (g.target - now) / sl <= 0) return { ...q, pct, msg: rec.length < 3 ? 'Needs a few more entries for a forecast.' : 'Your current trend is not moving toward this goal.' };
    const days = (g.target - now) / sl, eta = D.add(D.key(), Math.round(Math.min(days, 2000)));
    return { ...q, pct, eta, on: days <= left, msg: days <= left ? `On track. At this pace you get there around ${D.show(eta, { day: 'numeric', month: 'short', year: 'numeric' })}.` : days > 1500 ? 'Far behind the date at this pace.' : `Behind. At this pace it takes until ${D.show(eta, { day: 'numeric', month: 'short', year: 'numeric' })}.` };
  };

  /* ---------- Achievements: [id, name, what, progress()] with progress 0..1 ---------- */
  /* heaviest weight really lifted for a rep, never an estimate; f can turn it into a multiple of the body weight of that day */
  const best = (ids, f = (kg) => kg) => Math.max(0, ...ids.flatMap((id) => GT.hist(id).map((h) => [h.top, h.d]).concat(S.records.filter((r) => r.type === 'lift' && r.ex === id && r.kg).map((r) => [r.kg, r.d]))).map(([kg, d]) => f(kg, d)));
  const REAL = /^(bbw|b100|b140|s15|s180|d2|d220|t[345]00)$/;
  const total = () => sum(S.workouts, (w) => GT.stats(w).vol);
  GT.achDefs = function () {
    const A = [], a = (id, n, t, f) => A.push({ id, n, t, f }), nW = S.workouts.length;
    [[1, 'First session'], [10, 'Ten down'], [50, 'Regular'], [100, 'Hundred club'], [250, 'Part of the furniture']].forEach(([k, n]) => a('w' + k, n, `Finish ${GT.pl(k, 'workout')}`, () => nW / k));
    [[10, 'Ten tonnes'], [100, 'Blue whale'], [500, 'Jumbo jet'], [1000, 'Thousand tonnes']].forEach(([k, n]) => a('v' + k, n, `Lift ${GT.fmt(k)} tonnes in total`, () => total() / 1000 / k));
    [[7, 'One full week'], [30, 'Thirty days'], [100, 'Hundred days']].forEach(([k, n]) => a('s' + k, n, `Log something ${k} days in a row`, () => Math.max(S.ach.maxStreak || 0, GT.dayStreak()) / k));
    [[4, 'Good month'], [12, 'Whole block'], [26, 'Half a year']].forEach(([k, n]) => a('wk' + k, n, `Train 3 or more days a week, ${k} weeks in a row`, () => GT.weekStreak() / k));
    const bench = ['Barbell_Bench_Press_-_Medium_Grip', 'Bench_Press_-_Powerlifting'], sq = ['Barbell_Squat', 'Barbell_Full_Squat'], dl = ['Barbell_Deadlift', 'Sumo_Deadlift'], xbw = (kg, d) => kg / GT.bwAt(d);
    a('bbw', 'Bench your weight', 'Bench press your body weight for at least 1 rep', () => best(bench, xbw)); a('b100', 'Bench 100', 'Bench press 100 kg for at least 1 rep', () => best(bench) / 100); a('b140', 'Bench 140', 'Bench press 140 kg for at least 1 rep', () => best(bench) / 140);
    a('s15', 'Squat 1.5x', 'Squat 1.5x your body weight for at least 1 rep', () => best(sq, xbw) / 1.5); a('s180', 'Squat 180', 'Squat 180 kg for at least 1 rep', () => best(sq) / 180);
    a('d2', 'Deadlift 2x', 'Deadlift 2x your body weight for at least 1 rep', () => best(dl, xbw) / 2); a('d220', 'Deadlift 220', 'Deadlift 220 kg for at least 1 rep', () => best(dl) / 220);
    [300, 400, 500].forEach((k) => a('t' + k, k + ' kg total', `Your heaviest squat, bench and deadlift add up to ${k} kg`, () => (best(bench) + best(sq) + best(dl)) / k));
    const pu = Math.max(0, ...['Pullups', 'Chin-Up', 'x_neutral-grip-pull-up', 'Weighted_Pull_Ups'].flatMap((id) => GT.hist(id).flatMap((h) => h.sets.map((s) => s.reps))));
    [10, 15, 20].forEach((k) => a('p' + k, `${k} pull-ups`, `${k} pull-ups or chin-ups in one set`, () => pu / k));
    const runs = S.cardio.filter((c) => ['run', 'treadmill'].includes(c.type) && c.km).concat(S.records.filter((r) => r.type === 'aero' && r.act === 'run')), far = Math.max(0, ...runs.map((c) => c.km)), t5 = Math.min(999, ...runs.filter((c) => c.km >= 4.95 && c.min).map((c) => c.min / c.km * 5));
    [[5, 'First 5 km'], [10, 'Double digits'], [21.1, 'Half marathon']].forEach(([k, n]) => a('r' + k, n, `Run ${k} km in one go`, () => far / k * 1.0001));
    [30, 25, 22, 20].forEach((k) => a('f' + k, `5 km under ${k}`, `Run 5 km in less than ${k} minutes`, () => t5 < k ? 1 : t5 < 900 ? k / t5 * 0.99 : 0));
    const pd = Object.keys(S.meals).filter((d) => { const f = GT.dayFood(d), t = GT.targets(d); return f.p >= t.p * 0.95; }).length; a('pr7', 'Protein week', 'Hit your protein target on 7 days', () => pd / 7); a('pr50', 'Protein habit', 'Hit your protein target on 50 days', () => pd / 50);
    const wd = Object.keys(S.water).filter((d) => S.water[d] >= GT.waterGoal(d)).length; a('h7', 'Hydrated', 'Reach your water goal on 7 days', () => wd / 7);
    const li = GT.level(); GT.LEVELS.slice(1).forEach((n, i) => a('l' + (i + 1), n, `Reach the ${n} level`, () => li.idx == null || li.provisional ? 0 : (li.idx >= i + 1 ? 1 : li.total / (12.5 * (i + 1)))));
    const gd = S.goals.filter((g) => GT.goalInfo(g).hit).length; a('g1', 'Goal reached', 'Reach one of your own goals', () => gd);
    return A;
  };
  /* stores newly unlocked ones, returns them */
  GT.checkAch = function () {
    const st = GT.dayStreak(); let ch = false; if (st > (S.ach.maxStreak || 0)) { S.ach.maxStreak = st; ch = true; }
    const defs = GT.achDefs(); if (S.ach.real !== 2) { defs.forEach((x) => { if ((REAL.test(x.id) || (x.id === 'g1' && S.goals.some((g) => g.type === 'lift'))) && S.ach[x.id] && x.f() < 1) delete S.ach[x.id]; }); S.ach.real = 2; ch = true; } // before v22 and v23 these were given for an estimated 1RM
    const fresh = defs.filter((x) => !S.ach[x.id] && x.f() >= 1); fresh.forEach((x) => { S.ach[x.id] = D.key(); });
    if (fresh.length || ch) GT.save('ach'); return fresh;
  };
})();
