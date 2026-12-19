import { initTools200 } from './tools200.js';
import { initProfile } from './profile.js';
import { initSocial, SOCIAL_TABS } from './social.js';
import { moodStep, moodLabel } from './mood.js';
import { initChatPlus, addChips, emojify, emojiOnly, setHeader, tick } from './chatplus.js';
import { reply as novaReply } from './nova-brain.js';
import './style.css';
import { upscaleImage } from './upscale.js';

const $ = (s) => document.querySelector(s);
const ic = (n) => {
  const NS = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'i');
  const u = document.createElementNS(NS, 'use'); u.setAttribute('href', '#i-' + n); s.appendChild(u); return s;
};
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch { /* abaikan */ } },
};
const jget = (k, d) => { try { return JSON.parse(store.get(k)) || d; } catch { return d; } };
function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2800); }
function say(el, t, cls) { el.classList.remove('hidden'); el.textContent = t; el.className = 'note' + (cls ? ' ' + cls : ''); }
function saveBlob(name, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }

/* ---------- API + login ---------- */
const token = () => store.get('nova:token') || '';
const me = () => store.get('nova:user') || 'tamu';
async function api(path, opt = {}) {
  const r = await fetch(path, { ...opt, headers: { ...(opt.headers || {}), authorization: 'Bearer ' + token() } });
  let j = {}; try { j = await r.json(); } catch { /* bukan JSON */ }
  if (r.status === 401 && token()) { logout(); throw new Error('Sesi habis, silakan login lagi.'); }
  if (!r.ok) throw new Error(j.error || 'Permintaan gagal (' + r.status + ').');
  return j;
}
function logout() { store.del('nova:token'); $('#app').classList.add('hidden'); $('#login').classList.remove('hidden'); $('#pw').value = ''; }
function enter(u, role = 'user') {
  store.set('nova:user', u);
  $('#login').classList.add('hidden'); $('#app').classList.remove('hidden'); $('#who').textContent = u;
  initProfile(api, u); initSocial(api, u, role); showTab(location.hash.slice(1) || 'home'); renderHist(); initPreset(); initChat();
}
$('#lgo').onclick = async () => {
  const u = $('#usr').value.trim(), p = $('#pw').value, e = $('#lerr'), b = $('#lgo');
  if (!u || !p) { e.textContent = 'Isi username dan password.'; return; }
  b.disabled = true; e.textContent = '';
  try {
    const r = await fetch('/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: u, password: p, register: regMode }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Login gagal. Pastikan server API berjalan.');
    store.set('nova:token', j.token); enter(j.user, j.role);
  } catch (err) { e.textContent = err.message; }
  b.disabled = false;
};
['#usr', '#pw'].forEach((i) => $(i).addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#lgo').click(); }));
$('#out').onclick = logout;
let regMode = false;
$('#lreg').onclick = () => {
  regMode = !regMode;
  $('#lgo').textContent = regMode ? 'Buat akun' : 'Masuk';
  $('#lreg').textContent = regMode ? 'Sudah punya akun? Masuk' : 'Belum punya akun? Daftar';
  $('#lerr').textContent = '';
};

/* ---------- tab ---------- */
const TABS = [...SOCIAL_TABS, 'preset', 'foto', 'bypass', 'dl', 'ai', 'tools', 'hist'];
function showTab(t) {
  if (!TABS.includes(t)) t = 'home';
  document.querySelectorAll('section.pane').forEach((s) => s.classList.toggle('on', s.id === 'p-' + t));
  document.querySelectorAll('#nav button').forEach((b) => b.classList.toggle('on', b.dataset.go === t));
  if (location.hash.slice(1) !== t) history.replaceState(null, '', '#' + t);
  scrollTo(0, 0);
}
document.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => showTab(b.dataset.go)));
addEventListener('hashchange', () => { if (!$('#app').classList.contains('hidden')) showTab(location.hash.slice(1)); });

