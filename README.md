# PaletteProof

**Beautiful colors. Better accessibility.**

A browser-based bench for building color palettes, proving their contrast, repairing failing pairs and exporting design tokens. No account, no API keys, no backend.

![Studio](docs/screenshots/studio.png)

## Features

- **Palette Studio:** 2–12 colors; add, remove, reorder (drag or arrows), rename, lock, undo; nine generation schemes; harmony explorer from a brand color; HEX, RGB and HSL.
- **Contrast Analyzer:** WCAG 2.x AA and AAA for normal and large text, live text specimens, and a matrix of every pair.
- **Repair:** lighter and darker alternatives searched in OKLCH, with the real resulting ratio, the size of the change (ΔE), and the effect on the palette's passing-pair count before you apply it.
- **Color vision:** protanopia, deuteranopia, tritanopia and achromatopsia previews, flagging pairs that become hard to tell apart. Simulations are not diagnostic tools.
- **Interface preview:** assign roles and check the pairs a sample UI actually uses.
- **Export:** CSS, SCSS, JSON tokens, JavaScript, Tailwind v4 and v3; selected or all colors; copy or download.
- **Library:** autosaved in IndexedDB; search, folders, duplicate, rename, delete.

| Contrast | Preview |
| --- | --- |
| ![Contrast](docs/screenshots/contrast.png) | ![Preview](docs/screenshots/preview.png) |

## Run it

Needs Node 22 or later.

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # unit tests
npm run build    # type check and production build into dist/
npm run preview  # serve the build
```

Stack: React 19, TypeScript, Vite, hand-written CSS, Vitest.

```
src/lib/      color math, contrast, suggestions, simulation, generation, exports, storage (+ tests)
src/pages/    one file per screen
src/store.tsx palette state, autosave, undo, clipboard
```

## Exports

Token names are color names in lowercase with hyphens, made unique (`primary`, `primary-2`), with an optional prefix.

| Format | Output |
| --- | --- |
| CSS | `--color-primary: #1F6F5B;` in `:root` |
| SCSS | `$color-primary: #1F6F5B;` |
| JSON | `{ "color": { "primary": { "$type": "color", "$value": "#1F6F5B" } } }` |
| JavaScript | `export const colors = { "primary": "#1F6F5B" }` |
| Tailwind v4 | `@theme { --color-primary: … }` |
| Tailwind v3 | `theme.extend.colors` config |

JSON uses the earlier Design Tokens draft form (HEX string values), not the newer object-shaped color value.

## Research and positioning

Checked December 2026. This is a short desk review, not an exhaustive audit.

| Tool | Strength | Gap for this workflow |
| --- | --- | --- |
| [Coolors](https://coolors.co) | Fast generation, locking, image extraction, apps | A [third-party listing](https://toolradar.com/tools/coolors) reports free-tier limits of 5 colors and 10 saved palettes |
| [Adobe Color](https://color.adobe.com) | Color wheel, contrast and color-blind tools | Geared to Creative Cloud; not reviewed hands-on here |
| [Huemint](https://huemint.com/about/) | ML generation by color role | Its contrast measure is ΔE, not WCAG ratio |
| [WebAIM](https://webaim.org/resources/contrastchecker/) | Trusted pair checker | One pair at a time, no palettes or exports |
| [Accessible Colors](https://accessible-colors.com) | Finds the closest passing color | Focused on a single pair |
| [Leonardo](https://leonardocolor.io) | Contrast-targeted scales, CVD tools, token export | Powerful, with a steeper model aimed at design-system scales |

PaletteProof's angle is the continuous loop: compose, see every pair, repair one, see what else changed, export. Each part exists elsewhere, so no claim of originality is made for any single feature.

## Limitations

- WCAG 2.x only; no APCA.
- Contrast covers solid colors, not transparency, gradients or images.
- "Interface ready" keeps text colors readable on its own background only when nothing is locked.
- Palettes live in one browser. There is no sync, sharing link or import.
- Passing contrast does not by itself make an interface accessible.

## Deployment

`netlify.toml` sets the build command, publish directory and single-page routing.

See [PROMPT.md](PROMPT.md) for the brief this was built from.
