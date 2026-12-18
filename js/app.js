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

  async function boot() {
    await GT.load(); GT.theme();
    if (GT.demo && !S.profile) { await GT.script('js/demo.js'); GT.makeDemo(); await GT.flush(); }
    document.body.append(GT.nav());
    addEventListener('hashchange', () => { GT.closeSheets(); GT.render(); });
    GT.render();
    let day = GT.D.key(); // refresh "today" when the app wakes up on a new day
    document.addEventListener('visibilitychange', () => { if (!document.hidden && GT.D.key() !== day) { day = GT.D.key(); GT.rev++; if (!location.hash.startsWith('#/workout')) GT.render(); } });
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname))) {
      navigator.serviceWorker.register('sw.js').then((r) => {
        r.addEventListener('updatefound', () => { const w = r.installing; w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) GT.toast('A new version is ready.', 'good', { label: 'Reload', f: async () => { await GT.flush(); w.postMessage('skip'); setTimeout(() => location.reload(), 300); } }); }); });
      }).catch(() => {});
    }
  }
  boot().catch((e) => { console.error(e); document.getElementById('app').textContent = 'The app could not start. Close it and open it again.'; });
})();
