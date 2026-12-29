import { useState } from 'react';
import { useStore } from '../store';
import { PageHead } from '../components/ui';
import { regenerate, uid } from '../lib/generate';
import { navigate } from '../router';

export default function Library() {
  const { library, current, save, open, create, duplicate, destroy, notify } = useStore();
  const [query, setQuery] = useState('');
  const [folder, setFolder] = useState('*');
  const [confirm, setConfirm] = useState('');
  const folders = [...new Set(library.map((p) => p.folder).filter(Boolean))].sort();
  const q = query.trim().toLowerCase();
  const shown = library.filter((p) =>
    (folder === '*' || p.folder === folder) &&
    (!q || [p.name, p.folder, ...p.colors.flatMap((c) => [c.name, c.hex])].some((s) => s.toLowerCase().includes(q))));

  const fresh = () => {
    const blank = Array.from({ length: 5 }, () => ({ id: uid(), name: 'Colour 1', hex: '#000000', locked: false }));
    const colors = regenerate(blank, 'interface');
    create('Untitled palette', colors.map((c) => c.hex));
    navigate('/studio');
  };

  return (
    <section className="page">
      <PageHead eyebrow="Saved workspace" title="Your shelf." actions={<button className="primary" onClick={fresh}>+ New palette</button>}>
        Stored in this browser only. Clearing site data removes it, so export what matters.
      </PageHead>
      <div className="toolbar">
        <label>Search<input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, folder or hex" /></label>
        <label>Folder
          <select value={folder} onChange={(e) => setFolder(e.target.value)}><option value="*">All folders</option>{folders.map((f) => <option key={f}>{f}</option>)}</select>
        </label>
      </div>
      <datalist id="folders">{folders.map((f) => <option key={f} value={f} />)}</datalist>
      {!shown.length && <p>No palettes match. <button onClick={() => { setQuery(''); setFolder('*'); }}>Clear filters</button></p>}
      <ul className="shelf">
        {shown.map((p) => (
          <li key={p.id} data-current={p.id === current.id}>
            <button className="strip" aria-label={`Open ${p.name}`} onClick={() => { open(p.id); navigate('/studio'); }}>
              {p.colors.map((c) => <i key={c.id} style={{ background: c.hex }} />)}
            </button>
            <label>Name<input type="text" value={p.name} onChange={(e) => save({ ...p, name: e.target.value })} /></label>
            <label>Folder<input type="text" list="folders" defaultValue={p.folder} placeholder="None" onBlur={(e) => e.target.value.trim() !== p.folder && save({ ...p, folder: e.target.value.trim() })} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} /></label>
            <p className="muted">{p.colors.length} colors · {new Date(p.updatedAt).toLocaleDateString()}{p.id === current.id && ' · open now'}</p>
            <div className="row">
              <button onClick={() => { open(p.id); navigate('/studio'); }}>Open</button>
              <button onClick={() => duplicate(p)}>Duplicate</button>
              {confirm === p.id
                ? <><button className="danger" onClick={() => { destroy(p.id); notify(`Deleted “${p.name}”`); }}>Confirm delete</button><button onClick={() => setConfirm('')}>Keep</button></>
                : <button onClick={() => setConfirm(p.id)}>Delete</button>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
