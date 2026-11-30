// Duplicate detection, limits and the brand book. All derived from items.
import { colorDist, hexToRgb, nameColor } from './color.js';
import { pairScore, PAIR_OK } from './harmony.js';

const patternGroup = (p) => (p === 'Solid' || p === 'Texture' || !p ? 'plain' : p);

// 'twin' | 'near' | null
export function similarity(a, b) {
  if (a.sub !== b.sub) return null;
  if (patternGroup(a.pattern) !== patternGroup(b.pattern)) return null;
  const d = colorDist(hexToRgb(a.color), hexToRgb(b.color));
  if (d < 28 || (nameColor(a.color).name === nameColor(b.color).name && d < 45)) return 'twin';
  if (d < 60) return 'near';
  return null;
}

export function findGroups(items) {
  const parent = new Map(items.map((i) => [i.id, i.id]));
  const find = (x) => (parent.get(x) === x ? x : (parent.set(x, find(parent.get(x))), parent.get(x)));
  const level = new Map();
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const s = similarity(items[i], items[j]);
      if (!s) continue;
      const ri = find(items[i].id), rj = find(items[j].id);
      if (ri !== rj) parent.set(ri, rj);
      const root = find(items[j].id);
      if (s === 'near' || !level.has(root)) level.set(root, s === 'near' ? 'near' : level.get(root) || 'twin');
    }
  }
  const groups = new Map();
  for (const it of items) {
    const r = find(it.id);
    if (!groups.has(r)) groups.set(r, []);
    groups.get(r).push(it);
  }
  return [...groups.entries()]
    .filter(([, g]) => g.length > 1)
    .map(([r, g]) => {
      const lvl = g.every((x, i) => g.every((y, k) => i >= k || similarity(x, y) === 'twin')) ? 'twin' : 'near';
      return { id: g.map((x) => x.id).sort().join('|'), items: g, level: lvl, intentional: g.every((x) => x.dupeOk), label: `${g.length} × ${nameColor(g[0].color).name} ${g[0].sub.toLowerCase()}` };
    })
    .sort((a, b) => Number(a.intentional) - Number(b.intentional) || b.items.length - a.items.length);
}

export function matchesFor(candidate, items) {
  return items
    .filter((x) => x.id !== candidate.id)
    .map((x) => ({ item: x, level: similarity(candidate, x) }))
    .filter((m) => m.level)
    .sort((a, b) => (a.level === 'twin' ? -1 : 1) - (b.level === 'twin' ? -1 : 1));
}

export function pairsAdded(candidate, items, undertone) {
  return items.filter((x) => x.id !== candidate.id).filter((x) => (pairScore(candidate, x, undertone)?.score ?? 0) >= PAIR_OK).length;
}

// Limits: { id, sub, family|null, max }
export function limitCount(limit, items) {
  return items.filter((i) => i.sub === limit.sub && (!limit.family || i.family === limit.family)).length;
}
export function limitsHit(candidate, items, limits) {
  return (limits || [])
    .filter((l) => l.sub === candidate.sub && (!l.family || l.family === candidate.family))
    .map((l) => ({ limit: l, count: limitCount(l, items.filter((i) => i.id !== candidate.id)) }))
    .filter((x) => x.count >= x.limit.max);
}

// Brand book
export const brandKey = (b) => (b || '').trim().toLowerCase();
export function canonicalBrand(input, items) {
  const k = brandKey(input);
  if (!k) return '';
  const hit = items.find((i) => brandKey(i.brand) === k);
  return hit ? hit.brand : input.trim();
}

const mode = (arr) => {
  const c = new Map();
  arr.forEach((v) => c.set(v, (c.get(v) || 0) + 1));
  return [...c.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
};
export const FIT_VERDICT = { small: 'Runs small → size up', true: 'True to size', large: 'Runs large → size down' };

export function brandBook(items) {
  const by = new Map();
  for (const it of items) {
    const k = brandKey(it.brand);
    if (!k) continue;
    if (!by.has(k)) by.set(k, { key: k, name: it.brand.trim(), items: [] });
    by.get(k).items.push(it);
  }
  return [...by.values()]
    .map((b) => {
      const cats = new Map();
      for (const it of b.items) {
        if (!cats.has(it.category)) cats.set(it.category, []);
        cats.get(it.category).push(it);
      }
      const rows = [...cats.entries()].map(([category, list]) => {
        const sizes = list.map((i) => (i.size || '').trim()).filter(Boolean);
        const fits = list.map((i) => i.fit).filter(Boolean);
        return { category, size: mode(sizes) || '—', fit: mode(fits) || null, n: list.length };
      });
      const notes = [...new Set(b.items.map((i) => (i.fitNote || '').trim()).filter(Boolean))];
      return { ...b, rows, notes };
    })
    .sort((a, b) => b.items.length - a.items.length || a.name.localeCompare(b.name));
}
