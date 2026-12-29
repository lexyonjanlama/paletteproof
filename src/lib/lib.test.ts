import { describe, expect, it } from 'vitest';
import { compileString } from 'sass';
import { compile } from 'tailwindcss';
import { formatColor, hexToHsl, hexToOklch, hexToRgb, hslToHex, normalizeHex, oklchToHex, parseColor, rgbToHex } from './color';
import { contrastRatio, evaluate, formatRatio, luminance, allPairs } from './contrast';
import { suggest } from './suggest';
import { simulate } from './vision';
import { harmony, MODES, regenerate, type Swatch } from './generate';
import { buildExport, tokenNames } from './export';
import { isPalette } from './storage';

const samples: string[] = [];
for (let r = 0; r < 256; r += 51) for (let g = 0; g < 256; g += 51) for (let b = 0; b < 256; b += 51) samples.push(rgbToHex({ r, g, b }));

describe('conversions', () => {
  it('normalises and rejects hex', () => {
    expect(normalizeHex('abc')).toBe('#AABBCC');
    expect(normalizeHex(' #0fA0b1 ')).toBe('#0FA0B1');
    for (const bad of ['', '#12', '#12345', '#GGGGGG', 'red']) expect(normalizeHex(bad)).toBeNull();
  });
  it('converts known values', () => {
    expect(hexToRgb('#336699')).toEqual({ r: 51, g: 102, b: 153 });
    expect(hexToHsl('#336699')).toEqual({ h: 210, s: expect.closeTo(50, 5), l: 40 });
    expect(hslToHex({ h: 0, s: 100, l: 50 })).toBe('#FF0000');
    expect(hslToHex({ h: 480, s: 100, l: 25 })).toBe('#008000');
    expect(formatColor('#336699', 'rgb')).toBe('rgb(51, 102, 153)');
    expect(formatColor('#336699', 'hsl')).toBe('hsl(210, 50%, 40%)');
  });
  it('round-trips HSL and OKLCH', () => {
    for (const hex of samples) {
      expect(hslToHex(hexToHsl(hex))).toBe(hex);
      expect(oklchToHex(hexToOklch(hex))).toBe(hex);
    }
  });
  it('parses all three formats and rejects out of range', () => {
    expect(parseColor('rgb(51, 102, 153)')).toBe('#336699');
    expect(parseColor('hsl(210 50% 40%)')).toBe('#336699');
    expect(parseColor('rgb(300,0,0)')).toBeNull();
    expect(parseColor('hsl(10, 120%, 50%)')).toBeNull();
  });
});

