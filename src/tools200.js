// 200+ tools ringan: konverter satuan dan alat teks. Semua jalan di perangkat.
const G = {
  Panjang: { mm: 0.001, cm: 0.01, meter: 1, km: 1000, inci: 0.0254, kaki: 0.3048, mil: 1609.344 },
  Berat: { mg: 0.001, gram: 1, kg: 1000, ton: 1e6, ons: 100, pon: 453.59237 },
  Waktu: { detik: 1, menit: 60, jam: 3600, hari: 86400, minggu: 604800 },
  Data: { byte: 1, KB: 1024, MB: 1048576, GB: 1073741824, TB: 1099511627776 },
  Kecepatan: { 'm/s': 1, 'km/jam': 1 / 3.6, mph: 0.44704, knot: 0.514444 },
  Luas: { 'cm²': 0.0001, 'm²': 1, are: 100, hektar: 10000, 'km²': 1e6 },
  Volume: { ml: 0.001, liter: 1, 'm³': 1000, 'galon US': 3.785411784, sendok_makan: 0.015 },
  Energi: { J: 1, kJ: 1000, kal: 4.184, kkal: 4184, Wh: 3600, kWh: 3.6e6 },
  Tekanan: { Pa: 1, kPa: 1000, bar: 1e5, atm: 101325, psi: 6894.757, mmHg: 133.322 },
  Daya: { watt: 1, kW: 1000, HP: 745.6999, PK: 735.49875 },
  Sudut: { derajat: Math.PI / 180, radian: 1, gradian: Math.PI / 200, putaran: 2 * Math.PI },
  Frekuensi: { Hz: 1, kHz: 1e3, MHz: 1e6, GHz: 1e9 },
};
const TEMP = { Celsius: [(v) => v, (v) => v], Fahrenheit: [(v) => (v - 32) / 1.8, (v) => v * 1.8 + 32], Kelvin: [(v) => v - 273.15, (v) => v + 273.15] };
const num = (s) => { const n = Number(String(s).trim().replace(',', '.')); if (!String(s).trim() || !Number.isFinite(n)) throw new Error('Masukkan angka.'); return n; };
const fmt = (n) => Number(n.toPrecision(10)).toLocaleString('id-ID', { maximumFractionDigits: 10 });
const words = (s) => s.trim().split(/\s+/).filter(Boolean);
const b64 = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));

