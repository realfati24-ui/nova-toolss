import { guard, json } from './auth.js';
import { UA, sleep, extractLinks, tikwm } from './util.js';

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'");

async function scanTikTok(url) {
  const out = { text: '', comments: [] };
  const d = await tikwm('/', { url });
  out.text = d.title || '';
  try {
    await sleep(1100); // batas gratis 1 request/detik
    const c = await tikwm('/comment/list/', { url, count: '50', cursor: '0' }, 'GET');
    out.comments = (c.comments || []).map((x) => x.text || '');
  } catch { /* komentar opsional */ }
  return out;
}

async function scanYouTube(url) {
  const m = url.match(/(?:v=|youtu\.be\/|shorts\/)([\w-]{11})/);
  if (!m) throw new Error('ID video YouTube tidak ditemukan.');
  const r = await fetch('https://www.youtube.com/watch?v=' + m[1], { headers: { 'user-agent': UA, 'accept-language': 'id,en' } });
  const html = await r.text();
  const d = html.match(/"shortDescription":"((?:[^"\\]|\\.)*)"/);
  let text = '';
  try { text = d ? JSON.parse('"' + d[1] + '"') : ''; } catch { /* abaikan */ }
  return { text, comments: [] };
}

async function scanTelegram(url) {
  const u = new URL(url);
  const parts = u.pathname.split('/').filter(Boolean);
  if (parts[0] === 's') parts.shift();
  const target = parts.length > 1
    ? `https://t.me/${parts[0]}/${parts[1]}?embed=1&mode=tme`
    : `https://t.me/s/${parts[0]}`;
  const r = await fetch(target, { headers: { 'user-agent': UA } });
  const html = await r.text();
  const hrefs = [...html.matchAll(/href="(https?:[^"]+)"/g)].map((x) => decode(x[1]));
  return { text: hrefs.join('\n') + '\n' + decode(html.replace(/<[^>]+>/g, ' ')), comments: [] };
}

export default async (request) => {
  const g = await guard(request); if (g.fail) return g.fail;
  const sp = new URL(request.url).searchParams;
  const mode = String(sp.get('mode') || 'link');
  const q = String(sp.get('q') || '').trim();
  if (!q) return json({ error: 'Isi dulu kata kunci atau link.' }, 400);
  try {
    if (mode === 'search') {
      const d = await tikwm('/feed/search', { keywords: q, count: '12', cursor: '0', HD: '1' });
      const videos = (d.videos || []).map((v) => {
        const user = (v.author && v.author.unique_id) || 'user';
        return { title: v.title || '(tanpa judul)', author: user, url: `https://www.tiktok.com/@${user}/video/${v.video_id}` };
      });
      return json({ videos });
    }
    const direct = extractLinks(q);
    const first = (q.match(/https?:\/\/\S+/) || [''])[0];
    let scanned = { text: '', comments: [] };
    if (/tiktok\.com\//i.test(first)) scanned = await scanTikTok(first);
    else if (/youtube\.com|youtu\.be/i.test(first)) scanned = await scanYouTube(first);
    else if (/^https?:\/\/t\.me\//i.test(first)) scanned = await scanTelegram(first);
    const all = [...extractLinks(scanned.text), ...extractLinks(scanned.comments.join('\n'))];
    const seen = new Set();
    const items = [...direct, ...all].filter((x) => !seen.has(x.url) && seen.add(x.url));
    return json({ items, caption: scanned.text.slice(0, 200), comments: scanned.comments.length });
  } catch (e) {
    return json({ error: e.message || 'Pemindaian gagal.' }, 502);
  }
};

