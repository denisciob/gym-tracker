/* Shared interface pieces: icons, sheets, toasts, form controls, router. */
(function () {
  const GT = window.GT, { h, s } = GT;

  const IC = {
    share: 'M12 15V4M8 7.5L12 3.500l4 4M6 11.500v7.500a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-7.500',
    today: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z', train: 'M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12', progress: 'M4 20V10M10 20V4M16 20v-7M21 20H3',
    fuel: 'M7 3v7a3 3 0 0 0 3 3v8M4 3v6a3 3 0 0 0 3 3M10 3v7M17 21v-7h-2c0-6 1-9 4-11v18', me: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c1-4 4-6 7.500-6s6.500 2 7.500 6',
    plus: 'M12 5v14M5 12h14', del: 'M21 6H9l-6 6 6 6h12zM17 9.5l-5 5M12 9.5l5 5', x: 'M6 6l12 12M18 6L6 18', check: 'M5 12.500l4.500 4.500L19 7.500', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l4.500 4.500',
    more: 'M5 12h.01M12 12h.01M19 12h.01', swap: 'M4 8h14l-3-3M20 16H6l3 3', link: 'M9 15l6-6M10 6l2-2a4 4 0 0 1 6 6l-2 2M14 18l-2 2a4 4 0 0 1-6-6l2-2', up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6',
    trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', edit: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3', timer: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l3 2M9 2h6', plate: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 14.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
    fire: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-4 2-5 0 2 1 3 2 3 1-3-1-5 2-9z', scan: 'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 8v8M11 8v8M13.500 8v8M16 8v8', globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
    copy: 'M9 9h10v11H9zM15 9V4H5v11h4', run: 'M14 5.500a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3zM8 9l4-2 3 3 3 1M12 7l-2 6 4 3v5M10 13l-2 4H4', pill: 'M8.500 20a4.500 4.500 0 0 1-3.200-7.700l7-7a4.500 4.500 0 0 1 6.400 6.400l-7 7A4.500 4.500 0 0 1 8.500 20zM9 9l6 6', drop: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z',
    target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', cam: 'M4 8h4l2-3h4l2 3h4v11H4zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', gear: 'M10.21 5.34L10.48 2.42A9.7 9.7 0 0 1 13.52 2.42L13.79 5.34A6.9 6.9 0 0 1 16.88 7.12L19.54 5.9A9.7 9.7 0 0 1 21.06 8.52L18.66 10.21A6.9 6.9 0 0 1 18.66 13.79L21.06 15.48A9.7 9.7 0 0 1 19.54 18.1L16.88 16.88A6.9 6.9 0 0 1 13.79 18.66L13.52 21.58A9.7 9.7 0 0 1 10.48 21.58L10.21 18.66A6.9 6.9 0 0 1 7.12 16.88L4.46 18.1A9.7 9.7 0 0 1 2.94 15.48L5.34 13.79A6.9 6.9 0 0 1 5.34 10.21L2.94 8.52A9.7 9.7 0 0 1 4.46 5.9L7.12 7.12A6.9 6.9 0 0 1 10.21 5.34ZM14.8 12A2.8 2.8 0 1 0 9.2 12A2.8 2.8 0 1 0 14.8 12Z', book: 'M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h10', cup: 'M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 4 3 4M17 6h3c0 3-1 4-3 4M12 14v4M8 20h8', save: 'M12 4v11M7 11l5 5 5-5M4 20h16', moon: 'M19 14a8 8 0 1 1-9-10 6.500 6.500 0 0 0 9 10z', list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01', note: 'M5 4h14v12l-4 4H5zM15 20v-4h4M8 9h8M8 13h5', info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01'
  };
  GT.icon = (n, cls = '') => s('svg', { viewBox: '0 0 24 24', class: 'ic ' + cls, 'aria-hidden': 'true' }, s('path', { d: IC[n] || IC.info }));

  /* Counts up to v, keeping the number's format */
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  GT.countUp = function (el, v, f = (n) => GT.fmt(n), ms = 750) {
    el.textContent = f(v); if (still() || !(v > 1)) return el; const t0 = performance.now(); el.textContent = f(0);
    const step = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / ms)); el.textContent = f(k < 1 ? Math.round(v * (1 - Math.pow(1 - k, 3))) : v); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); setTimeout(() => { el.textContent = f(v); }, ms + 300); return el;
  };

  /* ---------- Toast ---------- */
  let tEl;
  GT.toast = function (msg, kind = '', act) {
    if (tEl) tEl.remove();
    tEl = h('div.toast' + (kind ? '.' + kind : ''), { role: 'status' }, h('span', msg), act ? h('button', { onclick: () => { act.f(); tEl && tEl.remove(); } }, act.label) : null);
    document.body.append(tEl); const me = tEl; setTimeout(() => me.remove(), act ? 6000 : 3200);
  };

  /* ---------- Swipe a row to the left: a red action slides in from the right, the row stays readable ---------- */
  let swOpen = null, swEat = false;
  GT.swipe = function (el, label, f) {
    const W = 100; let id = null, x0 = 0, y0 = 0, base = 0, x = 0, v = 0, tx = 0, drag = false, moved = false, open = false;
    const act = h('button.swipe-act', { type: 'button', onclick: () => { close(); f(); } }, GT.icon('trash'), label), box = h('div.swipe', el, act);
    const put = (n) => { x = n; act.style.transform = n ? `translateX(${W - n}px)` : ''; };
    const settle = (on) => { open = on; box.classList.remove('live'); box.classList.toggle('open', on); put(on ? W : 0); if (on) swOpen = api; else if (swOpen === api) swOpen = null; };
    const close = () => settle(false), api = { box, close };
    box.addEventListener('pointerdown', (e) => { if (!e.isPrimary || e.button) return; id = e.pointerId; x0 = tx = e.clientX; y0 = e.clientY; base = open ? W : 0; v = 0; drag = moved = false; });
    box.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return; const dx = x0 - e.clientX, dy = e.clientY - y0;
      if (!drag) { if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return; if (Math.abs(dy) > Math.abs(dx)) { id = null; return; } drag = moved = true; x0 = e.clientX; box.classList.add('live'); try { box.setPointerCapture(id); } catch (_) { /* pointer already gone */ } return; }
      v = tx - e.clientX || v; tx = e.clientX; put(Math.min(W, Math.max(0, base + dx)));
    });
    const up = (e) => { if (e.pointerId !== id) return; id = null; if (drag) settle(Math.abs(v) > 6 ? v > 0 && x > 12 : x > W * (base ? .65 : .35)); drag = false; };
    box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
    /* A swipe is not a tap, and a tap on an open row, outside the red action, only closes it. */
    box.addEventListener('click', (e) => { if (!moved && (!open || act.contains(e.target))) return; e.preventDefault(); e.stopPropagation(); if (!moved) close(); moved = false; }, true);
    return box;
  };
  addEventListener('pointerdown', (e) => { swEat = false; if (swOpen && !swOpen.box.contains(e.target)) { swEat = swOpen.box.parentNode && swOpen.box.parentNode.contains(e.target); swOpen.close(); } }, true);
  addEventListener('click', (e) => { if (swEat) { swEat = false; e.preventDefault(); e.stopPropagation(); } }, true);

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
  GT.ask = (title, text, ok = 'OK', danger = false, no = 'Cancel') => new Promise((res) => {
    let v = false; const sh = GT.sheet(title, h('p.lead', text), { onclose: () => res(v), foot: (api) => [h('button.btn.ghost', { onclick: () => api.close() }, no), h('button.btn' + (danger ? '.danger' : ''), { onclick: () => { v = true; api.close(); } }, ok)] }); return sh;
  });
  GT.menu = (title, items) => { const sh = GT.sheet(title, h('div.menu', items.filter(Boolean).map((i) => h('button' + (i.danger ? '.danger' : ''), { onclick: () => { sh.close(); i.f(); } }, GT.icon(i.icon || 'next'), h('span', i.label, i.sub ? h('small', i.sub) : null))))); return sh; };

  /* ---------- Controls ---------- */
  GT.btn = (label, f, cls = '', icon) => h('button.btn' + (cls ? '.' + cls.split(' ').join('.') : ''), { type: 'button', onclick: f }, icon ? GT.icon(icon) : null, label);
  GT.seg = function (opts, val, f, cls = '') { // opts: [[value,label]]
    const el = h('div.seg' + (cls ? '.' + cls : ''), { role: 'tablist' }); opts.forEach(([v, l]) => el.append(h('button', { type: 'button', role: 'tab', 'aria-selected': String(v === val), onclick: (e) => { el.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', 'false')); e.currentTarget.setAttribute('aria-selected', 'true'); f(v); } }, l))); return el;
  };
  GT.chips = (opts, val, f) => { const el = GT.seg(opts, val, f, 'chips'); return el; };
  GT.field = (label, input, hint) => h('label.field', h('span', label), input, hint ? h('small', hint) : null);
  GT.numIn = (value, { unit, ph = '', on, w, int, label, max } = {}) => { const i = h('input', { type: 'text', readonly: true, inputmode: 'none', 'data-pad': int ? 'int' : 'dec', 'data-max': max || 6, autocomplete: 'off', placeholder: ph, 'aria-label': label, value: value == null ? '' : String(value), oninput: on ? (e) => on(GT.num(e.target.value), e.target.value) : null }); return unit ? h('span.unit', { style: w ? { width: w } : null }, i, h('em', unit)) : i; };

  /* ---------- Number pad. The app has its own, so decimals always use a point: the iPhone keypad follows the phone's region and shows a comma in Romania. ---------- */
  (function () {
    let pad = null, cur = null, fresh = false, dot, nx;
    const isPad = (el) => !!(el && el.matches && el.matches('input[data-pad]'));
    const alive = () => { if (cur && !cur.isConnected) close(); return !!cur; };
    const set = (v) => { cur.value = v; cur.dispatchEvent(new Event('input', { bubbles: true })); };
    const unfresh = () => { fresh = false; cur.classList.remove('pfresh'); };
    const type = (ch) => { if (!alive()) return; const dec = cur.dataset.pad === 'dec', max = +cur.dataset.max || 6; let v = fresh ? '' : cur.value; if (ch === '.') { if (!dec || v.includes('.')) return; v = (v || '0') + '.'; } else { if (v === '0') v = ''; const d = v.split('.')[1]; if ((d != null && d.length >= 2) || v.replace('.', '').length >= max) return; v += ch; } unfresh(); set(v); };
    const back = () => { if (!alive()) return; const v = fresh ? '' : cur.value.slice(0, -1); unfresh(); set(v); };
    const list = () => [...(cur.closest('.sheet') || document.getElementById('app')).querySelectorAll('input[data-pad]')].filter((x) => { const r = x.getBoundingClientRect(); return r.width > 0 && r.left >= -2 && r.right <= innerWidth + 2; });
    const next = () => { if (!alive()) return; const l = list(), n = l[l.indexOf(cur) + 1]; if (n) open(n); else close(); };
    const k = (lab, f, cls, aria) => h('button.pk' + (cls || ''), { type: 'button', 'aria-label': aria || null, onmousedown: (e) => e.preventDefault(), onclick: f }, lab);
    const build = () => {
      const d = (n) => k(String(n), () => type(String(n)));
      dot = k('.', () => type('.'), '', 'Decimal point'); nx = k('Next', next, '.go');
      pad = h('div.numpad', { role: 'group', 'aria-label': 'Number pad', hidden: true }, d(1), d(2), d(3), k(GT.icon('del'), back, '.fn', 'Delete'), d(4), d(5), d(6), k(GT.icon('down'), () => close(), '.fn', 'Hide number pad'), d(7), d(8), d(9), nx, dot, k('0', () => type('0'), '.zero'));
      document.body.append(pad);
    };
    function open(inp) {
      if (cur === inp) return; if (cur) close(true); if (!pad) build();
      cur = inp; fresh = cur.value !== ''; cur.classList.add('pon'); cur.classList.toggle('pfresh', fresh);
      const l = list(); dot.disabled = cur.dataset.pad === 'int'; nx.textContent = l[l.indexOf(cur) + 1] ? 'Next' : 'Done';
      pad.hidden = false; document.body.classList.add('padopen'); document.documentElement.style.setProperty('--padh', pad.offsetHeight + 'px');
      if (document.activeElement !== cur) cur.focus({ preventScroll: true });
      requestAnimationFrame(() => { if (!cur) return; if (cur.closest('.sheet-body')) return cur.scrollIntoView({ block: 'nearest' }); const r = cur.getBoundingClientRect(), rest = document.querySelector('.rest'), lim = GT.high() - pad.offsetHeight - (rest ? rest.offsetHeight : 0) - 14; if (r.bottom > lim) GT.toY(GT.y() + r.bottom - lim, true); else if (r.top < 84) GT.toY(GT.y() + r.top - 96, true); });
    }
    function close(keep) {
      if (!cur) return; const c = cur; cur = null;
      if (c.value.endsWith('.')) { c.value = c.value.slice(0, -1); c.dispatchEvent(new Event('input', { bubbles: true })); }
      c.classList.remove('pon', 'pfresh'); c.dispatchEvent(new Event('change', { bubbles: true })); if (document.activeElement === c) c.blur();
      if (!keep) { pad.hidden = true; document.body.classList.remove('padopen'); }
    }
    let down = null; document.addEventListener('pointerdown', (e) => { down = e.target; }, true); // the form can move up as the pad opens, so the click may land beside the field
    document.addEventListener('click', (e) => { const d = down; down = null; if (isPad(d) && e.target !== d) { e.stopPropagation(); e.preventDefault(); return open(d); } if (pad && pad.contains(e.target)) return; if (isPad(e.target)) return open(e.target); if (cur) close(); }, true);
    document.addEventListener('focusin', (e) => { if (isPad(e.target) && e.target !== cur) open(e.target); });
    addEventListener('keydown', (e) => { if (!cur) return; let f = { Escape: () => close(), Enter: next, Tab: next, Backspace: back }[e.key]; if (!f && /^[0-9]$/.test(e.key)) f = () => type(e.key); if (!f && (e.key === '.' || e.key === ',')) f = () => type('.'); if (!f) return; e.preventDefault(); e.stopImmediatePropagation(); f(); }, true);
    addEventListener('hashchange', () => close());
    new MutationObserver(() => { if (cur && !cur.isConnected) close(); }).observe(document.body, { childList: true, subtree: true }); // the field was redrawn or its sheet closed
    GT.padClose = () => close();
  })();
  GT.val = (el) => GT.num((el.matches('input') ? el : el.querySelector('input')).value);
  GT.textIn = (value, { ph = '', on, type = 'text', max } = {}) => h('input', { type, placeholder: ph, autocomplete: 'off', maxlength: max, value: value || '', oninput: on ? (e) => on(e.target.value) : null });
  GT.select = (opts, val, on) => { const el = h('select', { onchange: (e) => on && on(e.target.value) }, opts.map(([v, l]) => h('option', { value: v }, l))); el.value = val == null ? '' : val; return el; };
  GT.dateIn = (val, on) => h('input', { type: 'date', value: val, max: undefined, onchange: (e) => on && on(e.target.value) });
  GT.toggle = (label, val, on, hint) => h('label.toggle', h('span', label, hint ? h('small', hint) : null), h('input', { type: 'checkbox', role: 'switch', checked: val, onchange: (e) => on(e.target.checked) }), h('i'));
  GT.scale = (val, on, ends) => { const el = h('div.scale'); [1, 2, 3, 4, 5].forEach((n) => el.append(h('button', { type: 'button', 'aria-pressed': String(n === val), onclick: (e) => { el.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', 'false')); e.currentTarget.setAttribute('aria-pressed', 'true'); on(n); } }, n))); return h('div', el, h('div.ends', h('span', ends[0]), h('span', ends[1]))); };
  GT.row = (title, sub, right, f, left) => h(f ? 'button.row' : 'div.row', { type: f ? 'button' : null, onclick: f }, left || null, h('span.grow', h('b', title), sub ? h('small', sub) : null), right != null ? (right.nodeType ? right : h('span.r', right)) : f ? GT.icon('next', 'dim') : null);
  GT.mat = (title, ...kids) => { let t = title, act = null; if (Array.isArray(title)) [t, act] = title; return h('section.mat', t ? h('div.mat-h', h('h2', t), act) : null, h('div.card', ...kids)); };
  GT.link = (label, f) => h('button.link', { type: 'button', onclick: f }, label);
  GT.ref = (k) => GT.REFS[k] ? h('a.ref', { href: GT.REFS[k][1], target: '_blank', rel: 'noopener' }, GT.REFS[k][0]) : null;
  GT.exPic = (e, cls = 'pic') => e.img ? h('img', { class: cls, src: `img/ex/${encodeURIComponent(e.id)}-0.webp`, alt: '', loading: 'lazy', onerror: (ev) => ev.target.replaceWith(GT.exThumb(e, cls)) }) : GT.exThumb(e, cls);
  GT.musText = (e) => e.p.map((m) => GT.MUSCLES[m]).join(', ');
  GT.confetti = function () { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; const c = ['#d12b3a', '#1b57c4', '#f0b414', '#1f9e5a'], el = h('div.confetti'); for (let i = 0; i < 36; i++) el.append(h('i', { style: { left: Math.random() * 100 + '%', '--c': c[i % 4], '--d': Math.random() * 0.5 + 's', '--x': (Math.random() * 80 - 40) + 'px', '--r': Math.random() * 720 + 'deg' } })); document.body.append(el); setTimeout(() => el.remove(), 2600); };
  GT.celebrate = function (list) { if (!list.length) return; GT.confetti(); GT.toast(list.length === 1 ? `Unlocked: ${list[0].n}` : `${list.length} achievements unlocked`, 'good', { label: 'See', f: () => GT.go('#/achievements') }); };

  /* ---------- Scrolling ----------
     The whole page scrolls, except after an iPhone bug (WebKit 297779, 301857): coming back from the lock screen, or closing the
     keyboard, can leave iOS believing that the keyboard is still open, and it then drags every fixed bar up the screen as you scroll.
     When that happens the page itself stops scrolling and only the content does, inside a frame of the full height, so the bars stay put.
     It lasts until the app is opened again. */
  const root = document.documentElement, main = () => document.getElementById('app'); let framed = false, full = 0;
  GT.high = () => framed ? full : innerHeight;
  GT.y = () => framed ? main().scrollTop : window.scrollY;
  GT.toY = (y, smooth) => (framed ? main() : window).scrollTo({ top: y, behavior: smooth ? 'smooth' : 'auto' });
  (function () {
    const vv = window.visualViewport; if (!vv || navigator.standalone !== true) return; // only the app on the iPhone's Home Screen
    let w = innerWidth, touch = false, t = 0; full = root.clientHeight;
    const typing = () => { const a = document.activeElement; return !!a && a.matches('textarea, input:not([data-pad]):not([type=checkbox]):not([type=range]):not([type=date]):not([type=file])'); };
    const wrong = () => full - Math.min(vv.height, root.clientHeight) > 80 || vv.offsetTop > 8;
    const size = () => { root.style.setProperty('--full', full + 'px'); root.style.setProperty('--kb', typing() ? Math.max(0, full - vv.height) + 'px' : '0px'); };
    const frame = () => { const y = window.scrollY; framed = true; size(); root.classList.add('framed'); window.scrollTo(0, 0); main().scrollTop = y; };
    const check = (sure) => {
      if (document.hidden || vv.scale > 1.02) return; if (touch) return later(300);
      if (innerWidth !== w) { w = innerWidth; full = root.clientHeight; } // turned on its side
      if (typing()) { if (framed) size(); return; }
      if (!wrong()) full = root.clientHeight; else if (!framed) { if (sure === true) frame(); else later(300, true); return; }
      if (framed) { size(); if (window.scrollY) window.scrollTo(0, 0); }
    };
    const later = (ms, sure) => { clearTimeout(t); t = setTimeout(check, ms, sure); };
    vv.addEventListener('resize', () => later(350)); vv.addEventListener('scroll', () => later(250)); addEventListener('scroll', () => later(250), { passive: true });
    addEventListener('focusin', () => later(350)); addEventListener('focusout', () => later(500)); addEventListener('pageshow', () => later(1000));
    document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (typing()) document.activeElement.blur(); later(400); }); // a field left open would hide the mistake
    addEventListener('touchstart', () => { touch = true; }, { passive: true, capture: true }); ['touchend', 'touchcancel'].forEach((n) => addEventListener(n, (e) => { touch = e.touches.length > 0; }, { passive: true, capture: true }));
  })();

  /* ---------- Router ---------- */
  const routes = {}; GT.page = (name, opt, fn) => { routes[name] = { opt: fn ? opt : {}, fn: fn || opt }; };
  GT.go = (x) => { if (location.hash === x) GT.render(); else location.hash = x; };
  const TABS = [['today', 'Today'], ['train', 'Train'], ['progress', 'Progress'], ['fuel', 'Fuel'], ['me', 'Me']];
  const scroll = {}; let cur = '', trail = [];
  /* How a page comes in: deeper pages from the right, back from the left, tabs with a short fade */
  const motion = (to, name) => { if (trail[trail.length - 2] === to) { trail.pop(); return 'back'; } trail.push(to); if (trail.length > 40) trail.shift(); return TABS.some(([k]) => k === name) ? 'fade' : 'fwd'; };
  GT.render = function (keep) {
    const [, name = 'today', ...args] = location.hash.split('/').map(decodeURIComponent), r = routes[name] || routes.today, app = document.getElementById('app'), y = GT.y();
    if (!GT.S.profile && name !== 'welcome') { location.replace('#/welcome'); return; }
    if (cur && cur !== location.hash) scroll[cur] = y; const same = cur === location.hash; cur = location.hash;
    let node; try { node = r.fn(...args); } catch (e) { console.error(e); node = h('div.page', GT.mat(null, h('h2', 'This page hit an error'), h('p', 'Your data is safe. Go back and try again.'), h('pre.err', String(e && e.message)), GT.btn('Go to Today', () => GT.go('#/today')))); }
    if (!same && !keep) node.classList.add('anim', 'in-' + motion(cur, name)); GT.put(app, node); const tab = r.opt.tab || name;
    if (!same && !keep) node.querySelectorAll('.gauge:not(.small) .gauge-val b').forEach((b) => { const m = /^([\d,]+)(\.\d+)?(k|M)?$/.exec(b.textContent), z = b.textContent; if (m) { const d = m[2] ? m[2].length - 1 : 0, q = 10 ** d; GT.countUp(b, Math.round(+(m[1].replace(/,/g, '') + (m[2] || '')) * q), (n) => n / q === +(m[1].replace(/,/g, '') + (m[2] || '')) ? z : GT.fmt(n / q, d) + (m[3] || '')); } });
    document.getElementById('nav').hidden = !!r.opt.bare; document.body.dataset.page = name;
    document.querySelectorAll('#nav a').forEach((a) => a.setAttribute('aria-current', a.dataset.t === tab ? 'page' : 'false'));
    GT.toY(same || keep ? y : r.opt.tab ? 0 : scroll[cur] || 0); GT.drawActive && GT.drawActive(name);
  };
  GT.refresh = () => GT.render(true);
  GT.nav = () => h('nav', { id: 'nav', 'aria-label': 'Main' }, TABS.map(([k, l]) => h('a', { href: '#/' + k, 'data-t': k }, GT.icon(k), h('span', l))));
  GT.head = (title, { back, right, sub } = {}) => h('header.top', back ? h('button.iconbtn', { onclick: () => { if (history.length > 1) history.back(); else GT.go(typeof back === 'string' ? back : '#/today'); }, 'aria-label': 'Back' }, GT.icon('back')) : null, h('div.grow', h('h1', title), sub ? h('p', sub) : null), right || null);
})();
