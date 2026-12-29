import { useState } from 'react';
import { useStore } from '../store';
import { ColorField, PageHead } from '../components/ui';
import { formatColor, hexToHsl, hslToHex, type Format } from '../lib/color';
import { bestTextOn, contrastRatio, formatRatio } from '../lib/contrast';
import { HARMONIES, MODES, harmony, regenerate, uid, type Mode, type Swatch } from '../lib/generate';
import { navigate } from '../router';

const MAX = 12;

export default function Studio() {
  const { current, update, setColors, undo, canUndo, copy, format, setFormat, duplicate, notify } = useStore();
  const { colors } = current;
  const [mode, setMode] = useState<Mode>('interface');
  const [selected, setSelected] = useState(colors[0].id);
  const [drag, setDrag] = useState<number | null>(null);
  const [brand, setBrand] = useState(colors.find((c) => c.name === 'Primary')?.hex ?? colors[0].hex);
  const sel = colors.find((c) => c.id === selected) ?? colors[0];
  const hsl = hexToHsl(sel.hex);

  const patch = (id: string, p: Partial<Swatch>, key = '') => setColors(colors.map((c) => (c.id === id ? { ...c, ...p } : c)), key);
  const move = (from: number, to: number) => {
    if (to < 0 || to >= colors.length || from === to) return;
    const next = [...colors];
    next.splice(to, 0, ...next.splice(from, 1));
    setColors(next);
  };
  const generate = (base: string | null = null) => {
    if (colors.every((c) => c.locked)) return notify('Every color is locked. Unlock one to generate.');
    setColors(regenerate(colors, mode, base));
  };
  const add = (hex = hslToHex({ h: Math.random() * 360, s: 55, l: 50 })) => {
    if (colors.length >= MAX) return notify(`A palette holds up to ${MAX} colors.`);
    const c = { id: uid(), name: `Colour ${colors.length + 1}`, hex, locked: false };
    setColors([...colors, c]);
    setSelected(c.id);
  };

  return (
    <section className="page">
      <PageHead eyebrow="Palette studio" title={
        <input className="title" aria-label="Palette name" value={current.name} onChange={(e) => update({ name: e.target.value }, 'name')} />
      } actions={<>
        <button onClick={undo} disabled={!canUndo}>Undo</button>
        <button onClick={() => duplicate(current)}>Duplicate</button>
        <button onClick={() => navigate('/library')}>All palettes</button>
      </>}>Saved automatically in this browser.</PageHead>

      <div className="toolbar">
        <label>Scheme
          <select value={mode} onChange={(e) => setMode(e.target.value as Mode)}>{MODES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}</select>
        </label>
        <button className="primary" onClick={() => generate()}>Generate</button>
        <label>Values
          <select value={format} onChange={(e) => setFormat(e.target.value as Format)}>
            <option value="hex">HEX</option><option value="rgb">RGB</option><option value="hsl">HSL</option>
          </select>
        </label>
        <button onClick={() => add()}>+ Add color</button>
      </div>

      <ol className="swatches">
        {colors.map((c, i) => {
          const on = bestTextOn(c.hex);
          return (
            <li key={c.id} style={{ background: c.hex, color: on }} data-selected={c.id === sel.id}
              draggable onDragStart={() => setDrag(i)} onDragOver={(e) => e.preventDefault()} onDragEnd={() => setDrag(null)}
              onDrop={() => { if (drag !== null) move(drag, i); setDrag(null); }}>
              <div className="tools">
                <button aria-pressed={c.locked} aria-label={`${c.locked ? 'Unlock' : 'Lock'} ${c.name}`} onClick={() => patch(c.id, { locked: !c.locked })}>{c.locked ? 'Locked' : 'Lock'}</button>
                <button aria-label={`Remove ${c.name}`} disabled={colors.length <= 2} onClick={() => setColors(colors.filter((x) => x.id !== c.id))}>✕</button>
              </div>
              <div className="meta">
                <b>{c.name || 'Untitled'}</b>
                <button className="value" onClick={() => copy(formatColor(c.hex, format))} title="Copy value">{formatColor(c.hex, format)}</button>
                <div className="tools">
                  <button aria-label={`Move ${c.name} earlier`} disabled={i === 0} onClick={() => move(i, i - 1)}>←</button>
                  <button aria-label={`Edit ${c.name}`} onClick={() => setSelected(c.id)}>Edit</button>
                  <button aria-label={`Move ${c.name} later`} disabled={i === colors.length - 1} onClick={() => move(i, i + 1)}>→</button>
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="split">
        <div className="panel" key={sel.id}>
          <h2>Edit color</h2>
          <label>Name<input type="text" value={sel.name} onChange={(e) => patch(sel.id, { name: e.target.value }, 'cname' + sel.id)} /></label>
          <ColorField label="Color" value={sel.hex} onChange={(hex) => patch(sel.id, { hex }, 'hex' + sel.id)} />
          {([['h', 'Hue', 360], ['s', 'Saturation', 100], ['l', 'Lightness', 100]] as const).map(([k, label, max]) => (
            <label key={k}>{label} <output>{Math.round(hsl[k])}{k === 'h' ? '°' : '%'}</output>
              <input type="range" min="0" max={max} value={Math.round(hsl[k])} onChange={(e) => patch(sel.id, { hex: hslToHex({ ...hsl, [k]: +e.target.value }) }, k + sel.id)} />
            </label>
          ))}
          <div className="values">
            {(['hex', 'rgb', 'hsl'] as const).map((f) => <button key={f} onClick={() => copy(formatColor(sel.hex, f))}><span>{f.toUpperCase()}</span><code>{formatColor(sel.hex, f)}</code></button>)}
          </div>
          <p className="muted">On white {formatRatio(contrastRatio(sel.hex, '#FFFFFF'))} · on black {formatRatio(contrastRatio(sel.hex, '#000000'))}</p>
        </div>

        <div className="panel">
          <h2>Explore from a brand color</h2>
          <p className="muted">Harmonies rotate the hue and keep saturation and lightness. Click a color to add it.</p>
          <ColorField label="Brand color" value={brand} onChange={setBrand} />
          {(Object.keys(HARMONIES) as (keyof typeof HARMONIES)[]).map((k) => (
            <div className="harmony" key={k}>
              <span>{MODES.find((m) => m.id === k)!.label}</span>
              <div>{harmony(brand, k).map((h, i) => <button key={i} style={{ background: h }} aria-label={`Add ${h}`} title={`Add ${h}`} onClick={() => add(h)} />)}</div>
            </div>
          ))}
          <button className="primary" onClick={() => {
            if (colors.every((c) => c.locked)) return notify('Every color is locked. Unlock one to generate.');
            setColors(regenerate(colors, mode, brand));
            notify('Unlocked colors rebuilt around the brand color');
          }}>Build unlocked colors around it</button>
        </div>
      </div>
    </section>
  );
}
