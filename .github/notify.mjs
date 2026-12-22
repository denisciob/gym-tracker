// Sends one encrypted web push to the phone (RFC 8291 and RFC 8292). Only Node's own crypto, nothing to install.
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
const un = (s) => Buffer.from(s, 'base64url'), b64 = (b) => Buffer.from(b).toString('base64url');
const hkdf = (salt, ikm, info, n) => Buffer.from(crypto.hkdfSync('sha256', ikm, salt, info, n));

export function encrypt(text, p256dh, auth, salt = crypto.randomBytes(16), priv = null) {
  const me = crypto.createECDH('prime256v1'); if (priv) me.setPrivateKey(un(priv)); else me.generateKeys();
  const ua = un(p256dh), as = me.getPublicKey(), ikm = hkdf(un(auth), me.computeSecret(ua), Buffer.concat([Buffer.from('WebPush: info\0'), ua, as]), 32);
  const c = crypto.createCipheriv('aes-128-gcm', hkdf(salt, ikm, 'Content-Encoding: aes128gcm\0', 16), hkdf(salt, ikm, 'Content-Encoding: nonce\0', 12));
  const size = Buffer.alloc(4); size.writeUInt32BE(4096);
  return Buffer.concat([salt, size, Buffer.from([as.length]), as, c.update(Buffer.concat([Buffer.from(text), Buffer.from([2])])), c.final(), c.getAuthTag()]);
}
export function vapid(endpoint, pub, priv, now = Date.now()) {
  const p = un(pub), key = crypto.createPrivateKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: b64(p.subarray(1, 33)), y: b64(p.subarray(33)), d: priv } });
  const t = [{ typ: 'JWT', alg: 'ES256' }, { aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: 'https://denisciob.github.io/gym-tracker/' }].map((x) => b64(JSON.stringify(x))).join('.');
  return `vapid t=${t}.${b64(crypto.sign('sha256', Buffer.from(t), { key, dsaEncoding: 'ieee-p1363' }))}, k=${pub}`;
}

/* GitHub starts scheduled runs late or skips them, so the workflow is scheduled all day long.
   The first run that really starts inside the window sends; every other run of that day stops here. */
const FROM = '07:00', TO = '20:00';
const local = (t) => new Date(t).toLocaleString('sv-SE', { timeZone: 'Europe/Bucharest' }), inside = (t) => { const h = local(t).slice(11, 16); return h >= FROM && h <= TO; };
async function skip() {
  const { GITHUB_EVENT_NAME: ev, GITHUB_REPOSITORY: r, GITHUB_RUN_ID: id, GH_TOKEN: tk, GITHUB_API_URL: api = 'https://api.github.com' } = process.env; if (ev !== 'schedule') return '';
  const get = async (p) => { const q = await fetch(`${api}/repos/${r}/actions/${p}`, { headers: { Authorization: `Bearer ${tk}`, Accept: 'application/vnd.github+json' } }); if (!q.ok) throw new Error(`GitHub answered ${q.status}`); return q.json(); };
  const at = (await get(`runs/${id}`)).created_at; if (!inside(at)) return `Outside ${FROM}-${TO}, nothing to send.`;
  const since = encodeURIComponent('>=' + new Date(Date.parse(at) - 864e5).toISOString().slice(0, 19) + 'Z'), l = (await get(`workflows/notify.yml/runs?event=schedule&status=completed&per_page=100&created=${since}`)).workflow_runs;
  return l.some((x) => String(x.id) !== id && ['success', 'failure'].includes(x.conclusion) && inside(x.created_at) && local(x.created_at).slice(0, 10) === local(at).slice(0, 10)) ? 'Already done today.' : '';
}
async function send(c) { // a short hiccup of the push service is retried here, a dead address is not
  for (let n = 1; ; n++) {
    let r = null; try { r = await fetch(c.e, { method: 'POST', headers: { Authorization: vapid(c.e, c.k, c.d), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '28800', Urgency: 'high' }, body: encrypt('day', c.p, c.a) }); } catch (e) { if (n > 3) throw new Error('The push service could not be reached.'); }
    if (r && r.ok) return; if (r && (r.status === 404 || r.status === 410)) throw new Error('The phone no longer accepts this code. Turn notifications off and on in the app, then update the secret.');
    if (r && (n > 3 || (r.status < 500 && r.status !== 429))) throw new Error(`The push service answered ${r.status}: ${(await r.text()).slice(0, 200)}`);
    await new Promise((ok) => setTimeout(ok, +(process.env.RETRY_MS || 20000)));
  }
}
async function main() {
  if (!process.env.GYM_PUSH) { console.log('No GYM_PUSH secret yet. Turn on notifications in the app and follow its steps.'); return; }
  let c; try { c = JSON.parse(process.env.GYM_PUSH); un(c.d); } catch { throw new Error('GYM_PUSH is not the code from the app. Copy it again from Settings, Notifications, Setup steps.'); }
  const no = await skip(); if (no) { console.log(no); return; }
  await send(c);
  console.log('Sent.');
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main().catch((e) => { console.error(e.message); process.exit(1); });
