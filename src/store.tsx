import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { uid, type Swatch } from './lib/generate';
import { loadAll, put, remove, type Palette } from './lib/storage';
import type { Format } from './lib/color';

export type Ref = { id?: string; hex: string };

const make = (name: string, list: [string, string][], folder = ''): Palette => ({
  id: uid(), name, folder, updatedAt: Date.now(),
  colors: list.map(([n, hex]) => ({ id: uid(), name: n, hex, locked: false })),
});
const sample = () =>
  make('Field Notes', [['Background', '#F6F3EC'], ['Ink', '#1D2321'], ['Primary', '#1F6F5B'], ['Accent', '#E4683C'], ['Surface', '#E7E1D3'], ['Muted', '#8A8F87']], 'Samples');

type Store = ReturnType<typeof useStoreValue>;
const Ctx = createContext<Store | null>(null);
export const useStore = () => useContext(Ctx)!;

function useStoreValue() {
  const [library, setLibrary] = useState<Palette[]>([]);
  const [currentId, setCurrentId] = useState('');
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState('');
  const [toast, setToast] = useState('');
  const [format, setFormat] = useState<Format>('hex');
  const [pair, setPair] = useState<{ fg: Ref; bg: Ref } | null>(null);
  const [history, setHistory] = useState<Palette[]>([]);
  const lastPush = useRef({ key: '', at: 0 });
  const timer = useRef<number>(undefined);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(''), 2600);
  }, []);

  const fail = useCallback(() => setStorageError('Your browser is blocking local storage, so changes will be lost on reload. Export anything you want to keep.'), []);
  const persist = useCallback((p: Palette) => put(p).catch(fail), [fail]);

  useEffect(() => {
    let live = true;
    loadAll()
      .catch(() => { fail(); return [] as Palette[]; })
      .then((all) => {
        if (!live) return;
        if (!all.length) { const s = sample(); all = [s]; persist(s); }
        all.sort((a, b) => b.updatedAt - a.updatedAt);
        let last = '';
        try { last = localStorage.getItem('pp:last') ?? ''; } catch { /* optional convenience */ }
        setLibrary(all);
        setCurrentId(all.some((p) => p.id === last) ? last : all[0].id);
        setReady(true);
      });
    return () => { live = false; };
  }, [fail, persist]);

  useEffect(() => {
    try { if (currentId) localStorage.setItem('pp:last', currentId); } catch { /* optional convenience */ }
  }, [currentId]);

  const current = library.find((p) => p.id === currentId) ?? library[0];

  const save = (p: Palette) => {
    const next = { ...p, updatedAt: Date.now() };
    setLibrary((l) => (l.some((x) => x.id === p.id) ? l.map((x) => (x.id === p.id ? next : x)) : [next, ...l]));
    persist(next);
  };

  /** Edit the open palette. Rapid edits with the same key (slider drags, typing) collapse into one undo step. */
  const update = (patch: Partial<Palette>, key = '') => {
    const now = Date.now();
    if (!key || key !== lastPush.current.key || now - lastPush.current.at > 800) setHistory((h) => [...h.slice(-49), current]);
    lastPush.current = { key, at: now };
    save({ ...current, ...patch });
  };
  const setColors = (colors: Swatch[], key = '') => update({ colors }, key);

  const undo = () => {
    const i = history.map((p) => p.id).lastIndexOf(current.id);
    if (i < 0) return;
    lastPush.current = { key: '', at: 0 };
    save(history[i]);
    setHistory(history.filter((_, k) => k !== i));
  };
  const canUndo = history.some((p) => p.id === current?.id);

  const open = (id: string) => { setCurrentId(id); setPair(null); };
  const create = (name: string, hexes: string[]) => {
    const p = make(name, hexes.map((h, i) => [`Colour ${i + 1}`, h]));
    save(p); open(p.id);
  };
  const duplicate = (p: Palette) => {
    const copy = { ...p, id: uid(), name: `${p.name} copy`, colors: p.colors.map((c) => ({ ...c, id: uid() })) };
    save(copy); open(copy.id);
    notify(`Duplicated as “${copy.name}”`);
  };
  const destroy = (id: string) => {
    let rest = library.filter((p) => p.id !== id);
    remove(id).catch(fail);
    if (!rest.length) { rest = [sample()]; persist(rest[0]); }
    setLibrary(rest);
    if (id === currentId) open(rest[0].id);
  };

  const copy = useCallback(async (text: string, label = text) => {
    try {
      await navigator.clipboard.writeText(text);
      notify(`Copied ${label}`);
    } catch {
      const t = document.createElement('textarea');
      t.value = text;
      document.body.appendChild(t);
      t.select();
      const ok = document.execCommand('copy');
      t.remove();
      notify(ok ? `Copied ${label}` : 'Copy was blocked. Select the text and copy it manually.');
    }
  }, [notify]);

  return { ready, library, current, storageError, toast, notify, copy, format, setFormat, pair, setPair, save, update, setColors, undo, canUndo, open, create, duplicate, destroy };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  return <Ctx.Provider value={useStoreValue()}>{children}</Ctx.Provider>;
}
