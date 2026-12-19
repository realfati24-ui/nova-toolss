// Caylin School: mesin aturan buatan sendiri (tanpa API, tanpa model luar).
// Tambah pelajaran: tambah satu baris di FACTS.
const L = ['id', 'en', 'ar', 'ru', 'th', 'zh', 'ja', 'ko'];

function lang(t) {
  if (/[\u0600-\u06ff]/.test(t)) return 'ar';
  if (/[\u0400-\u04ff]/.test(t)) return 'ru';
  if (/[\u0e00-\u0e7f]/.test(t)) return 'th';
  if (/[\u3040-\u30ff]/.test(t)) return 'ja';
  if (/[\uac00-\ud7af]/.test(t)) return 'ko';
  if (/[\u4e00-\u9fff]/.test(t)) return 'zh';
  return /\b(what|who|how|solve|area|the|is|of|hello|calculate)\b/i.test(t) ? 'en' : 'id';
}
const by = (arr, l) => arr[L.indexOf(l)] || arr[1];

const CRISIS = /انتحار|أريد أن أموت|اريد ان اموت|أقتل نفسي|самоуб|покончить с собой|хочу умереть|ฆ่าตัวตาย|อยากตาย|ทำร้ายตัวเอง|自杀|自殺|想死|死にたい|자살|죽고 ?싶/;
const CRISIS_REPLY = [,,
  'يؤسفني أنك تتألم هكذا، ولست وحدك. تواصل الآن مع شخص تثق به أو اتصل برقم الطوارئ في بلدك (في إندونيسيا: 112 أو 119 تحويلة 8).',
  'Мне очень жаль, что тебе так тяжело. Ты не один. Пожалуйста, прямо сейчас свяжись с близким человеком или позвони в экстренную службу (в Индонезии: 112 или 119, доб. 8).',
  'เราเสียใจที่คุณเจ็บปวดขนาดนี้ คุณไม่ได้อยู่คนเดียว กรุณาติดต่อคนที่คุณไว้ใจตอนนี้ หรือโทรเบอร์ฉุกเฉิน (อินโดนีเซีย: 112 หรือ 119 ต่อ 8)',
  '很难过你这么痛苦，你不是一个人。请现在就联系你信任的人，或拨打当地急救电话（印尼：112 或 119 转 8）。',
  'そんなにつらいのですね。あなたは一人ではありません。今すぐ信頼できる人か緊急番号に連絡してください（インドネシア：112 または 119 内線8）。',
  '그렇게 힘들다니 마음이 아파요. 혼자가 아니에요. 지금 믿는 사람이나 긴급전화에 연락해 주세요 (인도네시아: 112 또는 119 내선 8).'];

const HELLO = ['Halo! Ada soal apa?', 'Hello! What question do you have?', 'مرحباً! ما هو سؤالك؟', 'Привет! Какой у тебя вопрос?', 'สวัสดี! มีคำถามอะไรไหม', '你好！你有什么问题？', 'こんにちは！質問は何ですか？', '안녕하세요! 질문이 있나요?'];
const THANKS = ['Sama-sama!', "You're welcome!", 'على الرحب والسعة!', 'Пожалуйста!', 'ยินดีค่ะ', '不客气！', 'どういたしまして！', '천만에요!'];
const UNKNOWN = ['', 'I don\'t know that one yet. I can do math and some basic school facts. You can teach me: "learn: question = answer".', 'لا أعرف هذا بعد. يمكنني حل الرياضيات وبعض الأسئلة المدرسية.', 'Этого я пока не знаю. Я решаю примеры и знаю немного школьных фактов.', 'ฉันยังไม่รู้เรื่องนี้ ฉันคำนวณเลขและตอบความรู้พื้นฐานได้', '这个我还不会。我会算数学题和一些基础知识。', 'それはまだ分かりません。計算と基本的な知識なら答えられます。', '아직 몰라요. 수학 계산과 기본 지식은 답할 수 있어요.'];

