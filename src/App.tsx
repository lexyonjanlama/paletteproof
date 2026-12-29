import { useEffect } from 'react';
import { Link, usePath } from './router';
import { useStore } from './store';
import { Logo } from './components/ui';
import Landing from './pages/Landing';
import Studio from './pages/Studio';
import Contrast from './pages/Contrast';
import Vision from './pages/Vision';
import Preview from './pages/Preview';
import Export from './pages/Export';
import Library from './pages/Library';

const ROUTES = [
  { path: '/studio', label: 'Studio', page: Studio },
  { path: '/contrast', label: 'Contrast', page: Contrast },
  { path: '/vision', label: 'Vision', page: Vision },
  { path: '/preview', label: 'Preview', page: Preview },
  { path: '/export', label: 'Export', page: Export },
  { path: '/library', label: 'Library', page: Library },
];

export default function App() {
  const path = usePath();
  const { ready, current, toast, storageError } = useStore();
  const route = ROUTES.find((r) => r.path === path);
  const Page = route?.page;

  useEffect(() => {
    document.title = route ? `${route.label} · PaletteProof` : 'PaletteProof · Beautiful colors. Better accessibility.';
  }, [route]);

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="top">
        <Link to="/" className="brand"><Logo /> <span>Palette<em>Proof</em></span></Link>
        <nav aria-label="Workspace">
          {ROUTES.map((r) => <Link key={r.path} to={r.path} aria-current={r.path === path ? 'page' : undefined}>{r.label}</Link>)}
        </nav>
      </header>
      {storageError && <p className="banner" role="alert">{storageError}</p>}
      <main id="main" tabIndex={-1}>
        {!ready ? <p className="loading">Opening your workspace…</p> : Page ? (
          <>
            <div className="ribbon" aria-hidden="true">{current.colors.map((c) => <i key={c.id} style={{ background: c.hex }} />)}</div>
            <Page key={current.id} />
          </>
        ) : path === '/' ? <Landing /> : (
          <section className="page"><h1>Page not found</h1><p><Link to="/studio">Go to the studio</Link></p></section>
        )}
      </main>
      <footer>
        <span>PaletteProof · Beautiful colors. Better accessibility.</span>
        <span>Palettes stay in this browser. No account, no tracking.</span>
      </footer>
      <div className="toast" role="status" aria-live="polite" data-show={!!toast}>{toast}</div>
    </>
  );
}
