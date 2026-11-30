import { useEffect, useRef, useState } from 'react';
import { CATEGORIES, OCCASIONS, PATTERNS } from '../lib/harmony.js';
import { describe, paletteFit } from '../lib/color.js';
import { processPhoto } from '../lib/image.js';
import { db, newId } from '../lib/db.js';
import { Header, Icon, Photo } from '../components/ui.jsx';

const DEFAULT_F = {
  'T-shirt': 1, Hoodie: 1, Polo: 2, 'Oxford shirt': 3, 'Button-up': 2, 'Dress shirt': 4, Sweater: 3, Knit: 3,
  Jeans: 2, Chinos: 3, Trousers: 4, Corduroys: 3, Shorts: 1, Blazer: 4, Jacket: 2, Overshirt: 2, Coat: 4, Vest: 3,
  'Full suit': 5, 'Suit jacket': 4, 'Suit trousers': 4, Sneakers: 1, Boots: 2, Loafers: 3, 'Dress shoes': 5, Chukkas: 3,
  Belt: 3, Tie: 4, Watch: 3, Scarf: 3, Hat: 2, 'Pocket square': 5,
};
const occasionsFor = (f) => OCCASIONS.filter((o) => (o === 'Casual' ? f <= 3 : o === 'Date' ? f >= 2 && f <= 4 : f >= 4));
const FIT_LABEL = { fit: ['▲ Fit', 'var(--gain)'], ok: ['● OK', 'var(--ink)'], caution: ['▼ Caution', 'var(--accent)'] };

function blankDraft() {
  return { category: 'Top', sub: 'Oxford shirt', pattern: 'Solid', formality: 3, occasions: occasionsFor(3), name: '', nameTouched: false };
}

