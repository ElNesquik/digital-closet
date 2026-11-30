import { useRef, useState } from 'react';
import { CATEGORIES, PATTERNS } from '../lib/harmony.js';
import { describe, paletteFit, FAMILIES } from '../lib/color.js';
import { processPhoto } from '../lib/image.js';
import { db, newId } from '../lib/db.js';
import { findGroups, matchesFor, pairsAdded, limitsHit, limitCount, brandBook, brandKey, FIT_VERDICT } from '../lib/dupes.js';
import { Header, Icon, useBlobUrl } from '../components/ui.jsx';

const ALL_SUBS = Object.entries(CATEGORIES).flatMap(([c, subs]) => subs.map((s) => ({ category: c, sub: s })));

function Thumb({ blob, color, size = 56 }) {
  const url = useBlobUrl(blob);
  return (
    <div style={{ width: size, height: size * 1.25, borderRadius: 8, overflow: 'hidden', background: '#6e6e6e', flex: 'none', position: 'relative' }}>
      {url ? <img src={url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : null}
      <span className="dot-sw" style={{ position: 'absolute', right: 3, bottom: 3, width: 12, height: 12, background: color }} />
    </div>
  );
}

function BuyCheck({ items, limits, undertone }) {
  const camRef = useRef(null), libRef = useRef(null);
  const [c, setC] = useState({ category: 'Top', sub: 'Oxford shirt', pattern: 'Solid', color: null, brand: '', colors: [] });
  const [busy, setBusy] = useState(false);
  const set = (p) => setC((x) => ({ ...x, ...p }));
  const brands = [...new Map(items.filter((i) => brandKey(i.brand)).map((i) => [brandKey(i.brand), i.brand.trim()])).values()].sort();

  async function onPhoto(file) {
    if (!file) return;
    setBusy(true);
    try { const r = await processPhoto(file); set({ colors: r.colors, color: r.colors[0]?.hex || null }); } finally { setBusy(false); }
  }

  const info = c.color ? describe(c.color) : null;
  const cand = c.color ? { id: '__check__', category: c.category, sub: c.sub, pattern: c.pattern, color: c.color, family: info.family, formality: 3 } : null;
  const similar = cand ? matchesFor(cand, items) : [];
  const adds = cand ? pairsAdded(cand, items, undertone) : 0;
  const hits = cand ? limitsHit(cand, items, limits) : [];
  const fit = c.color ? paletteFit(c.color, undertone) : null;
  const book = brandKey(c.brand) ? brandBook(items).find((b) => b.key === brandKey(c.brand)) : null;
  const sizeRow = book?.rows.find((r) => r.category === c.category);
  const verdict = !cand ? null : similar.some((m) => m.level === 'twin') || hits.length ? ['Probably skip', 'var(--accent)'] : similar.length ? ['Think twice', 'var(--accent)'] : adds >= 3 ? ['Good buy', 'var(--gain)'] : ['Fine, low impact', 'var(--ink)'];

  return (
    <section className="hud-panel glass hud-panel--active" style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
      <header className="hud-panel__head" style={{ margin: 0 }}><h2 className="hud-panel__title">Should I buy this?</h2><span className="hud-label">Nothing is saved</span></header>
      <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { onPhoto(e.target.files[0]); e.target.value = ''; }} />
      <input ref={libRef} type="file" accept="image/*" hidden onChange={(e) => { onPhoto(e.target.files[0]); e.target.value = ''; }} />
      <div className="grid2">
        <button className="hud-btn hud-btn--ghost" style={{ justifyContent: 'center', height: 42 }} disabled={busy} onClick={() => camRef.current.click()}><Icon name="camera" size={16} />Snap it</button>
        <button className="hud-btn hud-btn--ghost" style={{ justifyContent: 'center', height: 42 }} disabled={busy} onClick={() => libRef.current.click()}><Icon name="images" size={16} />From photos</button>
      </div>
      <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
        {c.colors.map((x) => (
          <button key={x.hex} className="swatch-btn" aria-pressed={c.color === x.hex} aria-label={describe(x.hex).name} style={{ background: x.hex }} onClick={() => set({ color: x.hex })} />
        ))}
        <label className="row" style={{ gap: 6 }}>
          <span className="hud-label">{c.colors.length ? 'Fix' : 'Or pick color'}</span>
          <input type="color" value={c.color || '#2e3a59'} onChange={(e) => set({ color: e.target.value })} aria-label="Pick the color" style={{ width: 40, height: 32, border: 0, background: 'none', padding: 0 }} />
        </label>
        {info ? <span className="hud-label" style={{ marginLeft: 'auto' }}>{info.name}</span> : null}
      </div>
      <div className="grid2">
        <label className="hud-field"><span className="hud-label">Type</span>
          <select className="hud-input" value={c.sub} onChange={(e) => { const s = ALL_SUBS.find((x) => x.sub === e.target.value); set({ sub: s.sub, category: s.category }); }}>
            {Object.entries(CATEGORIES).map(([cat, subs]) => <optgroup key={cat} label={cat}>{subs.map((s) => <option key={s}>{s}</option>)}</optgroup>)}
          </select>
        </label>
        <label className="hud-field"><span className="hud-label">Pattern</span>
          <select className="hud-input" value={c.pattern} onChange={(e) => set({ pattern: e.target.value })}>{PATTERNS.map((p) => <option key={p}>{p}</option>)}</select>
        </label>
      </div>
      <label className="hud-field"><span className="hud-label">Brand (for your size)</span>
        <input className="hud-input" list="buy-brand-list" value={c.brand} placeholder="Optional" onChange={(e) => set({ brand: e.target.value })} />
        <datalist id="buy-brand-list">{brands.map((b) => <option key={b} value={b} />)}</datalist>
      </label>

      {cand ? (
        <div style={{ borderTop: '1px solid var(--line)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }} role="status">
          <div className="between">
            <span className="hud-dotface" style={{ fontSize: 22, fontWeight: 900, color: verdict[1] }}>{verdict[0].toUpperCase()}</span>
            <span className="hud-data" style={{ color: adds ? 'var(--gain)' : 'var(--ink-dim)' }}>▲ pairs with {adds}</span>
          </div>
          {similar.length ? similar.slice(0, 3).map((m) => (
            <div key={m.item.id} className="row" style={{ gap: 8 }}>
              <Thumb blob={m.item.thumb} color={m.item.color} size={32} />
              <span style={{ fontSize: 14, flex: 1 }}>You own: {m.item.name}</span>
              <span className="hud-label">{m.level === 'twin' ? 'Twin' : 'Near'}</span>
            </div>
          )) : <p style={{ margin: 0, fontSize: 14, color: 'var(--ink-dim)' }}>Nothing similar in your closet.</p>}
          {hits.map((h) => <p key={h.limit.id} style={{ margin: 0, fontSize: 14 }}>At your limit: {h.count}/{h.limit.max} {h.limit.sub.toLowerCase()}s.</p>)}
          {fit === 'caution' ? <p style={{ margin: 0, fontSize: 14 }}>▼ Color is outside your palette.</p> : null}
          {book ? (
            <p style={{ margin: 0, fontSize: 14 }}>
              {book.name}: {sizeRow ? <>you're <b>{sizeRow.size}</b> in {sizeRow.category.toLowerCase()}s{sizeRow.fit ? ` · ${FIT_VERDICT[sizeRow.fit]}` : ''}</> : `no ${c.category.toLowerCase()}s logged yet`}
            </p>
          ) : null}
        </div>
      ) : <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-dim)' }}>Snap the item or pick its color to see if it duplicates what you own.</p>}
    </section>
  );
}

function DupeGroups({ items, counts }) {
  const groups = findGroups(items);
  const active = groups.filter((g) => !g.intentional);
  const ok = groups.filter((g) => g.intentional);
  const [showOk, setShowOk] = useState(false);
  const mark = (g, val) => db.transaction('rw', db.items, () => Promise.all(g.items.map((i) => db.items.update(i.id, { dupeOk: val }))));
  const Group = ({ g }) => (
    <div style={{ borderTop: '1px solid var(--line-faint)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div className="between">
        <span style={{ fontSize: 15 }}>{g.label}</span>
        <span className={'hud-tag' + (g.level === 'twin' ? ' hud-tag--solid' : '')}>{g.level === 'twin' ? 'Twins' : 'Near'}</span>
      </div>
      {g.items.map((i) => (
        <div key={i.id} className="row" style={{ gap: 10 }}>
          <Thumb blob={i.thumb} color={i.color} size={36} />
          <span style={{ flex: 1, minWidth: 0 }}><span style={{ fontSize: 14 }}>{i.name}</span><br /><span className="hud-label">{[i.brand, i.size].filter(Boolean).join(' // ') || 'No brand'}</span></span>
          <span className="hud-data" style={{ color: 'var(--ink-dim)' }}>{counts.get(i.id) || 0} {(counts.get(i.id) || 0) === 1 ? 'pair' : 'pairs'}</span>
        </div>
      ))}
      <button className="hud-btn hud-btn--ghost" style={{ height: 36, alignSelf: 'flex-start' }} onClick={() => mark(g, !g.intentional)}>{g.intentional ? 'Flag again' : 'Mark intentional'}</button>
    </div>
  );
  return (
    <section className="hud-panel glass" style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <header className="hud-panel__head" style={{ margin: 0 }}><h2 className="hud-panel__title">Duplicates</h2><span className="hud-label">{active.length} {active.length === 1 ? 'group' : 'groups'}</span></header>
      {active.length ? active.map((g) => <Group key={g.id} g={g} />) : <p style={{ margin: 0, fontSize: 14, color: 'var(--ink-dim)' }}>{items.length ? 'No duplicates flagged.' : 'Add items to check for duplicates.'}</p>}
      {ok.length ? (
        <>
          <button className="hud-btn hud-btn--ghost" style={{ height: 34, alignSelf: 'flex-start' }} onClick={() => setShowOk(!showOk)}>{showOk ? 'Hide' : 'Show'} intentional ({ok.length})</button>
          {showOk ? ok.map((g) => <Group key={g.id} g={g} />) : null}
        </>
      ) : null}
    </section>
  );
}

function Limits({ items, limits, saveLimits }) {
  const [sub, setSub] = useState('T-shirt');
  const [family, setFamily] = useState('');
  const [max, setMax] = useState(3);
  return (
    <section className="hud-panel glass" style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <header className="hud-panel__head" style={{ margin: 0 }}><h2 className="hud-panel__title">Limits</h2><span className="hud-label">Soft caps</span></header>
      {limits.length ? limits.map((l) => {
        const n = limitCount(l, items);
        return (
          <div key={l.id} className="between">
            <span style={{ fontSize: 14 }}>{l.family ? l.family + ' ' : ''}{l.sub}</span>
            <span className="row" style={{ gap: 10 }}>
              <span className="hud-data" style={{ color: n > l.max ? 'var(--alert)' : n === l.max ? 'var(--accent)' : 'var(--gain)' }}>{n} / {l.max}</span>
              <button className="hud-btn hud-btn--ghost" aria-label={`Remove limit ${l.sub}`} style={{ height: 32, padding: '0 8px' }} onClick={() => saveLimits(limits.filter((x) => x.id !== l.id))}>×</button>
            </span>
          </div>
        );
      }) : <p style={{ margin: 0, fontSize: 14, color: 'var(--ink-dim)' }}>No limits set. Add one to get a warning when you hit it.</p>}
      <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr 64px', gap: 8, alignItems: 'end' }}>
        <label className="hud-field"><span className="hud-label">Type</span>
          <select className="hud-input" value={sub} onChange={(e) => setSub(e.target.value)}>
            {Object.entries(CATEGORIES).map(([cat, subs]) => <optgroup key={cat} label={cat}>{subs.map((s) => <option key={s}>{s}</option>)}</optgroup>)}
          </select>
        </label>
        <label className="hud-field"><span className="hud-label">Color</span>
          <select className="hud-input" value={family} onChange={(e) => setFamily(e.target.value)}>
            <option value="">Any</option>{FAMILIES.map((f) => <option key={f}>{f}</option>)}
          </select>
        </label>
        <label className="hud-field"><span className="hud-label">Max</span>
          <input className="hud-input" type="number" inputMode="numeric" min="1" max="30" value={max} onChange={(e) => setMax(Math.max(1, Math.min(30, Number(e.target.value) || 1)))} />
        </label>
      </div>
      <button className="hud-btn hud-btn--primary" style={{ justifyContent: 'center', height: 40 }}
        onClick={() => saveLimits([...limits.filter((l) => !(l.sub === sub && (l.family || '') === family)), { id: newId(), sub, family: family || null, max }])}>Add limit</button>
    </section>
  );
}

export default function Audit({ items, counts, limits, saveLimits, undertone }) {
  return (
    <div className="scroll">
      <Header eyebrow="Analysis // dupes + buying" title="AUDIT" dot />
      <BuyCheck items={items} limits={limits} undertone={undertone} />
      <DupeGroups items={items} counts={counts} />
      <Limits items={items} limits={limits} saveLimits={saveLimits} />
      <p className="hud-label" style={{ textAlign: 'center' }}>Gap analysis joins this tab in milestone 2</p>
    </div>
  );
}
