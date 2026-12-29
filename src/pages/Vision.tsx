import { useStore } from '../store';
import { PageHead } from '../components/ui';
import { deltaE } from '../lib/color';
import { allPairs, bestTextOn } from '../lib/contrast';
import { simulate, VISION_MODES } from '../lib/vision';

const CLOSE = 0.08;

export default function Vision() {
  const { current } = useStore();
  const { colors } = current;
  const pairs = allPairs(colors.map((c) => c.hex));
  return (
    <section className="page">
      <PageHead eyebrow="Color vision simulator" title="See it differently.">
        These are approximate simulations of complete deficiencies, not a diagnostic tool. Real perception varies from person to person.
      </PageHead>
      {VISION_MODES.map((m) => {
        const merged = m.id === 'normal' ? [] : pairs.filter(({ i, j }) =>
          deltaE(colors[i].hex, colors[j].hex) >= CLOSE && deltaE(simulate(colors[i].hex, m.id), simulate(colors[j].hex, m.id)) < CLOSE);
        return (
          <article className="vision" key={m.id}>
            <div><h2>{m.label}</h2><p className="muted">{m.note}</p></div>
            <div className="strip">
              {colors.map((c) => {
                const h = simulate(c.hex, m.id);
                return <div key={c.id} style={{ background: h, color: bestTextOn(h) }}><b>{c.name}</b><code>{h}</code></div>;
              })}
            </div>
            {m.id !== 'normal' && (
              <p className={merged.length ? 'warn' : 'muted'}>
                {merged.length
                  ? `May be hard to tell apart: ${merged.map(({ i, j }) => `${colors[i].name} and ${colors[j].name}`).join('; ')}. Add labels, icons or a lightness difference.`
                  : 'No clearly distinct pair collapses in this mode.'}
              </p>
            )}
          </article>
        );
      })}
      <p className="muted">Method: Machado et al. (2009) matrices in linear RGB; achromatopsia shown as relative luminance. “Hard to tell apart” means an OKLab distance under {CLOSE} after simulation, a heuristic and not a WCAG rule.</p>
    </section>
  );
}
