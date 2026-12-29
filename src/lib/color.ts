export type RGB = { r: number; g: number; b: number };
export type HSL = { h: number; s: number; l: number };
export type OKLCH = { L: number; C: number; h: number };
export type Format = 'hex' | 'rgb' | 'hsl';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const wrapHue = (h: number) => ((h % 360) + 360) % 360;

/** Returns "#RRGGBB" or null. Accepts 3 or 6 digit hex, with or without "#". */
export function normalizeHex(input: string): string | null {
  const m = input.trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  return '#' + h.toUpperCase();
}

export function hexToRgb(hex: string): RGB {
  const n = normalizeHex(hex);
  if (!n) throw new Error(`Invalid hex colour: ${hex}`);
  const v = parseInt(n.slice(1), 16);
  return { r: v >> 16, g: (v >> 8) & 255, b: v & 255 };
}

export function rgbToHex({ r, g, b }: RGB): string {
  const p = (v: number) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
  return ('#' + p(r) + p(g) + p(b)).toUpperCase();
}

export function rgbToHsl({ r, g, b }: RGB): HSL {
  const R = r / 255, G = g / 255, B = b / 255;
  const max = Math.max(R, G, B), min = Math.min(R, G, B), d = max - min;
  const l = (max + min) / 2;
  if (d === 0) return { h: 0, s: 0, l: l * 100 };
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === R ? ((G - B) / d) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return { h: wrapHue(h * 60), s: s * 100, l: l * 100 };
}

export function hslToRgb({ h, s, l }: HSL): RGB {
  const S = clamp(s, 0, 100) / 100, L = clamp(l, 0, 100) / 100, H = wrapHue(h);
  const a = S * Math.min(L, 1 - L);
  const f = (n: number) => {
    const k = (n + H / 30) % 12;
    return Math.round(255 * (L - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return { r: f(0), g: f(8), b: f(4) };
}

export const hexToHsl = (hex: string) => rgbToHsl(hexToRgb(hex));
export const hslToHex = (hsl: HSL) => rgbToHex(hslToRgb(hsl));

export function formatColor(hex: string, format: Format): string {
  if (format === 'hex') return normalizeHex(hex)!;
  if (format === 'rgb') {
    const { r, g, b } = hexToRgb(hex);
    return `rgb(${r}, ${g}, ${b})`;
  }
  const { h, s, l } = hexToHsl(hex);
  const d = (v: number) => +v.toFixed(1);
  return `hsl(${d(h)}, ${d(s)}%, ${d(l)}%)`;
}

/** Parses hex, rgb() or hsl() text into "#RRGGBB"; null when invalid or out of range. */
export function parseColor(input: string): string | null {
  const hex = normalizeHex(input);
  if (hex) return hex;
  const m = input.trim().toLowerCase().match(/^(rgb|hsl)\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)(%?)[\s,]+([\d.]+)(%?)\s*\)$/);
  if (!m) return null;
  const [a, b, c] = [+m[2], +m[3], +m[5]];
  if ([a, b, c].some(Number.isNaN)) return null;
  if (m[1] === 'rgb') {
    if (m[4] || m[6] || a > 255 || b > 255 || c > 255) return null;
    return rgbToHex({ r: a, g: b, b: c });
  }
  if (a > 360 || b > 100 || c > 100) return null;
  return hslToHex({ h: a, s: b, l: c });
}

/* sRGB transfer functions and OKLab (Björn Ottosson, 2020) */
export const toLinear = (c8: number) => {
  const c = c8 / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
export const fromLinear = (c: number) =>
  255 * clamp(c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055, 0, 1);

export function hexToOklch(hex: string): OKLCH {
  const { r, g, b } = hexToRgb(hex);
  const R = toLinear(r), G = toLinear(g), B = toLinear(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const Bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { L, C: Math.hypot(A, Bb), h: wrapHue((Math.atan2(Bb, A) * 180) / Math.PI) };
}

function oklchToLinear({ L, C, h }: OKLCH): [number, number, number] {
  const a = C * Math.cos((h * Math.PI) / 180), b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

/** OKLCH to hex, reducing chroma (not hue or lightness) until the colour fits sRGB. */
export function oklchToHex(c: OKLCH): string {
  const fits = (C: number) => oklchToLinear({ ...c, C }).every((v) => v >= -1e-4 && v <= 1.0001);
  let C = c.C;
  if (!fits(C)) {
    let lo = 0, hi = C;
    for (let i = 0; i < 20; i++) { const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; }
    C = lo;
  }
  const [r, g, b] = oklchToLinear({ ...c, C }).map(fromLinear);
  return rgbToHex({ r, g, b });
}

/** Perceptual distance in OKLab. 0 = identical, about 0.02 is just noticeable. */
export function deltaE(a: string, b: string): number {
  const x = hexToOklch(a), y = hexToOklch(b);
  const p = (c: OKLCH) => [c.L, c.C * Math.cos((c.h * Math.PI) / 180), c.C * Math.sin((c.h * Math.PI) / 180)];
  const [u, v] = [p(x), p(y)];
  return Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]);
}