export default function AddItem({ editItem, undertone, neutralWells, onDone, onBack }) {
  const camRef = useRef(null), libRef = useRef(null);
  const [queue, setQueue] = useState([]);
  const [done, setDone] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [shot, setShot] = useState(editItem ? { photo: editItem.photo, thumb: editItem.thumb, colors: editItem.colors || [] } : null);
  const [color, setColor] = useState(editItem?.color || null);
  const [d, setD] = useState(editItem ? { ...editItem, nameTouched: true } : blankDraft());

  useEffect(() => {
    if (editItem || shot || busy || !queue.length) return;
    const [file, ...rest] = queue;
    setBusy(true); setErr('');
    processPhoto(file)
      .then((r) => { setShot(r); setColor(r.colors[0]?.hex || '#808080'); setQueue(rest); })
      .catch(() => { setErr('Could not read that photo. Try another.'); setQueue(rest); })
      .finally(() => setBusy(false));
  }, [queue, shot, busy, editItem]);

  const info = color ? describe(color) : null;
  const autoName = info ? `${info.name} ${d.sub.toLowerCase()}` : d.sub;
  const name = d.nameTouched ? d.name : autoName;
  const set = (patch) => setD((x) => ({ ...x, ...patch }));

  const pick = (files) => { if (files?.length) setQueue((q) => [...q, ...files]); };

  async function save() {
    if (!name.trim()) { setErr('Give the item a name.'); return; }
    const item = {
      id: editItem?.id || newId(),
      createdAt: editItem?.createdAt || Date.now(),
      name: name.trim(), category: d.category, sub: d.sub, pattern: d.pattern, formality: d.formality,
      occasions: d.occasions, color, family: info.family, colors: shot.colors, photo: shot.photo, thumb: shot.thumb,
    };
    await db.items.put(item);
    if (editItem) { onDone(item.id); return; }
    setDone((n) => n + 1);
    setShot(null); setColor(null);
    setD((x) => ({ ...blankDraft(), category: x.category, sub: x.sub, formality: x.formality, occasions: x.occasions, pattern: 'Solid' }));
  }
  const skip = () => { setShot(null); setColor(null); if (!queue.length) onBack(); };

  const inputs = (
    <>
      <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { pick([...e.target.files]); e.target.value = ''; }} />
      <input ref={libRef} type="file" accept="image/*" multiple hidden onChange={(e) => { pick([...e.target.files]); e.target.value = ''; }} />
    </>
  );

  if (!shot) {
    return (
      <div className="scroll">
        {inputs}
        <Header onBack={onBack} eyebrow="Capture" title={busy ? 'SCANNING' : 'ADD ITEMS'} dot right={busy ? <span className="hud-tag hud-tag--live"><span className="hud-dot" />Tagging</span> : null} />
        <section className="hud-panel glass hud-panel--active" style={{ padding: 16 }}>
          <p style={{ margin: '0 0 12px', fontSize: 14, color: 'var(--ink-dim)' }}>
            Hang it on a plain wall or lay it flat on a bed, in daylight. Colors are read on this phone; nothing is uploaded.
          </p>
          <div style={{ display: 'grid', gap: 10 }}>
            <button className="hud-btn hud-btn--primary btn-full" disabled={busy} onClick={() => camRef.current.click()}><Icon name="camera" size={18} />Take photo</button>
            <button className="hud-btn hud-btn--ghost btn-full" disabled={busy} onClick={() => libRef.current.click()}><Icon name="images" size={18} />Choose from library (batch)</button>
          </div>
        </section>
        {busy ? <p className="hud-label" style={{ textAlign: 'center' }}>Reading colors…</p> : null}
        {done ? <p className="hud-label" style={{ textAlign: 'center' }}>Saved this session: {done}</p> : null}
        {err ? <p className="hud-field__msg danger-text">{err}</p> : null}
      </div>
    );
  }

  const fit = color ? FIT_LABEL[paletteFit(color, undertone)] : null;
  return (
    <div className="scroll">
      {inputs}
      <Header onBack={editItem ? onBack : skip} eyebrow={editItem ? 'Edit item' : `Capture // ${queue.length} more in batch`} title={editItem ? 'EDIT' : 'TAG IT'} dot
        right={<span className="hud-tag hud-tag--live"><span className="hud-dot" />On_device</span>} />
      <section className="hud-panel glass hud-panel--active" style={{ padding: 12 }}>
        <div style={{ maxWidth: 220, margin: '0 auto' }}><Photo blob={shot.thumb} alt="New item" neutral={neutralWells} /></div>
      </section>

      <section className="hud-panel glass" style={{ padding: '12px 16px' }}>
        <header className="hud-panel__head"><h2 className="hud-panel__title">Color</h2><span className="hud-label">Tap the main one</span></header>
        <div className="row" style={{ gap: 14, flexWrap: 'wrap' }}>
          {shot.colors.map((c, i) => (
            <button key={c.hex} className="swatch-btn" aria-pressed={color === c.hex} aria-label={`${describe(c.hex).name} ${c.pct}%`}
              style={{ width: 44 - i * 8, height: 44 - i * 8, background: c.hex }} onClick={() => setColor(c.hex)} />
          ))}
          <label className="row" style={{ gap: 6, marginLeft: 'auto' }}>
            <span className="hud-label">Fix</span>
            <input type="color" value={color || '#808080'} onChange={(e) => setColor(e.target.value)} aria-label="Pick the color manually"
              style={{ width: 40, height: 32, border: 0, background: 'none', padding: 0 }} />
          </label>
        </div>
        {info ? (
          <div className="grid3" style={{ marginTop: 10, gap: 8 }}>
            <div className="cell"><span className="hud-label">{info.name}</span><div className="v">{info.value}</div></div>
            <div className="cell"><span className="hud-label">Temp</span><div className="v">{info.temp}</div></div>
            <div className="cell"><span className="hud-label">Palette</span><div className="v" style={{ color: fit[1] }}>{fit[0]}</div></div>
          </div>
        ) : null}
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <label className="hud-field"><span className="hud-label">Name</span>
          <input className="hud-input" value={name} onChange={(e) => set({ name: e.target.value, nameTouched: true })} />
        </label>
        <div className="grid2">
          <label className="hud-field"><span className="hud-label">Category</span>
            <select className="hud-input" value={d.category} onChange={(e) => {
              const sub = CATEGORIES[e.target.value][0]; const f = DEFAULT_F[sub] || 3;
              set({ category: e.target.value, sub, formality: f, occasions: occasionsFor(f) });
            }}>{Object.keys(CATEGORIES).map((c) => <option key={c}>{c}</option>)}</select>
          </label>
          <label className="hud-field"><span className="hud-label">Type</span>
            <select className="hud-input" value={d.sub} onChange={(e) => { const f = DEFAULT_F[e.target.value] || 3; set({ sub: e.target.value, formality: f, occasions: occasionsFor(f) }); }}>
              {CATEGORIES[d.category].map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
        </div>
        <div className="hud-field"><span className="hud-label">Pattern</span>
          <div className="chips">{PATTERNS.map((p) => (
            <button key={p} className={'hud-tag hud-tag--solid chip-btn' + (d.pattern === p ? '' : ' off')} aria-pressed={d.pattern === p} onClick={() => set({ pattern: p })}>{p}</button>
          ))}</div>
        </div>
        <div className="hud-field"><span className="hud-label">Formality // 1 gym – 5 black tie</span>
          <div className="seg">{[1, 2, 3, 4, 5].map((n) => (
            <button key={n} className={'hud-btn ' + (d.formality === n ? 'hud-btn--primary' : 'hud-btn--ghost')} aria-pressed={d.formality === n} onClick={() => set({ formality: n })}>{n}</button>
          ))}</div>
        </div>
        <div className="hud-field"><span className="hud-label">Occasions</span>
          <div className="chips">{OCCASIONS.map((o) => {
            const on = d.occasions.includes(o);
            return <button key={o} className={'hud-tag hud-tag--solid chip-btn' + (on ? '' : ' off')} aria-pressed={on}
              onClick={() => set({ occasions: on ? d.occasions.filter((x) => x !== o) : [...d.occasions, o] })}>{o}</button>;
          })}</div>
        </div>
      </section>
      {err ? <p className="hud-field__msg danger-text">{err}</p> : null}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 10 }}>
        <button className="hud-btn hud-btn--ghost btn-full" onClick={editItem ? onBack : skip}>{editItem ? 'Cancel' : 'Skip'}</button>
        <button className="hud-btn hud-btn--primary btn-full" onClick={save}>{editItem ? 'Save changes' : queue.length ? 'Save + next' : 'Save'}</button>
      </div>
    </div>
  );
}
