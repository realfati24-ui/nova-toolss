// AI super-resolution (ESRGAN) berjalan di browser lewat UpscalerJS + TensorFlow.js.
const MODELS = {
  slim2: { load: () => import('@upscalerjs/esrgan-slim/2x'), scale: 2, maxSide: 1200, patch: 64 },
  slim4: { load: () => import('@upscalerjs/esrgan-slim/4x'), scale: 4, maxSide: 800, patch: 64 },
  thick2: { load: () => import('@upscalerjs/esrgan-thick/2x'), scale: 2, maxSide: 900, patch: 32 },
};

function toCanvas(img, w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.imageSmoothingQuality = 'high';
  x.drawImage(img, 0, 0, w, h);
  return c;
}

// Fallback jika AI gagal: perbesar biasa + penajaman.
function sharpen(c, a = 0.5) {
  const W = c.width, H = c.height, ctx = c.getContext('2d', { willReadFrequently: true });
  const src = ctx.getImageData(0, 0, W, H), dst = ctx.createImageData(W, H), s = src.data, d = dst.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    if (!x || !y || x === W - 1 || y === H - 1) { for (let k = 0; k < 4; k++) d[i + k] = s[i + k]; continue; }
    const u = i - W * 4, b = i + W * 4;
    for (let k = 0; k < 3; k++) { const v = s[i + k] * (1 + 4 * a) - a * (s[u + k] + s[b + k] + s[i - 4 + k] + s[i + 4 + k]); d[i + k] = v < 0 ? 0 : v > 255 ? 255 : v; }
    d[i + 3] = s[i + 3];
  }
  ctx.putImageData(dst, 0, 0);
}

export async function upscaleImage(img, key, onProgress, onStage) {
  const m = MODELS[key] || MODELS.slim2;
  let w = img.naturalWidth, h = img.naturalHeight, resized = false;
  const k = Math.min(1, m.maxSide / Math.max(w, h));
  if (k < 1) { w = Math.round(w * k); h = Math.round(h * k); resized = true; }
  const input = toCanvas(img, w, h);
  const W = w * m.scale, H = h * m.scale;
  const before = toCanvas(input, W, H); // pembanding: perbesar biasa
  try {
    onStage('Memuat model AI (pertama kali agak lama)…');
    const [{ default: Upscaler }, model] = await Promise.all([import('upscaler'), m.load()]);
    const up = new Upscaler({ model: model.default });
    onStage('Memproses dengan AI…');
    const dataUrl = await up.upscale(input, { patchSize: m.patch, padding: 4, progress: (p) => onProgress(p) });
    try { up.dispose(); } catch { /* abaikan */ }
    const out = new Image();
    await new Promise((ok, no) => { out.onload = ok; out.onerror = no; out.src = dataUrl; });
    return { after: toCanvas(out, out.naturalWidth, out.naturalHeight), before, w, h, resized, ai: true };
  } catch (e) {
    console.error(e);
    const after = toCanvas(input, W, H);
    sharpen(after);
    return { after, before, w, h, resized, ai: false };
  }
}
