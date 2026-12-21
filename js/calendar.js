/* Training days in the phone's calendar. An imported file never changes again on an iPhone, so the app keeps a small calendar file
   online (a secret gist in your own GitHub account) and the phone subscribes to it. Every change of the weekly plan rewrites that file. */
(function () {
  const GT = window.GT, { h, D, S, btn, field } = GT, API = 'https://api.github.com/gists', FILE = 'gym-days.ics', KEY = 'gt-cal';
  const two = (n) => String(n).padStart(2, '0'), DAY = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
  const key = { get: () => { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } }, set: (v) => { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch (e) {} } }; // kept out of backups on purpose
  const conf = () => S.settings.cal || null;

  /* ---------- The calendar file ---------- */
  const esc = (t) => String(t).replace(/\\/g, '\\\\').replace(/([;,])/g, '\\$1').replace(/\n/g, '\\n');
  const fold = (l) => { const out = []; let cur = '', n = 0; for (const ch of l) { const b = new TextEncoder().encode(ch).length; if (n + b > 73) { out.push(cur); cur = ' '; n = 1; } cur += ch; n += b; } out.push(cur); return out.join('\r\n'); };
  const minutes = (t) => { const m = S.workouts.filter((w) => w.tpl === t.id || w.n === t.n).slice(-4).map((w) => GT.stats(w).min).filter((x) => x > 10); return m.length ? Math.round(GT.sum(m) / m.length / 5) * 5 : 75; };
  GT.icsText = function (c = conf() || {}) {
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Gym Tracker//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Gym', 'REFRESH-INTERVAL;VALUE=DURATION:PT1H', 'X-PUBLISHED-TTL:PT1H'], w0 = D.week(D.key()), at = c.time || '18:00', off = c.days || {};
    for (let i = 0; i < 7; i++) {
      const ts = ((S.schedule || {})[i] || []).map((id) => (S.templates || []).find((x) => x.id === id)).filter(Boolean); if (!ts.length) continue;
      const [H, M] = (off[i] || at).split(':'), day = D.add(w0, i).replace(/-/g, ''), min = GT.sum(ts, minutes);
      L.push('BEGIN:VEVENT', `UID:gym-day-${i}@gym-tracker`, `DTSTAMP:${new Date().toISOString().slice(0, 19).replace(/[-:]/g, '')}Z`, `DTSTART:${day}T${H}${M}00`, `DURATION:PT${min}M`, `RRULE:FREQ=WEEKLY;BYDAY=${DAY[i]}`, `SUMMARY:${esc(ts.map((t) => t.n).join(' + '))}`, `DESCRIPTION:${esc(ts.map((t) => t.items.map((x) => GT.ex(x.ex).n).join('\n')).join('\n'))}`);
      if (c.before !== '' && c.before != null) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(ts[0].n)}`, `TRIGGER:-PT${c.before}M`, 'END:VALARM');
      L.push('END:VEVENT');
    }
    L.push('END:VCALENDAR'); return L.map(fold).join('\r\n') + '\r\n';
  };
  const sig = () => { const c = conf() || {}, m = {}; (S.templates || []).forEach((t) => { m[t.id] = [t.n, t.items.map((i) => i.ex)]; }); return JSON.stringify([c.time, c.before, c.days, [0, 1, 2, 3, 4, 5, 6].map((i) => ((S.schedule || {})[i] || []).map((id) => m[id]).filter(Boolean))]); };

  /* ---------- Keeping the online copy up to date ---------- */
  const call = async (method, path, body) => { const r = await fetch(API + path, { method, headers: { Authorization: 'Bearer ' + key.get(), Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); if (!r.ok) { const e = new Error('GitHub ' + r.status); e.status = r.status; throw e; } return r.status === 204 ? null : r.json(); };
  let tm = null, busy = false;
  const push = async () => {
    const c = conf(); if (!c || !key.get() || GT.demo || busy) return false; const now = sig(); if (c.id && c.sig === now) return true;
    busy = true; const files = { [FILE]: { content: GT.icsText(c) } };
    try {
      let g; try { g = c.id ? await call('PATCH', '/' + c.id, { files }) : null; } catch (e) { if (e.status !== 404) throw e; } if (!g) g = await call('POST', '', { description: 'Gym days, written by Gym Tracker', public: false, files });
      Object.assign(c, { id: g.id, url: g.files[FILE].raw_url.replace(/\/raw\/[^/]+\//, '/raw/'), sig: now, at: Date.now(), err: null }); GT.save('settings'); return true;
    } catch (e) { c.err = e.status === 401 || e.status === 403 ? 'key' : 'net'; GT.save('settings'); return false; } finally { busy = false; }
  };
  GT.calPush = push;
  const later = () => { const c = conf(); if (!c || !key.get() || GT.demo) return; clearTimeout(tm); tm = setTimeout(async () => { const was = c.sig; if (await push() && was && c.sig !== was) GT.toast('Calendar updated.', 'good'); }, 1500); };
  const save = GT.save; GT.save = function (...k) { save(...k); if (k.includes('schedule') || k.includes('templates')) later(); };
  addEventListener('online', later); GT.calStart = later;

  /* ---------- Settings ---------- */
  const LINK = 'https://github.com/settings/personal-access-tokens/new?name=Gym+Tracker+calendar&description=Lets+the+app+write+one+secret+gist&gists=write', AL = [['', 'No alert'], [15, '15 minutes before'], [30, '30 minutes before'], [60, '1 hour before'], [120, '2 hours before']];
  const timeIn = (v, f) => h('input', { type: 'time', value: v, onchange: (e) => f(e.target.value || '18:00') });
  GT.calSheet = function () {
    const c = { time: '18:00', before: 60, ...(conf() || {}) }, inp = h('input', { type: 'password', autocomplete: 'off', placeholder: 'github_pat_\u2026', 'aria-label': 'GitHub key' });
    const sh = GT.sheet('Training days in Calendar', [h('p', 'Your phone subscribes to a small calendar file that the app keeps up to date. It needs a key from your own GitHub account, once.'),
      h('ol.how', h('li', h('a', { href: LINK, target: '_blank', rel: 'noopener' }, 'Open GitHub and make a key'), '. The form is filled in. Check that Account permissions has Gists, read and write, and nothing else. Choose how long it lasts.'), h('li', 'Tap Generate token, then copy it.'), h('li', 'Paste it here. It stays on this phone and is not part of backups.')),
      field('Key', inp), h('div.grid2', field('Usual time', timeIn(c.time, (v) => { c.time = v; })), field('Alert', GT.select(AL, c.before, (v) => { c.before = v === '' ? '' : +v; }))), h('p.mutedt', 'The file is not listed anywhere, but whoever has its link can see your training days and times.')], { foot: () => btn('Connect', async (e) => {
      const b = e.currentTarget, v = inp.value.trim(); if (v.length < 20) return GT.toast('Paste the key from GitHub first.', 'bad'); if (GT.demo) return GT.toast('Leave the demo first.', 'bad');
      b.disabled = true; key.set(v); S.settings.cal = { ...c, sig: null }; const ok = await push(); b.disabled = false; if (ok) { sh.close(); GT.toast('Calendar file is ready. Now add it to your phone.', 'good'); GT.refresh(); } else { const bad = S.settings.cal.err === 'key'; key.set(''); delete S.settings.cal; GT.save('settings'); GT.toast(bad ? 'GitHub did not accept this key. Check that Gists is set to read and write.' : 'Could not reach GitHub. Try again when you are online.', 'bad'); }
    }) });
  };
  GT.calCard = function () {
    const c = conf(); if (!c || !c.id) return [h('p.mutedt', 'Your weekly plan in the phone\u2019s calendar, with an alert before each workout, also when the app is closed. It follows every change you make to the plan.'), btn('Set up', GT.calSheet, 'ghost')];
    const put = () => { GT.save('settings'); later(); }, noKey = !key.get(), st = noKey ? 'This phone has no key, so changes are not sent. Turn it off and set it up again.' : c.err === 'key' ? 'GitHub no longer accepts the key. It may have expired: turn this off and set it up again.' : c.err ? 'The last change was not sent yet. It goes out when you open the app online.' : `Up to date. Last change sent ${D.rel(D.key(new Date(c.at))).toLowerCase()} at ${new Date(c.at).toTimeString().slice(0, 5)}.`;
    return [h('p' + (noKey || c.err ? '' : '.mutedt'), st), h('div.grid2', field('Usual time', timeIn(c.time, (v) => { c.time = v; put(); })), field('Alert', GT.select(AL, c.before, (v) => { c.before = v === '' ? '' : +v; put(); }))),
      h('a.btn', { href: c.url.replace(/^https:/, 'webcal:') }, 'Add to the phone\u2019s calendar'), h('p.mutedt', 'Do this once. When the phone asks, subscribe and leave \u201cRemove Alarms\u201d off. The phone picks up changes when it refreshes its calendars, not right away.'),
      h('div.btns.eq', btn('Copy link', async () => { try { await navigator.clipboard.writeText(c.url); GT.toast('Link copied.', 'good'); } catch (e) { GT.toast('Could not copy.', 'bad'); } }, 'ghost'), btn('Turn off', async () => { if (!(await GT.ask('Turn off the calendar?', 'The online file is deleted. Remove the subscription from the phone\u2019s calendar yourself.', 'Turn off', true))) return; try { await call('DELETE', '/' + c.id); } catch (e) { if (e.status !== 404) GT.toast('Could not delete the online file. Delete the gist on GitHub.', 'bad'); } key.set(''); delete S.settings.cal; GT.save('settings'); GT.refresh(); }, 'ghost'))];
  };
})();
