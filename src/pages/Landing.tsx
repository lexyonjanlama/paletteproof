import { Link } from '../router';
import { contrastRatio, formatRatio, bestTextOn } from '../lib/contrast';

const HERO: [string, string][] = [['#16161A', 'Carbon'], ['#1F6F5B', 'Fern'], ['#E4683C', 'Kiln'], ['#F2C14E', 'Saffron'], ['#AFC8E8', 'Mist'], ['#F6F3EC', 'Paper']];
const STEPS = [
  ['01', 'Compose', 'Generate from nine schemes or a brand color. Lock what you love and reroll the rest.', '/studio', 'Open the studio'],
  ['02', 'Prove', 'Every pairing measured against WCAG 2.x, with the failing ones named.', '/contrast', 'Check contrast'],
  ['03', 'Repair', 'Get the nearest lighter or darker color that passes, and see what else it changes.', '/contrast', 'Fix a pair'],
  ['04', 'Hand off', 'CSS, SCSS, JSON tokens, JavaScript and Tailwind v3 or v4.', '/export', 'Export tokens'],
];

export default function Landing() {
  return (
    <>
      <section className="hero">
        <p className="eyebrow">A color design laboratory</p>
        <h1>Beautiful colors.<br /><em>Better accessibility.</em></h1>
        <p className="lede">Build a palette, prove its contrast, repair what fails and ship developer-ready tokens, all on one bench.</p>
        <div className="row">
          <Link to="/studio" className="btn primary">Start a palette</Link>
          <Link to="/contrast" className="btn">Test two colors</Link>
        </div>
      </section>
      <div className="specimens">
        {HERO.map(([hex, name]) => (
          <div key={hex} style={{ background: hex, color: bestTextOn(hex) }}>
            <span className="aa">Aa</span>
            <span><b>{name}</b><code>{hex}</code><code>{formatRatio(contrastRatio(hex, bestTextOn(hex)))}</code></span>
          </div>
        ))}
      </div>
      <section className="steps">
        {STEPS.map(([n, t, d, to, cta]) => (
          <article key={n}><code>{n}</code><h2>{t}</h2><p>{d}</p><Link to={to}>{cta} →</Link></article>
        ))}
      </section>
    </>
  );
}
