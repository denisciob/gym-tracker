/* Shared interface pieces: icons, sheets, toasts, form controls, router. */
(function () {
  const GT = window.GT, { h, s } = GT;

  const IC = {
    today: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z', train: 'M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12', progress: 'M4 20V10M10 20V4M16 20v-7M21 20H3',
    fuel: 'M7 3v7a3 3 0 0 0 3 3v8M4 3v6a3 3 0 0 0 3 3M10 3v7M17 21v-7h-2c0-6 1-9 4-11v18', me: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c1-4 4-6 7.500-6s6.500 2 7.500 6',
    plus: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18', check: 'M5 12.500l4.500 4.500L19 7.500', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l4.500 4.500',
    more: 'M5 12h.01M12 12h.01M19 12h.01', swap: 'M4 8h14l-3-3M20 16H6l3 3', link: 'M9 15l6-6M10 6l2-2a4 4 0 0 1 6 6l-2 2M14 18l-2 2a4 4 0 0 1-6-6l2-2', up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6',
    trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', edit: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3', timer: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l3 2M9 2h6', plate: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 14.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
    fire: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-4 2-5 0 2 1 3 2 3 1-3-1-5 2-9z', scan: 'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 8v8M11 8v8M13.500 8v8M16 8v8', globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
    copy: 'M9 9h10v11H9zM15 9V4H5v11h4', run: 'M14 5.500a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3zM8 9l4-2 3 3 3 1M12 7l-2 6 4 3v5M10 13l-2 4H4', pill: 'M8.500 20a4.500 4.500 0 0 1-3.200-7.700l7-7a4.500 4.500 0 0 1 6.400 6.400l-7 7A4.500 4.500 0 0 1 8.500 20zM9 9l6 6', drop: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z',
    target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', cam: 'M4 8h4l2-3h4l2 3h4v11H4zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2', book: 'M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h10', cup: 'M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 4 3 4M17 6h3c0 3-1 4-3 4M12 14v4M8 20h8', save: 'M12 4v11M7 11l5 5 5-5M4 20h16', moon: 'M19 14a8 8 0 1 1-9-10 6.500 6.500 0 0 0 9 10z', list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01', note: 'M5 4h14v12l-4 4H5zM15 20v-4h4M8 9h8M8 13h5', info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01'
  };
  GT.icon = (n, cls = '') => s('svg', { viewBox: '0 0 24 24', class: 'ic ' + cls, 'aria-hidden': 'true' }, s('path', { d: IC[n] || IC.info }));

  /* ---------- Toast ---------- */
  let tEl;
  GT.toast = function (msg, kind = '', act) {
    if (tEl) tEl.remove();
    tEl = h('div.toast' + (kind ? '.' + kind : ''), { role: 'status' }, h('span', msg), act ? h('button', { onclick: () => { act.f(); tEl && tEl.remove(); } }, act.label) : null);
    document.body.append(tEl); const me = tEl; setTimeout(() => me.remove(), act ? 6000 : 3200);
  };

  /* ---------- Sheets ---------- */
  const stack = [];
  GT.sheet = function (title, body, { foot, full, onclose } = {}) {
    const close = () => { const i = stack.indexOf(api); if (i < 0) return; stack.splice(i, 1); wrap.classList.add('out'); setTimeout(() => wrap.remove(), 180); if (!stack.length) document.body.classList.remove('locked'); if (onclose) onclose(); };
    const inner = h('div.sheet-body'), ft = h('div.sheet-foot');
    const wrap = h('div.sheet-wrap', { onclick: (e) => { if (e.target === wrap) close(); } }, h('div.sheet' + (full ? '.full' : ''), { role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, h('header', h('h2', title), h('button.iconbtn', { onclick: close, 'aria-label': 'Close' }, GT.icon('x'))), inner, ft));
    const api = { close, body: inner, wrap, set(b) { GT.put(inner, ...[].concat(typeof b === 'function' ? b(api) : b).flat(5).filter(Boolean)); }, foot(f) { GT.put(ft, ...[].concat(f || []).flat(5).filter(Boolean)); ft.hidden = !ft.childNodes.length; }, title(t) { wrap.querySelector('h2').textContent = t; } };
    api.set(body); api.foot(typeof foot === 'function' ? foot(api) : foot);
    stack.push(api); document.body.append(wrap); document.body.classList.add('locked'); return api;
  };
  GT.closeSheets = () => { while (stack.length) stack[stack.length - 1].close(); };
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && stack.length) stack[stack.length - 1].close(); });
  GT.ask = (title, text, ok = 'OK', danger = false) => new Promise((res) => {
    let v = false; const sh = GT.sheet(title, h('p.lead', text), { onclose: () => res(v), foot: (api) => [h('button.btn.ghost', { onclick: () => api.close() }, 'Cancel'), h('button.btn' + (danger ? '.danger' : ''), { onclick: () => { v = true; api.close(); } }, ok)] }); return sh;
  });
  GT.menu = (title, items) => { const sh = GT.sheet(title, h('div.menu', items.filter(Boolean).map((i) => h('button' + (i.danger ? '.danger' : ''), { onclick: () => { sh.close(); i.f(); } }, GT.icon(i.icon || 'next'), h('span', i.label, i.sub ? h('small', i.sub) : null))))); return sh; };

  /* ---------- Controls ---------- */
  GT.btn = (label, f, cls = '', icon) => h('button.btn' + (cls ? '.' + cls.split(' ').join('.') : ''), { type: 'button', onclick: f }, icon ? GT.icon(icon) : null, label);
  GT.seg = function (opts, val, f, cls = '') { // opts: [[value,label]]
    const el = h('div.seg' + (cls ? '.' + cls : ''), { role: 'tablist' }); opts.forEach(([v, l]) => el.append(h('button', { type: 'button', role: 'tab', 'aria-selected': String(v === val), onclick: (e) => { el.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', 'false')); e.currentTarget.setAttribute('aria-selected', 'true'); f(v); } }, l))); return el;
  };
  GT.chips = (opts, val, f) => { const el = GT.seg(opts, val, f, 'chips'); return el; };
  GT.field = (label, input, hint) => h('label.field', h('span', label), input, hint ? h('small', hint) : null);
  GT.numIn = (value, { unit, ph = '', on, w, int, label } = {}) => { const i = h('input', { type: 'text', inputmode: int ? 'numeric' : 'decimal', autocomplete: 'off', placeholder: ph, 'aria-label': label, value: value == null ? '' : String(value), onfocus: (e) => setTimeout(() => e.target.select(), 0), oninput: on ? (e) => on(GT.num(e.target.value), e.target.value) : null }); return unit ? h('span.unit', { style: w ? { width: w } : null }, i, h('em', unit)) : i; };
  GT.val = (el) => GT.num((el.matches('input') ? el : el.querySelector('input')).value);
  GT.textIn = (value, { ph = '', on, type = 'text', max } = {}) => h('input', { type, placeholder: ph, autocomplete: 'off', maxlength: max, value: value || '', oninput: on ? (e) => on(e.target.value) : null });
  GT.select = (opts, val, on) => { const el = h('select', { onchange: (e) => on && on(e.target.value) }, opts.map(([v, l]) => h('option', { value: v }, l))); el.value = val == null ? '' : val; return el; };
  GT.dateIn = (val, on) => h('input', { type: 'date', value: val, max: undefined, onchange: (e) => on && on(e.target.value) });
  GT.toggle = (label, val, on, hint) => h('label.toggle', h('span', label, hint ? h('small', hint) : null), h('input', { type: 'checkbox', role: 'switch', checked: val, onchange: (e) => on(e.target.checked) }), h('i'));
  GT.scale = (val, on, ends) => { const el = h('div.scale'); [1, 2, 3, 4, 5].forEach((n) => el.append(h('button', { type: 'button', 'aria-pressed': String(n === val), onclick: (e) => { el.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', 'false')); e.currentTarget.setAttribute('aria-pressed', 'true'); on(n); } }, n))); return h('div', el, h('div.ends', h('span', ends[0]), h('span', ends[1]))); };
  GT.row = (title, sub, right, f, left) => h(f ? 'button.row' : 'div.row', { type: f ? 'button' : null, onclick: f }, left || null, h('span.grow', h('b', title), sub ? h('small', sub) : null), right != null ? (right.nodeType ? right : h('span.r', right)) : f ? GT.icon('next', 'dim') : null);
  GT.mat = (title, ...kids) => { let t = title, act = null; if (Array.isArray(title)) [t, act] = title; return h('section.mat', t ? h('div.mat-h', h('h2', t), act) : null, ...kids); };
  GT.link = (label, f) => h('button.link', { type: 'button', onclick: f }, label);
  GT.ref = (k) => GT.REFS[k] ? h('a.ref', { href: GT.REFS[k][1], target: '_blank', rel: 'noopener' }, GT.REFS[k][0]) : null;
  GT.exPic = (e, cls = 'pic') => e.img ? h('img', { class: cls, src: `img/ex/${encodeURIComponent(e.id)}-0.webp`, alt: '', loading: 'lazy', onerror: (ev) => { ev.target.replaceWith(h('span.' + cls + '.none', GT.icon('train'))); } }) : h('span.' + cls + '.none', GT.icon('train'));
  GT.musText = (e) => e.p.map((m) => GT.MUSCLES[m]).join(', ');
  GT.confetti = function () { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; const c = ['#d12b3a', '#1b57c4', '#f0b414', '#1f9e5a'], el = h('div.confetti'); for (let i = 0; i < 36; i++) el.append(h('i', { style: { left: Math.random() * 100 + '%', '--c': c[i % 4], '--d': Math.random() * 0.5 + 's', '--x': (Math.random() * 80 - 40) + 'px', '--r': Math.random() * 720 + 'deg' } })); document.body.append(el); setTimeout(() => el.remove(), 2600); };
  GT.celebrate = function (list) { if (!list.length) return; GT.confetti(); GT.toast(list.length === 1 ? `Unlocked: ${list[0].n}` : `${list.length} achievements unlocked`, 'good', { label: 'See', f: () => GT.go('#/achievements') }); };

  /* ---------- Router ---------- */
  const routes = {}; GT.page = (name, opt, fn) => { routes[name] = { opt: fn ? opt : {}, fn: fn || opt }; };
  GT.go = (x) => { if (location.hash === x) GT.render(); else location.hash = x; };
  const TABS = [['today', 'Today'], ['train', 'Train'], ['progress', 'Progress'], ['fuel', 'Fuel'], ['me', 'Me']];
  const scroll = {}; let cur = '';
  GT.render = function (keep) {
    const [, name = 'today', ...args] = location.hash.split('/').map(decodeURIComponent), r = routes[name] || routes.today, app = document.getElementById('app'), y = window.scrollY;
    if (!GT.S.profile && name !== 'welcome') { location.replace('#/welcome'); return; }
    if (cur && cur !== location.hash) scroll[cur] = y; const same = cur === location.hash; cur = location.hash;
    let node; try { node = r.fn(...args); } catch (e) { console.error(e); node = h('div.page', h('section.mat', h('h2', 'This page hit an error'), h('p', 'Your data is safe. Go back and try again.'), h('pre.err', String(e && e.message)), GT.btn('Go to Today', () => GT.go('#/today')))); }
    GT.put(app, node); const tab = r.opt.tab || name;
    document.getElementById('nav').hidden = !!r.opt.bare; document.body.dataset.page = name;
    document.querySelectorAll('#nav a').forEach((a) => a.setAttribute('aria-current', a.dataset.t === tab ? 'page' : 'false'));
    window.scrollTo(0, same || keep ? y : r.opt.tab ? 0 : scroll[cur] || 0); GT.drawActive && GT.drawActive(name);
  };
  GT.refresh = () => GT.render(true);
  GT.nav = () => h('nav', { id: 'nav', 'aria-label': 'Main' }, TABS.map(([k, l]) => h('a', { href: '#/' + k, 'data-t': k }, GT.icon(k), h('span', l))));
  GT.head = (title, { back, right, sub } = {}) => h('header.top', back ? h('button.iconbtn', { onclick: () => { if (history.length > 1) history.back(); else GT.go(typeof back === 'string' ? back : '#/today'); }, 'aria-label': 'Back' }, GT.icon('back')) : null, h('div.grow', h('h1', title), sub ? h('p', sub) : null), right || null);
})();
