import { useMemo } from 'react';
import { CATEGORIES } from '../lib/harmony.js';
import { FAMILIES, FAMILY_SWATCH } from '../lib/color.js';
import { brandKey } from '../lib/dupes.js';
import { Photo, Icon } from '../components/ui.jsx';
import Brands from './Brands.jsx';

export default function Closet({ items, counts, lastBackup, neutralWells, openItem, onAdd, openSettings, ui, setUi, brandNotes, saveBrandNote }) {
  const { view = 'items', cat = 'All', fam = null, brand = null } = ui;
  const set = (patch) => setUi((u) => ({ ...u, ...patch }));

  const cats = ['All', ...Object.keys(CATEGORIES).filter((c) => items.some((i) => i.category === c))];
  const fams = FAMILIES.filter((f) => items.some((i) => i.family === f));
  const brandName = brand ? items.find((i) => brandKey(i.brand) === brand)?.brand : null;
  const shown = useMemo(
    () => items.filter((i) => (cat === 'All' || i.category === cat) && (!fam || i.family === fam) && (!brand || brandKey(i.brand) === brand)),
    [items, cat, fam, brand],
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
          <div className="seg2" role="tablist" aria-label="Closet view">
            <button role="tab" aria-selected={view === 'items'} className={'hud-btn ' + (view === 'items' ? 'hud-btn--primary' : 'hud-btn--ghost')} onClick={() => set({ view: 'items' })}>Items</button>
            <button role="tab" aria-selected={view === 'brands'} className={'hud-btn ' + (view === 'brands' ? 'hud-btn--primary' : 'hud-btn--ghost')} onClick={() => set({ view: 'brands' })}>Brands</button>
          </div>

          {view === 'brands' ? (
            <Brands items={items} brandNotes={brandNotes} saveBrandNote={saveBrandNote}
              openBrand={(k) => set({ view: 'items', brand: k, cat: 'All', fam: null })} />
          ) : (
            <>
              <nav className="tabs" aria-label="Category">
                {cats.map((c) => (
                  <button key={c} className="hud-nav__item" aria-current={cat === c ? 'page' : undefined} onClick={() => set({ cat: c })}>{c}</button>
                ))}
              </nav>
              {fams.length > 1 ? (
                <div className="row" style={{ gap: 8 }}>
                  <span className="hud-label">Color</span>
                  <div className="tabs" style={{ flex: 1, gap: 8, padding: 4 }}>
                    {fams.map((f) => (
                      <button key={f} className="swatch-btn" aria-label={f + ' family'} aria-pressed={fam === f} style={{ background: FAMILY_SWATCH[f] }} onClick={() => set({ fam: fam === f ? null : f })} />
                    ))}
                  </div>
                  <span className="hud-label hud-accent">{fam ? `${fam} // ${shown.length}` : 'All'}</span>
                </div>
              ) : null}
              {brand ? (
                <div className="between">
                  <span className="hud-tag hud-tag--solid">Brand: {brandName || brand}</span>
                  <button className="hud-btn hud-btn--ghost" style={{ height: 34 }} onClick={() => set({ brand: null })}>Clear ×</button>
                </div>
              ) : null}
              <div className="grid2">
                {shown.map((it) => (
                  <button key={it.id} className="tile" onClick={() => openItem(it.id)}>
                    <Photo blob={it.thumb} color={it.color} alt={it.name} neutral={neutralWells} />
                    <span style={{ fontSize: 14, lineHeight: '18px', padding: '0 4px' }}>{it.name}</span>
                    <span className="between" style={{ padding: '0 4px 2px', width: '100%', boxSizing: 'border-box' }}>
                      <span className="hud-label" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{it.brand || it.sub}</span>
                      <span className="hud-label" style={{ flex: 'none' }}>{it.size || `F${it.formality}`}</span>
                    </span>
                  </button>
                ))}
              </div>
              {shown.length === 0 ? <p className="empty">Nothing matches this filter.</p> : null}
            </>
          )}
        </>
      )}
    </div>
  );
}
