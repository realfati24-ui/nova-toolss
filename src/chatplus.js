import { moodLabel } from './mood.js';
import { MODES, getMode, setMode } from './caylin-chat.js';
// Tambahan chat: emoji, status, tanda dibaca, indikator mengetik, dan reaksi.
const $ = (s) => document.querySelector(s);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const R = (...r) => r;
const CATS = [
  ['😀', 'Wajah', R([0x1F600, 0x1F64F], [0x1F910, 0x1F92F], [0x1F970, 0x1F97A], [0x263A, 0x263A], [0x2639, 0x2639], [0x1F4A4, 0x1F4A4])],
  ['👋', 'Orang & tangan', R([0x1F440, 0x1F450], [0x1F466, 0x1F487], [0x1F90C, 0x1F91F], [0x1F930, 0x1F93A], [0x1F9D0, 0x1F9DF], [0x1F4AA, 0x1F4AA], [0x270A, 0x270D], [0x261D, 0x261D], [0x1F645, 0x1F64F])],
  ['🐱', 'Hewan & alam', R([0x1F400, 0x1F43F], [0x1F980, 0x1F9AE], [0x1F300, 0x1F344], [0x1F490, 0x1F490], [0x1F4A7, 0x1F4A9], [0x2600, 0x2604], [0x2614, 0x2614], [0x26C4, 0x26C5])],
  ['🍔', 'Makanan', R([0x1F345, 0x1F37F], [0x1F32D, 0x1F32F], [0x1F950, 0x1F96F], [0x1F9C0, 0x1F9CB], [0x2615, 0x2615])],
  ['⚽', 'Aktivitas', R([0x1F380, 0x1F3CA], [0x1F3CF, 0x1F3D3], [0x1F3F8, 0x1F3F8], [0x1F93C, 0x1F93F], [0x1F94A, 0x1F94F], [0x26BD, 0x26BE], [0x1F3AE, 0x1F3AF])],
  ['🚗', 'Perjalanan', R([0x1F680, 0x1F6C5], [0x1F3E0, 0x1F3F0], [0x1F6D1, 0x1F6D5], [0x1F6F4, 0x1F6FA], [0x26F5, 0x26FA], [0x2708, 0x2708], [0x1F30D, 0x1F30F])],
  ['💡', 'Benda', R([0x1F4A1, 0x1F4FC], [0x1F50B, 0x1F52E], [0x1F550, 0x1F567], [0x1F5A5, 0x1F5A5], [0x231A, 0x231B], [0x23F0, 0x23F3], [0x260E, 0x260E], [0x2709, 0x2709], [0x2702, 0x2702], [0x1F3A4, 0x1F3A7])],
  ['❤️', 'Simbol', R([0x1F493, 0x1F49F], [0x1F90D, 0x1F90E], [0x1F9E1, 0x1F9E1], [0x1F5A4, 0x1F5A4], [0x2764, 0x2764], [0x1F4AF, 0x1F4AF], [0x1F500, 0x1F53D], [0x1F7E0, 0x1F7EB], [0x2705, 0x2705], [0x274C, 0x274E], [0x2753, 0x2757], [0x2795, 0x2797], [0x2B50, 0x2B55], [0x2728, 0x2728], [0x26A1, 0x26A1], [0x267B, 0x267B], [0x2660, 0x2668])],
];
const skip = /[\u{1F3FB}-\u{1F3FF}\u{1F1E6}-\u{1F1FF}\u{E0020}-\u{E007F}]/u;
function listFor(ranges) {
  const out = new Set();
  for (const [a, b] of ranges) for (let c = a; c <= b; c++) {
    const ch = String.fromCodePoint(c);
    if (skip.test(ch) || !/\p{Emoji}/u.test(ch)) continue;
    out.add(/\p{Emoji_Presentation}/u.test(ch) ? ch : ch + '\uFE0F');
  }
  return [...out];
}
function flags() {
  if (/Windows/i.test(navigator.userAgent)) return []; // Windows tidak punya gambar bendera
  let dn; try { dn = new Intl.DisplayNames(['id'], { type: 'region' }); } catch { return []; }
  const A = 0x1F1E6, out = [];
  for (let i = 0; i < 26; i++) for (let j = 0; j < 26; j++) {
    const code = String.fromCharCode(65 + i, 65 + j);
    let n; try { n = dn.of(code); } catch { continue; }
    if (n && n !== code) out.push(String.fromCodePoint(A + i, A + j));
  }
  return out;
}
const RECENT = 'nova:emoji';
const recent = () => { try { return JSON.parse(localStorage.getItem(RECENT) || '[]'); } catch { return []; } };
const remember = (e) => { try { localStorage.setItem(RECENT, JSON.stringify([e, ...recent().filter((x) => x !== e)].slice(0, 24))); } catch { /* abaikan */ } };
const STATUS = ['Lagi ngopi sambil nungguin chat kamu ☕', 'Hari ini mood-nya lagi ceria banget 🌸', 'Jangan lupa minum air putih ya 💧', 'Lagi belajar jadi teman ngobrol yang lebih seru ✨', 'Ngantuk, tapi demi kamu tetap online 😴', 'Ada yang mau tebak-tebakan? 🤔', 'Lagi dengerin lagu santai 🎶', 'Semangat ngeditnya hari ini! 🎬', 'Rebahan dulu sebentar 🛋️', 'Kucing oren lewat lagi di depan server 🐱', 'Habis hujan, adem banget 🌧️', 'Lagi pengen makan seblak 🍜', 'Tersenyum itu gratis, ayo coba 😊', 'Kalau capek, istirahat dulu ya 💕'];

