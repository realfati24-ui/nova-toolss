// Menanggapi ketikan asal dan pertanyaan ngawur.
import { reflect } from './caylin-chat.js';
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const SINGKAT = new Set(['yg', 'gk', 'ga', 'gw', 'lu', 'sm', 'dgn', 'tdk', 'knp', 'gmn', 'bgt', 'jg', 'sdh', 'blm', 'klo', 'trs', 'bs', 'tq', 'thx', 'pls', 'xml', 'mp3', 'mp4', 'jpg', 'png', 'hd', 'fps', 'mbps', 'qr', 'fyp', 'brp', 'dmn', 'kpn', 'krn', 'dr', 'utk', 'bkn']);

function kataAsal(w) {
  if (SINGKAT.has(w) || /\d/.test(w) || w.length < 4) return false;
  if (/^(wk|kw|ha|he|hi)+[wkh]*$/.test(w)) return false;
  return !/[aiueo]/.test(w) || /[^aiueo]{5,}/.test(w) || /(asd|sdf|dfg|fgh|ghj|hjk|jkl|qwe|zxc|xcv)/.test(w) || /(.{2,3})\1{2,}/.test(w);
}

export function gibberish(text) {
  const t = text.toLowerCase().trim();
  if (/^(wk|kw){2,}[wk]*$|^(ha){2,}h?$|^(he){2,}$/.test(t)) return 'Wkwk, ada yang lucu? Cerita dong, atau mau aku kasih satu lelucon?';
  if (/^[?!.,\s]+$/.test(t)) return 'Cuma tanda baca nih. Lagi bingung? Tulis aja pelan-pelan, aku tunggu.';
  const words = t.split(/[^a-z0-9]+/).filter(Boolean);
  if (words.length && words.filter(kataAsal).length / words.length >= 0.6) {
    return pick(['Kayaknya keyboard-mu habis diduduki kucing. Mau tanya apa sebenarnya?', 'Itu kode rahasia ya? Aku belum punya kuncinya. Coba ketik ulang pakai kata biasa.', 'Aku nggak bisa membaca yang itu. Coba tulis lagi, misalnya "cara pakai Foto HD".']);
  }
  return null;
}

// Dipakai saat tidak ada topik yang cocok.
export function ngawur(text) {
  const t = text.toLowerCase();
  const s = t.trim();
  if (/\b(nyawit|ngaco|ngelantur|halu|gila|gaje|gj|aneh|random|error lu|rusak lu)\b/.test(s)) return pick(['Wkwk nggak nyawit kok, cuma otakku memang masih kecil. Lu sendiri lagi gabut ya?', 'Kayaknya iya, dikit 😅 Coba tes lagi pakai pertanyaan lain.', 'Santai, aku masih waras versi bot. Mau ngobrol apa nih?']);
  if (/\b(bego|bodoh|tolol|goblok|dongo|lemot|payah)\b/.test(s)) return 'Maaf ya kalau jawabanku ngeselin. Aku memang bot sederhana. Coba sebut maunya apa, aku usahakan.';
  // Satu kata yang tidak dikenali: kemungkinan ketikan asal.
  if (/^[a-z]{5,}$/.test(s)) return pick([`"${s}" itu apa ya? Aku belum pernah dengar. Kepencet, atau ada artinya?`, `Hmm, "${s}"... mantra baru? Coba jelasin maksudnya.`]);
  const tanya = /\?|^(apa|kenapa|mengapa|bisa|kok|emang|apakah|gimana|bagaimana|siapa|kapan|di ?mana|berapa)\b/.test(t.trim());
  if (!tanya) return reflect(text);
  if (false) return pick(['Oh gitu? Terusin dong, maksudnya gimana?', 'Aku belum nyambung nih, hehe. Bisa dijelasin dikit?', 'Menarik. Ini lagi bercanda atau ada yang mau ditanyain?']);
  if (/^\s*(kenapa|mengapa|kok)\b/.test(t)) return 'Jujur aku nggak tahu kenapanya, dan aku nggak mau ngarang. Teorimu sendiri apa?';
  if (/^\s*(bisa|emang|apakah)\b/.test(t)) return 'Hmm, pertanyaan unik. Aku nggak bisa memastikan. Konteksnya gimana?';
  return pick(['Pertanyaannya di luar nalar bot kecil kayak aku. Maksudmu yang mana, bisa diperjelas?', 'Aku belum punya jawaban yang benar buat itu. Kalau soal edit video, preset, atau hitungan, aku lebih jago.']);
}

