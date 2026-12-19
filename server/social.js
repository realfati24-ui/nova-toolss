// API sosial: status, follow, chat, media (R2), sinyal panggilan, admin. Data di D1 (DB) dan R2 (MEDIA).
import { guard, json, roleOf, ENV } from './auth.js';

const MAX = 50 * 1024 * 1024, KINDS = ['text', 'image', 'video', 'audio', 'sticker'];
// Centang biru: Owner/Admin otomatis, user biasa mulai 1.000 pengikut.
const vf = (n, fans) => roleOf(n) !== 'user' || fans >= 1000;
const clean = (s, n) => String(s || '').trim().slice(0, n);

export default async (req) => {
  const g = await guard(req); if (g.fail) return g.fail;
  const me = g.user, E = ENV(), db = E.DB, R = E.MEDIA;
  if (!db || !R) return json({ error: 'D1 (DB) dan R2 (MEDIA) belum dipasang di Cloudflare. Lihat README.' }, 500);
  const url = new URL(req.url), act = url.pathname.replace(/^\/api\/s\//, ''), q = url.searchParams;
  const role = roleOf(me), adm = role !== 'user', now = Date.now();
  const all = (s, ...b) => db.prepare(s).bind(...b).all().then((r) => r.results);
  const one = (s, ...b) => db.prepare(s).bind(...b).first();
  const run = (s, ...b) => db.prepare(s).bind(...b).run();
  await run('INSERT OR IGNORE INTO users(name,created) VALUES(?,?)', me, now);
  if ((await one('SELECT banned FROM users WHERE name=?', me))?.banned) return json({ error: 'Akun ini diblokir admin.' }, 403);

  // media: ambil (mendukung Range supaya video bisa di-seek)
  if (act.startsWith('m/')) {
    const o = await R.get(act.slice(2), { range: req.headers });
    if (!o) return json({ error: 'Media tidak ada.' }, 404);
    const h = new Headers(); o.writeHttpMetadata(h); h.set('accept-ranges', 'bytes'); h.set('cache-control', 'private,max-age=86400');
    let st = 200;
    if (o.range && req.headers.get('range')) { const { offset = 0, length = o.size - offset } = o.range; h.set('content-range', `bytes ${offset}-${offset + length - 1}/${o.size}`); st = 206; }
    return new Response(o.body, { status: st, headers: h });
  }
  if (req.method === 'POST' && act === 'up') {
    const type = (req.headers.get('content-type') || '').split(';')[0];
    if (!/^(image|video|audio)\/[\w.+-]+$/.test(type)) return json({ error: 'Hanya foto, video, atau audio.' }, 400);
    if (+req.headers.get('content-length') > MAX) return json({ error: 'Maksimal 50 MB.' }, 413);
    const buf = await req.arrayBuffer();
    if (buf.byteLength > MAX) return json({ error: 'Maksimal 50 MB.' }, 413);
    const key = crypto.randomUUID();
    await R.put(key, buf, { httpMetadata: { contentType: type } });
    return json({ key, kind: type.split('/')[0] });
  }
  const b = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
  const exists = async (n) => /^[a-z0-9_]{3,20}$/.test(n) && n !== me && (await one('SELECT 1 x FROM users WHERE name=? AND banned=0', n));

  switch (act) {
    case 'me': return json({ user: me, role });
    case 'feed': {
      const posts = await all(`SELECT p.*, (SELECT COUNT(*) FROM likes WHERE p=p.id) lk, EXISTS(SELECT 1 FROM likes WHERE p=p.id AND u=?1) liked,
        EXISTS(SELECT 1 FROM follows WHERE a=?1 AND b=p.u) fol, (SELECT COUNT(*) FROM follows WHERE b=p.u) fans FROM posts p
        WHERE ?2='all' OR p.u=?1 OR p.u IN (SELECT b FROM follows WHERE a=?1) ORDER BY id DESC LIMIT 40`, me, q.get('tab') === 'following' ? 'fol' : 'all');
      return json({ posts: posts.map((p) => ({ ...p, v: vf(p.u, p.fans) })) });
    }
    case 'post': {
      const txt = clean(b.txt, 500), kind = KINDS.includes(b.kind) ? b.kind : 'text', media = kind === 'text' ? '' : clean(b.media, 60);
      if (!txt && !media) return json({ error: 'Isi status atau pilih media.' }, 400);
      if (media && !(await R.head(media))) return json({ error: 'Media tidak ditemukan.' }, 400);
      await run('INSERT INTO posts(u,kind,media,txt,t) VALUES(?,?,?,?,?)', me, kind, media, txt, now);
      return json({ ok: 1 });
    }
    case 'del': {
      const p = await one('SELECT u,media FROM posts WHERE id=?', +b.id);
      if (!p) return json({ ok: 1 });
      if (p.u !== me && !adm) return json({ error: 'Bukan statusmu.' }, 403);
      await run('DELETE FROM posts WHERE id=?', +b.id); await run('DELETE FROM likes WHERE p=?', +b.id);
      if (p.media) await R.delete(p.media);
      return json({ ok: 1 });
    }
    case 'like': {
      if (b.on) await run('INSERT OR IGNORE INTO likes(p,u) VALUES(?,?)', +b.id, me); else await run('DELETE FROM likes WHERE p=? AND u=?', +b.id, me);
      return json({ ok: 1 });
    }
    case 'users': {
      const t = clean(q.get('q'), 20).toLowerCase().replace(/[%_]/g, '');
      return json({ users: (await all(`SELECT name, EXISTS(SELECT 1 FROM follows WHERE a=?1 AND b=name) fol, (SELECT COUNT(*) FROM follows WHERE b=name) fans
        FROM users WHERE name LIKE ?2 AND name!=?1 AND banned=0 ORDER BY fans DESC, name LIMIT 30`, me, '%' + t + '%')).map((u) => ({ ...u, v: vf(u.name, u.fans) })) });
    }
    case 'follow': {
      if (!(await exists(String(b.to || '')))) return json({ error: 'User tidak ditemukan.' }, 404);
      if (b.on) await run('INSERT OR IGNORE INTO follows(a,b) VALUES(?,?)', me, b.to); else await run('DELETE FROM follows WHERE a=? AND b=?', me, b.to);
      return json({ ok: 1 });
    }
    case 'send': {
      const kind = KINDS.includes(b.kind) ? b.kind : 'text', txt = clean(b.txt, kind === 'sticker' ? 8 : 1000), media = kind === 'text' ? '' : clean(b.media, 60);
      if (!(await exists(String(b.to || '')))) return json({ error: 'User tidak ditemukan.' }, 404);
      if (kind === 'text' ? !txt : kind === 'sticker' ? !(txt || media) : !media) return json({ error: 'Pesan kosong.' }, 400);
      await run('INSERT INTO msgs(a,b,kind,media,txt,t) VALUES(?,?,?,?,?,?)', me, b.to, kind, media, txt, now);
      return json({ ok: 1 });
    }
    case 'threads':
      return json({ threads: (await all(`SELECT o, (SELECT COUNT(*) FROM follows WHERE b=o) fans, (SELECT kind FROM msgs WHERE id=mid) kind, (SELECT txt FROM msgs WHERE id=mid) txt, (SELECT t FROM msgs WHERE id=mid) t FROM
        (SELECT CASE WHEN a=?1 THEN b ELSE a END o, MAX(id) mid FROM msgs WHERE a=?1 OR b=?1 GROUP BY 1) ORDER BY mid DESC LIMIT 50`, me)).map((t) => ({ ...t, v: vf(t.o, t.fans) })) });
    case 'hist': {
      const w = clean(q.get('with'), 20);
      return json({ msgs: await all('SELECT * FROM msgs WHERE id>?3 AND ((a=?1 AND b=?2) OR (a=?2 AND b=?1)) ORDER BY id LIMIT 100', me, w, +q.get('after') || 0) });
    }
    case 'stickers': return json({ stickers: await all('SELECT id,media FROM stickers WHERE u=? ORDER BY id DESC LIMIT 60', me) });
    case 'sticker/add': {
      const m = clean(b.media, 60), o = m && (await R.head(m));
      if (!o || !(o.httpMetadata?.contentType || '').startsWith('image/')) return json({ error: 'Stiker harus berupa gambar.' }, 400);
      if ((await one('SELECT COUNT(*) c FROM stickers WHERE u=?', me)).c >= 60) return json({ error: 'Maksimal 60 stiker.' }, 400);
      await run('INSERT INTO stickers(u,media,t) VALUES(?,?,?)', me, m, now); return json({ ok: 1 });
    }
    case 'sticker/del': await run('DELETE FROM stickers WHERE id=? AND u=?', +b.id, me); return json({ ok: 1 });
    case 'profile': {
      const n = clean(q.get('u'), 20).toLowerCase();
      const u = await one(`SELECT name, (SELECT COUNT(*) FROM follows WHERE b=?1) fans, (SELECT COUNT(*) FROM follows WHERE a=?1) fing,
        EXISTS(SELECT 1 FROM follows WHERE a=?2 AND b=?1) fol, (SELECT COUNT(*) FROM posts WHERE u=?1) n FROM users WHERE name=?1 AND banned=0`, n, me);
      if (!u) return json({ error: 'User tidak ditemukan.' }, 404);
      const posts = await all("SELECT id,kind,media,txt,t FROM posts WHERE u=? AND kind!='text' ORDER BY id DESC LIMIT 60", n);
      return json({ ...u, role: roleOf(n), v: vf(n, u.fans), posts });
    }
    case 'ice': {
      const ice = [{ urls: 'stun:stun.l.google.com:19302' }];
      if (E.TURN_URL) ice.push({ urls: E.TURN_URL, username: E.TURN_USER, credential: E.TURN_PASS });
      return json({ ice });
    }
    case 'sig': {
      const d = String(b.d || '');
      if (d.length > 12000 || !(await exists(String(b.to || '')))) return json({ error: 'Sinyal ditolak.' }, 400);
      await run('INSERT INTO sig(a,b,d,t) VALUES(?,?,?,?)', me, b.to, d, now);
      if (Math.random() < 0.05) await run('DELETE FROM sig WHERE t<?', now - 120000);
      return json({ ok: 1 });
    }
    case 'sigpoll':
      return json({ sigs: await all('SELECT id,a,d FROM sig WHERE b=? AND id>? AND t>? ORDER BY id LIMIT 50', me, +q.get('after') || 0, now - 20000) });
    case 'admin/users':
      if (!adm) return json({ error: 'Khusus admin.' }, 403);
      return json({ users: (await all('SELECT name,banned,created FROM users ORDER BY created DESC LIMIT 200')).map((u) => ({ ...u, role: roleOf(u.name) })) });
    case 'admin/ban': {
      if (!adm) return json({ error: 'Khusus admin.' }, 403);
      const r = roleOf(String(b.name || ''));
      if (r === 'owner' || (r === 'admin' && role !== 'owner')) return json({ error: 'Tidak boleh memblokir akun ini.' }, 403);
      await run('UPDATE users SET banned=? WHERE name=?', b.on ? 1 : 0, b.name);
      return json({ ok: 1 });
    }
    default: return json({ error: 'Tidak dikenal.' }, 404);
  }
};