/* ---------- Radar Preset ---------- */
let byKey = true, lastVideos = [], presetReady = false;
function setMode(k) {
  byKey = k; $('#mKey').classList.toggle('on', k); $('#mLink').classList.toggle('on', !k);
  $('#pin').placeholder = k ? 'contoh: jedag jedug 5mb preset xml' : 'https://... atau tempel teks pesan';
}
$('#mKey').onclick = () => setMode(true);
$('#mLink').onclick = () => setMode(false);
function liText(t) { const li = document.createElement('li'); li.textContent = t; return li; }
function linkRow(x) {
  const li = document.createElement('li'), s = document.createElement('span');
  s.textContent = x.fmt + ' · ' + x.url;
  const c = document.createElement('button'); c.className = 'btn ghost'; c.style.padding = '8px 10px'; c.setAttribute('aria-label', 'Salin'); c.appendChild(ic('copy'));
  c.onclick = () => navigator.clipboard.writeText(x.url).then(() => toast('Tersalin'));
  const o = document.createElement('a'); o.className = 'btn ghost'; o.style.padding = '8px 10px'; o.href = x.url; o.target = '_blank'; o.rel = 'noopener noreferrer'; o.setAttribute('aria-label', 'Buka'); o.appendChild(ic('link'));
  const box = document.createElement('div'); box.style.cssText = 'display:flex;gap:6px'; box.append(c, o);
  li.append(s, box); return li;
}
function showVideos() {
  const ul = $('#pres'); ul.innerHTML = '';
  if (!lastVideos.length) { ul.appendChild(liText('Video tidak ditemukan. Coba kata kunci lain.')); return; }
  lastVideos.forEach((v) => {
    const li = document.createElement('li'), s = document.createElement('span');
    s.textContent = '@' + v.author + ' · ' + v.title.slice(0, 90);
    const b = document.createElement('button'); b.className = 'btn'; b.style.padding = '8px 12px'; b.append(ic('target'), document.createTextNode('Pindai'));
    b.onclick = () => scan(v.url, true);
    li.append(s, b); ul.appendChild(li);
  });
}
async function scan(q, fromList) {
  const ul = $('#pres'), st = $('#pstat'); ul.innerHTML = ''; say(st, 'Memindai caption dan komentar…');
  try {
    const j = await api('/api/preset?mode=link&q=' + encodeURIComponent(q));
    say(st, j.items.length ? 'Ditemukan ' + j.items.length + ' tautan' + (j.comments ? ' (caption + ' + j.comments + ' komentar dipindai).' : '.') : 'Tidak ada tautan preset di caption/komentar video ini.', j.items.length ? 'ok' : '');
    j.items.forEach((x) => ul.appendChild(linkRow(x)));
    if (fromList && lastVideos.length) { const li = document.createElement('li'), b = document.createElement('button'); b.className = 'btn ghost'; b.textContent = 'Kembali ke daftar video'; b.onclick = showVideos; li.appendChild(b); ul.appendChild(li); }
  } catch (e) { say(st, e.message, 'bad'); }
}
async function runSearch() {
  const q = $('#pin').value.trim(), btn = $('#psearch'), st = $('#pstat');
  if (!q) { toast('Isi dulu kolom pencarian'); return; }
  if (!byKey) return scan(q, false);
  btn.disabled = true; $('#pres').innerHTML = ''; say(st, 'Mencari video…');
  try {
    const j = await api('/api/preset?mode=search&q=' + encodeURIComponent(q));
    lastVideos = j.videos; st.classList.add('hidden'); showVideos();
  } catch (e) { say(st, e.message, 'bad'); }
  btn.disabled = false;
}
$('#psearch').onclick = runSearch;
$('#pin').addEventListener('keydown', (e) => { if (e.key === 'Enter') runSearch(); });
async function initPreset() {
  if (presetReady) return; presetReady = true;
  let meta = { kata_kunci: [], koleksi: [] };
  try { meta = await (await fetch('/presets.json')).json(); } catch { /* pakai default */ }
  const chips = $('#chips'); chips.innerHTML = '';
  meta.kata_kunci.forEach((k) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = k; b.onclick = () => { setAiNote(true); $('#pin').value = k; runSearch(); }; chips.appendChild(b); });
  const kol = $('#pkol'); kol.innerHTML = '';
  if (!meta.koleksi.length) kol.appendChild(liText('Belum ada preset di koleksi. Tambahkan lewat file public/presets.json.'));
  meta.koleksi.forEach((x) => kol.appendChild(linkRow({ fmt: x.fmt || 'Link', url: x.url })));
  if (meta.kata_kunci[0]) { $('#pin').value = meta.kata_kunci[0]; runSearch(); } // hasil langsung muncul
}

