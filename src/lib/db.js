import Dexie from 'dexie';
import JSZip from 'jszip';

export const db = new Dexie('digital-closet');
db.version(1).stores({
  items: 'id, category, family, createdAt',
  settings: 'key',
});

export const newId = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));

export async function getSetting(key, fallback) {
  const r = await db.settings.get(key);
  return r ? r.value : fallback;
}
export const setSetting = (key, value) => db.settings.put({ key, value });

// Backup: items.json + photos/<id>.jpg + thumbs/<id>.jpg
export async function exportZip() {
  const items = await db.items.toArray();
  const zip = new JSZip();
  const meta = items.map(({ photo, thumb, ...rest }) => rest);
  const settings = (await db.settings.toArray()).filter((s) => s.key !== 'lastBackup');
  zip.file('items.json', JSON.stringify({ app: 'digital-closet', version: 2, exportedAt: new Date().toISOString(), items: meta, settings }, null, 1));
  for (const it of items) {
    if (it.photo) zip.file(`photos/${it.id}.jpg`, it.photo);
    if (it.thumb) zip.file(`thumbs/${it.id}.jpg`, it.thumb);
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  await setSetting('lastBackup', Date.now());
  return blob;
}

export async function importZip(file) {
  const zip = await JSZip.loadAsync(file);
  const metaFile = zip.file('items.json');
  if (!metaFile) throw new Error('Not a Digital Closet backup (items.json missing).');
  const { items, settings } = JSON.parse(await metaFile.async('string'));
  if (Array.isArray(settings) && settings.length) await db.settings.bulkPut(settings.filter((s) => s && s.key && s.key !== 'lastBackup'));
  const out = [];
  for (const it of items) {
    const p = zip.file(`photos/${it.id}.jpg`);
    const t = zip.file(`thumbs/${it.id}.jpg`);
    out.push({
      ...it,
      photo: p ? new Blob([await p.async('arraybuffer')], { type: 'image/jpeg' }) : null,
      thumb: t ? new Blob([await t.async('arraybuffer')], { type: 'image/jpeg' }) : null,
    });
  }
  await db.items.bulkPut(out);
  return out.length;
}
