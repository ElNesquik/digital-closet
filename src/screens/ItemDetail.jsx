import { useMemo, useState } from 'react';
import { describe, paletteFit } from '../lib/color.js';
import { pairsFor, PAIR_OK } from '../lib/harmony.js';
import { db } from '../lib/db.js';
import { Header, Icon, Photo } from '../components/ui.jsx';

export default function ItemDetail({ item, items, undertone, neutralWells, onBack, onEdit, openItem }) {
  const [confirmDel, setConfirmDel] = useState(false);
  const pairs = useMemo(() => pairsFor(item, items, undertone), [item, items, undertone]);
  const good = pairs.filter((p) => p.score >= PAIR_OK);
  const info = describe(item.color);
  const fit = paletteFit(item.color, undertone);
  const role = info.neutral ? 'Neutral base' : info.s > 0.45 ? 'Statement' : 'Secondary';

  async function del() {
    if (!confirmDel) { setConfirmDel(true); return; }
    await db.items.delete(item.id);
    onBack();
  }

  return (
    <div className="scroll">
      <Header onBack={onBack} eyebrow={`${item.category} // ${item.sub}`} title={item.name}
        right={<button className="hud-btn hud-btn--ghost" style={{ height: 40 }} onClick={onEdit}>Edit</button>} />
      <div style={{ display: 'grid', gridTemplateColumns: '150px 1fr', gap: 12 }}>
        <div className="hud-panel glass" style={{ padding: 8 }}><Photo blob={item.photo || item.thumb} alt={item.name} neutral={neutralWells} /></div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="cell"><span className="hud-label">Hue</span><div className="v row" style={{ gap: 6 }}><span className="dot-sw" style={{ width: 14, height: 14, background: item.color }} />{info.name}</div></div>
          <div className="cell"><span className="hud-label">Value // Temp</span><div className="v">{info.value} // {info.temp}</div></div>
          <div className="cell"><span className="hud-label">Formality</span><div className="v">{item.formality} // {item.pattern}</div></div>
          <div className="cell"><span className="hud-label">Role // Palette</span><div className="v">{role} // {fit === 'fit' ? '▲' : fit === 'ok' ? '●' : '▼'}</div></div>
        </div>
      </div>
      <div className="grid2">
        <div className="hud-panel glass stat"><span className="hud-label">Pairs_with</span><div className="num hud-glow" style={{ color: 'var(--accent)' }}>{good.length}</div><span className="hud-label">Of {pairs.length} // score ≥ {PAIR_OK}</span></div>
        <div className="hud-panel glass stat"><span className="hud-label">Occasions</span><div style={{ fontSize: 15, marginTop: 6 }}>{item.occasions?.length ? item.occasions.join(' · ') : 'None set'}</div></div>
      </div>
      {item.brand || item.size ? (
        <div className="hud-panel glass" style={{ padding: '10px 14px', display: 'grid', gridTemplateColumns: '1fr auto', gap: 4, alignItems: 'center' }}>
          <span><span className="hud-label">Brand // size</span><div style={{ fontSize: 16 }}>{item.brand || 'No brand'} {item.size ? `// ${item.size}` : ''}</div></span>
          <span className="hud-label" style={{ color: item.fit && item.fit !== 'true' ? 'var(--accent)' : 'var(--ink-dim)' }}>
            {item.fit === 'small' ? '▼ Runs small' : item.fit === 'large' ? '▲ Runs large' : item.fit === 'true' ? '● True to size' : ''}
          </span>
          {item.fitNote ? <span style={{ gridColumn: '1 / -1', fontSize: 13, color: 'var(--ink-dim)' }}>{item.fitNote}</span> : null}
        </div>
      ) : null}
      <section className="hud-panel glass hud-panel--active" style={{ padding: '12px 16px' }}>
        <header className="hud-panel__head"><h2 className="hud-panel__title">Best pairs</h2><span className="hud-label">Score // 100</span></header>
        {pairs.length === 0 ? <p style={{ margin: 0, fontSize: 14, color: 'var(--ink-dim)' }}>Add items from other categories to see pairings.</p> : null}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {pairs.slice(0, 8).map((p) => (
            <button key={p.item.id} onClick={() => openItem(p.item.id)}
              style={{ display: 'grid', gridTemplateColumns: '18px 1fr auto 34px', gap: 8, alignItems: 'center', background: 'none', border: 0, color: 'var(--ink)', padding: '7px 0', textAlign: 'left', font: 'inherit', cursor: 'pointer' }}>
              <span className="dot-sw" style={{ width: 16, height: 16, background: p.item.color }} />
              <span style={{ fontSize: 14 }}>{p.item.name}</span>
              <span className="hud-label" style={{ color: 'var(--ink-dim)' }}>{p.why}</span>
              <span className="hud-data" style={{ textAlign: 'right', color: p.score >= PAIR_OK ? 'var(--gain)' : 'var(--ink-dim)' }}>{p.score}</span>
            </button>
          ))}
        </div>
      </section>
      <button className="hud-btn hud-btn--ghost btn-full" onClick={del} onBlur={() => setConfirmDel(false)}>
        <Icon name="trash" size={16} /><span className={confirmDel ? 'danger-text' : ''}>{confirmDel ? 'Tap again to delete for good' : 'Delete item'}</span>
      </button>
    </div>
  );
}
