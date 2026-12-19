import { schoolReply } from './nova-school.js';
import { chatReply } from './caylin-chat.js';
import { gibberish, ngawur, absurd } from './nova-ngawur.js';
// Caylin Brain: mesin chat buatan sendiri untuk NovaTools.
// Tanpa API key, tanpa unduh model, tanpa layanan luar. Jalan di browser maupun di server.
//
// Cara kerja:
//   1. Normalisasi teks (bahasa gaul -> baku, huruf kecil, tanpa tanda baca).
//   2. Pencocokan maksud (intent) dengan skor, toleran typo (fuzzy).
//   3. Konteks: ingat nama, topik terakhir, dan paham "lagi", "yang lain", "iya".
//   4. Generator: caption, hook, ide konten, kalkulator, estimasi ukuran video, dll.
//
// Menambah pengetahuan: tambah satu objek di INTENTS di bawah.

const rnd = (n) => Math.floor(Math.random() * n);
const pick = (a) => a[rnd(a.length)];
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = rnd(i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/* ---------------------------------------------------------------- normalisasi */
const SLANG = {
  gk: 'tidak', ga: 'tidak', gak: 'tidak', nggak: 'tidak', ngga: 'tidak', enggak: 'tidak', engga: 'tidak', tdk: 'tidak', tak: 'tidak', gabisa: 'tidak bisa',
  yg: 'yang', gmn: 'gimana', gmna: 'gimana', bagaimana: 'gimana', gimn: 'gimana', dgn: 'dengan', dg: 'dengan', utk: 'untuk', buat: 'untuk',
  bgt: 'banget', bngt: 'banget', sy: 'aku', saya: 'aku', aq: 'aku', gue: 'aku', gw: 'aku', ak: 'aku', km: 'kamu', kmu: 'kamu', lu: 'kamu', lo: 'kamu', anda: 'kamu',
  udh: 'sudah', udah: 'sudah', sdh: 'sudah', blm: 'belum', belom: 'belum', bs: 'bisa', jg: 'juga', trs: 'terus', dr: 'dari', hrs: 'harus', knp: 'kenapa', krn: 'karena', karna: 'karena',
  tp: 'tapi', plis: 'tolong', pls: 'tolong', tlg: 'tolong', tolongin: 'tolong', bantuin: 'bantu', dl: 'download', dwnld: 'download', unduh: 'download', donlod: 'download', donlot: 'download',
  vidio: 'video', vid: 'video', vidionya: 'video', fto: 'foto', pic: 'foto', gambar: 'foto', gbr: 'foto', pake: 'pakai', pakek: 'pakai', make: 'pakai', cmn: 'cuma', cm: 'cuma',
  lg: 'lagi', lgi: 'lagi', dong: '', deh: '', sih: '', nih: '', tuh: '', kok: '', yah: '', yaa: '', yaaa: '', kak: '', kakak: '', bang: '', bro: '', sis: '', min: '', admin: '',
  ok: 'oke', okey: 'oke', okeh: 'oke', yoi: 'iya', iyaa: 'iya', iyaaa: 'iya', iy: 'iya', yaudah: 'iya', gas: 'iya', gaskeun: 'iya', yuk: 'iya', ayo: 'iya', mau: 'iya', boleh: 'iya', sip: 'iya', y: 'iya', ya: 'iya',
  mksh: 'makasih', thx: 'makasih', thanks: 'makasih', thankyou: 'makasih', tengkyu: 'makasih', trims: 'makasih', terimakasih: 'makasih',
  hbd: 'ulang tahun', mnrt: 'menurut', brp: 'berapa', brapa: 'berapa', apaan: 'apa', apasih: 'apa', napa: 'kenapa', emg: 'memang', emang: 'memang', kalo: 'kalau', klo: 'kalau', kl: 'kalau',
  ngedit: 'edit', mengedit: 'edit', editing: 'edit', nge: '', di: 'di', hp: 'hp', hape: 'hp', android: 'hp', ios: 'hp', iphone: 'hp',
  halo: 'halo', hai: 'halo', hi: 'halo', hello: 'halo', hallo: 'halo', hey: 'halo', hay: 'halo', p: 'halo', assalamualaikum: 'halo', salam: 'halo',
};
const AM = /\balight ?motion\b|\bam\b/g;

export function normalize(text) {
  let t = String(text || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  t = t.replace(AM, 'alightmotion').replace(/([a-z])\1{2,}/g, '$1$1'); // "haloooo" -> "haloo"
  t = t.replace(/[^a-z0-9%+\-*/^().,:x ]+/g, ' ');
  return t.replace(/\s+/g, ' ').trim();
}

function tokens(text) {
  const raw = normalize(text).replace(/[^a-z0-9 ]+/g, ' ').split(' ').filter(Boolean);
  const out = [];
  for (const w of raw) {
    const m = Object.hasOwn(SLANG, w) ? SLANG[w] : w;
    if (m) out.push(...m.split(' '));
  }
  return out;
}

/* ---------------------------------------------------------------- fuzzy */
function lev(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]; let min = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (cur[j] < min) min = cur[j];
    }
    if (min > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}
// 1 = persis, 0.7 = typo kecil, 0 = beda
function tokSim(a, b) {
  if (a === b) return 1;
  if (a.length < 4 || b.length < 4) return 0;
  if (a.length === b.length) { // huruf bertukar: "foot" -> "foto"
    let d = -1;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) { d = i; break; }
    if (d >= 0 && d + 1 < a.length && a[d] === b[d + 1] && a[d + 1] === b[d] && a.slice(d + 2) === b.slice(d + 2)) return 0.7;
  }
  const max = a.length >= 8 ? 2 : 1;
  return lev(a, b, max) <= max ? 0.7 : 0;
}
// phrase = array kata. Mengembalikan skor 0..phrase.length
function phraseScore(phrase, toks) {
  let best = 0;
  for (let i = 0; i + phrase.length <= toks.length; i++) {
    let s = 0;
    for (let j = 0; j < phrase.length; j++) {
      const x = tokSim(phrase[j], toks[i + j]);
      if (!x) { s = 0; break; }
      s += x;
    }
    if (s > best) best = s;
  }
  return best;
}

