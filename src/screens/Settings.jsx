import { useEffect, useRef, useState } from 'react';
import { exportZip, importZip, setSetting } from '../lib/db.js';
import { Header } from '../components/ui.jsx';

export default function Settings({ undertone, neutralWells, itemCount, onBack, onChanged }) {
  const fileRef = useRef(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [storage, setStorage] = useState(null);

  useEffect(() => {
    (async () => {
      const persisted = navigator.storage?.persisted ? await navigator.storage.persisted() : null;
      const est = navigator.storage?.estimate ? await navigator.storage.estimate() : null;
      setStorage({ persisted, usedMb: est ? (est.usage / 1048576).toFixed(1) : null });
    })();
  }, [itemCount]);

  async function doExport() {
    setBusy(true); setMsg('');
    try {
      const blob = await exportZip();
      const name = `digital-closet-${new Date().toISOString().slice(0, 10)}.zip`;
      const file = new File([blob], name, { type: 'application/zip' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Digital Closet backup' });
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = name; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      }
      setMsg(`Backup made: ${itemCount} items. Save it to Files or iCloud Drive.`);
      onChanged();
    } catch (e) {
      if (e?.name !== 'AbortError') setMsg('Backup failed: ' + e.message);
    } finally { setBusy(false); }
  }

  async function doImport(file) {
    if (!file) return;
    setBusy(true); setMsg('');
    try {
      const n = await importZip(file);
      setMsg(`Restored ${n} items. Items with the same ID were replaced.`);
      onChanged();
    } catch (e) { setMsg('Restore failed: ' + e.message); } finally { setBusy(false); }
  }

  async function persist() {
    const ok = navigator.storage?.persist ? await navigator.storage.persist() : false;
    setStorage((s) => ({ ...s, persisted: ok }));
  }

  return (
    <div className="scroll">
      <Header onBack={onBack} eyebrow="System" title="SETTINGS" dot />
      <section className="hud-panel glass" style={{ padding: '12px 16px', display: 'grid', gap: 14 }}>
        <header className="hud-panel__head" style={{ margin: 0 }}><h2 className="hud-panel__title">Color profile</h2></header>
        <label className="hud-field"><span className="hud-label">Undertone</span>
          <select className="hud-input" value={undertone} onChange={async (e) => { await setSetting('undertone', e.target.value); onChanged(); }}>
            <option value="warm">Warm (gold looks best)</option>
            <option value="neutral-warm">Neutral-warm</option>
            <option value="neutral">Neutral</option>
            <option value="cool">Cool (silver looks best)</option>
          </select>
        </label>
        <label className="between" style={{ cursor: 'pointer' }}>
          <span><span className="hud-label">Neutral gray photo wells</span><br /><span style={{ fontSize: 13, color: 'var(--ink-dim)' }}>Shows photos on 18% gray so the orange glass doesn't skew colors</span></span>
          <input type="checkbox" checked={neutralWells} onChange={async (e) => { await setSetting('neutralWells', e.target.checked); onChanged(); }} style={{ width: 22, height: 22, accentColor: '#ff6a2b' }} />
        </label>
      </section>

      <section className="hud-panel glass hud-panel--active" style={{ padding: '12px 16px', display: 'grid', gap: 10 }}>
        <header className="hud-panel__head" style={{ margin: 0 }}><h2 className="hud-panel__title">Backup</h2><span className="hud-label">{itemCount} items</span></header>
        <p style={{ margin: 0, fontSize: 14, color: 'var(--ink-dim)' }}>Your closet lives only on this phone. Deleting the home-screen icon or clearing Safari data erases it. Export monthly.</p>
        <button className="hud-btn hud-btn--primary btn-full" disabled={busy || !itemCount} onClick={doExport}>Export backup (.zip)</button>
        <button className="hud-btn hud-btn--ghost btn-full" disabled={busy} onClick={() => fileRef.current.click()}>Restore from backup</button>
        <input ref={fileRef} type="file" accept=".zip,application/zip" hidden onChange={(e) => { doImport(e.target.files[0]); e.target.value = ''; }} />
        {msg ? <p className="hud-field__msg" style={{ fontSize: 12 }}>{msg}</p> : null}
      </section>

      <section className="hud-panel glass" style={{ padding: '12px 16px', display: 'grid', gap: 8 }}>
        <header className="hud-panel__head" style={{ margin: 0 }}><h2 className="hud-panel__title">Storage</h2></header>
        <div className="between"><span className="hud-label">Used</span><span className="hud-data">{storage?.usedMb ?? '–'} MB</span></div>
        <div className="between"><span className="hud-label">Protected from cleanup</span>
          {storage?.persisted ? <span className="hud-tag hud-tag--live">Yes</span> : <button className="hud-btn hud-btn--ghost" style={{ height: 34 }} onClick={persist}>Request</button>}
        </div>
        <div className="between"><span className="hud-label">Build</span><span className="hud-data">digital_closet v0.2 // brands + dupes</span></div>
      </section>
    </div>
  );
}