/* ---------- Foto HD (AI) ---------- */
let outBlob = null, srcName = 'foto', busy = false;
$('#fin').onchange = async (e) => {
  const f = e.target.files[0]; if (!f || busy) return;
  if (f.size > 15 * 1024 * 1024) { toast('Maksimal 15 MB'); return; }
  srcName = f.name.replace(/\.[^.]+$/, '');
  const img = new Image();
  img.onerror = () => toast('Gambar tidak bisa dibaca');
  img.onload = async () => {
    busy = true; $('#fwrap').classList.add('hidden'); $('#fbar').classList.remove('hidden'); $('#ffill').style.width = '0';
    const st = $('#fstat');
    try {
      const r = await upscaleImage(img, $('#fmodel').value, (p) => { $('#ffill').style.width = Math.round(p * 100) + '%'; }, (t) => say(st, t));
      const copyTo = (src, dst) => { dst.width = src.width; dst.height = src.height; dst.getContext('2d').drawImage(src, 0, 0); };
      copyTo(r.after, $('#cHD')); copyTo(r.before, $('#cOrig'));
      $('#fwrap').classList.remove('hidden'); setSlide(50);
      say(st, (r.ai ? 'AI selesai: ' : 'Mode cadangan (AI gagal dimuat): ') + img.naturalWidth + '×' + img.naturalHeight + ' → ' + r.after.width + '×' + r.after.height + ' px' + (r.resized ? '. Foto diperkecil dulu agar muat di memori.' : '.'), r.ai ? 'ok' : 'bad');
      r.after.toBlob((b) => { outBlob = b; pushHist(img, r.after.width, r.after.height); }, 'image/png');
    } catch (err) { say(st, 'Gagal memproses: ' + err.message, 'bad'); }
    $('#fbar').classList.add('hidden'); busy = false; URL.revokeObjectURL(img.src);
  };
  img.src = URL.createObjectURL(f);
};
function setSlide(v) { $('#tl').style.clipPath = 'inset(0 ' + (100 - v) + '% 0 0)'; $('#hnd').style.left = v + '%'; }
$('#slide').oninput = (e) => setSlide(+e.target.value);
$('#fdl').onclick = () => { if (outBlob) saveBlob(srcName + '-hd.png', outBlob); };
$('#fclr').onclick = () => { $('#fwrap').classList.add('hidden'); $('#fin').value = ''; $('#fstat').classList.add('hidden'); };

/* ---------- Histori ---------- */
function pushHist(img, W, H) {
  const t = document.createElement('canvas'), s = 120 / Math.max(img.naturalWidth, img.naturalHeight);
  t.width = Math.round(img.naturalWidth * s); t.height = Math.round(img.naturalHeight * s);
  t.getContext('2d').drawImage(img, 0, 0, t.width, t.height);
  const k = 'nova:hist:' + me(), l = jget(k, []);
  l.unshift({ n: srcName, d: Date.now(), r: W + '×' + H, t: t.toDataURL('image/jpeg', 0.7) });
  store.set(k, JSON.stringify(l.slice(0, 12))); renderHist();
}
function renderHist() {
  const box = $('#hist'); box.innerHTML = ''; const l = jget('nova:hist:' + me(), []);
  if (!l.length) { const p = document.createElement('p'); p.className = 'mut'; p.textContent = 'Belum ada hasil. Proses foto di menu Foto HD.'; box.appendChild(p); return; }
  l.forEach((x) => {
    const d = document.createElement('div'), im = document.createElement('img'); im.alt = x.n;
    im.src = String(x.t).startsWith('data:image/') ? x.t : '';
    const a = document.createElement('b'); a.textContent = x.n;
    const b = document.createElement('div'); b.className = 'mut'; b.textContent = x.r + ' · ' + new Date(x.d).toLocaleDateString('id-ID');
    d.append(im, a, b); box.appendChild(d);
  });
}
$('#hclr').onclick = () => { store.del('nova:hist:' + me()); renderHist(); };