/* ---------------------------------------------------------------- generator */
const MOODS = {
  galau: { alias: ['galau', 'sad', 'sedih', 'patah hati', 'broken', 'move on', 'kecewa', 'rindu', 'kangen'],
    lines: ['Udah biasa aja, padahal masih nunggu.', 'Yang pergi biarin, yang nyesel belakangan bukan aku.', 'Kamu cerita lama yang masih sering aku baca.', 'Aku baik-baik aja, cuma sesekali pura-pura kuat.', 'Ada yang selesai tanpa pernah benar-benar dimulai.', 'Pelan-pelan lupa itu ternyata lebih berat dari pura-pura lupa.', 'Katanya waktu menyembuhkan, tapi kok aku masih di sini.'],
    tags: '#galau #fyp #storywa #quotes' },
  semangat: { alias: ['semangat', 'motivasi', 'motivation', 'bangkit', 'sukses', 'kerja keras', 'pantang menyerah'],
    lines: ['Pelan-pelan juga tetap maju.', 'Hari ini capek, besok bangga.', 'Bukan soal cepat, tapi soal tidak berhenti.', 'Mulai dulu, rapikan sambil jalan.', 'Satu langkah kecil tiap hari lebih baik daripada rencana besar yang diam.'],
    tags: '#motivasi #semangat #fyp #bangkit' },
  lucu: { alias: ['lucu', 'receh', 'humor', 'komedi', 'kocak', 'ngakak', 'jokes'],
    lines: ['Edit video 15 detik, render 2 jam. Hidup memang adil.', 'Bukan malas, lagi hemat energi.', 'Rencana: tidur cepat. Realita: scroll TikTok sampai jam 2.', 'Dompet bilang jangan, keranjang kuning bilang gaskeun.', 'Aku nggak telat, kamu aja yang datang terlalu cepat.'],
    tags: '#receh #lucu #fyp #relate' },
  cinta: { alias: ['cinta', 'romantis', 'sayang', 'pacar', 'love', 'gebetan', 'couple'],
    lines: ['Kamu itu alasan paling sederhana kenapa hariku jadi baik.', 'Nggak perlu banyak, cukup kamu yang selalu pulang.', 'Dari sekian banyak hal, kamu yang paling aku syukuri.', 'Rumah itu bukan tempat, tapi kamu.', 'Kalau bahagia itu ada wujudnya, mungkin namanya kamu.'],
    tags: '#cinta #couple #fyp #storywa' },
  aesthetic: { alias: ['aesthetic', 'estetik', 'vibes', 'vibe', 'chill', 'senja', 'tenang', 'minimalis'],
    lines: ['Langit sore dan playlist yang pas.', 'Tenang itu mewah.', 'Hari biasa, tapi kuambil gambarnya.', 'Kopi, hujan, dan tidak ada yang buru-buru.', 'Diam sebentar, nikmati yang ada.'],
    tags: '#aesthetic #vibes #fyp #sunset' },
  nostalgia: { alias: ['nostalgia', 'kenangan', 'masa lalu', 'jadul', 'sekolah', 'throwback'],
    lines: ['Dulu ingin cepat dewasa, sekarang rindu jam istirahat.', 'Foto lama selalu punya cerita yang tidak muat di caption.', 'Ada masa yang cuma bisa dikunjungi lewat galeri.', 'Terima kasih sudah jadi bagian dari cerita itu.'],
    tags: '#throwback #nostalgia #fyp #kenangan' },
  teman: { alias: ['teman', 'sahabat', 'bestie', 'persahabatan', 'squad', 'geng'],
    lines: ['Teman baik itu langka, aku untung punya kalian.', 'Tertawa bareng kalian, obat terbaik versiku.', 'Nggak semua orang dapat circle sehangat ini.', 'Jauh atau dekat, kalian tetap rumah.'],
    tags: '#bestie #squad #fyp #friendship' },
  liburan: { alias: ['liburan', 'travel', 'jalan jalan', 'wisata', 'pantai', 'gunung', 'trip', 'healing'],
    lines: ['Kadang yang kita butuh cuma jalan sebentar dan lupa notifikasi.', 'Ke mana pun asal bukan ke rutinitas.', 'Healing versi aku: pemandangan bagus dan sinyal jelek.', 'Peta boleh salah, tujuannya tetap bahagia.'],
    tags: '#liburan #travel #healing #fyp' },
};
const MOOD_NAMES = Object.keys(MOODS);

function findMood(toks) {
  let best = null, top = 0;
  for (const [name, m] of Object.entries(MOODS)) {
    for (const a of m.alias) {
      const s = phraseScore(tokens(a), toks);
      if (s > top) { top = s; best = name; }
    }
  }
  return best;
}

function genCaption(mood, seen) {
  const m = MOODS[mood];
  const fresh = m.lines.filter((l) => !seen.includes(l));
  const lines = shuffle(fresh).concat(shuffle(m.lines.filter((l) => seen.includes(l)))).slice(0, 3);
  return `Caption ${mood}:\n` + lines.map((l, i) => `${i + 1}. "${l}"`).join('\n') + `\n\nHashtag: ${m.tags}\nMau yang lebih panjang, lebih pendek, atau mood lain? Bilang "lagi" untuk versi baru.`;
}