// [kata kunci, [id, en, ar, ru, th]]
const FACTS = [
  [/fotosintesis|photosynthesis|البناء الضوئي|التمثيل الضوئي|фотосинтез|สังเคราะห์ด้วยแสง/i, ['Fotosintesis: tumbuhan memakai cahaya, air, dan CO₂ untuk membuat glukosa dan oksigen.\n6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂', 'Photosynthesis: plants use light, water and CO₂ to make glucose and oxygen.\n6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂', 'البناء الضوئي: يستخدم النبات الضوء والماء وثاني أكسيد الكربون لصنع الجلوكوز والأكسجين.', 'Фотосинтез: растения из света, воды и CO₂ создают глюкозу и кислород.', 'การสังเคราะห์ด้วยแสง: พืชใช้แสง น้ำ และ CO₂ สร้างกลูโคสและออกซิเจน']],
  [/proklamasi|indonesia merdeka|independence.*indonesia|indonesia.*independen|استقلال إندونيسيا|независимост.*индонези|อินโดนีเซีย.*เอกราช/i, ['Indonesia memproklamasikan kemerdekaan pada 17 Agustus 1945 oleh Soekarno dan Hatta.', 'Indonesia proclaimed independence on 17 August 1945 (Sukarno and Hatta).', 'أعلنت إندونيسيا استقلالها في 17 أغسطس 1945.', 'Индонезия провозгласила независимость 17 августа 1945 года.', 'อินโดนีเซียประกาศเอกราชเมื่อ 17 สิงหาคม 1945']],
  [/(hukum|law).*newton|newton.*(law|hukum)|قوانين نيوتن|законы ньютона|กฎของนิวตัน/i, ['Hukum Newton: (1) benda diam/bergerak lurus beraturan jika resultan gaya nol; (2) F = m × a; (3) aksi = reaksi.', "Newton's laws: (1) no net force, no change in motion; (2) F = m × a; (3) every action has an equal, opposite reaction.", 'قوانين نيوتن: القصور الذاتي، ثم F = m × a، ثم لكل فعل رد فعل.', 'Законы Ньютона: инерция; F = m × a; действие равно противодействию.', 'กฎของนิวตัน: ความเฉื่อย, F = m × a, แรงกิริยาเท่ากับแรงปฏิกิริยา']],
  [/planet|كواكب|планет|ดาวเคราะห์/i, ['Ada 8 planet: Merkurius, Venus, Bumi, Mars, Jupiter, Saturnus, Uranus, Neptunus.', 'There are 8 planets: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune.', 'عدد الكواكب 8: عطارد، الزهرة، الأرض، المريخ، المشتري، زحل، أورانوس، نبتون.', '8 планет: Меркурий, Венера, Земля, Марс, Юпитер, Сатурн, Уран, Нептун.', 'มีดาวเคราะห์ 8 ดวง: พุธ ศุกร์ โลก อังคาร พฤหัส เสาร์ ยูเรนัส เนปจูน']],
  [/pancasila/i, ['Pancasila: 1) Ketuhanan Yang Maha Esa 2) Kemanusiaan yang adil dan beradab 3) Persatuan Indonesia 4) Kerakyatan yang dipimpin oleh hikmat kebijaksanaan dalam permusyawaratan/perwakilan 5) Keadilan sosial bagi seluruh rakyat Indonesia.', 'Pancasila, the five principles of Indonesia: belief in one God, humanity, unity, democracy through deliberation, and social justice.']],
  [/rumus air|formula (of )?water|صيغة الماء|формула воды|สูตรของน้ำ/i, ['Rumus kimia air: H₂O.', 'The chemical formula of water is H₂O.', 'الصيغة الكيميائية للماء هي H₂O.', 'Химическая формула воды: H₂O.', 'สูตรเคมีของน้ำคือ H₂O']],
];

const SHAPES = [
  [/persegi panjang|rectangle/i, 2, (a, b) => [a * b, 2 * (a + b)], 'p × l', '2(p + l)'],
  [/persegi|square/i, 1, (s) => [s * s, 4 * s], 's²', '4s'],
  [/segitiga|triangle/i, 2, (a, t) => [a * t / 2], '½ × a × t'],
  [/lingkaran|circle/i, 1, (r) => [Math.PI * r * r, 2 * Math.PI * r], 'πr²', '2πr'],
];
const n = (x) => +x.toFixed(4);

