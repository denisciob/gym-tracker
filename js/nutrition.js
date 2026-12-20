/* Nutrition: targets, food search, day totals, real energy use from weight trend. No DOM. */
(function () {
  const GT = window.GT, { D, S, sum, mean, clamp } = GT;

  GT.GOALS = {
    muscle: { n: 'Build muscle', t: 'Small calorie surplus, 12-20 hard sets per muscle', k: 1.1, p: 1.8 },
    strength: { n: 'Get stronger', t: 'Slight surplus, heavy basics first', k: 1.05, p: 1.8 },
    fat: { n: 'Lose fat', t: 'Moderate deficit, high protein, keep lifting heavy', k: 0.82, p: 2.2 },
    recomp: { n: 'Recomposition', t: 'Close to maintenance, high protein', k: 0.95, p: 2.1 },
    endurance: { n: 'Run and ride better', t: 'Maintenance plus, more carbs', k: 1.03, p: 1.6 },
    health: { n: 'Stay fit', t: 'Maintenance and balance', k: 1, p: 1.4 }
  };
  GT.ACTIVITY = [[1.2, 'Mostly sitting', 'Desk work, little walking'], [1.375, 'Lightly active', '1-3 workouts a week or plenty of walking'], [1.55, 'Active', '3-5 workouts a week'], [1.725, 'Very active', '6-7 workouts a week or a physical job'], [1.9, 'Extremely active', 'Physical job plus daily training']];

  GT.bmr = (kg = GT.bwAt(D.key())) => { const p = S.profile || {}; return 10 * kg + 6.25 * (p.cm || 175) - 5 * GT.age() + (GT.sex() === 'f' ? -161 : 5); }; // Mifflin-St Jeor
  GT.tdeeFormula = () => GT.bmr() * ((S.profile && S.profile.act) || 1.55);

  /* weight, smoothed over 7 days */
  GT.smoothW = () => GT.memo('smooth', () => { const w = [...S.weights].sort((a, b) => a.d < b.d ? -1 : 1); return w.map((x) => { const from = D.add(x.d, -6); return { d: x.d, kg: x.kg, avg: mean(w.filter((y) => y.d >= from && y.d <= x.d).map((y) => y.kg)) }; }); });

  /* energy use measured from what you ate and how your weight moved, last 28 days */
  GT.tdeeReal = () => GT.memo('tdee', () => {
    const t = D.key(), from = D.add(t, -28), f = GT.tdeeFormula();
    const days = Object.keys(S.meals).filter((d) => d >= from && d < t).map((d) => GT.dayFood(d).kcal).filter((k) => k > 900);
    const w = S.weights.filter((x) => x.d >= from).sort((a, b) => a.d < b.d ? -1 : 1), span = w.length ? D.diff(w[w.length - 1].d, w[0].d) : 0;
    const need = { food: Math.max(0, 12 - days.length), weight: Math.max(0, 5 - w.length), span: Math.max(0, 14 - span) };
    if (need.food || need.weight || need.span) return { ready: false, need, days: days.length, weights: w.length, tdee: f, f };
    const sl = GT.slope(w.map((x) => [D.diff(x.d, w[0].d), x.kg])), raw = clamp(mean(days) - sl * 7700, f * 0.7, f * 1.35), k = Math.min(0.8, days.length / 28);
    return { ready: true, f, raw, tdee: f * (1 - k) + raw * k, slope: sl * 7, eat: mean(days), days: days.length };
  });

  GT.isTrainDay = (day) => S.workouts.some((w) => w.d === day) || !!(S.schedule && (S.schedule[D.dow(day)] || []).length);
  GT.targets = (day = D.key()) => GT.memo('tg' + day, () => {
    const p = S.profile || {}, g = GT.GOALS[p.goal] || GT.GOALS.health, kg = GT.bwAt(day), cm = p.cm || 175, t = GT.tdeeReal().tdee, minor = GT.age() < 18;
    let k = g.k; if (minor) k = Math.max(1, k);
    if (k < 1 && kg / (cm / 100) ** 2 < 19) k = 1; // no deficit when already light
    let kcal = t * k; kcal = clamp(kcal, t - 600, t + 350);
    kcal = Math.max(kcal, GT.bmr(kg), GT.sex() === 'f' ? 1300 : 1600);
    if (p.kcal) kcal = Math.max(p.kcal, GT.sex() === 'f' ? 1300 : 1600);
    const n = GT.trainGoal(), base = kcal, train = GT.isTrainDay(day);
    if (S.settings.cycleKcal && S.schedule && n < 7) kcal *= train ? 1.06 : 1 - 0.06 * n / (7 - n);
    const ref = Math.min(kg, 27.5 * (cm / 100) ** 2), P = Math.round(ref * (p.prot || g.p));
    const F = Math.round(clamp(ref * 0.9, base * 0.2 / 9, base * 0.35 / 9)), C = Math.max(60, Math.round((kcal - P * 4 - F * 9) / 4));
    return { kcal: Math.round(kcal / 10) * 10, p: P, f: F, c: C, fib: Math.round(kcal / 1000 * 14), salt: 5, sug: Math.round(kcal * 0.1 / 4), train, tdee: Math.round(t), k, perMeal: Math.round(ref * 0.4) };
  });
  GT.waterGoal = (day = D.key()) => Math.min(4000, GT.round(GT.bwAt(day) * 32, 100) + (GT.isTrainDay(day) ? 400 : 0));

  /* ---------- Foods. An entry stores its own values per 100 g, so old days never change ---------- */
  const N = ['kcal', 'p', 'c', 'f', 'fib', 'sug', 'salt'];
  GT.NUT = N;
  const fromRow = (r, i) => ({ id: 'd' + i, n: r[0], a: r[1], cat: r[2], kcal: r[3], p: r[4], c: r[5], f: r[6], fib: r[7], sug: r[8], salt: r[9], por: r[10], common: r[11] });
  GT.foodDb = () => GT.memoFood || (GT.memoFood = window.GT_FOODS.map(fromRow));
  let idx = null;
  GT.recipeFood = function (r) { const g = sum(r.items, (i) => i.g) || 1, o = { id: 'r' + r.id, n: r.n, recipe: 1, por: [[`1 serving of ${r.serv}`, Math.round((r.cooked || g) / r.serv)]] }; N.forEach((k) => { o[k] = Math.round(sum(r.items, (i) => i.food[k] * i.g / 100) / (r.cooked || g) * 1000) / 10; }); return o; };
  GT.searchFood = function (q, limit = 40) {
    const own = S.customFoods.map((f) => ({ ...f, own: 1 })).concat(S.recipes.map(GT.recipeFood)), words = GT.norm(q).split(' ').filter(Boolean), out = [], use = GT.foodUse();
    if (!idx) idx = GT.foodDb().map((f) => [GT.norm(f.n), GT.norm(f.a || '')]);
    const score = (f, a, b) => { let s = f.own || f.recipe ? 14 : f.common ? 9 : 0; for (const w of words) { const A = ' ' + a, B = ' ' + b; if (A.includes(' ' + w + ' ') || A.endsWith(' ' + w) || B.includes(' ' + w + ' ') || B.endsWith(' ' + w)) s += 11; else if (A.includes(' ' + w) || B.includes(' ' + w)) s += 8; else if (w.length > 4 && (A.includes(' ' + w.slice(0, -1)) || B.includes(' ' + w.slice(0, -1)))) s += 5; else if (w.length > 3 && (a.includes(w) || b.includes(w))) s += 2; else return -1; } if (a.startsWith(words[0]) || b.startsWith(words[0])) s += 5; return s - Math.min(a.length, f.common && b ? b.length : 999) * 0.06 + Math.min(8, (use[f.n] || 0) * 2); };
    own.forEach((f) => { const s = score(f, GT.norm(f.n), GT.norm(f.brand || '')); if (s >= 0) out.push([s, f]); });
    GT.foodDb().forEach((f, i) => { const s = score(f, idx[i][0], idx[i][1]); if (s >= 0) out.push([s - i * 0.0004, f]); });
    return out.sort((a, b) => b[0] - a[0]).slice(0, limit).map((x) => x[1]);
  };
  GT.foodUse = () => GT.memo('fuse', () => { const c = {}; Object.values(S.meals).forEach((l) => l.forEach((e) => { c[e.food.n] = (c[e.food.n] || 0) + 1; })); return c; });
  /* Meals you keep eating, for one-tap logging: the same foods logged together at least twice for this meal in 45 days, then yesterday's, then saved ones */
  GT.usualMeals = (meal, day = D.key()) => GT.memo(`usual${meal}${day}`, () => {
    const m = new Map(), sig = (l) => l.map((e) => e.food.n).sort().join('|'), short = (e) => e.food.n.split(/[,(]/)[0].trim(), name = (l) => { const b = [...l].sort((a, c) => GT.entryNut(c).kcal - GT.entryNut(a).kcal).map(short); return b.slice(0, 2).join(', ') + (b.length > 2 ? ` +${b.length - 2}` : ''); };
    for (let i = 1; i <= 45; i++) { const d = D.add(day, -i), es = (S.meals[d] || []).filter((e) => e.meal === meal); if (!es.length) continue; const k = sig(es), o = m.get(k); if (o) o.c++; else m.set(k, { items: es.map((e) => ({ food: e.food, g: e.g })), c: 1, i }); }
    const l = [...m.entries()].filter(([, o]) => o.c > 1 || o.i === 1).sort((a, b) => (b[1].c > 1) - (a[1].c > 1) || b[1].c - a[1].c || a[1].i - b[1].i).slice(0, 4).map(([k, o]) => ({ k, n: name(o.items), items: o.items, note: o.c > 1 ? `${o.c} times` : 'Yesterday' }));
    S.savedMeals.forEach((q) => { const k = sig(q.items), o = l.find((z) => z.k === k); if (o) { o.n = q.n; o.note = 'Saved'; } else l.push({ k, n: q.n, items: q.items, note: 'Saved' }); }); return l;
  });
  /* Single foods, the ones you have most at this meal first */
  GT.quickFoods = (meal) => GT.memo('quick' + meal, () => { const c = {}; Object.keys(S.meals).sort().reverse().slice(0, 45).forEach((d) => S.meals[d].forEach((e) => { if (e.meal === meal) c[e.food.n] = (c[e.food.n] || 0) + 1; })); return GT.recentFoods().map((r, i) => ({ ...r, i, c: c[r.food.n] || 0 })).sort((a, b) => b.c - a.c || a.i - b.i); });
  GT.recentFoods = () => GT.memo('recent', () => { const seen = new Map(); Object.keys(S.meals).sort().reverse().slice(0, 21).forEach((d) => [...S.meals[d]].reverse().forEach((e) => { if (!seen.has(e.food.n)) seen.set(e.food.n, { food: e.food, g: e.g }); })); return [...seen.values()].slice(0, 25); });
  GT.strip = (f) => { const o = { n: f.n, por: f.por || [] }; if (f.brand) o.brand = f.brand; if (f.code) o.code = f.code; N.forEach((k) => { o[k] = f[k] || 0; }); return o; };
  GT.entryNut = (e) => { const o = {}; N.forEach((k) => { o[k] = (e.food[k] || 0) * e.g / 100; }); return o; };
  GT.sumNut = (list) => { const o = { kcal: 0, p: 0, c: 0, f: 0, fib: 0, sug: 0, salt: 0 }; list.forEach((e) => { const n = GT.entryNut(e); N.forEach((k) => { o[k] += n[k]; }); }); return o; };
  GT.dayFood = (day) => GT.memo('df' + day, () => GT.sumNut(S.meals[day] || []));
  GT.MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];

  /* ---------- Open Food Facts ---------- */
  const offRow = function (p) {
    const n = p.nutriments || {}, k = n['energy-kcal_100g'] != null ? n['energy-kcal_100g'] : n['energy-kj_100g'] ? n['energy-kj_100g'] / 4.184 : n.energy_100g ? n.energy_100g / 4.184 : null;
    const name = p.product_name || p.product_name_ro || p.product_name_en; if (!name || k == null) return null;
    const b = (Array.isArray(p.brands) ? p.brands.join(', ') : p.brands || '').replace(/\b[a-z]{2}:/g, '').trim(), r = (v) => Math.round((+v || 0) * 100) / 100, sv = +p.serving_quantity, por = sv >= 5 && sv <= 800 ? [['1 serving', sv]] : [];
    return { id: 'o' + p.code, code: p.code, n: name.trim(), brand: b, kcal: Math.round(k), p: r(n.proteins_100g), c: r(n.carbohydrates_100g), f: r(n.fat_100g), fib: r(n.fiber_100g), sug: r(n.sugars_100g), salt: r(n.salt_100g), por, off: 1 };
  };
  const get = async (url) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 12000); try { const r = await fetch(url, { signal: c.signal }); if (!r.ok && r.status !== 404) throw new Error('HTTP ' + r.status); return await r.json(); } finally { clearTimeout(t); } };
  const F = 'code,product_name,product_name_ro,product_name_en,brands,nutriments,serving_quantity';
  GT.offSearch = async function (q) {
    const e = encodeURIComponent(q); let rows = null, err;
    try { rows = (await get(`https://search.openfoodfacts.org/search?q=${e}&page_size=30&langs=ro,en&fields=${F}`)).hits; } catch (x) { err = x; }
    if (!rows) { try { rows = (await get(`https://world.openfoodfacts.org/cgi/search.pl?search_terms=${e}&search_simple=1&action=process&json=1&page_size=30&fields=${F}`)).products; } catch (x) { throw err || x; } }
    return (rows || []).map(offRow).filter(Boolean);
  };
  GT.offCode = async function (code) {
    const own = S.customFoods.find((f) => f.code === code); if (own) return own;
    const r = await get(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${F}`); return r.product ? offRow({ code, ...r.product }) : null;
  };

  /* ---------- What to eat to fill the rest of the day ---------- */
  const IDEAS = [ // protein, carbs, fat; the number is the largest sensible portion in grams
    [['Chicken breast, grilled', 250], ['White rice, cooked', 300], ['Olive oil', 15]], [['Cow cheese, low fat', 250], ['Banana', 240], ['Walnuts', 30]],
    [['Greek yogurt, 2%', 400], ['Oats, rolled, dry', 80], ['Almonds', 30]], [['Tuna in water, drained', 160], ['Wholemeal bread', 128], ['Avocado', 100]],
    [['Egg, whole, boiled', 200], ['Wholemeal bread', 128]], [['White fish (hake/cod), baked', 250], ['Potatoes, boiled', 350], ['Olive oil', 15]],
    [['Whey protein powder', 40], ['Banana', 240], ['Peanut butter', 32]], [['Pork tenderloin, roasted', 220], ['Polenta, soft (mamaliga)', 350], ['Sour cream 12%', 40]],
    [['Turkey breast, roasted', 220], ['Pasta, cooked', 300], ['Olive oil', 15]], [['Skyr', 400], ['Oats, rolled, dry', 80], ['Peanut butter', 32]]];
  GT.suggestFood = function (day) {
    const t = GT.targets(day), d = GT.dayFood(day), L = { k: t.kcal - d.kcal, p: t.p - d.p, c: t.c - d.c, f: t.f - d.f }; if (L.k < 120) return { left: L, list: [] };
    const by = (n) => GT.foodDb().find((f) => f.n === n), seed = D.parse(day).getDate(), out = [];
    for (let i = 0; i < 4; i++) {
      const idea = IDEAS[(seed + i * 3) % IDEAS.length], items = [], left = { k: Math.min(L.k, 850), p: Math.min(L.p, 55), c: Math.min(L.c, 90), f: Math.min(L.f, 25) };
      idea.forEach(([n, cap], j) => { const food = by(n), key = ['p', 'c', 'f'][j]; if (!food || left[key] < [8, 12, 7][j] || left.k < 80) return; const st = cap > 60 ? 10 : 5, g = GT.round(clamp(left[key] / food[key] * 100, 0, Math.min(cap, left.k / food.kcal * 100)), st); if (g < 10) return; items.push({ food: GT.strip(food), g }); left.k -= food.kcal * g / 100; ['p', 'c', 'f'].forEach((q) => { left[q] -= food[q] * g / 100; }); });
      if (items.length) out.push({ items, sum: GT.sumNut(items) });
    }
    return { left: L, list: out };
  };

  /* US Navy circumference method */
  GT.navyFat = function (m) {
    const cm = S.profile && S.profile.cm; if (!cm || !m.waist || !m.neck) return null; let v;
    if (GT.sex() === 'f') { if (!m.hips) return null; v = 495 / (1.29579 - 0.35004 * Math.log10(m.waist + m.hips - m.neck) + 0.221 * Math.log10(cm)) - 450; } else v = 495 / (1.0324 - 0.19077 * Math.log10(m.waist - m.neck) + 0.15456 * Math.log10(cm)) - 450;
    return isFinite(v) && v > 2 && v < 65 ? v : null;
  };

  GT.nutritionTips = function () {
    const out = [], t = D.key(), days = [...Array(7)].map((_, i) => D.add(t, -i - 1)).filter((d) => (S.meals[d] || []).length && GT.dayFood(d).kcal > 900); if (days.length < 3 || !S.profile) return out;
    const p = mean(days.map((d) => GT.dayFood(d).p)), tp = mean(days.map((d) => GT.targets(d).p)), k = mean(days.map((d) => GT.dayFood(d).kcal)), tk = mean(days.map((d) => GT.targets(d).kcal)), goal = S.profile.goal;
    if (p < tp * 0.85) out.push({ pr: 70, id: 'prot', kind: 'warn', title: 'Protein is short', text: `About ${GT.fmt(p)} g a day against a target of ${GT.fmt(tp)} g. One more portion of meat, fish, cow cheese or whey a day closes most of it.`, act: { go: '#/fuel', label: 'Open food' } });
    if (['muscle', 'strength'].includes(goal) && k < tk * 0.9) out.push({ pr: 55, id: 'kcal', kind: 'warn', title: 'You eat below your building target', text: `About ${GT.fmt(k)} kcal a day against ${GT.fmt(tk)}. Muscle grows slower without a small surplus.`, act: { go: '#/fuel', label: 'Open food' } });
    if (goal === 'fat' && k > tk * 1.08) out.push({ pr: 55, id: 'kcal', kind: 'warn', title: 'The deficit is gone', text: `About ${GT.fmt(k)} kcal a day against ${GT.fmt(tk)}.`, act: { go: '#/fuel', label: 'Open food' } });
    return out;
  };

  /* ---------- Supplements ---------- */
  GT.supp = (id) => GT.SUPPS.find((s) => s.id === id) || null;
  GT.suppName = (x) => x.name || (GT.supp(x.id) || {}).n || x.id;
  GT.suppRec = function () { // ranked for the goal
    const g = (S.profile && S.profile.goal) || 'health';
    return GT.SUPPS.map((s) => ({ s, v: s.goals[g] * 2 + { A: 2, B: 1, C: 0, D: -5 }[s.g] })).filter((x) => x.s.goals[g] >= 1 && x.v >= 3).sort((a, b) => b.v - a.v).map((x) => x.s);
  };
  GT.suppLeft = (x) => x.stock > 0 && x.dose ? Math.floor(x.stock / (x.dose * (x.times || 1))) : x.stock === 0 ? 0 : null;
})();