/* ---------- Upload HD (render ulang di browser) ---------- */
let vfile = null;
$('#vin').onchange = (e) => {
  const f = e.target.files[0]; if (!f) return;
  if (f.size > 300 * 1024 * 1024) { toast('Maksimal 300 MB'); return; }
  vfile = f; const v = document.createElement('video'); v.preload = 'metadata';
  v.onloadedmetadata = () => {
    const w = v.videoWidth, h = v.videoHeight, r = w / h, okR = Math.abs(r - 9 / 16) < 0.02;
    const box = $('#vinfo'); box.classList.remove('hidden'); box.innerHTML = '';
    [[f.name + ' (' + (f.size / 1048576).toFixed(1) + ' MB)', 1], ['Resolusi ' + w + '×' + h, Math.max(w, h) >= 1920], [okR ? 'Rasio 9:16 sesuai' : 'Rasio ' + r.toFixed(2) + ' (bukan 9:16)', okR], ['Durasi ' + v.duration.toFixed(1) + ' dtk', 1]]
      .forEach((x) => { const p = document.createElement('div'); p.textContent = x[0]; p.className = x[1] ? 'ok' : 'bad'; box.appendChild(p); });
    $('#vgo').disabled = false; URL.revokeObjectURL(v.src);
  };
  v.onerror = () => toast('Video tidak bisa dibaca browser ini');
  v.src = URL.createObjectURL(f);
};
$('#vgo').onclick = async () => {
  const m = document.querySelector('input[name=m]:checked').value, res = $('#vres'), btn = $('#vgo');
  if (!window.MediaRecorder) { say(res, 'Browser ini tidak mendukung perekaman video. Pakai Chrome.', 'bad'); return; }
  btn.disabled = true; say(res, 'Memproses… biarkan tab tetap terbuka.'); $('#vbar').classList.remove('hidden'); $('#vfill').style.width = '0';
  const v = document.createElement('video'); v.src = URL.createObjectURL(vfile); v.playsInline = true; v.preload = 'auto';
  try {
    await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = no; });
    const cv = document.createElement('canvas'); cv.width = v.videoWidth; cv.height = v.videoHeight;
    const x = cv.getContext('2d', { alpha: false }), fps = m === 'smooth' ? 60 : 30, stream = cv.captureStream(fps);
    try {
      const ac = new (window.AudioContext || window.webkitAudioContext)(), src = ac.createMediaElementSource(v), dst = ac.createMediaStreamDestination();
      src.connect(dst); dst.stream.getAudioTracks().forEach((t) => stream.addTrack(t)); await ac.resume();
    } catch { /* tanpa audio */ }
    const types = ['video/mp4;codecs=avc1', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    const mt = types.find((t) => MediaRecorder.isTypeSupported(t)) || '', ext = mt.startsWith('video/mp4') ? 'mp4' : 'webm';
    const rec = new MediaRecorder(stream, { mimeType: mt || undefined, videoBitsPerSecond: m === 'ultra' ? 40e6 : 25e6 }), parts = [];
    rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
    const done = new Promise((r) => (rec.onstop = r));
    const draw = () => {
      if (v.ended || rec.state === 'inactive') return;
      x.drawImage(v, 0, 0, cv.width, cv.height); $('#vfill').style.width = Math.min(100, (v.currentTime / v.duration) * 100) + '%';
      v.requestVideoFrameCallback ? v.requestVideoFrameCallback(draw) : requestAnimationFrame(draw);
    };
    v.onended = () => { x.drawImage(v, 0, 0, cv.width, cv.height); setTimeout(() => rec.stop(), 250); };
    rec.start(1000); await v.play(); draw(); await done;
    $('#vfill').style.width = '100%';
    const blob = new Blob(parts, { type: mt || 'video/webm' });
    res.innerHTML = ''; res.className = 'note';
    const p = document.createElement('div'); p.className = 'ok';
    p.textContent = 'Selesai: ' + (blob.size / 1048576).toFixed(1) + ' MB (' + ext.toUpperCase() + ', ' + fps + ' fps). ' + (m === 'smooth' ? 'Unggah dengan privasi "Only Me" dulu.' : 'Siap diunggah.');
    const b = document.createElement('button'); b.className = 'btn'; b.style.marginTop = '10px'; b.append(ic('down'), document.createTextNode('Download hasil'));
    b.onclick = () => saveBlob(vfile.name.replace(/\.[^.]+$/, '') + '-hd.' + ext, blob);
    res.append(p, b);
  } catch { say(res, 'Gagal memproses video. Coba MP4 (H.264) di Chrome.', 'bad'); }
  URL.revokeObjectURL(v.src); btn.disabled = false;
};

