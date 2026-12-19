// Sosial: status/feed, cari teman + follow, chat orang asli (teks, foto, video, VN), telepon & video call (WebRTC), panel admin.
export const SOCIAL_TABS = ['home', 'friends', 'chat', 'admin'];
const NS = 'http://www.w3.org/2000/svg';
const P = (d) => `<symbol id="i-${d[0]}" viewBox="0 0 24 24">${d[1]}</symbol>`;
const SYM = [
  ['phone', '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>'],
  ['vid', '<path d="m22 8-6 4 6 4z"/><rect x="2" y="6" width="14" height="12" rx="2"/>'],
  ['mic', '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3"/>'],
  ['heart', '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>'],
  ['users', '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>'],
  ['home', '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>'],
  ['shield', '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>'],
  ['clip', '<path d="m21.4 11-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/>'],
  ['x', '<path d="M18 6 6 18M6 6l12 12"/>'],
  ['smile', '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/>'],
  ['vbadge', '<path fill="#1d9bf0" d="M12 1.5l2.4 1.8 3-.1 1 2.8 2.5 1.7-.9 2.9.9 2.9-2.5 1.7-1 2.8-3-.1L12 22.5l-2.4-1.8-3 .1-1-2.8-2.5-1.7.9-2.9-.9-2.9 2.5-1.7 1-2.8 3 .1z"/><path d="M8 12.2l2.7 2.7L16 9.5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'],
].map(P).join('');

