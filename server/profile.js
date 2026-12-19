import { guard, json, ENV } from './auth.js';

const PHOTO = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;

export default async (request) => {
  const g = await guard(request); if (g.fail) return g.fail;
  const kv = ENV().NOVA_KV;
  if (!kv) return json({ error: 'Penyimpanan NOVA_KV belum dipasang di Cloudflare.' }, 500);
  if (request.method === 'GET') return json((await kv.get('p:' + g.user, 'json')) || {});
  if (request.method !== 'POST') return json({ error: 'Method tidak didukung.' }, 405);
  const body = await request.json().catch(() => ({}));
  const name = String(body.name || '').trim().slice(0, 30);
  const photo = String(body.photo || '');
  if (photo && (photo.length > 100000 || !PHOTO.test(photo))) return json({ error: 'Foto tidak valid atau terlalu besar.' }, 400);
  await kv.put('p:' + g.user, JSON.stringify({ name, photo }));
  return json({ name, photo });
};
