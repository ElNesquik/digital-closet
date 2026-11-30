import { Header } from '../components/ui.jsx';

const COPY = {
  build: ['Outfit builder', 'Pick an occasion, fill outer / top / bottom / shoes, and get a harmony score with the color rules checked. Coming in milestone 2.'],
  outfits: ['Saved outfits', 'Your saved outfits and the generator that deals new ones per occasion. Coming in milestone 2.'],
  gaps: ['Gap analysis', 'Coverage per occasion against a classic menswear capsule, a ranked buy-next list, and orphans. Coming in milestone 2.'],
};

export default function Soon({ tab, itemCount }) {
  const [title, body] = COPY[tab];
  return (
    <div className="scroll">
      <Header eyebrow="Module // M2" title={title.toUpperCase()} dot />
      <section className="hud-panel glass" style={{ padding: 16 }}>
        <p style={{ margin: 0, fontSize: 15 }}>{body}</p>
        <p className="hud-label" style={{ margin: '12px 0 0' }}>Catalogued so far: {itemCount} items</p>
      </section>
    </div>
  );
}