const h = (t, p = {}, ...k) => {
  const e = document.createElement(t);
  for (const [a, v] of Object.entries(p)) { if (a === 'class') e.className = v; else if (a.startsWith('on')) e[a] = v; else if (v != null && v !== false) e.setAttribute(a, v); }
  e.append(...k.flat().filter((x) => x != null && x !== false)); return e;
};
const I = (n) => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'i'); const u = document.createElementNS(NS, 'use'); u.setAttribute('href', '#i-' + n); s.append(u); return s; };
const VB = () => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'vb'); s.setAttribute('aria-label', 'Terverifikasi'); const u = document.createElementNS(NS, 'use'); u.setAttribute('href', '#i-vbadge'); s.append(u); return s; };
const tok = () => localStorage.getItem('nova:token') || '';
const mu = (k) => `/api/s/m/${k}?t=${encodeURIComponent(tok())}`;
const ago = (t) => { const s = (Date.now() - t) / 1000; return s < 60 ? 'baru saja' : s < 3600 ? Math.floor(s / 60) + ' mnt' : s < 86400 ? Math.floor(s / 3600) + ' jam' : Math.floor(s / 86400) + ' hr'; };
const av = (n, big) => h('span', { class: 'av' + (big ? ' big' : ''), style: `--h:${[...n].reduce((a, c) => a + c.charCodeAt(0), 0) * 37 % 360}` }, n[0].toUpperCase());
const S = { me: '', role: 'user', api: null, built: false, loop: false, tab: 'all', peer: '', after: 0 };
const toast = (t) => { const d = h('div', { class: 'toast' }, t); document.body.append(d); setTimeout(() => d.remove(), 2800); };
const $ = (s) => document.querySelector(s);
async function upload(blob) {
  const r = await fetch('/api/s/up', { method: 'POST', headers: { authorization: 'Bearer ' + tok(), 'content-type': (blob.type || 'application/octet-stream').split(';')[0] }, body: blob });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Upload gagal.'); return j;
}
const nm = (n, v) => h('b', { class: 'nm', onclick: (e) => { e.stopPropagation(); openProfile(n); } }, n, v && VB());
const post = (p, b) => S.api('/api/s/' + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
const guard = (fn) => async (...a) => { try { await fn(...a); } catch (e) { toast(e.message); } };

export function initSocial(api, me, role) {
  Object.assign(S, { api, me, role });
  if (!S.built) build(); S.built = true;
  $('[data-go="admin"]').classList.toggle('hidden', role === 'user');
  loadFeed();
  if (!S.loop) { S.loop = true; sigLoop(); }
}

function build() {
  document.querySelector('#nav').prepend(...[['home', 'home', 'Beranda'], ['friends', 'users', 'Teman'], ['chat', 'msg', 'Chat'], ['admin', 'shield', 'Admin']].map(([g, i, l]) => h('button', { 'data-go': g, type: 'button', onclick: () => { location.hash = g; } }, I(i), l)));
  document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${SYM}</defs></svg>`);
  const main = document.querySelector('main'), pane = (id, ...k) => main.insertBefore(h('section', { class: 'pane', id: 'p-' + id }, h('div', { class: 'card' }, k)), main.children[1]);

  // Beranda
  const txt = h('textarea', { class: 'inp', rows: 2, placeholder: 'Tulis caption…', maxlength: 500 }), file = h('input', { type: 'file', accept: 'image/*,video/*', hidden: true }), pv = h('div', { class: 'note hidden' });
  file.onchange = () => {
    const f = file.files[0]; pv.classList.toggle('hidden', !f); pv.replaceChildren();
    if (f) pv.append(h(f.type.startsWith('video') ? 'video' : 'img', { src: URL.createObjectURL(f), class: 'prev', controls: f.type.startsWith('video') || null, muted: true }), h('button', { class: 'btn ghost sm2', type: 'button', onclick: () => { file.value = ''; file.onchange(); } }, I('x'), 'Buang'));
  };
  const sg = h('div', { class: 'seg' }, ...[['all', 'Semua'], ['following', 'Mengikuti']].map(([k, l]) => h('button', { type: 'button', class: k === 'all' ? 'on' : '', onclick: (e) => { S.tab = k; sg.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === e.currentTarget)); loadFeed(); } }, l)));
  const go = h('button', { class: 'btn', type: 'button', onclick: guard(async () => {
    const f = file.files[0]; if (!txt.value.trim() && !f) return toast('Isi status atau pilih media');
    go.disabled = true;
    try { const m = f ? await upload(f) : {}; await post('post', { txt: txt.value, kind: m.kind || 'text', media: m.key }); txt.value = ''; file.value = ''; file.onchange(); await loadFeed(); toast('Status terkirim'); } finally { go.disabled = false; }
  }) }, I('send'), 'Upload');
  pane('home', h('h3', {}, I('home'), 'Beranda', h('span', { class: 'sp' }), h('button', { class: 'btn ghost sm2', type: 'button', onclick: () => openProfile(S.me) }, I('user'), 'Profilku')), h('div', { class: 'composer' }, txt, pv, h('div', { class: 'row' }, h('label', { class: 'btn ghost' }, I('clip'), 'Foto / Video', file), go)), sg, h('div', { id: 'feed', class: 'feed' }));

  // Teman
  const sq = h('input', { class: 'inp', placeholder: 'Cari username…', oninput: guard(() => findUsers()) });
  pane('friends', h('h3', {}, I('users'), 'Cari Teman'), h('div', { class: 'fld' }, I('search'), sq), h('div', { id: 'ulist', class: 'ulist' }));
  S.sq = sq;

  // Chat
  const ci = h('input', { class: 'inp', placeholder: 'Tulis pesan…', onkeydown: (e) => { if (e.key === 'Enter') sendText(); } }), cf = h('input', { type: 'file', accept: 'image/*,video/*', hidden: true });
  cf.onchange = guard(async () => { const f = cf.files[0]; if (!f) return; const m = await upload(f); await post('send', { to: S.peer, kind: m.kind, media: m.key }); cf.value = ''; pollChat(); });
  const mic = h('button', { class: 'btn ghost', type: 'button', 'aria-label': 'Voice note', onclick: guard(recToggle) }, I('mic')); S.mic = mic;
  pane('chat', h('div', { id: 'tlist' }), h('div', { id: 'conv', class: 'hidden' },
    h('div', { class: 'chead' }, h('button', { class: 'btn ghost', type: 'button', onclick: () => { S.peer = ''; showConv(); loadThreads(); } }, '←'), h('b', { id: 'cname' }), h('span', { class: 'sp' }),
      h('button', { class: 'btn ghost', type: 'button', 'aria-label': 'Telepon', onclick: guard(() => startCall(false)) }, I('phone')), h('button', { class: 'btn ghost', type: 'button', 'aria-label': 'Video call', onclick: guard(() => startCall(true)) }, I('vid'))),
    h('div', { id: 'msgs', class: 'msgs' }), (S.pk = h('div', { class: 'picker hidden' })), h('div', { class: 'chatrow' }, h('label', { class: 'btn ghost' }, I('clip'), cf), h('button', { class: 'btn ghost', type: 'button', 'aria-label': 'Stiker', onclick: guard(togglePicker) }, I('smile')), ci, mic, h('button', { class: 'btn', type: 'button', 'aria-label': 'Kirim', onclick: () => sendText() }, I('send')))));
  S.ci = ci;

  // Admin
  pane('admin', h('h3', {}, I('shield'), 'Panel Admin'), h('p', { class: 'mut', style: 'margin:0' }, 'Blokir akun atau hapus status dari menu Beranda.'), h('div', { id: 'alist', class: 'ulist' }));

  // Overlay panggilan
  S.rv = h('video', { autoplay: true, playsinline: true }); S.lv = h('video', { class: 'lv', autoplay: true, playsinline: true }); S.lv.muted = true;
  S.ov = h('div', { class: 'call hidden' }, S.rv, S.lv, h('div', { class: 'cinfo', id: 'cinfo' }), h('button', { class: 'btn end', type: 'button', onclick: () => endCall(true) }, I('phone'), 'Akhiri'));
  S.ring = h('div', { class: 'ring card hidden' });
  document.body.append(S.ov, S.ring);
  addEventListener('hashchange', () => { const t = location.hash.slice(1); if (t === 'home') loadFeed(); if (t === 'friends') findUsers(); if (t === 'chat') { loadThreads(); } if (t === 'admin') loadAdmin(); });
}

/* ---- Beranda ---- */
const loadFeed = guard(async () => {
  const { posts } = await S.api('/api/s/feed?tab=' + S.tab), box = $('#feed'); box.replaceChildren();
  if (!posts.length) box.append(h('div', { class: 'note' }, S.tab === 'following' ? 'Belum ada status dari orang yang kamu ikuti. Cari teman di tab Teman.' : 'Belum ada status. Jadilah yang pertama!'));
  posts.forEach((p) => {
    const media = p.media && (p.kind === 'video' ? h('video', { src: mu(p.media), controls: true, playsinline: true, preload: 'metadata' }) : p.kind === 'image' ? h('img', { src: mu(p.media), loading: 'lazy', alt: '' }) : h('audio', { src: mu(p.media), controls: true }));
    const like = h('button', { class: 'like' + (p.liked ? ' on' : ''), type: 'button', onclick: guard(async () => { await post('like', { id: p.id, on: !p.liked }); loadFeed(); }) }, I('heart'), String(p.lk));
    box.append(h('article', { class: 'post' },
      h('div', { class: 'ph' }, av(p.u), h('div', {}, nm(p.u, p.v), h('small', { class: 'mut' }, ' · ' + ago(p.t))), h('span', { class: 'sp' }),
        p.u !== S.me && h('button', { class: 'btn ghost sm2', type: 'button', onclick: guard(async () => { await post('follow', { to: p.u, on: !p.fol }); loadFeed(); }) }, p.fol ? 'Mengikuti' : 'Ikuti'),
        (p.u === S.me || S.role !== 'user') && h('button', { class: 'btn ghost sm2', type: 'button', 'aria-label': 'Hapus', onclick: guard(async () => { await post('del', { id: p.id }); loadFeed(); }) }, I('trash'))),
      p.txt && h('p', { class: 'pt' }, p.txt), media, h('div', { class: 'pf' }, like, p.u !== S.me && h('button', { class: 'like', type: 'button', onclick: () => openChat(p.u) }, I('msg'), 'Chat'))));
  });
});

/* ---- Teman ---- */
const findUsers = guard(async () => {
  const { users } = await S.api('/api/s/users?q=' + encodeURIComponent(S.sq.value)), box = $('#ulist'); box.replaceChildren();
  if (!users.length) box.append(h('div', { class: 'note' }, 'Tidak ada user yang cocok.'));
  users.forEach((u) => box.append(h('div', { class: 'urow' }, av(u.name), h('div', { class: 'grow' }, nm(u.name, u.v), h('small', { class: 'mut' }, u.fans + ' pengikut')),
    h('button', { class: 'btn' + (u.fol ? ' ghost' : ''), type: 'button', onclick: guard(async () => { await post('follow', { to: u.name, on: !u.fol }); findUsers(); }) }, u.fol ? 'Mengikuti' : 'Ikuti'),
    h('button', { class: 'btn ghost', type: 'button', 'aria-label': 'Chat', onclick: () => openChat(u.name) }, I('msg')))));
});

/* ---- Admin ---- */
const loadAdmin = guard(async () => {
  const { users } = await S.api('/api/s/admin/users'), box = $('#alist'); box.replaceChildren();
  users.forEach((u) => box.append(h('div', { class: 'urow' }, av(u.name), h('div', { class: 'grow' }, h('b', {}, u.name), h('small', { class: 'mut' }, ' ' + u.role + (u.banned ? ' · diblokir' : ''))),
    u.role !== 'owner' && u.name !== S.me && h('button', { class: 'btn ghost', type: 'button', onclick: guard(async () => { await post('admin/ban', { name: u.name, on: !u.banned }); loadAdmin(); }) }, u.banned ? 'Buka blokir' : 'Blokir'))));
});

/* ---- Chat ---- */
let ctimer = 0;
const showConv = () => { $('#conv').classList.toggle('hidden', !S.peer); $('#tlist').classList.toggle('hidden', !!S.peer); clearTimeout(ctimer); if (S.peer) pollChat(); };
const loadThreads = guard(async () => {
  const { threads } = await S.api('/api/s/threads'), box = $('#tlist'); box.replaceChildren(h('h3', {}, I('msg'), 'Chat'));
  if (!threads.length) box.append(h('div', { class: 'note' }, 'Belum ada obrolan. Cari teman di tab Teman lalu tekan ikon chat.'));
  threads.forEach((t) => box.append(h('div', { class: 'urow click', onclick: () => openChat(t.o) }, av(t.o), h('div', { class: 'grow' }, nm(t.o, t.v), h('small', { class: 'mut clip1' }, t.kind === 'text' ? t.txt : { image: '📷 Foto', video: '🎬 Video', audio: '🎤 Pesan suara', sticker: '🏷️ Stiker' }[t.kind])), h('small', { class: 'mut' }, ago(t.t)))));
});
function openChat(u) { S.peer = u; S.after = 0; $('#msgs').replaceChildren(); $('#cname').textContent = u; location.hash = 'chat'; showConv(); }
function bubble(m) {
  if (m.kind === 'sticker') return h('div', { class: 'bub stkb ' + (m.a === S.me ? 'me' : 'ot') }, m.media ? h('img', { src: mu(m.media), class: 'stk', alt: 'stiker' }) : h('span', { class: 'stke' }, m.txt), h('small', {}, ago(m.t)));
  const mine = m.a === S.me, body = m.kind === 'image' ? h('img', { src: mu(m.media), loading: 'lazy', alt: '' }) : m.kind === 'video' ? h('video', { src: mu(m.media), controls: true, playsinline: true, preload: 'metadata' }) : m.kind === 'audio' ? h('audio', { src: mu(m.media), controls: true }) : m.txt;
  return h('div', { class: 'bub ' + (mine ? 'me' : 'ot') }, body, h('small', {}, ago(m.t)));
}
const pollChat = async () => {
  clearTimeout(ctimer); if (!S.peer || location.hash !== '#chat') return;
  try {
    const { msgs } = await S.api('/api/s/hist?with=' + S.peer + '&after=' + S.after), box = $('#msgs');
    if (msgs.length) { const near = box.scrollHeight - box.scrollTop - box.clientHeight < 80; msgs.forEach((m) => { box.append(bubble(m)); S.after = m.id; }); if (near || S.after === msgs[msgs.length - 1].id) box.scrollTop = box.scrollHeight; }
  } catch { /* coba lagi */ }
  ctimer = setTimeout(pollChat, document.hidden ? 8000 : 2500);
};
const sendText = guard(async () => { const t = S.ci.value.trim(); if (!t) return; S.ci.value = ''; await post('send', { to: S.peer, kind: 'text', txt: t }); pollChat(); });
let rec = null, chunks = [];
async function recToggle() {
  if (rec) { rec.stop(); return; }
  const st = await navigator.mediaDevices.getUserMedia({ audio: true }); chunks = []; rec = new MediaRecorder(st);
  rec.ondataavailable = (e) => chunks.push(e.data);
  rec.onstop = guard(async () => { st.getTracks().forEach((t) => t.stop()); S.mic.classList.remove('rec'); const b = new Blob(chunks, { type: rec.mimeType }); rec = null; if (b.size < 1500) return; const m = await upload(b); await post('send', { to: S.peer, kind: 'audio', media: m.key }); pollChat(); });
  rec.start(); S.mic.classList.add('rec'); toast('Merekam… tekan mic lagi untuk kirim');
}

/* ---- Telepon & video call (WebRTC, sinyal lewat server) ---- */
let pc = null, ls = null, peer = '', cand = [], sigAfter = 0;
const sig = (d, to = peer) => post('sig', { to, d: JSON.stringify(d) });
async function setupPC(video) {
  const { ice } = await S.api('/api/s/ice');
  pc = new RTCPeerConnection({ iceServers: ice }); cand = [];
  pc.onicecandidate = (e) => e.candidate && sig({ t: 'ice', c: e.candidate }).catch(() => {});
  pc.ontrack = (e) => { S.rv.srcObject = e.streams[0]; };
  pc.onconnectionstatechange = () => { $('#cinfo').textContent = { connected: 'Tersambung · ' + peer, failed: '' }[pc?.connectionState] ?? 'Menghubungkan…'; if (pc && ['failed', 'closed'].includes(pc.connectionState)) endCall(false); };
  try { ls = await navigator.mediaDevices.getUserMedia({ audio: true, video: video ? { facingMode: 'user' } : false }); } catch (e) { pc.close(); pc = null; throw new Error('Izin mikrofon/kamera diperlukan.'); }
  S.lv.srcObject = ls; S.lv.style.display = video ? '' : 'none'; ls.getTracks().forEach((t) => pc.addTrack(t, ls));
  S.ov.classList.remove('hidden'); $('#cinfo').textContent = 'Memanggil ' + peer + '…';
}
async function startCall(video) {
  if (pc) return; peer = S.peer; await setupPC(video);
  const o = await pc.createOffer(); await pc.setLocalDescription(o); await sig({ t: 'offer', sdp: o.sdp, v: video });
  setTimeout(() => { if (pc && pc.connectionState !== 'connected') { toast('Tidak diangkat'); endCall(true); } }, 45000);
}
function endCall(send) {
  if (send && peer) sig({ t: 'bye' }).catch(() => {});
  pc?.close(); ls?.getTracks().forEach((t) => t.stop()); pc = ls = null; peer = ''; S.ov.classList.add('hidden'); S.ring.classList.add('hidden'); S.rv.srcObject = null;
}
async function onSig(s) {
  let d; try { d = JSON.parse(s.d); } catch { return; }
  if (d.t === 'offer') {
    if (pc || !S.ring.classList.contains('hidden')) { sig({ t: 'bye' }, s.a).catch(() => {}); return; }
    S.ring.replaceChildren(av(s.a, 1), h('b', {}, s.a), h('p', { class: 'mut' }, d.v ? 'Video call masuk…' : 'Telepon masuk…'), h('div', { class: 'row' },
      h('button', { class: 'btn', type: 'button', onclick: guard(async () => {
        S.ring.classList.add('hidden'); peer = s.a; await setupPC(d.v);
        await pc.setRemoteDescription({ type: 'offer', sdp: d.sdp }); cand.splice(0).forEach((c) => pc.addIceCandidate(c));
        const a = await pc.createAnswer(); await pc.setLocalDescription(a); await sig({ t: 'answer', sdp: a.sdp });
      }) }, 'Angkat'), h('button', { class: 'btn ghost', type: 'button', onclick: () => { S.ring.classList.add('hidden'); sig({ t: 'bye' }, s.a).catch(() => {}); } }, 'Tolak')));
    S.ring.classList.remove('hidden'); S.ring.dataset.from = s.a;
  } else if (d.t === 'answer' && pc && s.a === peer) { await pc.setRemoteDescription({ type: 'answer', sdp: d.sdp }); cand.splice(0).forEach((c) => pc.addIceCandidate(c)); }
  else if (d.t === 'ice') { if (pc?.remoteDescription) pc.addIceCandidate(d.c).catch(() => {}); else cand.push(d.c); }
  else if (d.t === 'bye') { if (pc && s.a === peer) endCall(false); else if (S.ring.dataset.from === s.a) S.ring.classList.add('hidden'); }
}
async function sigLoop() {
  if (!tok()) { S.loop = false; return; }
  if (!document.hidden || pc) { try { const { sigs } = await S.api('/api/s/sigpoll?after=' + sigAfter); for (const s of sigs) { sigAfter = s.id; await onSig(s); } } catch { /* abaikan */ } }
  setTimeout(sigLoop, pc ? 1000 : 5000);
}

/* ---- Profil ala IG: grid foto/video, pengikut, centang biru ---- */
const openProfile = guard(async (n) => {
  const u = await S.api('/api/s/profile?u=' + encodeURIComponent(n)), me = u.name === S.me;
  const close = () => ov.remove(), ov = h('div', { class: 'prof' });
  const view = (p) => { const v = h('div', { class: 'pview', onclick: () => v.remove() }, p.kind === 'video' ? h('video', { src: mu(p.media), controls: true, autoplay: true, playsinline: true }) : h('img', { src: mu(p.media), alt: '' }), p.txt && h('p', {}, p.txt)); document.body.append(v); };
  const f = h('button', { class: 'btn' + (u.fol ? ' ghost' : ''), type: 'button', onclick: guard(async () => { await post('follow', { to: u.name, on: !u.fol }); close(); openProfile(n); loadFeed(); }) }, u.fol ? 'Mengikuti' : 'Ikuti');
  ov.append(h('div', { class: 'psheet' }, h('button', { class: 'btn ghost sm2 pclose', type: 'button', 'aria-label': 'Tutup', onclick: close }, I('x')), av(u.name, 1),
    h('h3', { class: 'pn' }, u.name, u.v && VB()), h('p', { class: 'mut', style: 'margin:0;text-align:center' }, u.role === 'owner' ? 'Owner' : u.role === 'admin' ? 'Admin' : ''),
    h('div', { class: 'stats' }, ...[[u.n, 'postingan'], [u.fans, 'pengikut'], [u.fing, 'mengikuti']].map(([a, l]) => h('div', {}, h('b', {}, String(a)), h('small', { class: 'mut' }, l)))),
    !me && h('div', { class: 'row' }, f, h('button', { class: 'btn ghost', type: 'button', onclick: () => { close(); openChat(u.name); } }, I('msg'), 'Chat')),
    me && !u.v && h('div', { class: 'note' }, 'Centang biru otomatis di 1.000 pengikut. Kurang ' + (1000 - u.fans) + ' lagi.'),
    h('div', { class: 'grid' }, u.posts.length ? u.posts.map((p) => h('button', { class: 'gi', type: 'button', onclick: () => view(p) }, p.kind === 'video' ? h('video', { src: mu(p.media) + '#t=0.1', preload: 'metadata', muted: true }) : h('img', { src: mu(p.media), loading: 'lazy', alt: '' }), p.kind === 'video' && h('i', { class: 'pl' }, '▶'))) : h('div', { class: 'note', style: 'grid-column:1/-1' }, 'Belum ada foto atau video.'))));
  document.body.append(ov);
});

/* ---- Stiker: emoji besar bawaan + stiker buatan sendiri dari gambar ---- */
const EMO = '😀 😂 🤣 🥹 😍 😘 😎 🤩 🥳 😭 😡 🥶 🤯 🫡 🤝 👍 👎 👏 🙏 💪 🔥 💯 ❤️ 💔 🎉 🎂 🌹 ☕ 🍕 🍔 🍜 ⚽ 🎮 🎵 💸 🚀 ✨ 😴 🤔 🙄 😅 😇 🥰 😤 👀 🫶 🤡 💀 🙈'.split(' ');
const sendStk = guard(async (b) => { await post('send', { to: S.peer, kind: 'sticker', ...b }); S.pk.classList.add('hidden'); pollChat(); });
async function makeSticker(f) {
  const bm = await createImageBitmap(f), k = Math.min(1, 512 / Math.max(bm.width, bm.height)), c = document.createElement('canvas');
  c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k); c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
  const blob = await new Promise((r) => c.toBlob(r, 'image/webp', 0.9));
  await post('sticker/add', { media: (await upload(blob)).key }); toast('Stiker ditambahkan');
}
async function togglePicker() {
  const open = S.pk.classList.toggle('hidden'); if (open) return;
  const { stickers } = await S.api('/api/s/stickers'), add = h('input', { type: 'file', accept: 'image/*', hidden: true });
  add.onchange = guard(async () => { if (add.files[0]) { await makeSticker(add.files[0]); S.pk.classList.add('hidden'); togglePicker(); } });
  S.pk.replaceChildren(
    h('div', { class: 'pgrid' }, ...EMO.map((e) => h('button', { type: 'button', class: 'pe', onclick: () => sendStk({ txt: e }) }, e))),
    h('div', { class: 'pgrid' }, h('label', { class: 'btn ghost padd' }, I('plus'), 'Buat stiker', add),
      ...stickers.map((t) => h('div', { class: 'ps' }, h('button', { type: 'button', onclick: () => sendStk({ media: t.media }) }, h('img', { src: mu(t.media), alt: 'stiker', loading: 'lazy' })),
        h('button', { type: 'button', class: 'px', 'aria-label': 'Hapus stiker', onclick: guard(async () => { await post('sticker/del', { id: t.id }); S.pk.classList.add('hidden'); togglePicker(); }) }, '×')))));
}
