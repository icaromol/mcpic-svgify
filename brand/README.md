# Svgify brand kit

The logo is black or white, nothing else. Blue is the accent color of the landing pages, interface details and brand materials, never of the logo. The mark is a block of grey pixels that resolve into one clean vector stroke: the product's idea in the same pixel-grid language as the sibling project, Blur My Image.

Origin of the logos: drawn for this project by the design agent (SVG-20) as original geometry, not a copy of the Blur My Image logo. The maintainer has not signed off on them yet; see D-006.

## Files

| Path | What it is |
| --- | --- |
| `glyphs.json`, `scripts/build-glyphs.mjs` | Pixel glyph library and the script that renders it into the HTML. See `TEMPLATES.md` |
| `TEMPLATES.md` | The shared design system: tokens, glyphs, components, section skeletons, how to start a new product |
| `logos/logo-horizontal-black.svg`, `logo-horizontal-white.svg` | Mark and wordmark on one line |
| `logos/logo-stacked-black.svg`, `logo-stacked-white.svg` | Mark above the wordmark |
| `logos/mark-black.svg`, `mark-white.svg` | The mark alone |
| `favicon/favicon.svg` | Simplified mark, 4 x 4 blocks, black in a light color scheme and white in a dark one (`prefers-color-scheme`) |
| `favicon/icon-16.png`, `icon-32.png`, `icon-48.png` | Dark rounded tile with the white mark, fallback for browsers without SVG favicons |
| `favicon/apple-touch-icon-180.png`, `icon-192.png`, `icon-512.png` | Full-bleed dark tile with the white mark, for the home screen and web app manifest |
| `proposals/proposal-a.svg`, `proposal-b.svg`, `render.png` | The two mark proposals and a side-by-side render; A was chosen (D-006) |
| `tokens.css`, `tokens.json` | Colors, fonts, and the site's fluid spacing and type scale |
| `contrast.md` | WCAG 2.2 contrast of every color pair in use |
| `icons/` | The outline icons copied into the site's sprite (`theme-*`, `language`, `github`) |
| `scripts/build-logos.mjs` | Writes every SVG in `logos/`, `favicon/` and `proposals/` and the favicon PNGs |
| `scripts/contrast.mjs` | Writes `contrast.md` from `tokens.json` |

Color suffixes: `black` (blocks in `#0f1115`) is for light backgrounds, `white` (all `#ffffff`) for dark ones. There are no other colorways.

## Which logo to use

- Horizontal is the default: page headers, README, link previews, slide footers.
- Stacked is for squarer spaces such as a profile image, a poster or a title card.
- The mark alone is for places that already say the name next to it (a toolbar, an avatar, a sticker). Don't use it as the only identifier on a first visit.
- Black on light backgrounds, white on dark ones. Pick the one with more contrast against the surface.
- For a touch of color, put the blue in what sits around the logo (accent text, a link, an interface detail), not in the logo.

## Clear space

Keep free space of 2x on all four sides, where x is the width of one block.

## Minimum size

| Logo | Minimum width on screen | Minimum in print |
| --- | --- | --- |
| Horizontal | 120 px | 30 mm |
| Stacked | 80 px | 20 mm |
| Mark alone | 32 px | 8 mm |

Below these sizes the lightest blocks blur together and the letters close up. For the mark, use `favicon/favicon.svg` (4 x 4 blocks) below 32 px.

## What not to do

- Don't redraw, re-space or re-color the letters, and don't type the name in another font next to the mark.
- Don't recolor the grey blocks. They are the logo color at 15% to 100% opacity, so they fade the same way on any background.
- Don't add outlines, shadows, glow or gradients.
- Don't color the logo, or the stroke alone, blue or any other color. The logo is black or white only.
- Don't stretch, rotate or crop the logo.
- Don't put the black logo on a dark surface or the white one on a light surface.
- Don't use the favicon mark where there is room for the full mark.

## The mark

