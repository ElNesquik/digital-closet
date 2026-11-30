import { useEffect, useMemo, useState } from 'react';
import { liveQuery } from 'dexie';
import { db, getSetting, setSetting } from './lib/db.js';
import { pairCounts } from './lib/harmony.js';
import { BottomNav } from './components/ui.jsx';
import Closet from './screens/Closet.jsx';
import AddItem from './screens/AddItem.jsx';
import ItemDetail from './screens/ItemDetail.jsx';
import Settings from './screens/Settings.jsx';
import Audit from './screens/Audit.jsx';
import Soon from './screens/Soon.jsx';

export default function App() {
  const [items, setItems] = useState([]);
  const [tab, setTab] = useState('closet');
  const [stack, setStack] = useState([]); // overlays: {type:'add'|'detail'|'edit'|'settings', id}
  const [closetUi, setClosetUi] = useState({ view: 'items', cat: 'All', fam: null, brand: null });
  const [prefs, setPrefs] = useState({ undertone: 'neutral-warm', neutralWells: true, lastBackup: null, limits: [], brandNotes: {} });

  useEffect(() => {
    const sub = liveQuery(() => db.items.orderBy('createdAt').reverse().toArray()).subscribe({ next: setItems });
    return () => sub.unsubscribe();
  }, []);
  const loadPrefs = async () => setPrefs({
    undertone: await getSetting('undertone', 'neutral-warm'),
    neutralWells: await getSetting('neutralWells', true),
    lastBackup: await getSetting('lastBackup', null),
    limits: await getSetting('limits', []),
    brandNotes: await getSetting('brandNotes', {}),
  });
  useEffect(() => { loadPrefs(); }, []);

  const saveLimits = async (limits) => { await setSetting('limits', limits); setPrefs((p) => ({ ...p, limits })); };
  const saveBrandNote = async (key, note) => {
    const brandNotes = { ...prefs.brandNotes, [key]: note };
    if (!note) delete brandNotes[key];
    await setSetting('brandNotes', brandNotes);
    setPrefs((p) => ({ ...p, brandNotes }));
  };

  const counts = useMemo(() => pairCounts(items, prefs.undertone), [items, prefs.undertone]);
  const top = stack[stack.length - 1];
  const push = (s) => setStack((x) => [...x, s]);
  const pop = () => setStack((x) => x.slice(0, -1));
  const byId = (id) => items.find((i) => i.id === id);
  const common = { undertone: prefs.undertone, neutralWells: prefs.neutralWells };

  let body;
  if (top?.type === 'add') {
    body = <AddItem {...common} items={items} limits={prefs.limits} onBack={pop} onDone={pop} />;
  } else if (top?.type === 'edit' && byId(top.id)) {
    body = <AddItem key={top.id} {...common} editItem={byId(top.id)} items={items} limits={prefs.limits} onBack={pop} onDone={pop} />;
  } else if (top?.type === 'detail' && byId(top.id)) {
    body = <ItemDetail key={top.id} {...common} item={byId(top.id)} items={items}
      onBack={pop} onEdit={() => push({ type: 'edit', id: top.id })} openItem={(id) => push({ type: 'detail', id })} />;
  } else if (top?.type === 'settings') {
    body = <Settings {...common} itemCount={items.length} onBack={pop} onChanged={loadPrefs} />;
  } else if (top && !byId(top.id) && top.type !== 'add' && top.type !== 'settings') {
    setTimeout(pop, 0);
    body = null;
  } else if (tab === 'closet') {
    body = <Closet items={items} counts={counts} lastBackup={prefs.lastBackup} neutralWells={prefs.neutralWells}
      ui={closetUi} setUi={setClosetUi} brandNotes={prefs.brandNotes} saveBrandNote={saveBrandNote}
      openItem={(id) => push({ type: 'detail', id })} onAdd={() => push({ type: 'add' })} openSettings={() => push({ type: 'settings' })} />;
  } else if (tab === 'audit') {
    body = <Audit items={items} counts={counts} limits={prefs.limits} saveLimits={saveLimits} undertone={prefs.undertone} />;
  } else {
    body = <Soon tab={tab} itemCount={items.length} />;
  }

  return (
    <>
      <div className="app-bg" aria-hidden="true"><div className="glow"><span className="b1" /><span className="b2" /><span className="b3" /><span className="b4" /><span className="b5" /></div></div>
      <div className="hud app" data-theme="dot" data-intensity="1">
        {body}
        {!top || top.type === 'detail' ? <BottomNav tab={tab} go={(t) => { setStack([]); setTab(t); }} onAdd={() => push({ type: 'add' })} /> : null}
      </div>
    </>
  );
}
