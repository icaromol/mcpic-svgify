# Design system templates

Svgify, Blur My Image and the next tools of the family share one visual system: a
pixel-grid language taken from the logo mark. Nothing here is set per page. Every
font, color, space and glyph comes from a file below, so a new product copies the
files and gets the same look.

## What is shared

| Layer | File | Holds |
| --- | --- | --- |
| Tokens | `brand/tokens.css`, `brand/tokens.json` | Colors, font stacks, fluid spacing (`--space-1..8`, `--gutter`), fluid type (`--step--1..3`), `--page-max`, `--measure`. **Byte-identical across the family.** |
| Theme | `src/ui/theme.css` | Maps tokens to light and dark (`--bg`, `--surface`, `--text`, `--accent`, `--panel*`, the `--ramp-1..4` opacity ramp, `--block`). |
| Glyphs | `brand/glyphs.json`, `brand/scripts/build-glyphs.mjs` | Pixel glyphs as block data. The script renders them into the HTML. |
| Components | `src/ui/landing.css` | Same selectors as Blur My Image: `.wrap`, `.glance`, `.stepper` + `.tally`, `.ways`, `.faq`, `.band`, `.closing`, `.ruled`. |

## Rules

- **Fonts:** the system stack (`--font-ui`, `--font-ui-mono`). No web font.
- **Color:** only theme variables. No hex colors in components (the `#000` in the checkerboard mask is alpha only).
- **Space and type:** only `--space-*` and `--step-*`. No fixed px for layout.
- **Width:** `.page` is full width. `.wrap` gives a block the content width. A
  full-bleed piece (`.band`) must sit inside a `.wrap` that is *not* clipped by a
  narrow `.page`, because `.band::after` stretches to `100vw`.
- **Shape:** identity blocks (bento, stepper, band) are square. The app (drop zone,
  editor) is rounded. No drop shadows (the only `box-shadow` is the inset focus ring).
- **One dark element per screen:** the `private` cell and the `.band`.
- **Lists:** a list with a class owns its spacing. `style.css` only spaces plain
  prose lists.

## Glyphs

A glyph is block data, never hand-drawn SVG in the page.

```json
"lock": { "grid": [7, 7], "class": "glyph g7x7", "rects": [[x, y, w, h, opacity?], ...] }
```

In the HTML, put an empty marker pair and run the script:

```html
<!-- glyph:lock --><!-- /glyph -->
<!-- glyph:chevron class="extra" --><!-- /glyph -->
```

```sh
pnpm glyphs          # fill or refresh every marker in index.html
pnpm glyphs:check    # fails when a block is stale; part of pnpm check
```

To add a glyph: draw it on a grid of 7 x 7 or smaller, add it to `glyphs.json`,
use a marker. `src/glyphs.test.ts` checks every block stays inside its grid and
that `index.html` matches the data. Glyphs in `glyphs.json`: `lock`, `bolt`,
`picture`, `code`, `path`, `plug`, `bubble`, `step-arrow`, `chevron`, `mark`
(the Svgify logo) and `trace` (the band graphic).

## Section skeletons

Bento, one dark cell. Classes name grid areas: `private` (large, dark), `fast`,
`free`, `formats` (wide, checkerboard). One sentence per `<span>`.

```html
<section aria-labelledby="at-a-glance">
  <h2 id="at-a-glance" class="visually-hidden">At a glance</h2>
  <ul class="glance">
    <li class="private"><!-- glyph:lock --><!-- /glyph --><h3>…</h3><p><span>…</span></p></li>
    <li class="fast"><!-- glyph:bolt --><!-- /glyph --><h3>…</h3><p><span>…</span></p></li>
    <li class="formats"><!-- glyph:picture --><!-- /glyph --><h3>…</h3><p><span>…</span></p></li>
    <li class="free"><!-- glyph:code --><!-- /glyph --><h3>…</h3><p><span>…</span></p></li>
  </ul>
</section>
```

Privacy: a text column and a "check it yourself" panel (sticky on desktop). The
callout takes the mark's fading bar as its left edge. State only what the code
does: Svgify has no analytics and no `fetch`, and its CSP has `connect-src 'self'`.

```html
<section class="ruled" aria-labelledby="what-stays-on-your-device">
  <div class="device">
    <div class="main"><h2 id="what-stays-on-your-device">…</h2><p>…</p><h3>…</h3><blockquote>…</blockquote></div>
    <div class="check"><h3>Check it yourself</h3><ol class="check-steps"><li><span>…</span></li></ol><p>…</p></div>
  </div>
</section>
```

The one dark band. The last `<p>` is the emphasized one. The graphic is a glyph
with class `band-art` (`trace` in Svgify, a redaction graphic in Blur My Image).

```html
<section class="band" aria-labelledby="band-title">
  <div class="band-grid">
    <div class="text"><h2 id="band-title">…</h2><p>…</p><p>…</p></div>
    <!-- glyph:trace --><!-- /glyph -->
  </div>
</section>
```

Closing line, with the product mark and keycaps:

```html
<div class="closing">
  <!-- glyph:mark --><!-- /glyph -->
  <p>To start, drop an image anywhere on this page or press <kbd>Ctrl+V</kbd>.</p>
</div>
```

Link rows (`.ways`) take a `<span class="lead">` with a glyph before the `<h3>`.

## Starting a new product

1. Copy `brand/tokens.css`, `brand/tokens.json`, `brand/glyphs.json`,
   `brand/scripts/build-glyphs.mjs`, `src/ui/theme.css`, `src/ui/landing.css`.
2. Replace the `mark` glyph and the logos (`brand/scripts/build-logos.mjs`).
3. Write the page from the skeletons above and run `pnpm glyphs`.
4. Keep `tokens.css` identical: `diff brand/tokens.css ../svgify/brand/tokens.css`.

## Differences from Blur My Image

- `.redact` is named `.band-art` here, because the graphic is not a redaction.
- No `#topbar`, editor `:has(.layout.editing)` rules, privacy-check or
  bilingual `data-copy` blocks: Svgify has no editor and ships one static page per
  language (`src/ui/language-select.ts`).
- Svgify-only pieces (site header, theme menu, converter, comparison) live in
  `src/ui/landing.css` and `src/style.css`.

## Landing art: samples traced by the real page

The images in "What people trace with it" and "What you get with every result" are not mockups. `brand/art/make-sources.py` draws four sample PNGs (pixel art on the brand palette, plus one smooth gradient), `brand/scripts/measure-art.mjs` runs them through the built page in Chromium and records the node counts, file sizes and times the page showed, and `brand/art/to-webp.py` writes the webp files into `public/`. The numbers in `index.html` come from `brand/art/out/measures.json` (not committed; rerun the scripts). Times depend on the machine, so the copy says so. Rerun all three when the tracing engine changes and update the figures in the same commit.