/* ---------- Download TikTok ---------- */
$('#dpaste').onclick = async () => { try { $('#din').value = await navigator.clipboard.readText(); } catch { toast('Izin clipboard ditolak'); } };
const dlUrl = (u, n) => '/api/dl?u=' + encodeURIComponent(u) + '&n=' + encodeURIComponent(n) + '&t=' + encodeURIComponent(token());
function dlBtn(icon, label, u, name) {
  const a = document.createElement('a'); a.className = 'btn'; a.href = dlUrl(u, name); a.setAttribute('download', name);
  a.append(ic(icon), document.createTextNode(label)); return a;
}
$('#dgo').onclick = async () => {
  const url = $('#din').value.trim(), out = $('#dres'), b = $('#dgo'); out.innerHTML = '';
  if (!/^https?:\/\//.test(url)) { say($('#dmsg'), 'Tempel link TikTok yang valid (diawali https://).', 'bad'); return; }
  b.disabled = true; say($('#dmsg'), 'Mengambil video…');
  try {
    const d = await api('/api/tiktok?url=' + encodeURIComponent(url));
    $('#dmsg').classList.add('hidden');
    const t = document.createElement('div'); t.className = 'vthumb';
    if (/^https:\/\//.test(d.cover)) { const im = document.createElement('img'); im.src = d.cover; im.alt = ''; t.appendChild(im); }
    const tx = document.createElement('div'); const bt = document.createElement('b'); bt.textContent = d.author ? '@' + d.author : 'Video';
    const cp = document.createElement('div'); cp.className = 'mut'; cp.textContent = (d.title || '').slice(0, 120); tx.append(bt, cp); t.appendChild(tx);
    const row = document.createElement('div'); row.className = 'row';
    const base = 'nova-' + Date.now();
    if (d.hd) row.appendChild(dlBtn('film', 'Video HD', d.hd, base + '-hd.mp4'));
    if (d.video) row.appendChild(dlBtn('down', 'Video SD', d.video, base + '.mp4'));
    if (d.music) row.appendChild(dlBtn('music', 'MP3', d.music, base + '.mp3'));
    out.append(t, row);
    if (d.images.length) {
      const r2 = document.createElement('div'); r2.className = 'row';
      d.images.forEach((u, i) => r2.appendChild(dlBtn('img', 'Foto ' + (i + 1), u, base + '-' + (i + 1) + '.jpg')));
      out.append(r2);
    }
  } catch (e) { say($('#dmsg'), e.message, 'bad'); }
  b.disabled = false;
};



/* ---------- Caylin AI (chat) ---------- */
let chat = [], chatBusy = false;
const chatKey = () => 'nova:chat:' + me();
const HELLO = 'Halo, aku Caylin! Kamu bisa ngobrol santai, curhat, tanya cara pakai tools, atau minta caption dan ide konten. Bisa juga tanya soal sekolah, atau ajari aku: "ajari: pertanyaan = jawaban". Mau mulai dari mana?';
const jam = () => new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
function bubble(role, text, t = jam()) { const d = document.createElement('div'); d.className = 'msg ' + role; d.dataset.t = t ? t + (role === 'me' ? ' ✓✓' : '') : ''; d.textContent = text; const c = $('#chat'); c.appendChild(d); c.scrollTop = c.scrollHeight; return d; }
function initChat() {
  initChatPlus();
  chat = jget(chatKey(), []); const c = $('#chat'); c.innerHTML = ''; addChips(c);
  bubble('ai', HELLO); chat.forEach((m) => bubble(m.role === 'user' ? 'me' : 'ai', m.content, m.t || ''));
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// Mesin Caylin buatan sendiri: jalan di browser.
async function askLocal(out, me) {
  const last = chat[chat.length - 1].content;
  const got = moodStep(last, () => emojiOnly(last) || emojify(novaReply(chat), last));
  await wait(450 + Math.min(900, got.length * 6));
  setHeader(moodLabel()); tick(me, 3);
  for (let i = 0; i < got.length; i += 4) { out.textContent = got.slice(0, i + 4); $('#chat').scrollTop = $('#chat').scrollHeight; await wait(12); }
  out.textContent = got;
  return got;
}

async function sendChat(text) {
  text = (text || '').trim(); if (!text || chatBusy) return;
  chatBusy = true; $('#asend').disabled = true; $('#ain').value = '';
  chat.push({ role: 'user', content: text }); const me = bubble('me', text); tick(me, 1); setTimeout(() => tick(me, 2), 350);
  setHeader('sedang mengetik…');
  const out = bubble('ai', '…'); out.classList.add('typing'); out.innerHTML = '<i class="dots"><b></b><b></b><b></b></i>'; let got = '';
  try {
    got = await askLocal(out, me); out.classList.remove('typing');
    chat.push({ role: 'assistant', content: got }); store.set(chatKey(), JSON.stringify(chat.slice(-30)));
  } catch (e) { setHeader(moodLabel()); out.textContent = e.message || 'Maaf, ada yang error. Coba kirim ulang.'; out.style.color = 'var(--err)'; chat.pop(); }
  chatBusy = false; $('#asend').disabled = false; $('#ain').focus();
}
$('#asend').onclick = () => sendChat($('#ain').value);
$('#ain').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat($('#ain').value); } });
$('#aclr').onclick = () => { store.del(chatKey()); chat = []; initChat(); };

