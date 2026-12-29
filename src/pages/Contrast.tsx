import { useState } from 'react';
import { useStore, type Ref } from '../store';
import { Badge, ColorField, PageHead } from '../components/ui';
import { hexToHsl, hslToHex } from '../lib/color';
import { allPairs, bestTextOn, contrastRatio, evaluate, formatRatio, LEVELS, type LevelId } from '../lib/contrast';
import { describeShift, suggest } from '../lib/suggest';
import { navigate } from '../router';

export default function Contrast() {
  const { current, pair, setPair, setColors, undo, canUndo, notify } = useStore();
  const { colors } = current;
  const [level, setLevel] = useState<LevelId>('aaNormal');
  const [fixing, setFixing] = useState<'fg' | 'bg'>('fg');
  const [trial, setTrial] = useState<string | null>(null);
  const target = LEVELS.find((l) => l.id === level)!;

  const initial = () => {
    const by = (n: string) => colors.find((c) => c.name === n);
    const bg = by('Background') ?? colors[0];
    const fg = by('Ink') ?? colors.find((c) => c.id !== bg.id) ?? bg;
    return { fg: { id: fg.id, hex: fg.hex }, bg: { id: bg.id, hex: bg.hex } };
  };
  const p = pair ?? initial();
  const resolve = (r: Ref) => colors.find((c) => c.id === r.id) ?? r;
  const fg = resolve(p.fg).hex, bg = resolve(p.bg).hex;
  const choose = (side: 'fg' | 'bg', r: Ref) => { setTrial(null); setPair({ ...p, [side]: r }); };

  const { ratio, results } = evaluate(fg, bg);
  const original = fixing === 'fg' ? fg : bg;
  const other = fixing === 'fg' ? bg : fg;
  const candidate = trial ?? original;
  const after = contrastRatio(candidate, other);
  const options = ratio >= target.min ? [] : suggest(original, other, target.min);
  const hsl = hexToHsl(candidate);
  const hexes = colors.map((c) => c.hex);
  const passing = (list: string[]) => allPairs(list).filter((x) => x.ratio >= target.min).length;
  const pairs = allPairs(hexes).sort((a, b) => a.ratio - b.ratio);
  const side = p[fixing];
  const sideIsSwatch = colors.some((c) => c.id === side.id);
  const impact = sideIsSwatch ? passing(colors.map((c) => (c.id === side.id ? candidate : c.hex))) : null;

  const inspect = (a: number, b: number) => {
    // Put the higher-contrast-against-white role (usually the darker colour) in the foreground.
    const [x, y] = contrastRatio(colors[a].hex, '#FFFFFF') >= contrastRatio(colors[b].hex, '#FFFFFF') ? [a, b] : [b, a];
    setTrial(null);
    setPair({ fg: { id: colors[x].id, hex: colors[x].hex }, bg: { id: colors[y].id, hex: colors[y].hex } });
    document.getElementById('analyzer')?.scrollIntoView({ behavior: 'smooth' });
  };

  const apply = () => {
    if (sideIsSwatch) { setColors(colors.map((c) => (c.id === side.id ? { ...c, hex: candidate } : c))); notify('Palette updated. Undo is available.'); }
    else setPair({ ...p, [fixing]: { hex: candidate } });
    setTrial(null);
  };

  return (
    <section className="page">
      <PageHead eyebrow="Contrast analyzer" title="Prove it reads." actions={<>
        <button onClick={undo} disabled={!canUndo}>Undo</button>
        <button onClick={() => navigate('/export')}>Export palette →</button>
      </>}>WCAG 2.x contrast from sRGB relative luminance: (lighter + 0.05) ÷ (darker + 0.05).</PageHead>

      <div className="split" id="analyzer">
        <div className="panel">
          {(['fg', 'bg'] as const).map((s) => {
            const label = s === 'fg' ? 'Foreground' : 'Background';
            const hex = s === 'fg' ? fg : bg;
            return (
              <fieldset key={s}>
                <legend>{label}</legend>
                <div className="chips">
                  {colors.map((c) => <button key={c.id} style={{ background: c.hex }} aria-label={`${label}: ${c.name} ${c.hex}`} title={`${c.name} ${c.hex}`} aria-pressed={p[s].id === c.id} onClick={() => choose(s, { id: c.id, hex: c.hex })} />)}
                </div>
                <ColorField label={label} value={hex} onChange={(h) => choose(s, { hex: h })} />
              </fieldset>
            );
          })}
          <button onClick={() => { setTrial(null); setPair({ fg: p.bg, bg: p.fg }); }}>⇅ Swap</button>
        </div>

        <div>
          <div className="stage" style={{ background: bg, color: fg }}>
            <p className="ratio" data-testid="ratio">{formatRatio(ratio)}</p>
            <p style={{ fontSize: 24 }}>Large text, 24px. The quick brown fox.</p>
            <p style={{ fontSize: 16 }}>Normal text, 16px. Color carries mood, but contrast carries meaning. Read this sentence comfortably before you ship it.</p>
            <p style={{ fontSize: 13 }}>Small print, 13px. 0123456789</p>
          </div>
          <ul className="results">
            {results.map((r) => (
              <li key={r.id}><Badge pass={r.pass}>{r.label}</Badge><span>{formatRatio(ratio)} {r.pass ? 'meets' : 'is below'} the {r.min}:1 minimum</span></li>
            ))}
          </ul>
          <p className="muted">Large text means at least 24px regular or about 18.66px bold. Icons and control borders need 3:1 (WCAG 2.1, 1.4.11).</p>
        </div>
      </div>

      <div className="panel repair">
        <h2>Repair</h2>
        <div className="toolbar">
          <label>Target
            <select value={level} onChange={(e) => { setLevel(e.target.value as LevelId); setTrial(null); }}>{LEVELS.map((l) => <option key={l.id} value={l.id}>{l.label} ({l.min}:1)</option>)}</select>
          </label>
          <label>Change the
            <select value={fixing} onChange={(e) => { setFixing(e.target.value as 'fg' | 'bg'); setTrial(null); }}><option value="fg">Foreground</option><option value="bg">Background</option></select>
          </label>
        </div>
        {ratio >= target.min ? <p>This pair already meets {target.label}. You can still adjust it below.</p>
          : options.length === 0 ? <p>No {fixing === 'fg' ? 'foreground' : 'background'} can reach {target.min}:1 against {other}. Change the other color instead.</p>
          : (
            <div className="options">
              {options.map((o) => (
                <button key={o.hex} onClick={() => setTrial(o.hex)} aria-pressed={candidate === o.hex}>
                  <i style={{ background: o.hex, color: bestTextOn(o.hex) }}>{o.hex}</i>
                  <b>{o.label}</b><span>{formatRatio(o.ratio)}</span><small>{describeShift(o.delta)} · ΔE {o.delta.toFixed(3)}</small>
                </button>
              ))}
            </div>
          )}
        <div className="split">
          <div>
            {([['h', 'Hue', 360], ['s', 'Saturation', 100], ['l', 'Lightness', 100]] as const).map(([k, label, max]) => (
              <label key={k}>{label} <output>{Math.round(hsl[k])}{k === 'h' ? '°' : '%'}</output>
                <input type="range" min="0" max={max} value={Math.round(hsl[k])} onChange={(e) => setTrial(hslToHex({ ...hsl, [k]: +e.target.value }))} />
              </label>
            ))}
          </div>
          <div>
            <div className="compare">
              {[['Before', original, ratio], ['After', candidate, after]].map(([t, hex, r]) => (
                <div key={t as string} style={{ background: fixing === 'bg' ? (hex as string) : bg, color: fixing === 'fg' ? (hex as string) : fg }}>
                  <small>{t}</small><b>Aa</b><code>{hex}</code><code>{formatRatio(r as number)}</code>
                </div>
              ))}
            </div>
            <p><Badge pass={after >= target.min}>{after >= target.min ? 'Meets' : 'Misses'} {target.label}</Badge></p>
            {impact !== null && trial && <p className="muted">Passing pairs in this palette at {target.min}:1 would go from {passing(hexes)} to {impact}.</p>}
            <div className="row">
              <button className="primary" disabled={!trial || trial === original} onClick={apply}>{sideIsSwatch ? 'Apply to palette' : 'Use this color'}</button>
              <button disabled={!trial} onClick={() => setTrial(null)}>Reset</button>
            </div>
            <p className="muted">Suggestions hold hue where they can, but check them against your brand by eye.</p>
          </div>
        </div>
      </div>

      <div className="panel">
        <h2>Palette overview</h2>
        <p><b data-testid="passcount">{passing(hexes)} of {pairs.length}</b> unique pairs meet {target.label} ({target.min}:1). Select any cell to inspect it. Not every pair needs to pass, only the ones you place text on.</p>
        <div className="scroll">
          <table className="matrix">
            <thead><tr><td />{colors.map((c) => <th key={c.id} scope="col"><i style={{ background: c.hex }} />{c.name}</th>)}</tr></thead>
            <tbody>
              {colors.map((row, i) => (
                <tr key={row.id}>
                  <th scope="row"><i style={{ background: row.hex }} />{row.name}</th>
                  {colors.map((col, j) => {
                    if (i === j) return <td key={col.id} className="self">–</td>;
                    const r = contrastRatio(row.hex, col.hex), ok = r >= target.min;
                    return (
                      <td key={col.id}>
                        <button className={ok ? 'ok' : 'no'} style={{ background: col.hex, color: row.hex }} onClick={() => inspect(i, j)} aria-label={`${row.name} with ${col.name}: ${formatRatio(r)}, ${ok ? 'passes' : 'fails'}`}>
                          <b>Aa</b><span style={{ color: bestTextOn(col.hex) }}>{ok ? '✓' : '✕'} {formatRatio(r)}</span>
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
