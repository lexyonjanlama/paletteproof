import { hexToRgb, toLinear } from './color';

/** WCAG 2.x relative luminance. (0.04045 and the spec's 0.03928 give identical results for 8-bit colour.) */
export function luminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function contrastRatio(a: string, b: string): number {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

export const LEVELS = [
  { id: 'aaNormal', label: 'AA normal text', min: 4.5 },
  { id: 'aaLarge', label: 'AA large text', min: 3 },
  { id: 'aaaNormal', label: 'AAA normal text', min: 7 },
  { id: 'aaaLarge', label: 'AAA large text', min: 4.5 },
] as const;
export type LevelId = (typeof LEVELS)[number]['id'];

export function evaluate(fg: string, bg: string) {
  const ratio = contrastRatio(fg, bg);
  return { ratio, results: LEVELS.map((l) => ({ ...l, pass: ratio >= l.min })) };
}

/** Truncates rather than rounds, so a failing 4.4999 never displays as "4.50". */
export const formatRatio = (r: number) => (Math.floor(r * 100 + 1e-9) / 100).toFixed(2) + ':1';

export const bestTextOn = (bg: string) =>
  contrastRatio('#FFFFFF', bg) >= contrastRatio('#000000', bg) ? '#FFFFFF' : '#000000';

export type Pair = { i: number; j: number; ratio: number };
export function allPairs(hexes: string[]): Pair[] {
  const out: Pair[] = [];
  for (let i = 0; i < hexes.length; i++)
    for (let j = i + 1; j < hexes.length; j++) out.push({ i, j, ratio: contrastRatio(hexes[i], hexes[j]) });
  return out;
}
