/* Morning notification with the workout of the day. A phone web app cannot wake itself up, so a scheduled GitHub Action
   (.github/workflows/notify.yml) sends an empty nudge each morning and the service worker fills in the text from what is saved here.
   The weekly plan never leaves the phone, and a changed plan needs no new setup. */
(function () {
  const GT = window.GT, { h, D, S, btn } = GT, KEY = 'gt-push', STATE = 'gt-state', NAME = 'GYM_PUSH';
  const mem = { get: () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }, set: (v) => { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch (e) {} } }; // not part of backups
  const can = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && 'caches' in window;
  const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), un64 = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

  /* ---------- What each weekday says, ready for the service worker ---------- */
  GT.dayTexts = function () {
    const on = (i) => ((S.schedule || {})[i] || []).map((id) => (S.templates || []).find((x) => x.id === id)).filter(Boolean);
    return [0, 1, 2, 3, 4, 5, 6].map((i) => {
      const ts = on(i); if (ts.length) {
        const it = ts.flatMap((t) => t.items), f = it[0], e = f && GT.ex(f.ex), kg = f ? GT.planKg(f).kg : null, tg = f && !e.t ? GT.nextTarget(f.ex, f.lo, f.hi, f.sets) : null, reps = tg && tg.kg === kg ? tg.reps : f && f.lo;
        return { t: `Today: ${ts.map((t) => t.n).join(' + ')}`, b: `${GT.pl(it.length, 'exercise')}, ${GT.pl(GT.sum(it, (x) => x.sets), 'set')}.${f ? ` First: ${e.n}${kg ? `, ${GT.kgText(f.ex, kg)} × ${reps}` : ''}.` : ''}` };
      }
      for (let k = 1; k < 7; k++) { const n = on((i + k) % 7); if (n.length) return { t: 'Rest day', b: `Next: ${n[0].n} ${k === 1 ? 'tomorrow' : 'on ' + D.LONG[(i + k) % 7]}.` }; }
      return { t: 'Nothing planned today', b: 'Plan your week in Train.' };
    });
  };
  let tm = null, sent = '';
  const store = async () => { if (GT.demo || !('caches' in window)) return; try { const j = JSON.stringify(GT.dayTexts()); if (j === sent) return; const c = await caches.open(STATE); await c.put('days', new Response(j)); sent = j; } catch (e) {} };
  const save = GT.save; GT.save = function (...k) { save(...k); if (k.some((x) => x === 'schedule' || x === 'templates' || x === 'workouts' || x === 'settings')) { clearTimeout(tm); tm = setTimeout(store, 400); } };
  for (const k of ['importAll', 'wipe']) { const f = GT[k]; GT[k] = async (...a) => { await f(...a); await store(); }; } // these write everything without going through save
  document.addEventListener('visibilitychange', () => { if (document.hidden && tm) { clearTimeout(tm); tm = null; store(); } });
  const lastOne = async () => { try { const r = await (await caches.open(STATE)).match('last'); return r ? +(await r.text()) : null; } catch (e) { return null; } };

  GT.notifyStart = function () {
    store(); try { const k = localStorage.getItem('gt-cal'), c = S.settings.cal; if (k && c && c.id) fetch('https://api.github.com/gists/' + c.id, { method: 'DELETE', headers: { Authorization: 'Bearer ' + k } }).catch(() => {}); localStorage.removeItem('gt-cal'); } catch (e) {} if (S.settings.cal) { delete S.settings.cal; GT.save('settings'); } // leftovers of the calendar, removed in v20
  };
  /* ---------- Turning it on ---------- */
  let pair = null;
  const keys = async () => { const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']), pub = b64(await crypto.subtle.exportKey('raw', k.publicKey)); return { k: pub, d: (await crypto.subtle.exportKey('jwk', k.privateKey)).d }; };
  const repo = () => { const o = location.hostname.endsWith('.github.io') ? location.hostname.split('.')[0] : 'denisciob', r = location.hostname.endsWith('.github.io') ? location.pathname.split('/')[1] : 'gym-tracker'; return `https://github.com/${o}/${r}`; };
  const turnOn = async (e) => {
    const b = e.currentTarget; if (GT.demo) return GT.toast('Leave the demo first.', 'bad'); b.disabled = true;
    try {
      if (await Notification.requestPermission() !== 'granted') return GT.toast('Notifications are blocked. Allow them for Gym Tracker in the phone\u2019s Settings.', 'bad');
      const reg = await navigator.serviceWorker.ready, old = await reg.pushManager.getSubscription(); if (old) await old.unsubscribe();
      const k = pair || await keys(), s = (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: un64(k.k) })).toJSON();
      mem.set({ at: Date.now(), code: JSON.stringify({ e: s.endpoint, p: s.keys.p256dh, a: s.keys.auth, k: k.k, d: k.d }) }); await store(); GT.refresh(); steps();
    } catch (x) { GT.toast('The phone could not turn on notifications. Close the app, open it again and retry.', 'bad'); } finally { b.disabled = false; }
  };
  const copy = async (t, ok) => { try { await navigator.clipboard.writeText(t); GT.toast(ok, 'good'); } catch (e) { GT.toast('Could not copy. Select the text and copy it.', 'bad'); } };
  const steps = function () {
    const m = mem.get(); if (!m) return; const box = h('textarea', { readonly: true, rows: 3, 'aria-label': 'Code', onclick: (e) => e.target.select() }); box.value = m.code;
    GT.sheet('One last step', [h('p', 'GitHub sends the morning nudge, so it needs the address of this phone. You do this once.'), h('ol.how',
      h('li', 'Copy the code. ', GT.link('Copy code', () => copy(m.code, 'Code copied.'))), h('li', h('a', { href: repo() + '/settings/secrets/actions/new', target: '_blank', rel: 'noopener' }, 'Open the secrets page on GitHub'), ' and sign in.'),
      h('li', 'Name: ', h('b', NAME), '. ', GT.link('Copy name', () => copy(NAME, 'Name copied.')), h('br'), 'Secret: paste the code. Tap Add secret.'), h('li', 'To try it now, open ', h('a', { href: repo() + '/actions/workflows/notify.yml', target: '_blank', rel: 'noopener' }, 'the Morning notification action'), ', tap Run workflow, then lock the phone.')),
      box, h('p.mutedt', 'Keep the code to yourself. It can only send notifications to this phone.')], { foot: (a) => btn('Done', () => a.close()) });
  };
  GT.notifyCard = function () {
    if (!can()) return [h('p.mutedt', 'A notification every morning with the workout of the day. Open the app from its Home Screen icon to turn it on. iPhones need iOS 16.4 or later.')];
    const m = mem.get(); if (!m || Notification.permission !== 'granted') { if (!pair) keys().then((k) => { pair = k; }).catch(() => {}); return [h('p.mutedt', 'A notification every morning with the workout of the day, also when the app is closed. It always follows your weekly plan.'), btn('Turn on', turnOn, 'ghost')]; }
    const st = h('p.mutedt', 'Checking.'); lastOne().then(async (l) => {
      const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription(), same = sub && m.code.includes(sub.endpoint);
      if (!same) { st.className = ''; st.textContent = 'The phone dropped the connection. Turn notifications off and on again, then update the code on GitHub.'; } else if (!l || l < m.at) st.textContent = 'On. None has arrived from GitHub yet.'; else { const late = Date.now() - l > 60 * 36e5; st.className = late ? '' : 'mutedt'; st.textContent = `${late ? 'None arrived since' : 'On. Last one:'} ${D.rel(D.key(new Date(l))).toLowerCase()} at ${new Date(l).toTimeString().slice(0, 5)}.${late ? ' Open the setup steps and run the action by hand to see what is wrong.' : ''}`; }
    }).catch(() => { st.textContent = 'On.'; });
    return [st, h('p.mutedt', 'Usually comes between 7 and 9 in the morning. On rest days it says which workout is next.'), h('div.btns.eq', btn('Show it now', async () => { await store(); (await navigator.serviceWorker.ready).active.postMessage('show-day'); }, 'ghost'), btn('Setup steps', steps, 'ghost')),
      btn('Turn off', async () => { try { const s = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (s) await s.unsubscribe(); } catch (e) {} mem.set(null); GT.toast(`Notifications are off. You can delete the ${NAME} secret on GitHub.`); GT.refresh(); }, 'ghost')];
  };
})();
