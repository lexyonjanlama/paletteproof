import { hexToHsl, hslToHex } from './color';
import { contrastRatio } from './contrast';

export type Swatch = { id: string; name: string; hex: string; locked: boolean };
export type Mode =
  | 'interface' | 'analogous' | 'complementary' | 'split' | 'triadic' | 'tetradic' | 'monochrome' | 'pastel' | 'earthy';

export const MODES: { id: Mode; label: string }[] = [
  { id: 'interface', label: 'Interface ready' },
  { id: 'analogous', label: 'Analogous' },
  { id: 'complementary', label: 'Complementary' },
  { id: 'split', label: 'Split complementary' },
  { id: 'triadic', label: 'Triadic' },
  { id: 'tetradic', label: 'Tetradic' },
  { id: 'monochrome', label: 'Monochrome' },
  { id: 'pastel', label: 'Pastel' },
  { id: 'earthy', label: 'Earthy' },
];

export const HARMONIES: Record<string, number[]> = {
  analogous: [0, -30, 30, -60, 60],
  complementary: [0, 180],
  split: [0, 150, 210],
  triadic: [0, 120, 240],
  tetradic: [0, 90, 180, 270],
};

export const uid = () => Math.random().toString(36).slice(2, 10);

export function harmony(base: string, kind: keyof typeof HARMONIES): string[] {
  const c = hexToHsl(base);
  return HARMONIES[kind].map((d) => hslToHex({ ...c, h: c.h + d }));
}

function proposals(mode: Mode, count: number, base: string | null, rnd: () => number, brand: string | null): { name: string; hex: string }[] {
  const seed = base ? hexToHsl(base) : { h: rnd() * 360, s: 55 + rnd() * 25, l: 42 + rnd() * 14 };
  const { h, s, l } = seed;
  const col = (hh: number, ss: number, ll: number) => hslToHex({ h: hh, s: ss, l: ll });
  const primary = base ?? col(h, s, l);

  if (mode === 'interface') {
    const bg = col(h, 30, 97);
    // Darken the accent until it reads as text on the background.
    const readable = (hh: number, ss: number) => {
      let ll = 52;
      while (ll > 8 && contrastRatio(col(hh, ss, ll), bg) < 4.5) ll -= 1;
      return col(hh, ss, ll);
    };
    const list = [
      { name: 'Background', hex: bg },
      { name: 'Ink', hex: col(h, 28, 12) },
      { name: 'Primary', hex: brand ?? readable(h, s) },
      { name: 'Accent', hex: readable(h + 150 + rnd() * 60, 65) },
      { name: 'Surface', hex: col(h, 35, 91) },
      { name: 'Muted', hex: readable(h, 12) },
    ];
    while (list.length < count) list.push({ name: `Support ${list.length - 5}`, hex: col(h + list.length * 47, 55, 40) });
    return list.slice(0, count);
  }

  return Array.from({ length: count }, (_, i) => {
    const name = i === 0 ? 'Primary' : `Colour ${i + 1}`;
    if (i === 0) return { name, hex: primary };
    const jitter = (rnd() - 0.5) * 8;
    if (mode === 'monochrome') return { name, hex: col(h, s, 14 + ((i - 1) / Math.max(1, count - 2)) * 76) };
    if (mode === 'pastel') return { name, hex: col(h + i * 67, 62, 80 + jitter) };
    if (mode === 'earthy') return { name, hex: col(18 + ((h + i * 41) % 95), 28 + rnd() * 25, 22 + i * (58 / count)) };
    const offsets = HARMONIES[mode];
    const round = Math.floor(i / offsets.length);
    const ll = Math.min(90, Math.max(14, l + (round % 2 ? 26 : -18) * Math.ceil(round / 2)));
    return { name, hex: col(h + offsets[i % offsets.length] + jitter / 2, s, ll) };
  });
}

/** Keeps locked swatches exactly; replaces the rest in place. */
export function regenerate(current: Swatch[], mode: Mode, base: string | null = null, rnd = Math.random): Swatch[] {
  const anchor = base ?? current.find((c) => c.locked)?.hex ?? null;
  const next = proposals(mode, current.length, anchor, rnd, base);
  return current.map((c, i) => {
    if (c.locked) return c;
    const keepName = !/^(Background|Ink|Primary|Accent|Surface|Muted|Support \d+|Colour \d+)$/.test(c.name);
    return { ...c, hex: next[i].hex, name: keepName ? c.name : next[i].name };
  });
}
