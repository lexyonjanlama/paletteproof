import { useState, type CSSProperties } from 'react';
import { useStore } from '../store';
import { Badge, PageHead } from '../components/ui';
import { bestTextOn, contrastRatio, formatRatio } from '../lib/contrast';
import { simulate, VISION_MODES, type VisionMode } from '../lib/vision';

const ROLES = ['Background', 'Surface', 'Ink', 'Primary', 'Accent'] as const;
type Role = (typeof ROLES)[number];

export default function Preview() {
  const { current } = useStore();
  const { colors } = current;
  const [vision, setVision] = useState<VisionMode>('normal');

  const guess = () => {
    const light = [...colors].sort((a, b) => contrastRatio(b.hex, '#000000') - contrastRatio(a.hex, '#000000'));
    const find = (n: string) => colors.find((c) => c.name === n)?.id;
    const bg = find('Background') ?? light[0].id;
    const rest = colors.filter((c) => c.id !== bg);
    return {
      Background: bg,
      Surface: find('Surface') ?? (light[1] ?? light[0]).id,
      Ink: find('Ink') ?? light[light.length - 1].id,
      Primary: find('Primary') ?? rest[0].id,
      Accent: find('Accent') ?? (rest[1] ?? rest[0]).id,
    } as Record<Role, string>;
  };
  const [map, setMap] = useState(guess);
  const hex = (r: Role) => (colors.find((c) => c.id === map[r]) ?? colors[0]).hex;
  const real = Object.fromEntries(ROLES.map((r) => [r, hex(r)])) as Record<Role, string>;
  const sim = (h: string) => simulate(h, vision);
  const vars = {
    '--bg': sim(real.Background), '--surface': sim(real.Surface), '--ink': sim(real.Ink), '--pri': sim(real.Primary), '--acc': sim(real.Accent),
    '--on-pri': sim(bestTextOn(real.Primary)), '--on-acc': sim(bestTextOn(real.Accent)),
  } as CSSProperties;

  const checks: [string, string, string, number][] = [
    ['Body text on background', real.Ink, real.Background, 4.5],
    ['Body text on surface', real.Ink, real.Surface, 4.5],
    ['Links on background', real.Primary, real.Background, 4.5],
    ['Primary button label', bestTextOn(real.Primary), real.Primary, 4.5],
    ['Accent badge label', bestTextOn(real.Accent), real.Accent, 4.5],
    ['Accent graphics on surface', real.Accent, real.Surface, 3],
  ];

  return (
    <section className="page">
      <PageHead eyebrow="Interface preview" title="Put it to work.">Assign roles, then check the pairs this interface really uses.</PageHead>
      <div className="toolbar">
        {ROLES.map((r) => (
          <label key={r}><span><i className="dot" style={{ background: hex(r) }} />{r === 'Ink' ? 'Text' : r}</span>
            <select value={map[r]} onChange={(e) => setMap({ ...map, [r]: e.target.value })}>{colors.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          </label>
        ))}
        <label>Vision<select value={vision} onChange={(e) => setVision(e.target.value as VisionMode)}>{VISION_MODES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}</select></label>
      </div>

      <div className="mock" style={vars}>
        <div className="m-nav"><b>Northwind</b><span className="m-link">Overview</span><span>Reports</span><span>Team</span><span className="m-btn small">New report</span></div>
        <div className="m-hero">
          <span className="m-tag">New this week</span>
          <h3>Plan the season with numbers you can read.</h3>
          <p>Track orders, stock and the team in one calm place. <span className="m-link">Read the release notes</span>.</p>
          <div className="row"><span className="m-btn">Get started</span><span className="m-btn ghost">Book a demo</span></div>
        </div>
        <div className="m-grid">
          <div className="m-card"><small>Revenue</small><strong>$48,210</strong><span>↑ 12.4% on last month</span></div>
          <div className="m-card"><small>Weekly orders</small>
            <div className="bars">{[40, 65, 52, 80, 61, 94, 72].map((h, i) => <i key={i} style={{ height: `${h}%`, background: i === 5 ? 'var(--acc)' : 'var(--pri)' }} />)}</div>
          </div>
          <div className="m-card"><small>Invite a teammate</small><span className="m-input">name@studio.com</span><span className="m-check"><i />Can edit reports</span><span className="m-btn">Send invite</span></div>
        </div>
      </div>

      <ul className="results">
        {checks.map(([label, f, b, min]) => {
          const r = contrastRatio(f, b);
          return <li key={label}><Badge pass={r >= min}>{label}</Badge><span>{formatRatio(r)}, needs {min}:1</span></li>;
        })}
      </ul>
      <p className="muted">Button and badge labels use black or white, whichever contrasts more. Sample data is illustrative.</p>
    </section>
  );
}