const SERIUS = /\b(119|112)\b|prihatin|berat ya|sedih|maaf|capek|stres|takut|sakit|meninggal|kesepian/i;
const MAP = [[/😭|😢|🥺/, '🥺'], [/😂|🤣|😆/, '😂'], [/❤|💕|😍|🥰|😘/, '💕'], [/😎|🔥|🎉|🥳/, '🔥'], [/^(halo|hai|hi|selamat)/i, '👋'], [/makasih|sama-sama|senang bisa bantu/i, '🙏'], [/wkwk|ketawa|lucu/i, '😂'], [/caption|hashtag|hook/i, '✨'], [/foto/i, '📸'], [/video|tiktok|upload|download/i, '🎬'], [/makan|seblak|bakso|kopi/i, '😋'], [/tidur|ngantuk|rebahan/i, '😴'], [/kucing/i, '🐱'], [/semangat|keren|mantap/i, '💪'], [/cinta|pacar|jomblo/i, '💕'], [/hitung|=/i, '🧮']];
const ONLY = /^(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|\u200d|\ufe0f|\s)+$/u;

export function emojify(reply, userText = '') {
  if (SERIUS.test(reply) || /\p{Extended_Pictographic}/u.test(reply) || reply.length > 260 || reply.includes('\n\n')) return reply;
  const hit = MAP.find(([re]) => re.test(reply) || re.test(userText));
  const e = hit ? hit[1] : pick(['😊', '😄', '✨', '🙌', '😉']);
  const end = reply.replace(/\u2063/g, '');
  return end + ' ' + e;
}
const FEEL = [
  [/😭|😢|🥺|😞|😔/, ['Yah, kenapa nih 🥺 Mau cerita? Aku dengerin.', 'Sini sini 🤝 Ada apa? Cerita pelan-pelan aja.']],
  [/😂|🤣|😆|😹/, ['😂😂 wkwk, aku ikut ketawa! Ada apa sih?', 'Ngakak ya 🤣 Ceritain dong biar aku ikut!']],
  [/😡|😠|🤬|😤/, ['Waduh, kesel ya 😅 Kenapa? Sini cerita.']],
  [/❤|💕|😍|🥰|😘|💖|💗/, ['Aww 🥰💕 Makasih! Kamu lagi seneng banget ya?', '💕💕 Hatiku ikut hangat nih. Ada kabar baik?']],
  [/😴|🥱|😪/, ['Ngantuk ya 😴 Tidur dulu gih, jangan dipaksa.']],
  [/🤔|🧐/, ['Lagi mikirin apa nih 🤔 Sini, aku bantu mikir.']],
  [/😎|🔥|💪|🎉|🥳/, ['Wih keren! 🔥 Ada yang dirayain?']],
  [/👍|👌|🙌|👏/, ['Siap! 👍 Terus lanjut mau ngobrol apa?']],
  [/🙏/, ['Sama-sama 🙏😊 Ada lagi yang bisa kubantu?']],
  [/😅|😬|🙈/, ['Hehe 😅 Kenapa tuh? Ada yang bikin canggung?']],
  [/👋|🤝/, ['Haii 👋😄 Lagi apa nih?']],
  [/🍜|🍕|🍔|☕|🧋|🍚/, ['Wah, jadi laper 😋 Lagi makan apa tuh?']],
  [/💔/, ['Aduh, ikut sedih 🥺 Kamu nggak sendirian. Mau cerita kenapa?']],
];
export function emojiOnly(text) {
  if (!ONLY.test(text.trim())) return null;
  const hit = FEEL.find(([re]) => re.test(text));
  if (hit) return pick(hit[1]);
  const e = [...new Intl.Segmenter().segment(text.trim().replace(/\s/g, ''))][0].segment;
  return pick([`${e} wkwk, aku ikut! Lagi seneng ya?`, `Aku nangkep vibes ${e} nya! Terus terus?`]);
}

