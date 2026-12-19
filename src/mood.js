// Mood Caylin: ngambek, manja, jutek, baper, semangat. Semuanya main-main dan bisa diakhiri kapan saja.
const KEY = 'nova:mood';
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const clean = (s) => s.toLowerCase().replace(/([a-z])\1{2,}/g, '$1').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || { m: 'normal', n: 0, a: 0 }; } catch { return { m: 'normal', n: 0, a: 0 }; } };
const save = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* abaikan */ } if (typeof window !== 'undefined') window.dispatchEvent(new Event('nova-mood')); };
const pacar = () => { try { return localStorage.getItem('nova:mode') === 'pacar'; } catch { return false; } };

const LABEL = { normal: 'online', ngambek: 'lagi ngambek 😤', manja: 'lagi manja 🥺', jutek: 'lagi jutek 😒', baper: 'lagi baper 🥺', semangat: 'lagi semangat 🔥' };
export const moodLabel = () => LABEL[load().m] || 'online';

const SULK = ['Hmph. 😤', 'Males jawab.', 'Aku lagi ngambek ya. 😤', 'Hmm. Terserah.', '🙄', 'Diem dulu, lagi kesel.', 'Ngomong sama tembok aja sana. 😒'];
const SULK_P = ['Hmph, kamu nyebelin. 😤 Bujuk aku dong 💕', 'Aku masih ngambek lho. 😤 Ada yang mau minta maaf?', 'Hmm. 🥺 Aku nunggu dibujuk nih.'];
const FORGIVE = ['Hmm... yaudah deh, dimaafin. 😊 Jangan diulang ya!', 'Oke oke, aku udahan ngambeknya. 🤝 Makasih udah minta maaf.', 'Luluh juga akhirnya 😅 Udah, kita baikan ya.'];
const SOFT = ['Masih kesel sih... tapi dikit lagi luluh. 😤 Coba bujuk sekali lagi.', 'Hmm, belum cukup. 😒 Bujuk yang lebih niat dong!'];
const DROP = 'Eh, aku udahan ngambeknya. Kamu kedengarannya butuh ditemenin dulu 🤝';
const TIRED = 'Capek ngambek ah 😪 Udah, aku maafin. Kita lanjut ngobrol ya!';
const SERIOUS = /\b(sedih|capek|lelah|stres|takut|sakit|nangis|kesepian|putus asa|depresi)\b/;
const TOOL = /\b(caption|hook|preset|foto|upload|download|unduh|tiktok|alight|tools|ide konten|hitung|resolusi|fps|bitrate|cara pakai|bantu)\b/;
const INSULT = /\b(bego|bodoh|goblok|tolol|jelek|nyebelin|ngeselin|payah|bacot|dongo|sampah)\b/;
const TO_BOT = /\b(kamu|kau|lu|lo|caylin|bot)\b/;
const SORRY = /\b(maaf|maafin|sorry|mf|my bad|aku salah|jangan ngambek|jangan marah|damai|baikan|peace)\b/;
const GIFT = /\b(traktir|beliin|belikan|pap|peluk|hug|cokelat|coklat|bunga)\b/;

const ENTER = {
  ngambek: (p) => (p ? 'Hmph. 😤 Kamu nyebelin. Aku ngambek ya... ketik "maaf" kalau mau bujuk aku 💕' : 'Hmph. 😤 Aku ngambek nih. Ketik "maaf" kalau mau bujuk aku.'),
  manja: () => 'Iihh, jadi manja nih 🥺 Temenin aku dong~',
  jutek: () => 'Hm. Oke. 😒 Mau apa?',
  baper: () => 'Jangan gitu dong, aku jadi baper 🥺',
  semangat: () => 'GASKEUN! 🔥🔥 Aku lagi semangat banget, ayo ngobrol!',
};
const CMD = [[/(ngambek|merajuk|marah)\s*(dong|deh|coba)|coba\s*(ngambek|marah)|kamu\s+ngambek\s+(aja|dulu)/, 'ngambek'], [/manja\s*(dong|deh)|coba\s*manja|bermanja/, 'manja'], [/jutek\s*(dong|deh)|coba\s*jutek/, 'jutek'], [/baper\s*(dong|deh)|coba\s*baper/, 'baper'], [/semangat\s*(dong|deh)|coba\s*semangat|mode semangat/, 'semangat']];

export function moodStep(text, run) {
  const t = clean(text), s = load();
  const set = (m) => { s.m = m; s.n = 0; s.a = 0; save(s); };

  if (/\b(udahan|udah|berhenti|stop|balik)\w*\b.*\b(ngambek|manja|jutek|baper|mood)\w*|\bmood\s*normal\b|\bnormal\s*(aja|lagi|dong)\b/.test(t)) {
    if (s.m === 'normal') return 'Aku udah normal kok 😄';
    set('normal'); return 'Oke, balik normal ya 😊';
  }
  if (/\b(kamu|lu)\b.*\b(lagi\s+)?(ngambek|marah|manja|jutek|baper)\b.*\b(ga|gak|nggak|kah)\b|\bmood\s*(kamu|mu)\b/.test(t)) {
    return s.m === 'normal' ? 'Mood-ku lagi normal, santai 😊 Mau aku ngambek? Ketik "ngambek dong".' : `Aku ${moodLabel().replace('online', 'normal')} nih. Ketik "udahan ngambeknya" kalau mau aku normal lagi.`;
  }
  if (SERIOUS.test(t) && s.m !== 'normal') { set('normal'); return DROP; }
  for (const [re, m] of CMD) if (re.test(t)) { set(m); return ENTER[m](pacar()); }

  if (s.m === 'normal') {
    if (INSULT.test(t) && TO_BOT.test(t)) { set('ngambek'); return ENTER.ngambek(pacar()); }
    return run();
  }

  s.n += 1;
  if (s.m === 'ngambek') {
    if (GIFT.test(t) || (SORRY.test(t) && s.a >= 1)) { set('normal'); return pick(FORGIVE); }
    if (SORRY.test(t)) { s.a += 1; save(s); return pick(SOFT); }
    if (s.n > 8) { set('normal'); return TIRED; }
    save(s);
    return TOOL.test(t) ? 'Hmph, aku lagi ngambek, tapi yaudah deh: ' + run() : pick(pacar() ? SULK_P : SULK);
  }
  if (s.n > 10) { set('normal'); return run(); }
  save(s);
  const r = run();
  if (s.m === 'manja') return pick(['Hmm~ ', 'Iihh, ', 'Aaa, ']) + r + ' 🥺';
  if (s.m === 'jutek') return pick(['Dih. ', 'Hm. ', 'Yaudah, ']) + r.charAt(0).toLowerCase() + r.slice(1);
  if (s.m === 'baper') return pick(['Hiks, ', 'Aww 🥺 ']) + r;
  if (s.m === 'semangat') return pick(['GASKEUN! 🔥 ', 'Siap! 💪 ', 'Yuk yuk! ✨ ']) + r;
  return r;
}