const TEXT = {
  'HURUF BESAR': (s) => s.toUpperCase(), 'huruf kecil': (s) => s.toLowerCase(),
  'Huruf Awal Besar': (s) => s.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase()),
  'aLtErNaTiF': (s) => [...s].map((c, i) => (i % 2 ? c.toUpperCase() : c.toLowerCase())).join(''),
  'Tukar besar kecil': (s) => [...s].map((c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join(''),
  'Balik teks': (s) => [...s].reverse().join(''), 'Balik urutan kata': (s) => words(s).reverse().join(' '),
  'Hitung kata': (s) => words(s).length, 'Hitung karakter': (s) => [...s].length, 'Hitung baris': (s) => s.split('\n').length,
  'Hapus spasi ganda': (s) => s.replace(/[ \t]+/g, ' ').trim(), 'Hapus semua spasi': (s) => s.replace(/\s/g, ''),
  'Hapus baris kosong': (s) => s.split('\n').filter((l) => l.trim()).join('\n'),
  'Hapus baris ganda': (s) => [...new Set(s.split('\n'))].join('\n'),
  'Urutkan baris A-Z': (s) => s.split('\n').sort((a, b) => a.localeCompare(b)).join('\n'),
  'Urutkan baris Z-A': (s) => s.split('\n').sort((a, b) => b.localeCompare(a)).join('\n'),
  'Acak baris': (s) => s.split('\n').map((l) => [Math.random(), l]).sort((a, b) => a[0] - b[0]).map((x) => x[1]).join('\n'),
  'Nomori baris': (s) => s.split('\n').map((l, i) => `${i + 1}. ${l}`).join('\n'),
  'Teks ke slug': (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
  'Buat hashtag': (s) => words(s).map((w) => '#' + w.replace(/[^\p{L}\p{N}_]/gu, '')).filter((w) => w.length > 1).join(' '),
  'Teks renggang': (s) => [...s].join(' '),
  'Encode Base64': b64, 'Decode Base64': (s) => new TextDecoder().decode(Uint8Array.from(atob(s.trim()), (c) => c.charCodeAt(0))),
  'Encode URL': (s) => encodeURIComponent(s), 'Decode URL': (s) => decodeURIComponent(s),
  'Teks ke biner': (s) => [...new TextEncoder().encode(s)].map((b) => b.toString(2).padStart(8, '0')).join(' '),
  'Biner ke teks': (s) => new TextDecoder().decode(Uint8Array.from(words(s), (b) => parseInt(b, 2))),
  'Teks ke heksa': (s) => [...new TextEncoder().encode(s)].map((b) => b.toString(16).padStart(2, '0')).join(' '),
  'Sandi ROT13': (s) => s.replace(/[a-z]/gi, (c) => String.fromCharCode(c.charCodeAt(0) + (c.toLowerCase() < 'n' ? 13 : -13))),
  'Rapikan JSON': (s) => JSON.stringify(JSON.parse(s), null, 2),
};

export const TOOLS = Object.entries(TEXT).map(([name, run]) => ({ name, run }));
for (const [g, units] of Object.entries(G)) for (const [a, x] of Object.entries(units)) for (const [b, y] of Object.entries(units)) {
  if (a !== b) TOOLS.push({ name: `${g}: ${a} ke ${b}`, run: (s) => `${fmt((num(s) * x) / y)} ${b}` });
}
for (const [a, [toC]] of Object.entries(TEMP)) for (const [b, [, fromC]] of Object.entries(TEMP)) {
  if (a !== b) TOOLS.push({ name: `Suhu: ${a} ke ${b}`, run: (s) => `${fmt(fromC(toC(num(s))))} ${b}` });
}

// Kalkulator: isi angka dipisah spasi atau titik koma.
const CALC = [
  ['Diskon (harga persen)', 2, (h, p) => h - (h * p) / 100], ['Harga + pajak (harga persen)', 2, (h, p) => h + (h * p) / 100],
  ['Persen dari angka (persen angka)', 2, (p, n) => (p * n) / 100], ['Berapa persen (bagian total)', 2, (a, b) => (a / b) * 100],
  ['Naik turun persen (awal akhir)', 2, (a, b) => ((b - a) / a) * 100], ['Patungan (total orang)', 2, (t, n) => t / n],
  ['Luas persegi panjang (p l)', 2, (p, l) => p * l], ['Keliling persegi panjang (p l)', 2, (p, l) => 2 * (p + l)],
  ['Luas segitiga (alas tinggi)', 2, (a, t) => (a * t) / 2], ['Sisi miring (a b)', 2, (a, b) => Math.hypot(a, b)],
  ['Luas lingkaran (jari-jari)', 1, (r) => Math.PI * r * r], ['Keliling lingkaran (jari-jari)', 1, (r) => 2 * Math.PI * r],
  ['Volume balok (p l t)', 3, (p, l, t) => p * l * t], ['Volume tabung (jari-jari tinggi)', 2, (r, t) => Math.PI * r * r * t],
  ['Volume bola (jari-jari)', 1, (r) => (4 / 3) * Math.PI * r ** 3], ['Akar kuadrat', 1, Math.sqrt], ['Pangkat (angka pangkat)', 2, (a, b) => a ** b],
  ['Ukuran video MB (detik Mbps)', 2, (d, m) => (d * m) / 8], ['Bitrate Mbps (MB detik)', 2, (mb, d) => (mb * 8) / d],
  ['Lama unduh detik (MB Mbps)', 2, (mb, m) => (mb * 8) / m], ['Durasi per frame ms (fps)', 1, (f) => 1000 / f],
  ['Tinggi video 16:9 (lebar)', 1, (w) => (w * 9) / 16], ['Tinggi video 9:16 (lebar)', 1, (w) => (w * 16) / 9],
];
for (const [name, n, f] of CALC) TOOLS.push({ name: 'Hitung: ' + name, run: (s) => {
  const a = s.trim().split(/[\s;]+/);
  if (a.length !== n) throw new Error('Butuh ' + n + ' angka.');
  const r = f(...a.map(num));
  if (!Number.isFinite(r)) throw new Error('Angka itu tidak bisa dihitung.');
  return fmt(r);
} });
const list2 = (s) => s.split(/[\s;]+/).filter(Boolean).map(num);
for (const [name, f] of [['Jumlah', (a) => a.reduce((x, y) => x + y, 0)], ['Rata-rata', (a) => a.reduce((x, y) => x + y, 0) / a.length], ['Terbesar', (a) => Math.max(...a)], ['Terkecil', (a) => Math.min(...a)]]) TOOLS.push({ name: 'Daftar angka: ' + name, run: (s) => fmt(f(list2(s))) });

export function initTools200(card) {
  if (!card) return;
  const box = document.createElement('div');
  box.innerHTML = `<h3>${TOOLS.length} Tools Cepat</h3><input class="inp" id="tq" placeholder="Cari tool, misal: kg ke pon" aria-label="Cari tool">
    <select class="inp" id="ts" size="7" style="width:100%;height:auto" aria-label="Daftar tool"></select>
    <textarea class="inp" id="ti" rows="3" placeholder="Masukkan angka atau teks"></textarea>
    <textarea class="inp" id="to" rows="3" readonly placeholder="Hasil"></textarea>`;
  card.appendChild(box);
  const q = (s) => box.querySelector(s);
  const run = () => {
    const t = TOOLS[q('#ts').value];
    if (!t || !q('#ti').value) { q('#to').value = ''; return; }
    try { q('#to').value = String(t.run(q('#ti').value)); } catch (e) { q('#to').value = 'Tidak bisa diproses: ' + e.message; }
  };
  const list = () => {
    const k = words(q('#tq').value.toLowerCase());
    q('#ts').replaceChildren(...TOOLS.map((t, i) => [t, i]).filter(([t]) => k.every((w) => t.name.toLowerCase().includes(w))).map(([t, i]) => new Option(t.name, i)));
    q('#ts').selectedIndex = 0; run();
  };
  q('#tq').oninput = list; q('#ts').onchange = run; q('#ti').oninput = run;
  list();
}
