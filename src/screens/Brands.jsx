import { useState } from 'react';
import { brandBook, FIT_VERDICT } from '../lib/dupes.js';

function BrandCard({ b, note, onNote, onOpen }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(note || '');
  return (
    <section className="hud-panel glass" style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div className="between">
        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase' }}>{b.name}</h2>
        <button className="hud-btn hud-btn--ghost" style={{ height: 34, padding: '0 10px' }} onClick={onOpen}>{b.items.length} {b.items.length === 1 ? 'item' : 'items'} ›</button>
      </div>
      {b.rows.map((r) => (
        <div key={r.category} style={{ display: 'grid', gridTemplateColumns: '78px 70px 1fr', gap: 8, alignItems: 'baseline' }}>
          <span className="hud-label">{r.category}</span>
          <span className="hud-dotface" style={{ fontSize: 20, fontWeight: 900, color: 'var(--accent)' }}>{r.size}</span>
          <span style={{ fontSize: 13, color: r.fit && r.fit !== 'true' ? 'var(--ink)' : 'var(--ink-dim)' }}>
            {r.fit ? (r.fit === 'small' ? '▼ ' : r.fit === 'large' ? '▲ ' : '● ') + FIT_VERDICT[r.fit] : 'Fit not noted'}
          </span>
        </div>
      ))}
      {b.notes.length ? <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-dim)' }}>Item notes: {b.notes.join(' · ')}</p> : null}
      {editing ? (
        <div style={{ display: 'grid', gap: 8 }}>
          <label className="hud-field"><span className="hud-label">Brand note</span>
            <input className="hud-input" autoFocus value={draft} placeholder="e.g. slim cut, sleeves long" onChange={(e) => setDraft(e.target.value)} />
          </label>
          <div className="grid2">
            <button className="hud-btn hud-btn--ghost" style={{ justifyContent: 'center' }} onClick={() => { setDraft(note || ''); setEditing(false); }}>Cancel</button>
            <button className="hud-btn hud-btn--primary" style={{ justifyContent: 'center' }} onClick={() => { onNote(draft.trim()); setEditing(false); }}>Save note</button>
          </div>
        </div>
      ) : (
        <button onClick={() => setEditing(true)} style={{ background: 'none', border: 0, padding: 0, textAlign: 'left', font: 'inherit', cursor: 'pointer', color: note ? 'var(--ink)' : 'var(--ink-faint)', fontSize: 14 }}>
          {note ? `Note: ${note}` : '+ Add brand note'}
        </button>
      )}
    </section>
  );
}

export default function Brands({ items, brandNotes, saveBrandNote, openBrand }) {
  const book = brandBook(items);
  const unbranded = items.filter((i) => !(i.brand || '').trim()).length;
  if (!book.length) {
    return (
      <div className="hud-panel glass empty">
        <p style={{ margin: '0 0 6px', fontSize: 16, color: 'var(--ink)' }}>No brands yet.</p>
        <p style={{ margin: 0, fontSize: 14 }}>Open an item, tap Edit, and fill in Brand + size. Your size and fit per brand build up here automatically.</p>
      </div>
    );
  }
  return (
    <>
      {book.map((b) => (
        <BrandCard key={b.key} b={b} note={brandNotes[b.key]} onNote={(n) => saveBrandNote(b.key, n)} onOpen={() => openBrand(b.key)} />
      ))}
      {unbranded ? <p className="hud-label" style={{ textAlign: 'center' }}>{unbranded} items have no brand yet</p> : null}
    </>
  );
}
