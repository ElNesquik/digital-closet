import { useMemo, useState } from 'react';
import { CATEGORIES } from '../lib/harmony.js';
import { FAMILIES, FAMILY_SWATCH } from '../lib/color.js';
import { Photo, Icon } from '../components/ui.jsx';

export default function Closet({ items, counts, lastBackup, neutralWells, openItem, onAdd, openSettings }) {
  const [cat, setCat] = useState('All');
  const [fam, setFam] = useState(null);

  const cats = ['All', ...Object.keys(CATEGORIES).filter((c) => items.some((i) => i.category === c))];
  const fams = FAMILIES.filter((f) => items.some((i) => i.family === f));
  const shown = useMemo(
    () => items.filter((i) => (cat === 'All' || i.category === cat) && (!fam || i.family === fam)),
    [items, cat, fam],
  );
  const orphans = items.filter((i) => (counts.get(i.id) || 0) < 3).length;
  const backupAge = lastBackup ? Math.floor((Date.now() - lastBackup) / 86400000) + 'd' : 'Never';

  return (
    <div className="scroll">
      <div className="between">
        <span className="hud-label">Closet // on this phone</span>
        <button className="hud-btn hud-btn--ghost" aria-label="Settings" style={{ padding: '0 10px', height: 40 }} onClick={openSettings}><Icon name="gear" size={18} /></button>
      </div>
      <div>
        <span className="hud-eyebrow">Inventory</span>
        <h1 className="screen-title">{items.length} {items.length === 1 ? 'ITEM' : 'ITEMS'}</h1>
      </div>

      <div className="grid3">
        <div className="hud-panel glass stat"><span className="hud-label">Colors</span><div className="num hud-glow" style={{ color: 'var(--accent)' }}>{fams.length}</div></div>
        <div className="hud-panel glass stat"><span className="hud-label">Orphans</span><div className="num">{items.length ? orphans : 0}</div></div>
        <div className="hud-panel glass stat"><span className="hud-label">Backup</span><div className="num" style={{ fontSize: 24, color: backupAge === 'Never' ? 'var(--alert)' : 'var(--ink)' }}>{backupAge}</div></div>
      </div>

      {items.length === 0 ? (
        <div className="hud-panel glass empty">
          <p style={{ margin: '0 0 6px', fontSize: 16, color: 'var(--ink)' }}>Your closet is empty.</p>
          <p style={{ margin: '0 0 16px', fontSize: 14 }}>Shoot items on a hanger against a plain wall, in daylight. Batch by category.</p>
          <button className="hud-btn hud-btn--primary btn-full" onClick={onAdd}>Add first item</button>
        </div>
      ) : (
        <>
          <nav className="tabs" aria-label="Category">
            {cats.map((c) => (
              <button key={c} className="hud-nav__item" aria-current={cat === c ? 'page' : undefined} onClick={() => setCat(c)}>{c}</button>
            ))}
          </nav>
          {fams.length > 1 ? (
            <div className="row" style={{ gap: 8 }}>
              <span className="hud-label">Color</span>
              <div className="tabs" style={{ flex: 1, gap: 8, padding: 4 }}>
                {fams.map((f) => (
                  <button key={f} className="swatch-btn" aria-label={f + ' family'} aria-pressed={fam === f} style={{ background: FAMILY_SWATCH[f] }} onClick={() => setFam(fam === f ? null : f)} />
                ))}
              </div>
              <span className="hud-label hud-accent">{fam ? `${fam} // ${shown.length}` : 'All'}</span>
            </div>
          ) : null}
          <div className="grid2">
            {shown.map((it) => (
              <button key={it.id} className="tile" onClick={() => openItem(it.id)}>
                <Photo blob={it.thumb} color={it.color} alt={it.name} neutral={neutralWells} />
                <span style={{ fontSize: 14, lineHeight: '18px', padding: '0 4px' }}>{it.name}</span>
                <span className="between" style={{ padding: '0 4px 2px', width: '100%', boxSizing: 'border-box' }}>
                  <span className="hud-label">{it.sub}</span>
                  <span className="hud-label">F{it.formality}</span>
                </span>
              </button>
            ))}
          </div>
          {shown.length === 0 ? <p className="empty">Nothing matches this filter.</p> : null}
        </>
      )}
    </div>
  );
}