const NICHES = {
  tutorial: { alias: ['tutorial', 'edit', 'alightmotion', 'preset', 'transisi', 'efek'],
    ideas: ['Tutorial satu efek dalam 15 detik, tutup dengan hasil akhir dulu (hook di detik pertama).', 'Before vs after color grading pada klip yang sama.', 'Satu preset, tiga gaya: kamu ubah warna dan musiknya saja.', 'Kesalahan umum saat edit di Alight Motion dan cara memperbaikinya.', 'Rekap "edit pertamaku vs edit sekarang".', 'Transisi outfit mengikuti beat, tampilkan langkah lewat teks singkat.'] },
  travel: { alias: ['travel', 'liburan', 'jalan jalan', 'wisata'],
    ideas: ['Hari wisata dalam 20 detik: cuplikan per tempat dengan tempo musik naik.', 'Tempat tersembunyi di kotamu beserta estimasi biaya.', 'POV: kamu baru sampai di tempat impian.', 'Itinerary 1 hari dalam 5 klip cepat.', 'Rekomendasi spot foto yang jarang orang tahu.'] },
  kuliner: { alias: ['kuliner', 'makanan', 'masak', 'resep', 'jajan', 'cafe', 'kopi'],
    ideas: ['Resep 3 bahan dengan close-up proses masak (ASMR suara).', 'Review jajanan murah: rasa, harga, dan nilai satu sampai sepuluh.', 'Adu dua menu yang sama dari dua tempat.', 'Satu bahan, tiga olahan.', 'Rekomendasi cafe nyaman buat kerja dengan harga kopinya.'] },
  gaming: { alias: ['gaming', 'game', 'ml', 'mobile legends', 'ff', 'free fire', 'pubg', 'roblox'],
    ideas: ['Highlight terbaik minggu ini dengan slow-motion di momen kunci.', 'Tutorial hero atau senjata dalam satu menit.', 'Fail terlucu bareng teman setim.', 'Setting sensitivitas dan grafis yang kamu pakai.', 'Rank naik dari nol: rekap perjalanannya.'] },
  fashion: { alias: ['fashion', 'ootd', 'outfit', 'gaya', 'baju', 'thrift'],
    ideas: ['Satu item, lima gaya (transisi per outfit).', 'OOTD sekolah/kampus/kerja dengan budget total.', 'Hasil thrift: harga vs tampilannya.', 'Mix and match dari lemari yang itu-itu saja.', 'Before-after makeover sederhana.'] },
  bisnis: { alias: ['bisnis', 'jualan', 'usaha', 'olshop', 'umkm', 'produk', 'jasa', 'endorse'],
    ideas: ['Behind the scene: proses bikin produkmu dari awal sampai dikirim.', 'Jawab pertanyaan pelanggan yang paling sering muncul.', 'Unboxing paket pelanggan (dengan izin).', 'Cerita awal mulai usaha dan angka pertamamu.', 'Perbandingan produkmu dengan cara lama yang dipakai orang.'] },
  olahraga: { alias: ['olahraga', 'gym', 'fitness', 'lari', 'diet', 'workout'],
    ideas: ['Rutinitas 10 menit di rumah tanpa alat.', 'Progres 30 hari, tampilkan hari 1, 10, 20, 30.', 'Kesalahan pemula saat gym dan cara memperbaikinya.', 'Menu makan seminggu versi hemat.', 'Satu gerakan, tiga level kesulitan.'] },
  belajar: { alias: ['belajar', 'sekolah', 'kuliah', 'edukasi', 'tips belajar', 'ilmu'],
    ideas: ['Satu konsep dijelaskan dalam 30 detik dengan contoh sehari-hari.', 'Cara belajar yang kamu pakai sebelum ujian.', 'Fakta singkat "tahukah kamu" dengan sumbernya.', 'Rangkuman bab dalam satu layar.', 'Kesalahan belajar yang bikin nilai nggak naik.'] },
  umum: { alias: [],
    ideas: ['Before vs after (apa saja: ruangan, edit, makeover).', 'POV dengan teks bergerak mengikuti beat.', 'Rekap satu minggu dalam 20 detik.', 'Jawab komentar paling sering dengan video.', 'Challenge 7 hari: tunjukkan progres tiap hari.', 'Kesalahan yang dulu kamu lakukan dan solusinya.', 'Satu tips kecil yang jarang dibahas orang.'] },
};
function genIdeas(toks, seen) {
  let niche = 'umum', top = 0;
  for (const [n, v] of Object.entries(NICHES)) for (const a of v.alias) { const s = phraseScore(tokens(a), toks); if (s > top) { top = s; niche = n; } }
  const all = NICHES[niche].ideas.concat(niche === 'umum' ? [] : []);
  const fresh = all.filter((i) => !seen.includes(i));
  const list = shuffle(fresh).concat(shuffle(all.filter((i) => seen.includes(i)))).slice(0, 3);
  return `Ide konten ${niche === 'umum' ? '' : niche + ' '}buat kamu:\n` + list.map((l, i) => `${i + 1}. ${l}`).join('\n') + '\n\nBilang "lagi" kalau mau ide lain, atau sebut bidangnya: tutorial, travel, kuliner, gaming, fashion, bisnis, olahraga, belajar.';
}

function genHook(topic) {
  const t = topic || 'ini';
  const hooks = [`Jangan scroll dulu, ini soal ${t} yang jarang dibahas.`, `3 kesalahan ${t} yang bikin hasilmu nggak maksimal.`, `Aku coba ${t} selama 7 hari, hasilnya di luar dugaan.`, `Kalau kamu masih begini soal ${t}, berhenti dulu 10 detik.`, `Cara paling gampang ${t} (nggak butuh alat mahal).`, `POV: akhirnya paham ${t} setelah sekian lama.`, `Satu trik ${t} yang aku sesali baru tahu sekarang.`];
  return `Hook untuk 3 detik pertama (topik: ${t}):\n` + shuffle(hooks).slice(0, 4).map((h, i) => `${i + 1}. ${h}`).join('\n') + '\n\nTips: tulis hook di layar pada detik 0 sampai 2, dan jangan kasih salam panjang.';
}

const JOKES = ['Kenapa programmer susah tidur? Karena banyak bug di kasurnya.', 'Aku bilang ke kalender: jangan mepet-mepet. Eh dia malah kasih tanggal merah.', 'Kenapa video sering pecah? Karena dia nggak kuat menanggung beban kompresi.', 'Sinyal itu seperti mantan: kadang muncul pas lagi nggak dibutuhkan.', 'Render 99% itu seperti janji "otw": dekat tapi nggak sampai-sampai.', 'Kata kulkas ke makanan: tenang, aku selalu dingin menghadapi masalah.', 'Kenapa HP selalu menang? Karena ada baterainya, kalau kalah tinggal di-charge.'];
function genJoke(seen) { const f = JOKES.filter((j) => !seen.includes(j)); return pick(f.length ? f : JOKES); }

/* ---------------------------------------------------------------- utilitas */
// Kalkulator aman (tanpa eval).
function calc(src) {
  let i = 0; const s = src.replace(/\s+/g, '');
  const num = () => { const m = /^\d+(\.\d+)?/.exec(s.slice(i)); if (!m) throw 0; i += m[0].length; return parseFloat(m[0]); };
  const prim = () => {
    if (s[i] === '(') { i++; const v = expr(); if (s[i] !== ')') throw 0; i++; return v; }
    if (s[i] === '-') { i++; return -prim(); }
    if (s[i] === '+') { i++; return prim(); }
    return num();
  };
  const pow = () => { const b = prim(); if (s[i] === '^') { i++; return Math.pow(b, pow()); } return b; };
  const term = () => { let v = pow(); while (s[i] === '*' || s[i] === '/' || s[i] === ':' || s[i] === '%') { const o = s[i++]; const r = pow(); if (o === '*') v *= r; else if (o === '%') v %= r; else { if (r === 0) throw 1; v /= r; } } return v; };
  const expr = () => { let v = term(); while (s[i] === '+' || s[i] === '-') { const o = s[i++]; const r = term(); v = o === '+' ? v + r : v - r; } return v; };
  const v = expr(); if (i !== s.length) throw 0; return v;
}
const fmtNum = (n) => (Number.isInteger(n) ? n : +n.toFixed(6)).toLocaleString('id-ID', { maximumFractionDigits: 6 });

