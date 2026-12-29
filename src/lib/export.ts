import { formatColor, type Format } from './color';

export type ExportKind = 'css' | 'scss' | 'json' | 'js' | 'tw3' | 'tw4';
export const EXPORTS: { id: ExportKind; label: string; file: string }[] = [
  { id: 'css', label: 'CSS variables', file: 'colors.css' },
  { id: 'scss', label: 'SCSS variables', file: '_colors.scss' },
  { id: 'json', label: 'JSON tokens', file: 'colors.tokens.json' },
  { id: 'js', label: 'JavaScript', file: 'colors.js' },
  { id: 'tw4', label: 'Tailwind v4', file: 'theme.css' },
  { id: 'tw3', label: 'Tailwind v3', file: 'tailwind.colors.js' },
];

export const slug = (s: string) =>
  s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');

/** Unique, syntax-safe token names: "Primary", "Primary" → primary, primary-2. */
export function tokenNames(names: string[]): string[] {
  const used = new Set<string>();
  return names.map((n, i) => {
    const base = slug(n) || `color-${i + 1}`;
    let name = base, k = 2;
    while (used.has(name)) name = `${base}-${k++}`;
    used.add(name);
    return name;
  });
}

export function buildExport(
  kind: ExportKind,
  colors: { name: string; hex: string }[],
  opts: { format?: Format; prefix?: string } = {},
): string {
  const format = opts.format ?? 'hex';
  const prefix = slug(opts.prefix ?? '');
  const names = tokenNames(colors.map((c) => c.name)).map((n) => (prefix ? `${prefix}-${n}` : n));
  const rows = colors.map((c, i) => ({ name: names[i], value: formatColor(c.hex, format), hex: formatColor(c.hex, 'hex') }));
  const obj = () => rows.map((r) => `  ${JSON.stringify(r.name)}: ${JSON.stringify(r.value)},`).join('\n');

  switch (kind) {
    case 'css':
      return `:root {\n${rows.map((r) => `  --color-${r.name}: ${r.value};`).join('\n')}\n}\n`;
    case 'scss':
      return rows.map((r) => `$color-${r.name}: ${r.value};`).join('\n') + '\n';
    case 'json':
      return JSON.stringify(
        { color: Object.fromEntries(rows.map((r) => [r.name, { $type: 'color', $value: r.hex }])) }, null, 2) + '\n';
    case 'js':
      return `export const colors = {\n${obj()}\n};\n`;
    case 'tw4':
      return `@import "tailwindcss";\n\n@theme {\n${rows.map((r) => `  --color-${r.name}: ${r.value};`).join('\n')}\n}\n`;
    case 'tw3':
      return `/** @type {import('tailwindcss').Config} */\nmodule.exports = {\n  theme: {\n    extend: {\n      colors: {\n${obj().replace(/^/gm, '      ')}\n      },\n    },\n  },\n};\n`;
  }
}
