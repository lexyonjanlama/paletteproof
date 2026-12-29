import { normalizeHex } from './color';
import type { Swatch } from './generate';

export type Palette = { id: string; name: string; folder: string; colors: Swatch[]; updatedAt: number };

/** Guards against corrupted or hand-edited data. */
export function isPalette(p: unknown): p is Palette {
  const x = p as Palette;
  return !!x && typeof x.id === 'string' && typeof x.name === 'string' && typeof x.folder === 'string' &&
    Array.isArray(x.colors) && x.colors.length > 0 &&
    x.colors.every((c) => c && typeof c.id === 'string' && typeof c.name === 'string' && normalizeHex(String(c.hex)) === c.hex);
}

let dbp: Promise<IDBDatabase> | null = null;
function db() {
  dbp ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('paletteproof', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('palettes', { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbp;
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const tx = (await db()).transaction('palettes', mode);
  const req = fn(tx.objectStore('palettes'));
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}

export const loadAll = async () => ((await run('readonly', (s) => s.getAll())) as unknown[]).filter(isPalette);
export const put = (p: Palette) => run('readwrite', (s) => s.put(p));
export const remove = (id: string) => run('readwrite', (s) => s.delete(id));