function tryMath(raw) {
  let t = String(raw || '').toLowerCase().replace(/,/g, '.');
  const pct = /(\d+(?:\.\d+)?)\s*(?:%|persen)\s*(?:dari|of)\s*(\d+(?:\.\d+)?)/.exec(t);
  if (pct) { const r = (parseFloat(pct[1]) / 100) * parseFloat(pct[2]); return `${pct[1]}% dari ${pct[2]} = ${fmtNum(r)}`; }
  t = t.replace(/\bkali\b|×/g, '*').replace(/\btambah\b|\bplus\b/g, '+').replace(/\bkurang\b|\bmin(us)?\b/g, '-').replace(/\bbagi\b|÷/g, '/').replace(/\bpangkat\b/g, '^');
  t = t.replace(/(\d)\s*x\s*(\d)/g, '$1*$2');
  const m = t.match(/[\d(][\d\s+\-*/^():.%]*[\d)]/g);
  if (!m) return null;
  const expr = m.sort((a, b) => b.length - a.length)[0].trim();
  if (!/[+\-*/^:%]/.test(expr.replace(/^-/, '')) || !/\d\s*[+\-*/^:%]\s*[\d(-]|\)\s*[+\-*/^:%(]|\d\s*\(/.test(expr)) return null;
  const intent = /hitung|berapa|sama dengan|=|kali|tambah|bagi|kurang|pangkat/.test(t);
  if (!intent && !/[*/^+:]/.test(expr)) return null; // "12-12" atau nomor telepon bukan hitungan
  try { const v = calc(expr); if (!Number.isFinite(v)) return null; return `${expr.replace(/\*/g, ' × ').replace(/\//g, ' ÷ ')} = ${fmtNum(v)}`; } catch (e) { return e === 1 ? 'Tidak bisa dibagi nol.' : null; }
}

function tryVideoSize(raw) {
  const t = normalize(raw).replace(/,/g, '.');
  const br = /(\d+(?:\.\d+)?)\s*(mbps|mb s|kbps|mbit|kbit)/.exec(t);
  const du = /(\d+(?:\.\d+)?)\s*(detik|dtk|menit|jam|second|sec|min)\b/.exec(t);
  if (!br || !du) return null;
  let mbps = parseFloat(br[1]); if (/^k/.test(br[2])) mbps /= 1000;
  let sec = parseFloat(du[1]); if (/menit|min/.test(du[2])) sec *= 60; else if (/jam/.test(du[2])) sec *= 3600;
  const mb = (mbps * sec) / 8;
  return `Perkiraan ukuran video: ${fmtNum(mb)} MB\n(${fmtNum(mbps)} Mbps × ${fmtNum(sec)} detik ÷ 8, belum termasuk audio sekitar 1 MB per menit.)\n\nKisaran bitrate yang umum dipakai:\n- 1080p 30fps: 8 sampai 12 Mbps\n- 1080p 60fps: 12 sampai 20 Mbps\n- 4K 30fps: 35 sampai 45 Mbps`;
}

function nowWIB() {
  const d = new Date();
  const f = (o) => new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', ...o }).format(d);
  return { jam: f({ hour: '2-digit', minute: '2-digit', hour12: false }).replace('.', ':'), tanggal: f({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), h: parseInt(f({ hour: '2-digit', hour12: false }), 10) % 24 };
}
function sapa(h) { return h < 4 ? 'Halo, begadang ya?' : h < 11 ? 'Selamat pagi!' : h < 15 ? 'Selamat siang!' : h < 18 ? 'Selamat sore!' : 'Selamat malam!'; }

/* ---------------------------------------------------------------- pengetahuan */
// k: kata kunci [frasa, bobot]. Frasa lebih panjang = lebih spesifik = skor lebih tinggi.
// a: jawaban (string/array/fungsi). what: jawaban untuk "apa itu ...". more: lanjutan setelah "terus?" / "lagi".
const INTENTS = [
  { id: 'foto-hd', k: [['foto hd', 4], ['pertajam', 3], ['upscale', 3], ['perbesar foto', 3], ['foto buram', 3], ['jernihkan', 3], ['foto pecah', 3], ['2x', 3], ['4x', 3], ['foto', 1], ['blur', 2], ['jernih', 2], ['resolusi', 2]],
    what: 'Foto HD adalah menu untuk memperbesar dan mempertajam foto 2x atau 4x pakai AI yang berjalan di browser kamu, jadi fotonya tidak diunggah ke server.',
    a: 'Cara pakai Foto HD:\n1. Buka menu Foto HD.\n2. Pilih foto (maksimal 15 MB).\n3. Pilih kualitas: Cepat 2x, Tajam 4x, atau Maksimal.\n4. Tunggu prosesnya, bandingkan hasil dengan slider Asli vs HD, lalu tekan Download HD.\n\nTips: foto yang sangat kecil atau sangat blur hasilnya tidak bisa ajaib. Mulai dari foto sejelas mungkin, dan pakai 4x hanya kalau 2x masih kurang.' },
  { id: 'preset-download', k: [['download preset', 5], ['unduh preset', 5], ['ambil preset', 4], ['preset tidak bisa dibuka', 5], ['link preset', 4], ['tautan preset', 4]],
    a: 'Untuk dapat file preset:\n1. Buka menu Preset, cari video preset di TikTok atau tempel link YouTube/Telegram.\n2. Tekan Pindai, tautan 5MB dan XML akan dipisah otomatis.\n3. Tekan tautannya di HP, pilih buka dengan Alight Motion, lalu Import.\n\nKalau tautan tidak bisa dibuka, biasanya sudah kedaluwarsa. Coba tautan lain dari komentar video yang sama.' },
  { id: 'preset', k: [['preset', 3], ['alightmotion', 3], ['xml', 3], ['5mb', 3], ['import', 2], ['cari preset', 4], ['file preset', 3], ['radar', 2]],
    what: 'Preset adalah file pengaturan edit (efek, keyframe, transisi) yang bisa kamu import ke Alight Motion. Formatnya 5MB (link berbagi) atau XML (file).',
    a: 'Cara import preset ke Alight Motion:\n1. Preset 5MB: buka link-nya di HP, pilih buka dengan Alight Motion, lalu Import.\n2. Preset XML: unduh file .xml, buka, pilih Alight Motion, lalu Import.\n3. Hasilnya ada di daftar project. Ganti media dengan punyamu.\n\nUntuk mencari preset, pakai menu Preset di sini: tempel link TikTok/YouTube/Telegram, dan tautannya dipindai otomatis.', more: 'Kalau preset kosong atau hasilnya beda, cek: font yang dipakai preset belum terpasang, atau efek yang butuh versi Alight Motion terbaru.' },
  { id: 'upload-hd', k: [['upload hd', 5], ['upload video', 4], ['video pecah', 4], ['kualitas pecah', 4], ['kompres tiktok', 4], ['60fps', 3], ['smooth', 2], ['ultra original', 4], ['bitrate', 2], ['render ulang', 3], ['upload', 2], ['pecah', 2], ['kualitas', 2], ['buram upload', 3]],
    what: 'Upload HD merender ulang videomu dengan bitrate tinggi (mode Ultra Original atau Smooth 60FPS) supaya lebih tahan kompresi saat diunggah ke TikTok/Instagram.',
    a: 'Biar upload tetap tajam:\n1. Proses dulu di menu Upload HD (Ultra Original, atau Smooth 60FPS untuk gerakan halus).\n2. Di TikTok, aktifkan "Unggah kualitas tinggi" di pengaturan.\n3. Pakai Wi-Fi yang stabil dan jangan edit ulang di aplikasi lain.\n4. Hindari export ulang berkali-kali, tiap export menurunkan kualitas.\n\nButuh estimasi ukuran file? Tulis misalnya "ukuran video 30 detik 20 Mbps".' },
  { id: 'download', k: [['download video', 4], ['tanpa watermark', 5], ['watermark', 4], ['mp3', 4], ['download tiktok', 5], ['simpan video', 3], ['download', 3], ['slide foto', 2], ['simpan tiktok', 4]],
    a: 'Cara download dari TikTok:\n1. Salin link video TikTok.\n2. Buka menu Download, tekan Tempel.\n3. Tekan Ambil Video, lalu pilih: video tanpa watermark, MP3, atau foto slide.\n\nKalau gagal: pastikan link-nya lengkap (bukan hanya teks caption) dan videonya tidak privat atau sudah dihapus.' },
  { id: 'tools', k: [['qr code', 5], ['qr', 4], ['palet warna', 5], ['palet', 4], ['ambil frame', 5], ['frame video', 4], ['video ke audio', 5], ['wav', 4], ['kompres foto', 5], ['kompres', 3], ['resize', 3], ['ubah ukuran', 3], ['tools', 3], ['alat', 1]],
    a: 'Menu Tools berisi:\n- Kompres dan ubah ukuran foto\n- Pembuat QR Code\n- Ambil frame dari video\n- Video ke audio (WAV)\n- Palet warna dari foto\n\nSemuanya jalan di browser kamu, filenya tidak dikirim ke server.' },
  { id: 'histori', k: [['histori', 4], ['riwayat', 4], ['history', 4]],
    a: 'Histori menyimpan aktivitas yang pernah kamu lakukan di NovaTools (tersimpan di perangkatmu). Buka lewat menu bawah atau samping.' },
  { id: 'akun', k: [['lupa password', 5], ['ganti password', 5], ['daftar akun', 4], ['buat akun', 4], ['login', 4], ['masuk akun', 4], ['kode undangan', 5], ['username', 3], ['akun', 2], ['password', 3], ['sesi habis', 4], ['logout', 3]],
    a: 'Soal akun:\n- Daftar memerlukan username 3 sampai 20 karakter (huruf kecil, angka, atau _) dan password minimal 8 karakter.\n- Kalau diminta kode undangan, itu dari pemilik situs.\n- Kalau "Sesi habis", cukup masuk lagi.\n\nUntuk lupa password, hubungi pemilik situs karena belum ada fitur reset otomatis.' },
  { id: 'masalah', k: [['tidak jalan', 4], ['error', 4], ['gagal', 4], ['tidak bisa', 3], ['lemot', 4], ['lambat', 4], ['macet', 3], ['hang', 3], ['bug', 3], ['rusak', 3], ['tidak muncul', 4], ['loading', 3], ['stuck', 3]],
    a: 'Coba urutan ini:\n1. Muat ulang halaman (refresh) dan coba lagi.\n2. Pakai Chrome atau Edge versi terbaru. Foto HD butuh browser modern.\n3. Tutup tab lain, proses foto/video memakan memori.\n4. Cek koneksi, dan pastikan file tidak terlalu besar (foto maks 15 MB).\n5. Kalau tetap gagal, tulis menu mana, apa yang kamu lakukan, dan pesan error-nya. Aku bantu telusuri.' },
  { id: 'am-tips', k: [['keyframe', 4], ['easing', 4], ['velocity', 4], ['shake', 3], ['glow', 3], ['blur efek', 3], ['color grading', 5], ['warna video', 3], ['sinkron beat', 5], ['beat', 3], ['jedag jedug', 5], ['slow motion', 4], ['transisi', 3], ['edit video', 3], ['tips edit', 5], ['teks bergerak', 4]],
    a: 'Tips edit biar rapi:\n1. Tandai beat dulu (marker), baru taruh potongan klip tepat di beat.\n2. Pakai easing di keyframe (Ease In/Out), gerakan jadi terasa halus dan mahal.\n3. Satu efek utama per adegan, jangan ditumpuk semua.\n4. Color grading ringan: naikkan kontras sedikit, samakan warna antar klip.\n5. Cek di layar HP pada kecerahan normal sebelum export.\n\nMau tips untuk efek spesifik (shake, glow, transisi)? Sebut saja.' },
  { id: 'tiktok-tips', k: [['fyp', 5], ['viral', 4], ['jam posting', 5], ['kapan posting', 5], ['views', 3], ['follower', 3], ['algoritma', 4], ['durasi video', 4], ['masuk fyp', 5], ['sepi', 3], ['engagement', 4]],
    a: 'Yang biasanya berpengaruh di TikTok:\n1. Hook kuat di 3 detik pertama, orang memutuskan lanjut atau tidak sangat cepat.\n2. Video yang ditonton sampai habis atau diulang cenderung lebih didorong, jadi durasi pendek dan padat sering lebih aman.\n3. Posting konsisten dan cek analitik akunmu untuk jam aktif penontonmu.\n4. Balas komentar dengan video untuk menambah interaksi.\n\nCatatan jujur: algoritma tidak diumumkan resmi, jadi ini kebiasaan umum, bukan jaminan. Hasilnya tetap tergantung konten.' },
  { id: 'apa-bisa', k: [['kamu bisa apa', 5], ['bisa apa', 5], ['fitur kamu', 4], ['bantu apa', 4], ['menu bantuan', 4], ['bantu', 2], ['tolong', 2], ['help', 3], ['bantuan', 3], ['fungsi kamu', 4]],
    a: 'Aku bisa bantu:\n- Cara pakai semua menu (Preset, Foto HD, Upload HD, Download, Tools)\n- Buat caption, hook, dan ide konten\n- Tips edit Alight Motion dan upload yang tajam\n- Hitung cepat dan estimasi ukuran video\n- Ngobrol santai, lempar koin, pilihkan A atau B, kasih jokes\n\nCoba: "caption galau", "ide konten gaming", "hook tentang kopi", atau "ukuran video 60 detik 20 Mbps".' },
  { id: 'siapa', k: [['siapa kamu', 5], ['kamu siapa', 5], ['nama kamu', 5], ['kamu ai', 4], ['kamu bot', 4], ['kamu manusia', 4], ['kamu robot', 4], ['chatgpt', 4], ['claude', 4], ['gemini', 4], ['dibuat siapa', 5], ['pembuat kamu', 5], ['siapa pembuat', 5]],
    a: 'Aku Caylin, asisten NovaTools. Aku bukan model AI raksasa: aku mesin kecil buatan sendiri yang jalan di browsermu, tanpa internet atau API key. Jadi aku jago soal NovaTools, caption, ide konten, dan hitungan, tapi untuk pengetahuan umum yang luas aku terbatas dan akan bilang kalau tidak tahu.' },
  { id: 'halo', k: [['halo', 4]],
    a: () => { const n = nowWIB(); return `${sapa(n.h)} Aku Caylin. Mau dibantu soal preset, Foto HD, upload, caption, atau ide konten?`; } },
  { id: 'kabar', k: [['apa kabar', 5], ['gimana kabar', 5], ['kabar kamu', 4], ['lagi apa', 4], ['sedang apa', 4], ['kamu baik', 3]],
    a: ['Baik! Siap bantu kamu. Kamu sendiri lagi ngedit apa hari ini?', 'Aman, lagi nunggu kamu nanya. Hari ini mau garap konten apa?'] },
  { id: 'makasih', k: [['makasih', 5], ['terima kasih', 5], ['mantap', 3], ['keren', 3], ['bagus', 2], ['pintar', 3], ['hebat', 3]],
    a: ['Sama-sama! Semangat ngeditnya.', 'Senang bisa bantu. Kalau ada yang lain, tanya aja.', 'Siap! Kabari kalau hasilnya jadi.'] },
  { id: 'oke', k: [['oke', 3], ['siap', 3], ['paham', 3], ['mengerti', 3], ['ngerti', 3]],
    a: ['Siap! Ada lagi yang mau dibantu?', 'Oke. Kalau ada yang mau ditanya, tulis aja.'] },
  { id: 'pamit', k: [['dadah', 5], ['bye', 5], ['sampai jumpa', 5], ['selamat tinggal', 5], ['pamit', 5], ['tidur dulu', 4], ['cabut', 3]],
    a: ['Siap, sampai ketemu lagi. Jangan lupa istirahat.', 'Dadah! Kalau butuh bantuan edit, aku di sini.'] },
  { id: 'jam', k: [['jam berapa', 5], ['pukul berapa', 5], ['tanggal berapa', 5], ['hari apa', 5], ['hari ini', 3], ['tanggal', 3], ['sekarang jam', 5]],
    a: () => { const n = nowWIB(); return `Sekarang ${n.tanggal}, pukul ${n.jam} WIB (waktu perangkatmu dikonversi ke Jakarta).`; } },
  { id: 'koin', k: [['lempar koin', 6], ['koin', 4], ['head tail', 4], ['gambar angka', 4]], a: () => `Koin dilempar... hasilnya: ${pick(['Gambar', 'Angka'])}.` },
  { id: 'dadu', k: [['dadu', 5], ['kocok dadu', 6], ['lempar dadu', 6]], a: () => `Dadu dilempar... muncul angka ${1 + rnd(6)}.` },
  { id: 'jokes', k: [['jokes', 5], ['lelucon', 5], ['tebak tebakan', 4], ['lawak', 4], ['hibur aku', 5], ['bikin ketawa', 5], ['receh', 3], ['lucu', 1]], gen: 'joke' },
  { id: 'gabut', k: [['bosan', 4], ['gabut', 5], ['ngobrol', 4], ['temani', 4], ['ngobrol santai', 6], ['santai', 2]],
    a: ['Boleh! Lagi sibuk ngedit apa akhir-akhir ini?', 'Gas. Video favorit yang pernah kamu edit tentang apa?', 'Boleh. Kamu lebih suka edit yang cinematic atau yang jedag jedug?'] },
  { id: 'sedih', k: [['sedih', 4], ['capek', 4], ['lelah', 4], ['stres', 4], ['stress', 4], ['kesal', 4], ['marah', 3], ['kecewa', 3], ['curhat', 5], ['galau', 3], ['sendiri', 2], ['cemas', 4], ['takut', 2], ['overthinking', 5], ['patah hati', 5], ['burnout', 5]],
    a: ['Kedengarannya lagi berat ya. Aku di sini, ceritakan pelan-pelan juga boleh. Apa yang paling bikin kamu kepikiran hari ini?', 'Capek itu nyata, dan wajar kalau kamu merasa begitu. Mau cerita apa yang terjadi? Kalau perlu, bicara juga dengan orang yang kamu percaya.'],
    offer: { gen: 'caption', mood: 'galau', lead: 'Kalau kamu mau, aku buatin caption galau juga untuk disimpan. Bilang "iya".' } },
  { id: 'caption', k: [['caption', 5], ['kata kata', 4], ['quotes', 4], ['quote', 4], ['status wa', 4], ['storywa', 4], ['bio', 2]], gen: 'caption' },
  { id: 'hook', k: [['hook', 6], ['judul', 4], ['kalimat pembuka', 5], ['pembuka video', 5], ['title', 3], ['headline', 4]], gen: 'hook' },
  { id: 'ide', k: [['ide konten', 6], ['ide video', 5], ['ide edit', 5], ['ide', 3], ['konten', 3], ['content', 3], ['inspirasi', 4], ['bingung bikin', 4]], gen: 'ide' },
  { id: 'hashtag', k: [['hashtag', 6], ['tagar', 6], ['tag', 2]],
    a: 'Hashtag yang aman dipakai sesuai topik:\n- Umum: #fyp #foryou #viral\n- Edit: #alightmotion #editvideo #presetam #capcut\n- Galau/quotes: #galau #quotes #storywa\n- Tips: #tipsedit #tutorial #belajaredit\n\nPakai 3 sampai 5 yang paling relevan, jangan terlalu banyak. Sebut topikmu dan aku sesuaikan.' },
  { id: 'hak-cipta', k: [['hak cipta', 5], ['copyright', 5], ['lagu', 2], ['musik', 2], ['dmca', 4], ['dimuting', 4], ['dibisukan', 4]],
    a: 'Soal musik dan hak cipta: pakai audio dari perpustakaan resmi aplikasi (TikTok Commercial Music Library, perpustakaan audio CapCut) atau musik bebas royalti. Video yang memakai lagu berhak cipta di luar itu bisa dibisukan atau diturunkan. Aku bukan penasihat hukum, jadi untuk keperluan komersial cek ketentuan resminya.' },
];

// Permintaan yang ditolak dengan sopan.
const REFUSE = /(\bhack\b|\bhacker\b|bobol|bajak|\bcrack\b|\bkeygen\b|carding|\bphising\b|phishing|\bddos\b|\bmalware\b|\bvirus\b|sadap|doxing|porno|bokep|judi online|slot gacor)/;

const CRISIS = /(bunuh diri|pengen mati|ingin mati|mau mati|akhiri hidup|mengakhiri hidup|tidak mau hidup|nyakitin diri|melukai diri|menyakiti diri|self harm|nyilet|lebih baik mati|tidak ingin hidup)/;
const CRISIS_REPLY = 'Aku ikut prihatin kamu lagi merasa seberat ini, dan kamu tidak harus menghadapinya sendirian. Tolong hubungi layanan 119 ext 8 sekarang, atau minta orang yang kamu percaya menemani kamu malam ini. Kalau kamu dalam bahaya saat ini, telepon 112 atau pergi ke IGD terdekat. Aku di sini kalau kamu mau lanjut cerita.';

/* ---------------------------------------------------------------- pencocokan */
for (const it of INTENTS) it._k = it.k.map(([p, w]) => [tokens(p), w]);

function classify(toks) {
  const scored = [];
  for (const it of INTENTS) {
    let s = 0;
    for (const [phrase, w] of it._k) {
      const p = phraseScore(phrase, toks);
      if (p > 0) s += (p / phrase.length) * w * (phrase.length > 1 ? 1.15 : 1);
    }
    if (s > 0) scored.push({ it, s });
  }
  scored.sort((a, b) => b.s - a.s);
  return scored;
}

const FOLLOW = new Set(['lagi', 'lanjut', 'terus', 'selanjutnya', 'ulang', 'ganti', 'lain', 'lainnya', 'berikutnya', 'tambah']);
const isFollow = (toks) => toks.length <= 4 && toks.some((t) => FOLLOW.has(t));
const isYes = (toks) => toks.length <= 3 && toks.every((t) => ['iya', 'oke', 'siap', 'lanjut', 'tolong', 'boleh', 'sekalian'].includes(t));
const WHAT = /^(apa itu|apa sih|apa maksud|maksudnya apa|apa arti|artinya apa|jelaskan|jelasin)\b/;

// Ambil intent dari pesan user sebelumnya (tidak termasuk pesan terakhir).
function previousContext(history) {
  const users = history.filter((m) => m.role === 'user').slice(0, -1).reverse();
  for (const m of users) {
    const t = tokens(m.content);
    if (isFollow(t) || isYes(t)) continue;
    const c = classify(t);
    if (c.length && c[0].s >= 3) return { it: c[0].it, toks: t, text: m.content };
  }
  return null;
}
function rememberedName(history) {
  for (const m of [...history].reverse()) {
    if (m.role !== 'user') continue;
    const r = /\b(?:nama (?:aku|saya|gue|gw)(?: adalah)?|panggil aku|aku (?:itu|adalah))\s+([a-z]{2,15})\b/i.exec(m.content);
    if (r && !['bukan', 'lagi', 'tidak', 'sudah', 'mau', 'ingin'].includes(r[1].toLowerCase())) return cap(r[1].toLowerCase());
  }
  return '';
}
const lastAssistant = (h) => ([...h].reverse().find((m) => m.role === 'assistant') || {}).content || '';
const seenText = (history) => history.filter((m) => m.role === 'assistant').map((m) => m.content).join('\n');

function runGen(kind, toks, history, mood, rawText) {
  const seen = seenText(history);
  if (kind === 'caption') {
    const m = mood || findMood(toks);
    if (!m) return `Caption mood apa? Pilih salah satu: ${MOOD_NAMES.join(', ')}. Tulis misalnya "caption ${pick(MOOD_NAMES)}".`;
    return genCaption(m, MOODS[m].lines.filter((l) => seen.includes(l)));
  }
  if (kind === 'ide') return genIdeas(toks, Object.values(NICHES).flatMap((n) => n.ideas).filter((i) => seen.includes(i)));
  if (kind === 'hook') {
    const raw = normalize(rawText || '');
    const r = /(?:tentang|soal|mengenai|untuk|topik)\s+(.{2,40})$/.exec(raw);
    return genHook(r ? r[1].replace(/\?+$/, '').trim() : '');
  }
  if (kind === 'joke') return genJoke(JOKES.filter((j) => seen.includes(j)));
  return '';
}

function render(a) { return typeof a === 'function' ? a() : Array.isArray(a) ? pick(a) : a; }

const FALLBACKS = ['Aku belum menangkap maksudmu. Coba tulis dengan kata lain, atau sebut topiknya: preset, Foto HD, upload HD, download, tools, caption, hook, atau ide konten.', 'Hmm, itu di luar yang aku kuasai. Aku bot kecil buatan sendiri, jadi paling jago soal NovaTools, caption, ide konten, dan hitungan. Mau coba salah satunya?'];


/* ---------------------------------------------------------------- bahasa (mode offline) */
// Mode offline hanya paham Indonesia dan Inggris dasar. Bahasa lain dikenali supaya Caylin jujur,
// bukan menjawab ngawur. Pemahaman banyak bahasa ada di mode AI online (lihat netlify/functions/chat.js).
const STOP = {
  id: 'yang dan di ke aku kamu tidak apa gimana ini itu untuk dengan saja bisa mau sudah belum juga dari ada cara kenapa banget lagi nya',
  en: 'the is are you your am to and of what how hello thanks my me can do not feel was have this that with for it in on please help want need very sad',
  es: 'el la los las que de en un una es por para con no estoy quiero hola gracias como esta muy yo tu',
  fr: 'le la les des une est pas pour avec je suis tu vous bonjour merci comment tres mon ma que',
  de: 'der die das und ist nicht ich du sie mit fur ein eine wie hallo danke bin sehr kann',
  pt: 'o a os as que de em um uma nao para com eu voce ola obrigado como estou muito tenho',
  it: 'il lo la gli che di un una non per con io tu ciao grazie come sono molto ho',
  tr: 've bir bu icin ben sen merhaba tesekkurler nasil cok degil ile ne',
  nl: 'de het een en is niet ik je jij met voor hallo dank hoe ben zeer kan',
};
for (const k of Object.keys(STOP)) STOP[k] = new Set(STOP[k].split(' '));
const NONLATIN = /[\u0370-\u03ff\u0400-\u052f\u0590-\u06ff\u0700-\u08ff\u0900-\u0dff\u0e00-\u0eff\u0f00-\u109f\u10a0-\u10ff\u1100-\u11ff\u1200-\u139f\u1780-\u17ff\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;

export function detectLang(text) {
  if (NONLATIN.test(text)) return 'other';
  const w = normalize(text).replace(/[^a-z ]+/g, ' ').split(' ').filter(Boolean);
  if (!w.length) return 'id';
  const hit = {};
  for (const [l, set] of Object.entries(STOP)) hit[l] = w.filter((x) => set.has(x)).length;
  const best = Object.entries(hit).sort((a, b) => b[1] - a[1])[0];
  if (!best || best[1] === 0) return 'id';
  if (hit.id >= best[1]) return 'id';
  return best[0] === 'en' ? 'en' : 'other';
}

const OFFLINE_NOTE_EN = 'I don\'t know that yet. Try a math problem or a basic school question, or teach me: "learn: question = answer".';
const CRISIS_EN = /(kill myself|suicide|suicidal|want to die|end my life|end it all|self.?harm|hurt myself|better off dead)/;
const CRISIS_EN_REPLY = "I'm really sorry you're hurting this much, and you don't have to face it alone. Please reach out to someone you trust right now, or contact your local emergency number or a crisis line (in Indonesia: 119 ext 8 or 112). I'm here if you want to keep talking.";

function englishReply(text) {
  const t = normalize(text);
  if (CRISIS_EN.test(t)) return CRISIS_EN_REPLY;
  if (/\b(hello|hi|hey)\b/.test(t)) return pick(['Hi! I\'m Caylin. How can I help today?', 'Hello! Want help with presets, HD photos, captions, or just to chat?']);
  if (/how are you/.test(t)) return 'Doing great, thanks for asking! How are you?';
  if (/\b(thanks|thank you)\b/.test(t)) return "You're welcome!";
  if (/\b(sad|tired|stress|stressed|lonely|anxious|upset|angry|depressed)\b/.test(t)) return "That sounds really heavy, and I'm glad you said it out loud. Do you want to tell me what's been going on? Talking to someone you trust can help too.";
  if (/\b(bye|goodbye)\b/.test(t)) return 'Bye! Take care.';
  if (/who are you|your name/.test(t)) return "I'm Caylin, the assistant of NovaTools. I'm a small home-made engine, so my English is basic.";
  return OFFLINE_NOTE_EN;
}

/* ---------------------------------------------------------------- API utama */
// history: [{role:'user'|'assistant', content}], pesan terakhir adalah pesan user yang akan dijawab.
export function reply(history) {
  const last = history[history.length - 1];
  const text = String((last && last.content) || '').slice(0, 1000);
  const norm = normalize(text);
  const toks = tokens(text);
  const lang = detectLang(text);
  if (!toks.length && lang !== 'other') return 'Tulis pesanmu dulu ya.';
  if (CRISIS.test(' ' + toks.join(' ') + ' ') || CRISIS.test(norm)) return CRISIS_REPLY;
  if (CRISIS_EN.test(norm)) return CRISIS_EN_REPLY;
  const asal = gibberish(text); if (asal) return asal;
  if (/(cara|gimana|bagaimana).*(pakai|pake|make|menggunakan).*(web|website|situs|aplikasi|ini)|fitur(nya)? apa|bisa apa (aja|saja)/.test(norm + ' ' + text.toLowerCase())) return 'Cara pakai NovaTools, pilih menu di bawah:\n1. Preset: cari dan import preset Alight Motion.\n2. Foto HD: pilih foto, pilih kualitas, lalu download.\n3. Upload: siapkan video biar tetap tajam.\n4. Download: tempel link TikTok.\n5. AI: ngobrol lewat ketikan.\n6. Tools: kompres foto, QR, dan lainnya.';
  const school = schoolReply(text); if (school) return school;
  if (lang === 'en') return englishReply(text);
  if (lang === 'other') return OFFLINE_NOTE_EN;
  if (REFUSE.test(norm)) return 'Maaf, untuk hal itu aku tidak bisa bantu karena bisa merugikan orang lain atau melanggar aturan. Kalau tujuanmu belajar keamanan akun sendiri atau edit konten, aku bisa bantu dari sisi itu.';

  const ngobrol = chatReply(text, history.slice(0, -1)); if (ngobrol) return ngobrol;
  const konyol = absurd(text); if (konyol) return konyol;
  const name = rememberedName(history);
  const intro = /\b(?:nama (?:aku|saya|gue|gw)(?: adalah)?|panggil aku)\s+([a-z]{2,15})\b/i.exec(text);
  if (intro) return `Salam kenal, ${cap(intro[1].toLowerCase())}! Aku Caylin. Mau dibantu apa hari ini?`;

  // Alat hitung & estimasi
  const size = tryVideoSize(text); if (size) return size;
  if (!/\b\d{4}\b.*\b(tahun|jam)\b/.test(norm)) { const m = tryMath(text); if (m) return m; }

  // Pilih A atau B
  const ch = /(?:pilih|mending|enakan|lebih baik|bagusan)\s+(.+?)\s+atau\s+(.+?)\s*\??$/.exec(norm) || /^(.+?)\s+atau\s+(.+?)\s*\?$/.exec(norm);
  if (ch && ch[1].split(' ').length <= 6 && ch[2].split(' ').length <= 6) return `Kalau disuruh memilih, aku pilih "${pick([ch[1], ch[2]])}". Ini pilihan acak, jadi pertimbangkan juga kebutuhanmu ya.`;

  const prev = previousContext(history);

  // "iya" setelah tawaran
  if (isYes(toks) && prev && prev.it.offer) {
    const o = prev.it.offer; return runGen(o.gen, toks, history, o.mood);
  }
  if (isYes(toks) && prev && prev.it.gen && !lastAssistant(history).endsWith('\u2063')) return runGen(prev.it.gen, prev.toks, history, null, prev.text);
  // "lagi", "yang lain", "lanjut"
  if (isFollow(toks) && prev) {
    const it = prev.it;
    if (it.gen) return runGen(it.gen, prev.toks, history, null, prev.text);
    if (it.more && toks.some((t) => ['lanjut', 'terus', 'selanjutnya', 'berikutnya', 'tambah'].includes(t))) return it.more;
    return render(it.a);
  }

  const c = classify(toks);
  const top = c[0];

  // Pesan sangat pendek tanpa topik jelas -> pakai konteks sebelumnya
  if ((!top || top.s < 2.5) && toks.length <= 3 && prev) {
    const m = findMood(toks);
    if (m && prev.it.gen === 'caption') return runGen('caption', toks, history, m);
    if (prev.it.gen === 'ide') return runGen('ide', toks, history);
  }

  if (!top || top.s < 2.5) {
    const m = findMood(toks);
    if (m && toks.length <= 3) return genCaption(m, MOODS[m].lines.filter((l) => seenText(history).includes(l)));
    if (top && top.s >= 1.5 && top.it.a && !top.it.gen) return render(top.it.a);
    const aneh = ngawur(text); if (aneh) return aneh;
    const base = pick(FALLBACKS);
    const hint = c.slice(0, 2).map((x) => x.it.id).filter((id) => !['halo', 'makasih'].includes(id));
    return base + (hint.length ? `\n\n(Mungkin maksudmu soal: ${hint.join(' atau ')}?)` : '');
  }

  const it = top.it;
  if (it.gen) return runGen(it.gen, toks, history, null, text);
  if (WHAT.test(norm) && it.what) return it.what;
  let out = render(it.a);
  if (it.id === 'halo' && name) out = out.replace('Aku Caylin.', `Aku Caylin, ${name}.`);
  if (it.offer) out += '\n\n' + it.offer.lead;
  return out;
}

export const SUGGESTIONS = ['Cara pakai Foto HD', 'Cara import preset ke Alight Motion', 'Caption galau', 'Ide konten edit video', 'Tips biar upload tidak pecah', 'Ukuran video 60 detik 20 Mbps'];
