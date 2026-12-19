export const UA = 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/124 Mobile Safari/537.36';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function extractLinks(text) {
  const found = String(text || '').match(/https?:\/\/[^\s"'<>)\]]+/g) || [];
  const out = [];
  const seen = new Set();
  for (let u of found) {
    u = u.replace(/[.,;!?]+$/, '');
    if (seen.has(u)) continue;
    seen.add(u);
    if (/(^|\.)(tiktok|youtube|youtu)\.[a-z.]+\//i.test(u.replace(/^https?:\/\//, '') + '/')) continue;
    const fmt = /\.xml(\?|$)|xml/i.test(u) ? 'XML' : /alight|am\/shared|5mb/i.test(u) ? '5MB' : 'Link';
    out.push({ fmt, url: u });
  }
  // AM dan XML di urutan atas
  return out.sort((a, b) => (a.fmt === 'Link') - (b.fmt === 'Link'));
}

export function absTikwm(u) {
  if (!u) return '';
  return u.startsWith('/') ? 'https://www.tikwm.com' + u : u;
}

export async function tikwm(path, params, method = 'POST') {
  // Jika RAPIDAPI_KEY diisi, pakai TikWM resmi di RapidAPI (tidak diblokir seperti API gratis).
  const key = ((globalThis.__env || {}).RAPIDAPI_KEY || '').trim();
  const host = 'tiktok-scraper7.p.rapidapi.com';
  const url = key ? 'https://' + host + path : 'https://www.tikwm.com/api' + path;
  const body = new URLSearchParams(params);
  if (key) method = 'GET';
  const headers = key
    ? { 'x-rapidapi-key': key, 'x-rapidapi-host': host }
    : { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': UA, accept: 'application/json' };
  const r = await fetch(method === 'GET' ? url + '?' + body : url, { method, headers, body: method === 'GET' ? undefined : body });
  const text = await r.text();
  let j;
  try {
    j = JSON.parse(text);
  } catch {
    console.error('tikwm bukan JSON', r.status, text.slice(0, 200));
    throw new Error(`Layanan TikTok sedang menolak server (kode ${r.status}). Coba lagi nanti.`);
  }
  if (j.code !== 0) throw new Error(j.msg || j.message || 'Layanan TikTok menolak permintaan.');
  return j.data;
}