function math(t, l) {
  const id = l === 'id';
  const s = t.replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x660).replace(/[๐-๙]/g, (d) => d.charCodeAt(0) - 0xe50).replace(/−/g, '-').replace(/x²|x\^2/gi, 'X');
  // kuadrat: ax² + bx + c = 0
  const q = /^[^\dX+-]*([+-]?\d*)X([+-]\d*)x([+-]\d+)?=0\??$/.exec(s.replace(/\s/g, ''));
  if (q) {
    const k = (v) => (v === '' || v === '+' ? 1 : v === '-' ? -1 : Number(v));
    const a = k(q[1]), b = k(q[2]), c = Number(q[3] || 0), D = b * b - 4 * a * c;
    if (!a) return null;
    return `D = b² − 4ac = ${D}\n` + (D < 0 ? (id ? 'Tidak ada akar real.' : 'No real roots.') : `x₁ = ${n((-b + Math.sqrt(D)) / (2 * a))}, x₂ = ${n((-b - Math.sqrt(D)) / (2 * a))}`);
  }
  // linear: ax + b = c
  const e = /^[^\dx+-]*([+-]?\d*\.?\d*)x([+-]\d+\.?\d*)?=([+-]?\d+\.?\d*)\??$/i.exec(s.replace(/\s/g, ''));
  if (e) {
    const a = e[1] === '' || e[1] === '+' ? 1 : e[1] === '-' ? -1 : Number(e[1]), b = Number(e[2] || 0), c = Number(e[3]);
    if (a) return `${a}x = ${c} − (${b}) = ${n(c - b)}\nx = ${n((c - b) / a)}`;
  }
  const sh = SHAPES.find(([re]) => re.test(s));
  const nums = (s.match(/\d+(\.\d+)?/g) || []).map(Number);
  if (sh && /luas|keliling|area|perimeter/i.test(s) && nums.length === sh[1]) {
    const [A, K] = sh[2](...nums);
    return `${id ? 'Luas' : 'Area'} = ${sh[3]} = ${n(A)}` + (K ? `\n${id ? 'Keliling' : 'Perimeter'} = ${sh[4]} = ${n(K)}` : '');
  }
  // hitungan untuk bahasa non-Latin (id/en ditangani nova-brain)
  if (!['id', 'en'].includes(l)) {
    const x = /(\d+\.?\d*)\s*([+\-*/×÷])\s*(\d+\.?\d*)(?!\s*[+\-*/×÷\d])/.exec(s);
    if (x) {
      const a = Number(x[1]), b = Number(x[3]);
      const r = { '+': a + b, '-': a - b, '*': a * b, '×': a * b, '/': a / b, '÷': a / b }[x[2]];
      if (Number.isFinite(r)) return `${x[0]} = ${n(r)}`;
    }
  }
  return null;
}

// Fitur belajar: disimpan di browser pengguna.
const KEY = 'nova:ilmu';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const clean = (s) => s.toLowerCase().replace(/[?？!.。؟]+$/g, '').trim();

export function schoolReply(text) {
  const l = lang(text), t = text.trim();
  if (CRISIS.test(t)) return by(CRISIS_REPLY, l);
  const teach = /^(?:ajari|learn)\s*:\s*(.+?)\s*=\s*(.+)$/is.exec(t);
  if (teach) {
    const m = load(); m[clean(teach[1])] = teach[2];
    try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { return 'Gagal menyimpan di browser ini.'; }
    return l === 'en' ? 'Got it, I learned that.' : 'Oke, sudah aku pelajari.';
  }
  const learned = load()[clean(t)];
  if (learned) return learned;
  const m = math(t, l); if (m) return m;
  const f = FACTS.find(([re]) => re.test(t)); if (f) return by(f[1], l);
  if (/^(hello|hi|مرحبا|السلام عليكم|привет|здравствуй|สวัสดี|你好|こんにちは|안녕)/i.test(t) && t.length < 25 && l !== 'id') return by(HELLO, l);
  if (/thank|شكرا|спасибо|ขอบคุณ|谢谢|ありがとう|감사/i.test(t) && t.length < 30) return by(THANKS, l);
  return ['id', 'en'].includes(l) ? null : by(UNKNOWN, l);
}
