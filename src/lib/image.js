// Photo processing: shrink on the phone, then pull dominant colors.
import { rgbToHex, colorDist } from './color.js';

async function decode(file) {
  if ('createImageBitmap' in window) {
    try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { /* fall through */ }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function toCanvas(src, maxSide) {
  const w = src.width, h = src.height;
  const k = Math.min(1, maxSide / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.round(w * k);
  c.height = Math.round(h * k);
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  return c;
}

const toBlob = (canvas, q) => new Promise((res) => canvas.toBlob(res, 'image/jpeg', q));

export async function processPhoto(file) {
  const src = await decode(file);
  const full = toCanvas(src, 1600);
  const thumb = toCanvas(src, 480);
  const colors = extractColors(toCanvas(src, 96));
  const [photo, thumbBlob] = await Promise.all([toBlob(full, 0.85), toBlob(thumb, 0.8)]);
  if (src.close) src.close();
  return { photo, thumb: thumbBlob, colors };
}

// k-means on a 96px copy. Border pixels estimate the backdrop so the
// wall or bedsheet behind the item doesn't win.
export function extractColors(canvas, k = 4) {
  const { width: w, height: h } = canvas;
  const data = canvas.getContext('2d').getImageData(0, 0, w, h).data;
  const px = [], border = [];
  const edge = Math.max(2, Math.round(Math.min(w, h) * 0.06));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (data[i + 3] < 128) continue;
      const p = [data[i], data[i + 1], data[i + 2]];
      if (x < edge || y < edge || x >= w - edge || y >= h - edge) border.push(p);
      else px.push(p);
    }
  }
  const avg = border.reduce((a, p) => [a[0] + p[0], a[1] + p[1], a[2] + p[2]], [0, 0, 0]).map((v) => v / border.length);
  const spread = border.reduce((s, p) => s + colorDist(p, avg), 0) / border.length;
  let pts = px;
  if (spread < 60) {
    const kept = px.filter((p) => colorDist(p, avg) > 70);
    if (kept.length > px.length * 0.12) pts = kept;
  }
  return kmeans(pts, k);
}

function kmeans(pts, k) {
  if (!pts.length) return [];
  const step = Math.max(1, Math.floor(pts.length / k));
  let cents = Array.from({ length: k }, (_, i) => [...pts[Math.min(pts.length - 1, i * step + Math.floor(step / 2))]]);
  let assign = new Array(pts.length).fill(0);
  for (let it = 0; it < 10; it++) {
    const sums = cents.map(() => [0, 0, 0, 0]);
    pts.forEach((p, i) => {
      let bi = 0, bd = Infinity;
      cents.forEach((c, j) => { const d = colorDist(p, c); if (d < bd) { bd = d; bi = j; } });
      assign[i] = bi;
      const s = sums[bi]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++;
    });
    cents = sums.map((s, j) => (s[3] ? [s[0] / s[3], s[1] / s[3], s[2] / s[3]] : cents[j]));
  }
  const counts = cents.map(() => 0);
  assign.forEach((a) => counts[a]++);
  let clusters = cents.map((c, i) => ({ rgb: c, n: counts[i] })).filter((c) => c.n > 0).sort((a, b) => b.n - a.n);
  const merged = [];
  for (const c of clusters) {
    const m = merged.find((x) => colorDist(x.rgb, c.rgb) < 40);
    if (m) {
      const t = m.n + c.n;
      m.rgb = m.rgb.map((v, i) => (v * m.n + c.rgb[i] * c.n) / t);
      m.n = t;
    } else merged.push({ ...c });
  }
  const total = merged.reduce((s, c) => s + c.n, 0);
  return merged
    .sort((a, b) => b.n - a.n)
    .slice(0, 3)
    .map((c) => ({ hex: rgbToHex(c.rgb), pct: Math.round((c.n / total) * 100) }));
}
