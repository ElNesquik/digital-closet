// Pairing rules: value contrast, neutral base, hue relationship,
// one statement piece, formality match, palette fit.
import { describe, paletteFit } from './color.js';

export const CATEGORIES = {
  Top: ['T-shirt', 'Oxford shirt', 'Dress shirt', 'Button-up', 'Polo', 'Sweater', 'Knit', 'Hoodie'],
  Bottom: ['Jeans', 'Chinos', 'Trousers', 'Corduroys', 'Shorts'],
  Outerwear: ['Blazer', 'Jacket', 'Overshirt', 'Coat', 'Vest'],
  Suit: ['Full suit', 'Suit jacket', 'Suit trousers'],
  Shoes: ['Sneakers', 'Boots', 'Loafers', 'Dress shoes', 'Chukkas'],
  Accessory: ['Belt', 'Tie', 'Watch', 'Scarf', 'Hat', 'Pocket square'],
};
export const OCCASIONS = ['Casual', 'Date', 'Interview', 'Event'];
export const PATTERNS = ['Solid', 'Texture', 'Stripe', 'Check', 'Print'];

const hueGap = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };

export function isStatement(item) {
  const d = describe(item.color);
  return (!d.neutral && d.s > 0.45) || ['Check', 'Print'].includes(item.pattern);
}

export function pairScore(a, b, undertone) {
  if (a.category === b.category && a.category !== 'Accessory') return null;
  const da = describe(a.color), db = describe(b.color);
  let score = 50;
  const reasons = [];
  const dl = Math.abs(da.l - db.l);
  if (dl >= 0.25) { score += 20; reasons.push(['Contrast', 20]); }
  else if (dl >= 0.12) { score += 10; reasons.push(['Contrast', 10]); }
  else score -= 5;
  if (da.neutral || db.neutral) { score += 15; reasons.push(['Neutral', 15]); }
  if (da.neutral && db.neutral) score += 5;
  if (!da.neutral && !db.neutral) {
    const g = hueGap(da.h, db.h);
    if (g < 35) { score += 10; reasons.push(['Analogous', 10]); }
    else if (g >= 150) { score += 12; reasons.push(['Complement', 12]); }
    else score -= 10;
  } else if (da.family === db.family && da.family !== 'Grey') { score += 6; reasons.push(['Tonal', 6]); }
  if (isStatement(a) && isStatement(b)) score -= 20;
  const fg = Math.abs((a.formality || 3) - (b.formality || 3));
  score += [10, 5, -10, -25, -35][fg];
  if (fg >= 2) reasons.push(['Formality gap', -1]);
  [a, b].forEach((x) => { if (paletteFit(x.color, undertone) === 'caution') score -= 5; });
  score = Math.max(0, Math.min(100, Math.round(score)));
  const why = reasons.sort((x, y) => y[1] - x[1])[0]?.[0] || 'Mixed';
  return { score, why: fg >= 2 && score < 60 ? 'Formality gap' : why };
}

export const PAIR_OK = 70;

export function pairsFor(item, items, undertone) {
  return items
    .filter((x) => x.id !== item.id)
    .map((x) => ({ item: x, ...(pairScore(item, x, undertone) || {}) }))
    .filter((p) => p.score != null)
    .sort((a, b) => b.score - a.score);
}

export function pairCounts(items, undertone) {
  const m = new Map(items.map((i) => [i.id, 0]));
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const r = pairScore(items[i], items[j], undertone);
      if (r && r.score >= PAIR_OK) {
        m.set(items[i].id, m.get(items[i].id) + 1);
        m.set(items[j].id, m.get(items[j].id) + 1);
      }
    }
  }
  return m;
}