The mark is plain rectangles on a 7 x 7 grid, with `shape-rendering: crispEdges`. Proposal A, chosen in D-006, is a solid staircase stroke from the bottom-left corner to the top-right corner, with the pixels above it at 34% and 20% opacity: the raster dissolving into the vector. Proposal B, kept for the record, condenses a row of fading pixels into one solid 2 x 2 block on the right.

The favicon and the icon tiles keep their own 4 x 4 drawing for small sizes.

The wordmark is a 5 x 8 pixel font, one block per pixel, drawn in the same color as the mark. It is set in blocks, not type: no font is loaded.

## Colors and fonts

Everything is in `tokens.css` (`tokens.json` has the same values, with the spacing and type scale as `[px at 360 wide, px at 1920 wide]`).

| Token | Value | Role |
| --- | --- | --- |
| `--color-black` | `#0f1115` | Background, ink |
| `--color-white` | `#ffffff` | White logo, light backgrounds |
| `--grey-900` | `#181b21` | Surface on dark |
| `--grey-700` | `#454c5c` | Secondary text on light |
| `--grey-400` | `#9aa1ad` | Secondary text on dark |
| `--grey-100` | `#eceef2` | Paper, light panels |
| `--grey-50` | `#f2f3f5` | Text on dark |
| `--blue-on-dark` | `#7cc4ff` | Accent on dark |
| `--blue-on-light` | `#0d62b8` | Accent on light |

There are two blues because `#7cc4ff` has only 1.87:1 against white and `#0d62b8` has 6.07:1. Neither is a logo color.

The site uses the system font stack (`--font-ui`, `--font-ui-mono`): no web font is loaded.

## Provenance against the sibling project

The Svgify kit starts from the same tokens, fluid scale and component grammar as Blur My Image, so the two sites read as siblings. The differences are deliberate and recorded here so each repository can diverge with intent:

- **Tokens** (`tokens.css`, `tokens.json`): identical values to the Blur kit. When one changes, change the other or record why not.
- **Shared CSS** (`src/ui/landing.css`): the generic pieces (page gutter, `wrap`, bento, step track, FAQ `<details>`, block divider, callout with the mark's bar, dark band, footer, `visually-hidden`) are ported with the same class names. The Svgify-only pieces (drop zone, converter result) live in `src/style.css`.
- **Logo and mark**: original to Svgify. The Blur mark is a blurred grid ending in a bar; the Svgify mark is a grid resolving into a vector stroke. Same language, different drawing.
- **Components**: the header, theme select and language select follow the Blur's `ThemeSelect.vue` and `LanguageSelect.vue` in behavior, reimplemented in HTML and TypeScript because Svgify has no framework (D-004).
- **Theme**: `public/theme-init.js` is copied from the Blur so both avoid the theme flash the same way, under the same CSP.

## Status colors (deliberate exception)

`--error-*` and `--notice-*` in `src/ui/theme.css` are the only colors outside the black, white, grey and blue kit. They are copied from the Blur editor so warnings read the same in both products, and they are used only for the node-count warning and conversion errors. The text/background pairs meet WCAG AA (axe passes on every page in both themes). They are not in `contrast.md`, which covers the kit palette only.

## Regenerating

- After regenerating, copy `brand/favicon/*` and `brand/logos/logo-horizontal-black.svg` into `public/` (as `favicon.svg`, `favicon-32x32.png`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `logo-horizontal.svg`); the script does not touch `public/`.
- `node brand/scripts/build-logos.mjs` rewrites every SVG in `logos/`, `favicon/` and `proposals/` and the favicon PNGs. The PNGs need Playwright's Chromium (`pnpm exec playwright install chromium`).
- `node brand/scripts/contrast.mjs` rewrites `contrast.md`.

## Known limits

- `favicon.svg` is transparent. With a light OS theme and a dark browser tab strip the dark blocks are hard to see. The PNG tiles don't have this problem.
- Older Safari versions ignore SVG favicons, so they need the PNG tiles and the 180 px apple-touch icon.
- There is no `.ico` file.
- The pixel wordmark is legible at 120 px and up; below that the single-block strokes blur, which is why the horizontal logo has a 120 px minimum.
