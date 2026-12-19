// Autentikasi memakai WebCrypto (jalan di Cloudflare Workers, tanpa node:crypto).
const enc = new TextEncoder();
export const ENV = () => globalThis.__env || {};

const toB64u = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

const secret = () => {
  const s = ENV().AUTH_SECRET || '';
  if (s.length < 16) throw new Error('AUTH_SECRET belum diisi (minimal 16 karakter).');
  return s;
};
async function hmac(s) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret()), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return toB64u(await crypto.subtle.sign('HMAC', key, enc.encode(s)));
}
const sha = async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(String(s))));

export function getUsers() {
  const map = {};
  (ENV().USERS || '').split(',').forEach((p) => {
    const i = p.indexOf(':');
    if (i > 0) map[p.slice(0, i).trim().toLowerCase()] = p.slice(i + 1);
  });
  return map;
}

export async function safeEqual(a, b) {
  const [x, y] = await Promise.all([sha(a), sha(b)]);
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
}

export async function sign(user) {
  const p = toB64u(enc.encode(JSON.stringify({ u: user, e: Date.now() + 7 * 864e5 })));
  return p + '.' + (await hmac(p));
}

export async function verify(token) {
  if (!token || !token.includes('.') || (ENV().AUTH_SECRET || '').length < 16) return null;
  const [p, s] = token.split('.');
  if (!(await safeEqual(s, await hmac(p)))) return null;
  try {
    const d = JSON.parse(new TextDecoder().decode(fromB64u(p)));
    return d.e > Date.now() ? d.u : null;
  } catch { return null; }
}

// Token dari header Authorization atau query ?t= (untuk tombol download)
export async function authUser(request) {
  const h = request.headers.get('authorization') || '';
  const t = h.startsWith('Bearer ') ? h.slice(7) : new URL(request.url).searchParams.get('t') || '';
  return verify(t);
}

export const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });

// Mengembalikan nama user, atau Response 401 jika belum login.
export async function guard(request) {
  const u = await authUser(request);
  return u ? { user: u } : { fail: json({ error: 'Belum login atau sesi habis.' }, 401) };
}

// Password akun daftar disimpan sebagai hash PBKDF2, bukan teks asli.
export const ITER = 30000;
export async function hashPassword(pw, salt = toB64u(crypto.getRandomValues(new Uint8Array(16)))) {
  const key = await crypto.subtle.importKey('raw', enc.encode(String(pw)), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: ITER }, key, 256);
  return { salt, hash: toB64u(bits) };
}

// Peran: OWNER (satu username) dan ADMINS (daftar, dipisah koma) diatur di environment Cloudflare.
export function roleOf(u) {
  const e = ENV(), list = (s) => String(s || '').toLowerCase().split(',').map((x) => x.trim()).filter(Boolean);
  if (list(e.OWNER).includes(u)) return 'owner';
  return list(e.ADMINS).includes(u) ? 'admin' : 'user';
}
