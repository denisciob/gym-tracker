/* Made-up data for the demo mode: 20 weeks of training, food and check-ins. Lives in its own database. */
window.GT.makeDemo = function () {
  const GT = window.GT, { S, D } = GT, t = D.key(); let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, r = (a, b) => a + R() * (b - a);
  S.profile = { goal: 'muscle', sex: 'm', birth: D.add(t, -Math.round(24.4 * 365.25)), cm: 180, kg: 78, act: 1.55, exp: 'some', since: D.add(t, -140) };
  S.templates = ['u1', 'l1', 'u2', 'l2'].map(GT.makeTemplate); S.schedule = { 0: ['u1'], 1: ['l1'], 3: ['u2'], 5: ['l2'] };
  const base = { 'Barbell_Bench_Press_-_Medium_Grip': 62.5, 'Wide-Grip_Lat_Pulldown': 55, 'Dumbbell_Shoulder_Press': 18, 'Seated_Cable_Rows': 55, 'x_cable-lateral-raise': 5, 'Incline_Dumbbell_Curl': 10, 'Cable_Rope_Overhead_Triceps_Extension': 17.5, 'x_dead-hang': 0, 'Cable_Crunch': 35, 'Barbell_Squat': 75, 'Romanian_Deadlift': 70, 'Leg_Extensions': 45, 'Seated_Leg_Curl': 35, 'Standing_Calf_Raises': 60, 'Incline_Dumbbell_Press': 22, 'Pullups': 0, 'x_machine-row-chest-supported': 50, 'x_weighted-dip': 0, 'Side_Lateral_Raise': 8, 'Reverse_Machine_Flyes': 30, 'EZ-Bar_Curl': 25, 'EZ-Bar_Skullcrusher': 22.5, 'Seated_Palm-Up_Barbell_Wrist_Curl': 20, 'Hanging_Leg_Raise': 0, 'Leg_Press': 130, 'Barbell_Hip_Thrust': 80, 'x_bulgarian-split-squat-dumbbell': 12, 'Thigh_Adductor': 45, 'Calf_Press_On_The_Leg_Press_Machine': 90 };
  const gain = { 'Seated_Leg_Curl': 0.12, 'Romanian_Deadlift': 0.08, 'Incline_Dumbbell_Curl': 0.02 }, st = {}; for (const k in base) st[k] = { kg: base[k], rep: 0 };
  const w0 = D.add(D.week(t), -7 * 20);
  for (let k = 0; D.add(w0, k) <= D.add(t, -1); k++) {
    const day = D.add(w0, k), dow = D.dow(day), wk = Math.floor(k / 7), id = (S.schedule[dow] || [])[0];
    if (id && R() > 0.1) {
      const tp = S.templates.find((x) => x.id === id), start = D.parse(day).getTime() + 5.5 * 36e5, items = [];
      tp.items.forEach((i) => { if (['Seated_Leg_Curl', 'Standing_Calf_Raises'].includes(i.ex) && wk % 3 === 1) return; const e = GT.ex(i.ex), q = st[i.ex], stall = i.ex === 'Barbell_Bench_Press_-_Medium_Grip' && wk > 12, reps = Math.min(i.hi, i.lo + q.rep), n = wk < 6 ? Math.max(2, i.sets - 1) : i.sets; if (!stall && R() < (gain[i.ex] || 0.42)) q.rep++; if (i.lo + q.rep > i.hi) { q.rep = 0; q.kg += e.bw ? 2.5 : GT.step(e); } items.push({ ex: i.ex, lo: i.lo, hi: i.hi, g: i.g || undefined, sets: [...Array(n)].map((_, j) => ({ t: 'N', kg: q.kg, reps: Math.max(e.t ? 25 : 4, e.t ? Math.round(r(30, 45) + wk) : reps - (j > 1 ? Math.round(R()) : 0)), rir: j > 1 ? 1 : 2, done: true })) }); });
      S.workouts.push({ id: 'd' + k, d: day, start, end: start + r(58, 82) * 6e4, n: tp.n, tpl: id, bw: 78 + wk * 0.1, items });
    }
    if (dow === 6 && R() > 0.15) { const p = 6.1 - wk * 0.035 + r(-0.12, 0.12); S.cardio.push({ id: 'r' + k, d: day, type: 'run', km: wk % 4 === 3 ? 5 : 6, min: +((wk % 4 === 3 ? p - 0.75 : p) * (wk % 4 === 3 ? 5 : 6)).toFixed(2) }); }
    if (dow === 1 && R() > 0.4) S.cardio.push({ id: 's' + k, d: day, type: 'incline', kmh: 5, incline: 12, min: 20 }); if (dow === 5 && R() > 0.5) S.cardio.push({ id: 'b' + k, d: day, type: 'bike', min: 20, watts: Math.round(150 + wk * 2) });
    if (R() > 0.35) S.weights.push({ d: day, kg: +(78 + k * 0.016 + r(-0.6, 0.6)).toFixed(1) });
    if (R() > 0.3) S.checkins[day] = { sleep: Math.round(r(5.5, 8.5) * 2) / 2, energy: Math.round(r(2, 5)), sore: Math.round(r(1, 4)), stress: Math.round(r(1, 4)) };
  }
  const f = (n) => GT.strip(GT.foodDb().find((x) => x.n === n)), M = [[['Egg, whole, boiled', 150], ['Wholemeal bread', 64], ['Telemea cheese (cow)', 40], ['Tomato', 120]], [['Chicken breast, grilled', 160], ['White rice, cooked', 220], ['Cabbage salad with oil', 150]], [['Cow cheese, low fat', 200], ['Potatoes, boiled', 250], ['Olive oil', 10]], [['Banana', 118], ['Whey protein powder', 30], ['Walnuts', 25]]];
  for (let i = 34; i >= 0; i--) { const d = D.add(t, -i); S.meals[d] = M.flatMap((m, k) => i === 0 && k > 1 ? [] : m.filter(() => R() > 0.07).map(([n, g]) => ({ id: GT.uid(), meal: k, food: f(n), g: Math.round(g * r(0.85, 1.3)) }))); S.water[d] = i ? Math.round(r(1500, 3300) / 250) * 250 : 1000; S.suppLog[d] = R() > 0.12 && i ? ['creatine', 'vitd'] : i ? ['vitd'] : []; }
  S.supps = [{ id: 'creatine', dose: 5, unit: 'g', times: 1, stock: 45, pack: 500, price: 89 }, { id: 'vitd', dose: 2000, unit: 'IU', times: 1, stock: 120000, pack: 240000, price: 45 }];
  [140, 100, 60, 20].forEach((n, i) => S.measures.push({ d: D.add(t, -n), waist: 84 - i * 0.4, neck: 38 + i * 0.2, arm: 35 + i * 0.5, chest: 101 + i * 0.7, thigh: 57 + i * 0.4 }));
  S.goals = [{ id: 'g1', type: 'lift', ex: 'Barbell_Squat', target: 140, from: 100, by: D.add(t, 120), at: D.add(t, -100) }, { id: 'g2', type: 'run', km: 5, target: 23, from: 27, by: D.add(t, 90), at: D.add(t, -100) }];
  S.savedMeals = [{ id: 'm1', n: 'Usual breakfast', items: M[0].map(([n, g]) => ({ food: f(n), g })) }]; S.recipes = [{ id: 'rc1', n: 'Chicken and rice box', serv: 3, cooked: null, items: [['Chicken breast, raw', 600], ['White rice, dry', 250], ['Olive oil', 20], ['Broccoli, boiled', 300]].map(([n, g]) => ({ food: f(n), g })) }];
  S.workouts.forEach((w) => { w.prs = 0; }); GT.rev++; S.workouts.slice(-30).forEach((w) => { w.prs = GT.workoutPRs(w).length; });
  GT.save(...Object.keys(S)); GT.achDefs().forEach((a) => { if (a.f() >= 1) S.ach[a.id] = D.add(t, -Math.round(r(1, 90))); });
};
