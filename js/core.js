/* Core: helpers, dates, storage, app state. Everything hangs off window.GT. */
(function () {
  const GT = (window.GT = window.GT || {});

  /* ---------- DOM ---------- */
  const SVGNS = 'http://www.w3.org/2000/svg';
  function add(el, kids) {
    for (const k of kids) {
      if (k == null || k === false || k === true) continue;
      if (Array.isArray(k)) add(el, k);
      else el.append(k.nodeType ? k : document.createTextNode(String(k)));
    }
  }
  /* replaces the content of el, skipping null and false */
  GT.put = (el, ...kids) => { el.replaceChildren(); add(el, kids); return el; };
  GT.add = (el, ...kids) => { add(el, kids); return el; };
  /* h('div.card', {onclick}, child, child...) */
  GT.h = function (tag, attrs, ...kids) {
    const [t, ...cls] = tag.split('.');
    const el = document.createElement(t || 'div');
    if (cls.length) el.className = cls.join(' ');
    if (attrs === 0 || attrs && (attrs.nodeType || typeof attrs !== 'object' || Array.isArray(attrs))) { kids.unshift(attrs); attrs = null; }
    for (const k in attrs || {}) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'class') el.className += (el.className ? ' ' : '') + v;
      else if (k === 'style' && typeof v === 'object') Object.entries(v).forEach(([a, b]) => el.style.setProperty(a, b));
      else if (k === 'value') el.value = v;
      else if (k === 'checked' || k === 'disabled' || k === 'selected') el[k] = !!v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    add(el, kids);
    return el;
  };
  GT.s = function (tag, attrs, ...kids) {
    const el = document.createElementNS(SVGNS, tag);
    for (const k in attrs || {}) {
      if (attrs[k] == null) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), attrs[k]);
      else el.setAttribute(k, attrs[k]);
    }
    add(el, kids);
    return el;
  };

  /* ---------- Numbers and text ---------- */
  GT.num = (v) => { const n = parseFloat(String(v == null ? '' : v).replace(',', '.').replace(/[^\d.\-]/g, '')); return isFinite(n) ? n : null; };
  GT.clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  GT.round = (v, step = 1) => Math.round(v / step) * step;
  GT.fmt = (v, d = 0) => (v == null || !isFinite(v)) ? '–' : Number(v).toLocaleString('en-GB', { maximumFractionDigits: d });
  GT.kg = (v) => GT.fmt(v, 2);
  GT.big = (v) => v >= 100000 ? GT.fmt(v / 1000, 0) + 'k' : v >= 10000 ? GT.fmt(v / 1000, 1) + 'k' : GT.fmt(v);
  GT.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  GT.sum = (a, f = (x) => x) => a.reduce((s, x) => s + (f(x) || 0), 0);
  GT.mean = (a) => a.length ? GT.sum(a) / a.length : 0;
  GT.median = (a) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  GT.norm = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[-_/()°,.+]/g, ' ').replace(/\s+/g, ' ').trim();
  GT.pl = (n, one, many) => GT.fmt(n, 1) + ' ' + (n === 1 ? one : many || one + 's');
  GT.mmss = (sec) => { sec = Math.max(0, Math.round(sec)); const hh = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = sec % 60; return (hh ? hh + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };
  /* "24:30", "1:05:00", "24.5" or "24" minutes -> minutes */
  GT.parseMin = (t) => {
    t = String(t || '').trim(); if (!t) return null;
    if (t.includes(':')) { const p = t.split(':').map(Number); if (p.some((x) => !isFinite(x))) return null; return p.length === 3 ? p[0] * 60 + p[1] + p[2] / 60 : p[0] + p[1] / 60; }
    return GT.num(t);
  };
  GT.slope = (pts) => { // least squares, pts [[x,y]]
    const n = pts.length; if (n < 2) return 0;
    const mx = GT.mean(pts.map((p) => p[0])), my = GT.mean(pts.map((p) => p[1]));
    const d = GT.sum(pts, (p) => (p[0] - mx) ** 2); return d ? GT.sum(pts, (p) => (p[0] - mx) * (p[1] - my)) / d : 0;
  };

  /* ---------- Dates (local, "YYYY-MM-DD") ---------- */
  const D = (GT.D = {
    key(d = new Date()) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); },
    parse(k) { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); },
    add(k, n) { const d = D.parse(k); d.setDate(d.getDate() + n); return D.key(d); },
    diff(a, b) { return Math.round((D.parse(a) - D.parse(b)) / 864e5); },
    dow(k) { return (D.parse(k).getDay() + 6) % 7; }, // 0 = Monday
    week(k) { return D.add(k, -D.dow(k)); },
    month(k) { return k.slice(0, 7); },
    year(k) { return k.slice(0, 4); },
    show(k, o = { weekday: 'short', day: 'numeric', month: 'short' }) { return D.parse(k).toLocaleDateString('en-GB', o); },
    rel(k) { const n = D.diff(D.key(), k); return n === 0 ? 'Today' : n === 1 ? 'Yesterday' : n === -1 ? 'Tomorrow' : n > 1 && n < 7 ? n + ' days ago' : D.show(k, { day: 'numeric', month: 'short', year: D.year(k) === D.year(D.key()) ? undefined : 'numeric' }); },
    DAYS: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], LONG: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
  });

  /* ---------- Storage ----------
     IndexedDB with one key per part of the state, so a set you tick is saved at once.
     Falls back to localStorage when IndexedDB is blocked. Demo data lives in its own database. */
  GT.demo = (() => { try { return localStorage.getItem('gt-demo') === '1'; } catch (e) { return false; } })();
  const DB_NAME = GT.demo ? 'gym-tracker-demo' : 'gym-tracker';
  let db = null, useLS = false;
  const req = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  function open() {
    return new Promise((ok) => {
      let done = false; const fail = () => { if (!done) { done = true; useLS = true; ok(); } };
      try {
        const r = indexedDB.open(DB_NAME, 1);
        r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('photos', { keyPath: 'id' }); };
        r.onsuccess = () => { if (done) return; done = true; db = r.result; db.onversionchange = () => db.close(); ok(); };
        r.onerror = fail; r.onblocked = fail; setTimeout(fail, 4000);
      } catch (e) { fail(); }
    });
  }
  const tx = (store, mode) => db.transaction(store, mode).objectStore(store);

  const DEFAULTS = {
    profile: null,
    settings: { theme: 'auto', rest: true, restCompound: 150, restIso: 90, sound: true, voice: true, vibrate: true, bar: 20, plates: [25, 20, 15, 10, 5, 2.5, 1.25], cycleKcal: true, rir: true, backupAt: null, deload: null },
    workouts: [], cardio: [], records: [], templates: null, schedule: null, customEx: [],
    meals: {}, customFoods: [], recipes: [], savedMeals: [], water: {}, weights: [], measures: [], checkins: {},
    supps: [], suppLog: {}, goals: [], ach: {}, active: null, dismissed: {}
  };
  const S = (GT.S = {});
  GT.rev = 1; // bumps on every save, used to invalidate caches
  const dirty = new Set(); let timer = null;

  GT.load = async function () {
    await open();
    for (const k in DEFAULTS) {
      let v;
      try { v = useLS ? JSON.parse(localStorage.getItem(DB_NAME + ':' + k) || 'null') : await req(tx('kv', 'readonly').get(k)); } catch (e) { v = null; }
      const def = JSON.parse(JSON.stringify(DEFAULTS[k]));
      S[k] = v == null ? def : (k === 'settings' ? Object.assign(def, v) : v);
    }
    if (navigator.storage && navigator.storage.persist && !GT.demo) navigator.storage.persist().catch(() => {});
  };
  async function flush() {
    clearTimeout(timer); timer = null;
    const keys = [...dirty]; dirty.clear();
    if (!keys.length) return;
    try {
      if (useLS) keys.forEach((k) => localStorage.setItem(DB_NAME + ':' + k, JSON.stringify(S[k])));
      else {
        const t = db.transaction('kv', 'readwrite'), st = t.objectStore('kv');
        keys.forEach((k) => st.put(JSON.parse(JSON.stringify(S[k] === undefined ? null : S[k])), k));
        await new Promise((ok, no) => { t.oncomplete = ok; t.onerror = () => no(t.error); t.onabort = () => no(t.error); });
      }
    } catch (e) {
      keys.forEach((k) => dirty.add(k)); console.error(e);
      GT.toast && GT.toast('Could not save. Free some space on the phone, then try again.', 'bad');
    }
  }
  GT.save = function (...keys) { keys.forEach((k) => dirty.add(k)); GT.rev++; clearTimeout(timer); timer = setTimeout(flush, 120); };
  GT.flush = flush;
  addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });

  /* caches a computed value until the next save */
  const memo = new Map(); let memoRev = 0;
  GT.memo = function (key, fn) {
    if (memoRev !== GT.rev) { memo.clear(); memoRev = GT.rev; }
    if (!memo.has(key)) memo.set(key, fn());
    return memo.get(key);
  };

  /* ---------- Photos ---------- */
  GT.photos = {
    ok: () => !useLS,
    all: async () => useLS ? [] : (await req(tx('photos', 'readonly').getAll())).sort((a, b) => a.d < b.d ? 1 : -1),
    put: (p) => req(tx('photos', 'readwrite').put(p)),
    del: (id) => req(tx('photos', 'readwrite').delete(id))
  };

  /* ---------- Backup ---------- */
  const blobTo64 = (b) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); });
  GT.exportAll = async function (withPhotos) {
    await flush();
    const out = { app: 'gym-tracker', v: 1, at: new Date().toISOString(), state: {} };
    for (const k in DEFAULTS) out.state[k] = S[k];
    if (withPhotos) out.photos = await Promise.all((await GT.photos.all()).map(async (p) => ({ ...p, blob: await blobTo64(p.blob) })));
    return JSON.stringify(out);
  };
  GT.importAll = async function (text) {
    const o = JSON.parse(text);
    if (!o || o.app !== 'gym-tracker' || !o.state) throw new Error('not a backup');
    for (const k in DEFAULTS) if (o.state[k] !== undefined) { S[k] = k === 'settings' ? Object.assign(JSON.parse(JSON.stringify(DEFAULTS.settings)), o.state[k]) : o.state[k]; dirty.add(k); }
    GT.rev++; await flush();
    for (const p of o.photos || []) await GT.photos.put({ ...p, blob: await (await fetch(p.blob)).blob() });
  };
  GT.wipe = async function () {
    for (const k in DEFAULTS) { S[k] = JSON.parse(JSON.stringify(DEFAULTS[k])); dirty.add(k); }
    GT.rev++; await flush();
    if (!useLS) await req(tx('photos', 'readwrite').clear());
  };
  GT.setDemo = async function (on) { await flush(); try { localStorage.setItem('gt-demo', on ? '1' : '0'); } catch (e) {} location.hash = '#/today'; location.reload(); };

  /* loads a script once, used for big or rarely used files */
  const loaded = {};
  GT.script = (src) => loaded[src] || (loaded[src] = new Promise((ok, no) => { const el = document.createElement('script'); el.src = src; el.onload = ok; el.onerror = () => { delete loaded[src]; no(new Error('load ' + src)); }; document.head.append(el); }));
})();
