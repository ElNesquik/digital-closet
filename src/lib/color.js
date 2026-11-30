// Color math, naming and palette rules. Everything runs on-device.

export const hexToRgb = (hex) => {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};
export const rgbToHex = ([r, g, b]) =>
  '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

export function rgbToHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h * 60, s, l];
}

// Perceptual-ish RGB distance ("redmean")
export function colorDist(a, b) {
  const rm = (a[0] + b[0]) / 2;
  const dr = a[0] - b[0], dg = a[1] - b[1], db = a[2] - b[2];
  return Math.sqrt((2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db);
}

// Menswear-oriented named colors. family drives the rules.
export const NAMED = [
  ['#000000', 'Black', 'Black'], ['#1c1c1c', 'Jet', 'Black'],
  ['#36454f', 'Charcoal', 'Grey'], ['#4a4a48', 'Graphite', 'Grey'], ['#808080', 'Mid grey', 'Grey'],
  ['#b5b5b0', 'Light grey', 'Grey'], ['#d9d9d6', 'Heather', 'Grey'],
  ['#ffffff', 'Optic white', 'White'], ['#f5f2ea', 'Off-white', 'White'], ['#ede3d1', 'Ecru', 'White'],
  ['#f3e5c8', 'Cream', 'White'], ['#c8bba6', 'Stone', 'Tan'], ['#d2b48c', 'Tan', 'Tan'],
  ['#c19a6b', 'Camel', 'Tan'], ['#a39382', 'Taupe', 'Tan'], ['#c3b091', 'Khaki', 'Tan'],
  ['#8b4a2b', 'Cognac', 'Brown'], ['#7a5232', 'Tobacco', 'Brown'], ['#6b4a2f', 'Walnut', 'Brown'],
  ['#5c3a21', 'Chocolate', 'Brown'], ['#3d2817', 'Espresso', 'Brown'],
  ['#708238', 'Olive', 'Olive'], ['#6b6b47', 'Olive drab', 'Olive'], ['#4b5320', 'Army', 'Olive'],
  ['#9caf88', 'Sage', 'Green'], ['#2f4f3a', 'Forest', 'Green'], ['#1f6f5c', 'Emerald', 'Green'],
  ['#1f2a44', 'Navy', 'Navy'], ['#2e3a59', 'Ink navy', 'Navy'], ['#14213d', 'Midnight', 'Navy'],
  ['#3b5b8c', 'Denim', 'Blue'], ['#5b7fa6', 'Mid blue', 'Blue'], ['#a9bfd6', 'Light blue', 'Blue'],
  ['#c9d9ea', 'Pale blue', 'Blue'], ['#2f6f8f', 'Teal blue', 'Blue'],
  ['#6d2e3a', 'Burgundy', 'Red'], ['#4a1c24', 'Oxblood', 'Red'], ['#a52a2a', 'Brick red', 'Red'],
  ['#c0392b', 'Red', 'Red'], ['#b7410e', 'Rust', 'Rust'], ['#9c4a26', 'Burnt orange', 'Rust'],
  ['#c66b3d', 'Terracotta', 'Rust'], ['#e07a1f', 'Orange', 'Rust'],
  ['#d4a017', 'Mustard', 'Yellow'], ['#e8c547', 'Yellow', 'Yellow'],
  ['#5b3a5e', 'Plum', 'Purple'], ['#7d5ba6', 'Purple', 'Purple'], ['#e8b4b8', 'Dusty pink', 'Pink'],
].map(([hex, name, family]) => ({ hex, name, family, rgb: hexToRgb(hex) }));

export const FAMILIES = ['Brown', 'Tan', 'Olive', 'Green', 'Navy', 'Blue', 'Grey', 'Black', 'White', 'Red', 'Rust', 'Yellow', 'Purple', 'Pink'];
export const FAMILY_SWATCH = {
  Brown: '#6b4a2f', Tan: '#c19a6b', Olive: '#6b6b47', Green: '#2f4f3a', Navy: '#2e3a59', Blue: '#5b7fa6',
  Grey: '#4a4a48', Black: '#151515', White: '#ede3d1', Red: '#6d2e3a', Rust: '#9c4a26', Yellow: '#d4a017',
  Purple: '#5b3a5e', Pink: '#e8b4b8',
};
const NEUTRAL_FAMILIES = new Set(['Brown', 'Tan', 'Olive', 'Navy', 'Grey', 'Black', 'White', 'Blue']);

export function nameColor(hex) {
  const rgb = hexToRgb(hex);
  let best = NAMED[0], bd = Infinity;
  for (const c of NAMED) {
    const d = colorDist(rgb, c.rgb);
    if (d < bd) { bd = d; best = c; }
  }
  return { name: best.name, family: best.family };
}

export function describe(hex) {
  const [h, s, l] = rgbToHsl(hexToRgb(hex));
  const { name, family } = nameColor(hex);
  const value = l < 0.3 ? 'Dark' : l < 0.62 ? 'Mid' : 'Light';
  let temp = 'Neutral';
  if (s >= 0.12) {
    if (h < 75 || h >= 330) temp = 'Warm';
    else if (h >= 170 && h < 300) temp = 'Cool';
  }
  const neutral = NEUTRAL_FAMILIES.has(family) && !(family === 'Blue' && s > 0.5);
  return { name, family, value, temp, h, s, l, neutral };
}

// Palette fit for the user's undertone. Returns 'fit' | 'ok' | 'caution'.
export function paletteFit(hex, undertone = 'neutral-warm') {
  const d = describe(hex);
  const opticWhite = d.l > 0.94 && d.s < 0.08;
  const pureBlack = d.l < 0.08;
  const neon = d.s > 0.85 && d.l > 0.4 && d.l < 0.7;
  const icy = d.l > 0.8 && d.s > 0.25 && d.temp === 'Cool';
  const warmFriendly = ['Brown', 'Tan', 'Olive', 'Rust', 'Yellow', 'Green', 'Red', 'White'].includes(d.family);
  if (undertone === 'cool') {
    if (['Rust', 'Yellow'].includes(d.family) || neon) return 'caution';
    if (['Navy', 'Grey', 'Blue', 'Black', 'Purple'].includes(d.family) || opticWhite) return 'fit';
    return 'ok';
  }
  if (neon || icy) return 'caution';
  if (undertone === 'warm' && (opticWhite || pureBlack || d.temp === 'Cool')) return 'caution';
  if ((opticWhite || pureBlack) && undertone === 'neutral-warm') return 'ok';
  if (warmFriendly || ['Navy', 'Grey'].includes(d.family)) return 'fit';
  return 'ok';
}
