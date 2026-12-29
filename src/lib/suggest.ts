import { deltaE, hexToOklch, oklchToHex } from './color';
import { contrastRatio } from './contrast';

export type Suggestion = { hex: string; ratio: number; delta: number; label: string };

/**
 * For each strategy, walks OKLCH lightness outwards from the original colour and keeps the
 * first 8-bit hex that really reaches the target against `against`.
 */
export function suggest(color: string, against: string, target: number): Suggestion[] {
  const base = hexToOklch(color);
  const strategies = [
    { dir: -1, chroma: 1, label: 'Darker, same hue' },
    { dir: 1, chroma: 1, label: 'Lighter, same hue' },
    { dir: -1, chroma: 0.6, label: 'Darker, softer' },
    { dir: 1, chroma: 0.6, label: 'Lighter, softer' },
  ];
  const found: Suggestion[] = [];
  for (const s of strategies) {
    for (let step = 0; step <= 1000; step++) {
      const L = base.L + s.dir * step * 0.001;
      if (L < 0 || L > 1) break;
      const hex = oklchToHex({ L, C: base.C * s.chroma, h: base.h });
      const ratio = contrastRatio(hex, against);
      if (ratio >= target) {
        if (!found.some((f) => f.hex === hex)) found.push({ hex, ratio, delta: deltaE(color, hex), label: s.label });
        break;
      }
    }
  }
  // Pure black or white can be the only way to reach a demanding target.
  for (const [hex, label] of [['#000000', 'Black'], ['#FFFFFF', 'White']] as const) {
    const ratio = contrastRatio(hex, against);
    if (!found.length && ratio >= target) found.push({ hex, ratio, delta: deltaE(color, hex), label });
  }
  return found.sort((a, b) => a.delta - b.delta);
}

export function describeShift(delta: number): string {
  if (delta < 0.02) return 'Barely noticeable change';
  if (delta < 0.08) return 'Subtle change';
  if (delta < 0.18) return 'Clear change';
  return 'Large change, check brand fit';
}