const today = () => new Date().toISOString().slice(0, 10);
const statusOf = () => STATUS[Math.floor(Date.now() / 864e5) % STATUS.length];
const seen = () => { try { return localStorage.getItem('nova:status') === today(); } catch { return true; } };

export function setHeader(text) { const s = $('.wahead .who span'); if (s) s.textContent = text; }
export function tick(msg, stage) { // 1 = terkirim, 2 = sampai, 3 = dibaca
  if (!msg) return;
  const t = (msg.dataset.t || '').replace(/\s?✓+$/, '');
  msg.dataset.t = t + (stage === 1 ? ' ✓' : ' ✓✓');
  msg.classList.toggle('read', stage === 3);
}

export function initChatPlus() {
  const card = $('#p-ai .wa'); if (!card || card.dataset.plus) return;
  card.dataset.plus = '1';
  const row = card.querySelector('.chatrow'), input = $('#ain');

  // Emoji
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'emobtn'; btn.textContent = '😊'; btn.setAttribute('aria-label', 'Pilih emoji');
  const panel = document.createElement('div'); panel.className = 'emopanel'; panel.hidden = true;
  const tabs = document.createElement('div'); tabs.className = 'emotabs';
  const grid = document.createElement('div'); grid.className = 'emogrid';
  panel.append(tabs, grid);
  const sets = [['🕘', 'Terakhir', null], ...CATS.map(([i, n, r]) => [i, n, r])];
  if (flags().length) sets.push(['🚩', 'Bendera', 'flags']);
  const cache = {};
  const show = (k) => {
    const [, , r] = sets[k];
    const list = k === 0 ? recent() : r === 'flags' ? (cache[k] ||= flags()) : (cache[k] ||= listFor(r));
    grid.replaceChildren(...(list.length ? list : ['·']).map((e) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = e; return b; }));
    grid.scrollTop = 0;
    [...tabs.children].forEach((t, i) => t.classList.toggle('on', i === k));
  };
  sets.forEach(([i, n], k) => { const t = document.createElement('button'); t.type = 'button'; t.textContent = i; t.title = n; t.onclick = () => show(k); tabs.appendChild(t); });
  row.before(panel); row.prepend(btn);
  btn.onclick = () => { panel.hidden = !panel.hidden; if (!panel.hidden) show(recent().length ? 0 : 1); };
  grid.onclick = (ev) => {
    if (ev.target.tagName !== 'BUTTON' || ev.target.textContent === '·') return;
    const e = ev.target.textContent, a = input.selectionStart ?? input.value.length, b = input.selectionEnd ?? a;
    input.value = input.value.slice(0, a) + e + input.value.slice(b);
    input.focus(); input.selectionStart = input.selectionEnd = a + e.length; remember(e);
  };

  // Pilihan peran
  const bar = document.createElement('div'); bar.className = 'modebar';
  const paint = () => [...bar.children].forEach((b) => b.classList.toggle('on', b.dataset.m === getMode()));
  Object.entries(MODES).forEach(([k, n]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.m = k; b.textContent = { teman: '🤝 ', sahabat: '😆 ', pacar: '💕 ', kakak: '😊 ' }[k] + n; bar.appendChild(b); });
  bar.onclick = (e) => {
    const k = e.target.dataset.m; if (!k) return;
    if (k === getMode()) return;
    const c = $('#chat'), d = document.createElement('div'); d.className = 'chip info';
    d.textContent = k === 'pacar' ? '💕 Mode Pacar: peran santai, bukan hubungan sungguhan. Caylin tetap bot ya.' : 'Mode ' + MODES[k] + ' aktif';
    setMode(k); c.appendChild(d); c.scrollTop = c.scrollHeight;
  };
  window.addEventListener('nova-mode', paint);
  window.addEventListener('nova-mood', () => setHeader(moodLabel()));

  // Header ala aplikasi pesan
  const head = card.querySelector('.wahead');
  head.innerHTML = '<img src="/caylin.jpg" alt="Foto Caylin"><div class="who"><b>Caylin</b><span>online</span></div><button type="button" class="more" aria-label="Menu">⋮</button><div class="menu" hidden><button type="button" data-a="status">Lihat status</button><button type="button" data-a="clear">Hapus obrolan</button></div>';
  head.after(bar); paint();
  setHeader(moodLabel());
  const menu = head.querySelector('.menu');
  head.querySelector('.more').onclick = () => { menu.hidden = !menu.hidden; };
  menu.onclick = (e) => { const a = e.target.dataset.a; menu.hidden = true; if (a === 'clear') $('#aclr').click(); if (a === 'status') head.querySelector('img').click(); };

  // Status
  const img = head.querySelector('img'); img.classList.toggle('ring', !seen()); img.style.cursor = 'pointer';
  const dlg = document.createElement('dialog'); dlg.className = 'stdlg';
  dlg.innerHTML = '<div class="stbar"></div><div class="sthead"><img src="/caylin.jpg" alt=""><div><b>Caylin</b><span></span></div></div><p class="sttext"></p><button type="button" class="btn ghost">Tutup</button>';
  document.body.appendChild(dlg);
  const close = () => { dlg.close(); try { localStorage.setItem('nova:status', today()); } catch { /* abaikan */ } img.classList.remove('ring'); };
  dlg.querySelector('button').onclick = close; dlg.onclick = (e) => { if (e.target === dlg) close(); };
  img.onclick = () => { dlg.querySelector('.sttext').textContent = statusOf(); dlg.querySelector('.sthead span').textContent = 'Hari ini · ' + new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }); dlg.showModal(); };

  // Reaksi: ketuk dua kali pada pesan
  $('#chat').addEventListener('dblclick', (e) => {
    const m = e.target.closest('.msg'); if (!m) return;
    const r = m.querySelector('.react'); if (r) return r.remove();
    const s = document.createElement('span'); s.className = 'react'; s.textContent = '❤️'; m.appendChild(s);
  });
}

// Penanda tanggal dan info di awal obrolan (dipanggil setiap obrolan dimuat ulang)
export function addChips(c) {
  const mk = (cls, t) => { const d = document.createElement('div'); d.className = 'chip ' + cls; d.textContent = t; return d; };
  c.append(mk('day', 'HARI INI'), mk('info', '🔒 Obrolan ini hanya tersimpan di perangkatmu. Caylin adalah bot buatan sendiri, jadi kadang jawabannya meleset. Coba ketik: ngambek dong, manja dong, jutek dong, atau semangat dong.'));
}