/* ---------- Tools tambahan ---------- */
$('#tchips').onclick = (e) => {
  const b = e.target.closest('button'); if (!b) return;
  [...$('#tchips').children].forEach((x) => x.classList.toggle('on', x === b));
  document.querySelectorAll('.tp').forEach((p) => p.classList.toggle('on', p.id === 't-' + b.dataset.t));
};
const loadImg = (f) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(f); });
const kb = (n) => (n / 1024 < 1024 ? (n / 1024).toFixed(0) + ' KB' : (n / 1048576).toFixed(2) + ' MB');

// kompres & ubah ukuran
let cfile = null;
$('#cin').onchange = (e) => { cfile = e.target.files[0] || null; $('#cgo').disabled = !cfile; if (cfile) say($('#cres'), cfile.name + ' (' + kb(cfile.size) + ')'); };
$('#cgo').onclick = async () => {
  try {
    const img = await loadImg(cfile), mw = +$('#cw').value, type = $('#cf').value;
    const k = mw && img.naturalWidth > mw ? mw / img.naturalWidth : 1, W = Math.round(img.naturalWidth * k), H = Math.round(img.naturalHeight * k);
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    if (type === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); }
    x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, W, H);
    c.toBlob((b) => {
      const ext = type.split('/')[1].replace('jpeg', 'jpg'), r = $('#cres'); r.classList.remove('hidden'); r.innerHTML = '';
      const t = document.createElement('div'); t.className = 'ok'; t.textContent = W + '×' + H + ' · ' + kb(cfile.size) + ' → ' + kb(b.size);
      const d = document.createElement('button'); d.className = 'btn'; d.style.marginTop = '10px'; d.append(ic('down'), document.createTextNode('Download'));
      d.onclick = () => saveBlob(cfile.name.replace(/\.[^.]+$/, '') + '-kompres.' + ext, b); r.append(t, d);
    }, type, +$('#cq').value / 100);
  } catch { say($('#cres'), 'Foto tidak bisa diproses.', 'bad'); }
};

// QR code
$('#qgo').onclick = async () => {
  const t = $('#qin').value.trim(); if (!t) { toast('Isi teks atau link dulu'); return; }
  try { const QR = (await import('qrcode')).default; await QR.toCanvas($('#qcv'), t, { width: 320, margin: 2 }); $('#qdl').disabled = false; } catch { toast('Gagal membuat QR'); }
};
$('#qdl').onclick = () => $('#qcv').toBlob((b) => saveBlob('qr-code.png', b));

// ambil frame video
let fUrl = null;
$('#fvin').onchange = (e) => {
  const f = e.target.files[0]; if (!f) return; if (fUrl) URL.revokeObjectURL(fUrl);
  fUrl = URL.createObjectURL(f); const v = $('#fvid'); v.src = fUrl; v.classList.remove('hidden'); $('#fgo').disabled = false; $('#fres').classList.add('hidden');
};
$('#fgo').onclick = () => {
  const v = $('#fvid'); if (!v.videoWidth) { toast('Video belum siap'); return; }
  const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0);
  c.toBlob((b) => { const r = $('#fres'); r.classList.remove('hidden'); r.innerHTML = ''; const t = document.createElement('div'); t.className = 'ok'; t.textContent = 'Frame ' + v.currentTime.toFixed(2) + ' dtk · ' + c.width + '×' + c.height;
    const d = document.createElement('button'); d.className = 'btn'; d.style.marginTop = '10px'; d.append(ic('down'), document.createTextNode('Download PNG')); d.onclick = () => saveBlob('frame-' + v.currentTime.toFixed(2) + '.png', b); r.append(t, d); }, 'image/png');
};

