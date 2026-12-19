import { guard } from './auth.js';
import { UA } from './util.js';

// Hanya host CDN yang diizinkan, supaya endpoint ini bukan proxy terbuka.
const OK = /(^|\.)(tikwm\.com|tiktokcdn\.com|tiktokcdn-us\.com|tiktokv\.com|tiktokv\.us|byteoversea\.com|muscdn\.com|ibytedtos\.com|ibyteimg\.com)$/i;

export default async (request) => {
  const g = await guard(request); if (g.fail) return g.fail;
  const q = new URL(request.url).searchParams;
  let u;
  try { u = new URL(String(q.get('u') || '')); } catch { return new Response('URL tidak valid', { status: 400 }); }
  if (u.protocol !== 'https:' || !OK.test(u.hostname)) return new Response('Host tidak diizinkan', { status: 400 });
  const name = String(q.get('n') || 'nova-file').replace(/[^\w.\-]+/g, '_').slice(0, 80);
  try {
    const r = await fetch(u, { headers: { 'user-agent': UA, referer: 'https://www.tikwm.com/' } });
    if (!r.ok || !r.body) return new Response('Sumber gagal dibuka', { status: 502 });
    return new Response(r.body, {
      headers: {
        'content-type': r.headers.get('content-type') || 'application/octet-stream',
        'content-disposition': `attachment; filename="${name}"`,
      },
    });
  } catch {
    return new Response('Gagal mengunduh', { status: 502 });
  }
};

