import { getUsers, safeEqual, sign, authUser, hashPassword, roleOf, json, ENV } from './auth.js';
import { sleep } from './util.js';

export default async (request) => {
  if (request.method === 'GET') {
    const u = await authUser(request);
    return u ? json({ user: u, role: roleOf(u) }) : json({ error: 'Sesi habis.' }, 401);
  }
  if (request.method !== 'POST') return json({ error: 'Method tidak didukung.' }, 405);
  if ((ENV().AUTH_SECRET || '').length < 16) return json({ error: 'AUTH_SECRET belum diisi di Cloudflare (minimal 16 karakter).' }, 500);
  const kv = ENV().NOVA_KV;
  const body = await request.json().catch(() => ({}));
  const key = String(body.username || '').trim().toLowerCase();
  const pw = String(body.password || '');
  const users = getUsers();
  const valid = /^[a-z0-9_]{3,20}$/.test(key);

  if (body.register) {
    if (!kv) return json({ error: 'Penyimpanan NOVA_KV belum dipasang di Cloudflare.' }, 500);
    if (roleOf(key) !== 'user') return json({ error: 'Username itu dicadangkan.' }, 409);
    if (!valid) return json({ error: 'Username 3-20 karakter: huruf, angka, atau _.' }, 400);
    if (pw.length < 8 || pw.length > 72) return json({ error: 'Password minimal 8 karakter (maksimal 72).' }, 400);
    if (Object.hasOwn(users, key) || (await kv.get('u:' + key))) return json({ error: 'Username sudah dipakai.' }, 409);
    await kv.put('u:' + key, JSON.stringify(await hashPassword(pw)));
    return json({ token: await sign(key), user: key, role: 'user' });
  }

  let ok = false;
  if (Object.hasOwn(users, key)) ok = await safeEqual(users[key], pw);
  else if (valid && kv) {
    const rec = await kv.get('u:' + key, 'json');
    ok = !!rec && (await safeEqual(rec.hash, (await hashPassword(pw, rec.salt)).hash));
  }
  if (!ok) { await sleep(700); return json({ error: 'Username atau password salah.' }, 401); }
  return json({ token: await sign(key), user: key, role: roleOf(key) });
};