describe('WCAG contrast', () => {
  it('matches known cases', () => {
    expect(luminance('#FFFFFF')).toBeCloseTo(1, 10);
    expect(luminance('#000000')).toBe(0);
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 10);
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBe(1);
    expect(contrastRatio('#767676', '#FFFFFF')).toBeCloseTo(4.54, 2);
    expect(contrastRatio('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2);
    expect(contrastRatio('#FF0000', '#FFFFFF')).toBeCloseTo(4.0, 2);
    expect(contrastRatio('#0000FF', '#FFFFFF')).toBeCloseTo(8.59, 2);
  });
  it('classifies AA and AAA', () => {
    const passes = (fg: string) => evaluate(fg, '#FFFFFF').results.map((r) => r.pass);
    expect(passes('#000000')).toEqual([true, true, true, true]);
    expect(passes('#767676')).toEqual([true, true, false, true]);
    expect(passes('#777777')).toEqual([false, true, false, false]);
    expect(passes('#959595')).toEqual([false, false, false, false]);
  });
  it('never rounds a ratio up', () => {
    expect(formatRatio(4.4999)).toBe('4.49:1');
    expect(formatRatio(4.5)).toBe('4.50:1');
  });
  it('lists each pair once', () => expect(allPairs(['#000000', '#FFFFFF', '#FF0000'])).toHaveLength(3));
});

describe('suggestions', () => {
  it('always meet the target with the reported ratio', () => {
    for (const fg of samples.filter((_, i) => i % 7 === 0))
      for (const bg of ['#FFFFFF', '#111111', '#F4E9D8'])
        for (const s of suggest(fg, bg, 4.5)) {
          expect(s.ratio).toBeGreaterThanOrEqual(4.5);
          expect(s.ratio).toBeCloseTo(contrastRatio(s.hex, bg), 10);
        }
  });
  it('are empty when the background makes the target impossible', () => {
    expect(suggest('#000000', '#777777', 7)).toEqual([]);
  });
});

describe('vision simulation', () => {
  it('keeps neutrals neutral', () => {
    for (const m of ['protanopia', 'deuteranopia', 'tritanopia', 'achromatopsia'] as const) {
      expect(simulate('#FFFFFF', m)).toBe('#FFFFFF');
      expect(simulate('#000000', m)).toBe('#000000');
    }
  });
  it('removes hue for achromatopsia and draws red/green together for deuteranopia', () => {
    const { r, g, b } = hexToRgb(simulate('#D04020', 'achromatopsia'));
    expect(r === g && g === b).toBe(true);
    const h = (x: string) => hexToHsl(simulate(x, 'deuteranopia')).h;
    expect(Math.abs(h('#FF0000') - h('#00FF00'))).toBeLessThan(40);
  });
});

const five: Swatch[] = ['A', 'B', 'C', 'D', 'E'].map((n, i) => ({ id: n, name: n, hex: '#123456', locked: i === 2 }));

describe('generation', () => {
  it('keeps locked colours in every mode', () => {
    for (const m of MODES) {
      const out = regenerate(five, m.id);
      expect(out).toHaveLength(5);
      expect(out[2]).toBe(five[2]);
      out.forEach((c) => expect(normalizeHex(c.hex)).toBe(c.hex));
    }
  });
  it('interface mode produces readable text colours', () => {
    const blank = five.map((c) => ({ ...c, locked: false }));
    for (let i = 0; i < 100; i++) {
      const [bg, ink, primary, accent] = regenerate(blank, 'interface').map((c) => c.hex);
      expect(contrastRatio(ink, bg)).toBeGreaterThanOrEqual(7);
      expect(contrastRatio(primary, bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(accent, bg)).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('does not copy a locked non-primary colour into Primary', () => {
    const start = five.map((c, i) => ({ ...c, locked: i === 1, hex: i === 1 ? '#111111' : '#123456' }));
    expect(regenerate(start, 'interface')[2].hex).not.toBe('#111111');
  });
  it('builds harmonies', () => expect(harmony('#FF0000', 'triadic')).toEqual(['#FF0000', '#00FF00', '#0000FF']));
});

const colors = [{ name: 'Primary', hex: '#336699' }, { name: 'primary', hex: '#000000' }, { name: '2nd "Accent"!', hex: '#FFFFFF' }];

describe('exports', () => {
  it('makes unique safe names', () => expect(tokenNames(['A b', 'a-b', '***'])).toEqual(['a-b', 'a-b-2', 'color-3']));
  it('CSS declares each variable', () =>
    expect(buildExport('css', colors)).toContain('--color-primary-2: #000000;'));
  it('SCSS compiles', () => {
    for (const format of ['hex', 'rgb', 'hsl'] as const)
      expect(() => compileString(buildExport('scss', colors, { format }) + 'a{color:$color-primary}')).not.toThrow();
  });
  it('JSON parses into typed tokens', () => {
    const j = JSON.parse(buildExport('json', colors, { prefix: 'brand' }));
    expect(j.color['brand-primary']).toEqual({ $type: 'color', $value: '#336699' });
  });
  it('JavaScript and Tailwind v3 evaluate', () => {
    const js = new Function(buildExport('js', colors).replace('export const', 'const') + 'return colors;')();
    expect(js.primary).toBe('#336699');
    const mod = { exports: {} as any };
    new Function('module', buildExport('tw3', colors))(mod);
    expect(mod.exports.theme.extend.colors['2nd-accent']).toBe('#FFFFFF');
  });
  it('Tailwind v4 theme produces utilities', async () => {
    const css = buildExport('tw4', colors).replace('@import "tailwindcss";', '@tailwind utilities;');
    const out = (await compile(css)).build(['bg-primary', 'text-2nd-accent']);
    expect(out).toContain('.bg-primary');
    expect(out).toContain('.text-2nd-accent');
  });
});

describe('storage validation', () => {
  it('rejects corrupted records', () => {
    const ok = { id: '1', name: 'n', folder: '', updatedAt: 0, colors: [five[0]] };
    expect(isPalette(ok)).toBe(true);
    expect(isPalette({ ...ok, colors: [{ ...five[0], hex: 'nope' }] })).toBe(false);
    expect(isPalette(null)).toBe(false);
  });
});
