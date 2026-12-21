/* Boot: theme, data, router, offline worker */
(function () {
  const GT = window.GT, { S } = GT;
  const mq = matchMedia('(prefers-color-scheme: dark)');
  GT.theme = function () {
    const t = (S.settings && S.settings.theme) || 'auto', dark = t === 'dark' || (t === 'auto' && mq.matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name=theme-color]').content = dark ? '#0e1922' : '#e6ebf0';
    try { localStorage.setItem('gt-theme', dark ? 'dark' : 'light'); } catch (e) {}
  };
  mq.addEventListener && mq.addEventListener('change', () => GT.theme());

  /* Updates: a new version takes over by itself. The page reloads at once if you have just opened the app
     and are not in the middle of something; otherwise it waits for you, with a button on Today. */
  const sw = navigator.serviceWorker, opened = Date.now(); let reg = null, reloading = false;
  const reload = async () => { if (reloading) return; reloading = true; await GT.flush(); location.reload(); };
  GT.reloadApp = reload;
  function updates() {
    const had = !!sw.controller;
    if (had) { const ch = new MessageChannel(); ch.port1.onmessage = (e) => { GT.version = e.data; }; sw.controller.postMessage('version', [ch.port2]); }
    sw.addEventListener('controllerchange', () => {
      if (!had) return; // first install, nothing to replace
      const busy = document.body.classList.contains('locked') || location.hash.startsWith('#/workout') || location.hash.startsWith('#/welcome') || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '');
      if (Date.now() - opened < 20000 && !busy) return reload();
      GT.updateReady = true; GT.toast('A new version is ready.', 'good', { label: 'Reload', f: reload }); if (location.hash.startsWith('#/today') && !busy) GT.refresh();
    });
    sw.register('sw.js').then((r) => { reg = r; if (r.waiting) r.waiting.postMessage('skip'); }).catch(() => {});
    document.addEventListener('visibilitychange', () => { if (!document.hidden && reg) reg.update().catch(() => {}); }); // also when you come back to the open app
  }
  /* for the button in Settings: 'new', 'same' or 'fail' */
  GT.checkUpdate = async function () {
    if (!reg) return 'fail'; if (GT.updateReady) return 'new';
    try { const r = await reg.update(); return r.installing || r.waiting ? 'new' : 'same'; } catch (e) { return 'fail'; }
  };

  async function boot() {
    await GT.load(); GT.theme();
    if (GT.demo && !S.profile) { await GT.script('js/demo.js'); GT.makeDemo(); await GT.flush(); }
    document.body.append(GT.nav());
    addEventListener('hashchange', () => { GT.closeSheets(); GT.render(); });
    GT.render(); GT.notifyStart();
    let day = GT.D.key(); // refresh "today" when the app wakes up on a new day
    document.addEventListener('visibilitychange', () => { if (!document.hidden && GT.D.key() !== day) { day = GT.D.key(); GT.rev++; if (!location.hash.startsWith('#/workout')) GT.render(); } });
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname))) updates();
  }
  boot().catch((e) => { console.error(e); document.getElementById('app').textContent = 'The app could not start. Close it and open it again.'; });
})();