// Mesin ngawur buatan sendiri: ambil pelaku dan kejadian dari kalimat, lalu rangkai jawaban.
const SERIUS = /\b(preset|foto|upload|download|unduh|video|caption|tiktok|edit|hd|alight|login|web|website|sedih|capek|stres|takut|sakit|obat|meninggal|mati|sendirian|kesepian|dipukul|utang)\b/;
const ganti = (s) => s.replace(/\b(aku|gue|gw|saya|kamu|lu|lo)\b/g, (w) => (/^(aku|gue|gw|saya)$/.test(w) ? 'kamu' : 'aku'));
const bersih = (s) => ganti(s.replace(/\b(ga|gak|nggak|sih|dong|ya|kah)\b|[?!.]+/g, ' ').replace(/\s+/g, ' ').trim());
const EFEK = ['rapat pertama langsung bubar gara-gara semua rebutan kursi empuk', 'grup WA RT auto rame tiga hari tiga malam', 'harga gorengan naik tanpa alasan yang jelas', 'muncul menteri khusus urusan rebahan', 'netizen bikin petisi, lalu lupa sendiri besoknya'];
const SEBAB = ['dulu pernah disuruh antre dan masih dendam', 'kuotanya habis pas lagi penting-pentingnya', 'kebanyakan overthinking jam 2 pagi', 'ada rapat rahasia para emak-emak yang memutuskan begitu', 'semesta lagi iseng dan belum ada yang berani negur'];

export function absurd(text) {
  const t = text.toLowerCase().trim();
  if (SERIUS.test(t) || t.length > 160) return null;
  let m = /^(?:kalo|kalau|misal(?:nya)?|seandainya|gimana (?:kalo|kalau|jika))\s+([^,?]+)(?:,\s*(.+))?/.exec(t);
  if (m) {
    const inti = bersih(m[1]), lanjut = m[2] ? ` Soal "${bersih(m[2])}": ${pick(['aman, asal disogok cemilan', 'gawat sih, siapin helm', 'masih diperdebatkan sampai lebaran depan', 'jelas nggak aman, kabur duluan aja'])}.` : '';
    return `Kalau ${inti}, menurut teori ngawurku ${pick(EFEK)}.${lanjut} Kamu di pihak mana nih?`;
  }
  m = /^(?:bisa(?:kah)?|boleh(?:kah)?|emang|apakah|apa)\s+(?:(?:ga|gak|nggak)\s+)?(.+?\b(?:bisa|jadi|punya|makan|terbang|ngomong|tidur|nikah|sekolah|kerja|berenang)\b.*)/.exec(t)
    || /^(.+?\b(?:bisa|jadi)\b.+?)\s+(?:ga|gak|nggak)\??$/.exec(t);
  if (m) return `${bersih(m[1])}? ${pick(['Di dunia nyata kayaknya nggak, tapi di dunia ngawur BISA BANGET', 'Secara teori konyol: bisa, asal punya ordal', 'Belum pernah kejadian, mungkin karena belum ada yang nyoba serius'])}. Syaratnya cuma satu: ${pick(['jangan ngantuk pas pelantikan', 'fotonya harus estetik', 'restu ketua RT', 'kuat mental baca komentar netizen'])}.`;
  m = /^(?:gimana|bagaimana) rasanya\s+(.+)/.exec(t);
  if (m) return `Rasanya ${bersih(m[1])}? Menurutku kayak ${pick(['makan es krim di dalam oven', 'dikejar angsa sambil bawa kue', 'bangun tidur dikira Senin padahal Minggu', 'nginjek lego tapi legonya minta maaf'])}. Kamu pernah nyoba?`;
  m = /^(?:gimana|bagaimana)(?: cara(?:nya)?)?\s+(.+)/.exec(t);
  if (m && /\b(cara|jadi|terbang|nikah)\b/.test(t)) return `Tutorial ngawur ${bersih(m[1])}: 1) tarik napas, 2) ${pick(['minta restu kucing tetangga', 'pakai kaos kaki keberuntungan', 'teriak "aku siap" tiga kali', 'daftar dulu ke ketua RT'])}, 3) berharap. Tingkat keberhasilan: mendekati nol tapi seru.`;
  m = /^siapa(?:kah)?\s+(.+)/.exec(t);
  if (m && !/kamu|caylin/.test(t)) return `Siapa ${bersih(m[1])}? Tersangka utamaku: ${pick(['tukang bakso yang lewat jam 3 pagi', 'kucing oren', 'orang yang selalu bilang "otw" padahal baru mandi', 'mantan ketua kelas'])}. Buktinya nol, keyakinanku seratus.`;
  m = /^(?:kapan)\s+(.+)/.exec(t);
  if (m) return `${bersih(m[1])} kapan? Ramalanku: ${pick(['habis lebaran monyet', 'pas cicilan kucing lunas', 'hari Kamis, tapi nggak tahu Kamis yang mana', 'begitu WiFi tetangga nggak dikunci'])}.`;
  m = /^(?:kenapa|knp|mengapa|kok)\s+(.+)/.exec(t);
  if (m) return `Kenapa ${bersih(m[1])}? Versi ngawurku: karena ${pick(SEBAB)}. Jangan dikutip buat tugas sekolah ya.`;
  return null;
}
