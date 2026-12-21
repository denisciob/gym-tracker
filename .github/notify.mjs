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

async function sentToday() { // several start times a morning, because GitHub sometimes skips one; only the first success sends
  const { GITHUB_EVENT_NAME: ev, GITHUB_REPOSITORY: r, GITHUB_RUN_ID: id, GH_TOKEN: tk } = process.env; if (ev !== 'schedule' || !tk) return false;
  const day = new Date().toISOString().slice(0, 10), q = await fetch(`https://api.github.com/repos/${r}/actions/workflows/notify.yml/runs?event=schedule&status=success&created=${day}`, { headers: { Authorization: `Bearer ${tk}`, Accept: 'application/vnd.github+json' } });
  return q.ok && (await q.json()).workflow_runs.some((x) => String(x.id) !== id);
}
async function main() {
  if (!process.env.GYM_PUSH) { console.log('No GYM_PUSH secret yet. Turn on notifications in the app and follow its steps.'); return; }
  let c; try { c = JSON.parse(process.env.GYM_PUSH); un(c.d); } catch { throw new Error('GYM_PUSH is not the code from the app. Copy it again from Settings, Notifications, Setup steps.'); }
  if (await sentToday()) { console.log('Already sent this morning.'); return; }
  const r = await fetch(c.e, { method: 'POST', headers: { Authorization: vapid(c.e, c.k, c.d), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '28800', Urgency: 'high' }, body: encrypt('day', c.p, c.a) });
  if (r.status === 404 || r.status === 410) throw new Error('The phone no longer accepts this code. Turn notifications off and on in the app, then update the secret.');
  if (!r.ok) throw new Error(`The push service answered ${r.status}: ${(await r.text()).slice(0, 200)}`);
  console.log('Sent.');
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main().catch((e) => { console.error(e.message); process.exit(1); });
