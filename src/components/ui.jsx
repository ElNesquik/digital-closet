import { useEffect, useState } from 'react';

export function useBlobUrl(blob) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    if (!blob) { setUrl(null); return; }
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return url;
}

export function Photo({ blob, color, alt, neutral = true }) {
  const url = useBlobUrl(blob);
  return (
    <div className={'photo-well' + (neutral ? '' : ' neutral-off')}>
      {url ? <img src={url} alt={alt} loading="lazy" /> : null}
      {color ? <span className="chip" style={{ background: color }} /> : null}
    </div>
  );
}

const icons = {
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  build: 'M12 3l8 4v10l-8 4-8-4V7zM12 11v10M4 7l8 4 8-4',
  list: 'M4 6h16M4 12h16M4 18h10',
  gaps: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16zM12 8v4l3 2',
  plus: 'M12 5v14M5 12h14',
  back: 'M15 6l-6 6 6 6',
  gear: 'M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6zM4 12h2M18 12h2M12 4v2M12 18v2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4',
  camera: 'M4 8h4l2-3h4l2 3h4v11H4zM12 10a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7z',
  images: 'M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5M15 9h.01',
  trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
};
export function Icon({ name, size = 20, stroke = 1.5 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={icons[name]} />
    </svg>
  );
}

export function BottomNav({ tab, go, onAdd }) {
  const Item = ({ id, icon, label }) => (
    <button aria-current={tab === id ? 'page' : undefined} onClick={() => go(id)}>
      <Icon name={icon} />
      <span className="hud-label">{label}</span>
    </button>
  );
  return (
    <nav className="bottom-nav glass" aria-label="Main">
      <Item id="closet" icon="grid" label="Closet" />
      <Item id="build" icon="build" label="Build" />
      <button className="fab" aria-label="Add item" onClick={onAdd}><Icon name="plus" size={22} stroke={2} /></button>
      <Item id="outfits" icon="list" label="Outfits" />
      <Item id="audit" icon="gaps" label="Audit" />
    </nav>
  );
}

export function Header({ eyebrow, title, onBack, right, dot }) {
  return (
    <div className="row">
      {onBack ? (
        <button className="hud-btn hud-btn--ghost" aria-label="Back" style={{ padding: '0 10px', height: 40 }} onClick={onBack}><Icon name="back" size={16} /></button>
      ) : null}
      <div style={{ flex: 1, minWidth: 0 }}>
        <span className="hud-eyebrow">{eyebrow}</span>
        <h1 className={dot ? 'screen-title' : 'h1'}>{title}</h1>
      </div>
      {right}
    </div>
  );
}