// video ke audio (WAV)
async function toWav(file) {
  const ac = new (window.AudioContext || window.webkitAudioContext)(); const a = await ac.decodeAudioData(await file.arrayBuffer()); ac.close();
  const ch = a.numberOfChannels, len = a.length, sr = a.sampleRate, dv = new DataView(new ArrayBuffer(44 + len * ch * 2));
  const ws = (o, s) => [...s].forEach((c, i) => dv.setUint8(o + i, c.charCodeAt(0)));
  ws(0, 'RIFF'); dv.setUint32(4, 36 + len * ch * 2, true); ws(8, 'WAVEfmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, ch, true);
  dv.setUint32(24, sr, true); dv.setUint32(28, sr * ch * 2, true); dv.setUint16(32, ch * 2, true); dv.setUint16(34, 16, true); ws(36, 'data'); dv.setUint32(40, len * ch * 2, true);
  const d = []; for (let c = 0; c < ch; c++) d.push(a.getChannelData(c)); let o = 44;
  for (let i = 0; i < len; i++) for (let c = 0; c < ch; c++) { const v = Math.max(-1, Math.min(1, d[c][i])); dv.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true); o += 2; }
  return new Blob([dv], { type: 'audio/wav' });
}
$('#ain2').onchange = async (e) => {
  const f = e.target.files[0]; if (!f) return; const r = $('#ares');
  if (f.size > 100 * 1024 * 1024) { say(r, 'Maksimal 100 MB.', 'bad'); return; }
  say(r, 'Mengekstrak audio…');
  try {
    const b = await toWav(f); r.innerHTML = ''; r.className = 'note';
    const t = document.createElement('div'); t.className = 'ok'; t.textContent = 'Selesai · ' + kb(b.size);
    const d = document.createElement('button'); d.className = 'btn'; d.style.marginTop = '10px'; d.append(ic('down'), document.createTextNode('Download WAV'));
    d.onclick = () => saveBlob(f.name.replace(/\.[^.]+$/, '') + '.wav', b); r.append(t, d);
  } catch { say(r, 'Audio tidak bisa dibaca. Pastikan videonya punya suara dan formatnya MP4/WEBM/MOV yang didukung browser.', 'bad'); }
};

// palet warna
$('#pin2').onchange = async (e) => {
  const f = e.target.files[0]; if (!f) return; const box = $('#sw'); box.innerHTML = '';
  try {
    const img = await loadImg(f), c = document.createElement('canvas'), s = 64 / Math.max(img.naturalWidth, img.naturalHeight);
    c.width = Math.max(1, Math.round(img.naturalWidth * s)); c.height = Math.max(1, Math.round(img.naturalHeight * s));
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height).data, cnt = new Map();
    for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 200) continue; const k = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4); cnt.set(k, (cnt.get(k) || 0) + 1); }
    const pick = [];
    [...cnt.entries()].sort((a, b) => b[1] - a[1]).forEach(([k]) => {
      const rgb = [((k >> 8) << 4) + 8, (((k >> 4) & 15) << 4) + 8, ((k & 15) << 4) + 8];
      if (pick.length < 6 && pick.every((q) => Math.hypot(q[0] - rgb[0], q[1] - rgb[1], q[2] - rgb[2]) > 60)) pick.push(rgb);
    });
    pick.forEach((rgb) => {
      const hex = '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
      const b = document.createElement('button'); b.type = 'button'; const i = document.createElement('i'); i.style.background = hex;
      const sp = document.createElement('span'); sp.textContent = hex; b.append(i, sp); b.onclick = () => navigator.clipboard.writeText(hex).then(() => toast('Tersalin ' + hex)); box.appendChild(b);
    });
    URL.revokeObjectURL(img.src);
  } catch { toast('Foto tidak bisa dibaca'); }
};

/* ---------- mulai ---------- */
(async () => {
  if (!token()) return;
  try { const r = await fetch('/api/login', { headers: { authorization: 'Bearer ' + token() } }); if (r.ok) { const j = await r.json(); enter(j.user, j.role); } else store.del('nova:token'); } catch { /* server tidak terjangkau */ }
})();

initTools200(document.querySelector('#p-tools .card'));
