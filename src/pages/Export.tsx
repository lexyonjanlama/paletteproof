import { useState } from 'react';
import { useStore } from '../store';
import { PageHead } from '../components/ui';
import { buildExport, EXPORTS, slug, type ExportKind } from '../lib/export';
import type { Format } from '../lib/color';

export default function Export() {
  const { current, copy, format, setFormat, notify } = useStore();
  const [kind, setKind] = useState<ExportKind>('css');
  const [off, setOff] = useState<string[]>([]);
  const [prefix, setPrefix] = useState('');
  const chosen = current.colors.filter((c) => !off.includes(c.id));
  const meta = EXPORTS.find((e) => e.id === kind)!;
  const code = chosen.length ? buildExport(kind, chosen, { format, prefix }) : '';

  const download = () => {
    const url = URL.createObjectURL(new Blob([code], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = kind === 'scss' ? meta.file : `${slug(current.name) || 'palette'}-${meta.file}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify(`Downloaded ${a.download}`);
  };

  return (
    <section className="page">
      <PageHead eyebrow="Developer export studio" title="Ship the tokens.">Names come from your color names, made lowercase and unique.</PageHead>
      <div className="split export">
        <div className="panel">
          <fieldset>
            <legend>Colors ({chosen.length} of {current.colors.length})</legend>
            {current.colors.map((c) => (
              <label className="check" key={c.id}>
                <input type="checkbox" checked={!off.includes(c.id)} onChange={() => setOff(off.includes(c.id) ? off.filter((x) => x !== c.id) : [...off, c.id])} />
                <i className="dot" style={{ background: c.hex }} />{c.name}<code>{c.hex}</code>
              </label>
            ))}
            <div className="row"><button onClick={() => setOff([])}>Select all</button><button onClick={() => setOff(current.colors.map((c) => c.id))}>Clear</button></div>
          </fieldset>
          <label>Name prefix (optional)<input type="text" value={prefix} placeholder="brand" onChange={(e) => setPrefix(e.target.value)} /></label>
          <label>Value format
            <select value={kind === 'json' ? 'hex' : format} disabled={kind === 'json'} onChange={(e) => setFormat(e.target.value as Format)}>
              <option value="hex">HEX</option><option value="rgb">RGB</option><option value="hsl">HSL</option>
            </select>
          </label>
          {kind === 'json' && <p className="muted">Tokens use <code>$type</code> and a HEX string <code>$value</code>, the earlier Design Tokens draft form that many tools read.</p>}
        </div>
        <div className="code">
          <div className="tabs" role="group" aria-label="Export format">{EXPORTS.map((e) => <button key={e.id} aria-pressed={kind === e.id} onClick={() => setKind(e.id)}>{e.label}</button>)}</div>
          <pre tabIndex={0} aria-label="Export preview"><code data-testid="code">{code || 'Select at least one color to export.'}</code></pre>
          <div className="row">
            <button className="primary" disabled={!code} onClick={() => copy(code, meta.label)}>Copy</button>
            <button disabled={!code} onClick={download}>Download {meta.file}</button>
          </div>
        </div>
      </div>
    </section>
  );
}
