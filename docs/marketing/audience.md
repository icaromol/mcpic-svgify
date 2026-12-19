# Audience and personas

Owned by the `marketing-strategist` agent. Every claim carries a link. Where there is no evidence, say so in the file.

Status: first full draft, 2026-12-07. Derived from competitor research (`research/SVGIFY-CONCORRENTES.md` in the marketing repo) and search intent. **No persona has been validated with a real user yet** — no interviews, no survey. Treat every persona as a hypothesis until launch data says otherwise.

## What the research could and could not answer

**Found:** who the competitors are, their pricing and literal value propositions, which features they push, and the fact that "free, no account" is already the category floor. One competitor (`pngtosvg.com`) publishes traction; the rest publish none.

**Not found / not measured:**
- Demand volume verified this cycle. The working figure is ~40,500 searches/month for the "image → SVG" family, inherited from `PNGTOSVG-DESCOBERTA.md` (2026-12-04) and not re-pulled. Treat as indicative.
- Visitor numbers or review counts for anyone except `pngtosvg.com`. "No evidence" means none published on the site, not zero traffic.
- Whether our SVGs actually "open clean in Illustrator". We measured node count analytically (`NOS-EDITAVEIS.md`); we never opened the files in Illustrator. Do not claim it until tested.
- What real users say. No interviews or survey exist.

**What would settle it:** 5–10 short interviews with people who just searched "convert PNG to SVG"; a real "open in Illustrator and count manual fixes" test on a corpus of small-business logos; a re-pull of search volume before any SEO bet; and post-launch upload→download conversion data.

## Why people use this

Jobs to be done (JTBD). Sources are competitor feature choices and stated use cases; they show what the tools are built to do, not what users said.

- **"I only have a PNG/JPG of my logo and I need it for print or a big sign, so I want a clean SVG I can resize without blur."** Every converter leads with this; `freeconvert` FAQ: "A PNG is a fixed grid of coloured dots, so a logo saved that way turns soft and blocky as soon as you enlarge it." (https://www.freeconvert.com/png-to-svg)
- **"A client sent me a low-res logo and I need a clean, editable file to deliver — without redrawing it by hand."** `vectorizer.ai` sells the editor and "real geometry" for exactly this (https://vectorizer.ai/).
- **"I need a cut file for a Cricut, vinyl cutter, or laser, with separate colour layers."** `pngtosvg.com` advertises "Camadas por cor para Cricut/Silhouette" and registration marks; `vectorizer.ai` has a "Cricut, vinyl & screen printing" and a "Laser, CNC & engraving" section (https://vectorizer.ai/).
- **"I have AI art or an icon and I want it as an editable vector for web/print."** `vectorizer.ai` has a dedicated "AI-generated art" use case (https://vectorizer.ai/).
- **"I can't upload this file to a server."** Real for documents, IDs, legal or journalist material. `pngtosvg.com` leans on "never stored or shared" as a policy promise (https://pngtosvg.com/); our WASM makes it architectural.

## What frustrates people with current tools

Each point is grounded in a literal competitor statement or a documented limitation.

- **The download is paywalled on the "best" tools.** `vectorizer.ai`: "Downloading the result needs a subscription" (https://vectorizer.ai/). `Vector Magic`: "to download results you need to subscribe to the Online Edition" (https://vectormagic.com/pricing). Preview is free; the file is not.
- **Auto-trace gives "node soup" / wobbly edges.** `vectorizer.ai` on built-in tracers: "tends to produce wobbly edges and far more anchor points than the artwork needs" (https://vectorizer.ai/). Inkscape's own tutorial: "Note the enormous number of nodes in the path" (https://inkscape.org/doc/tutorials/tracing/tutorial-tracing.html).
- **Converters upload your file to a server and keep it for hours.** `convertio`: "Todas as conversões ocorrem na nuvem ... excluímos os arquivos ... após 24 horas" (https://convertio.co/pt/). `freeconvert`: "deleted automatically after 8 hours" (https://www.freeconvert.com/png-to-svg).
- **Some require an account.** `krea.ai` and `svgai.org` run behind login (competitor notes, 2026-12-02).
- **The free tools are generic, not specialised.** `convertio` covers 300+ formats (https://convertio.co/pt/); SVG is one of hundreds.
- **Language and size gaps.** `picsvg.com` caps at 4 MB and has no pt-BR (https://picsvg.com). `Vector Magic` is not a language gap: its site is fully in Portuguese and shows prices in BRL (https://pt.vectormagic.com/pricing). Only its desktop edition is limited to English, German, Spanish and French.
- **Local software is free but heavy and manual.** Inkscape is free and offline but needs installing and manual `Simplify` to tame nodes (https://inkscape.org/doc/tutorials/tracing/tutorial-tracing.html).

## Segments, ranked

Size evidence is search intent and competitor focus, **not** measured segment size.

| Segment | Size evidence | Priority | Reason |
| --- | --- | --- | --- |
| Small-business owner / non-designer who only has a logo image | ~40,500 searches/mo for the image→SVG family (`PNGTOSVG-DESCOBERTA.md`, 2026-12-04, indicative) | **1** | Largest intent; the flat-colour logo is exactly what our engine handles best (`NOS-EDITAVEIS.md`). |
| Freelance designer / print shop handling client logos | Inferred from `vectorizer.ai` editor + print positioning (https://vectorizer.ai/) | **2** | Cares about node count and editability — our measurable edge. Will judge quality hard. |
| Cutting/vinyl/laser (Cricut, Silhouette, CNC) | `pngtosvg.com` layers + registration marks; `vectorizer.ai` cut presets (https://vectorizer.ai/) | **3** | Needs per-colour layers and clean overlap; strong fit but narrower audience. |
| AI-art / icon users wanting editable vectors | `vectorizer.ai` "AI-generated art" section (https://vectorizer.ai/) | **4** | Growing, but often photographic/gradient — our weak case. |
| Privacy-sensitive (legal, journalism, IDs) | Our architecture; `pngtosvg.com` privacy claim (https://pngtosvg.com/) | **5** | Real but small; the verifiable no-upload is the hook. |

## Personas

### P1. "Dona de padaria / pequeno empreendedor" (primary)

- **Who they are:** owns or runs a small business. Has a logo as a JPG/PNG, often low-res, often with the company name in text. Not a designer.
- **The job they hire the product for:** get a usable SVG to print a sign, a menu, a t-shirt or a sticker — without paying a designer or learning Illustrator.
- **The words they search with:** "transformar imagem em svg", "converter png para svg", "vetorizar logo online", "PNG to SVG converter".
- **Their top objection:** "Will it actually look right, or will it come out a mess I can't use?" Also: "Is it really free?"
- **Where they spend time:** Google, WhatsApp groups, Facebook business groups, YouTube tutorials in pt-BR.
- **Honest risk:** wordmark text is our weak spot — the engine can drop small lettering (`ANALISE-VISUAL.md`). The product must warn when a result is complex rather than fail silently.

### P2. "Designer freelancer / gráfica" (secondary)

- **Who they are:** designer or small print shop. Receives client logos as raster; needs to deliver a clean vector.
- **The job they hire the product for:** turn a client's low-res logo into an editable file fast, then clean it up.
- **The words they search with:** "image to svg converter", "vectorize logo", "png to svg high quality", "autotrace alternative".
- **Their top objection:** "Fewer nodes sounds good, but is the colour faithful?" They will open the file and check. Our colour fidelity is worse than VTracer (`LOGOS-REAIS.md`), so the pitch must be editability, not fidelity.
- **Where they spend time:** Adobe/Illustrator forums, Reddit (r/graphic_design, r/LogoDesign), design YouTube, Dribbble/Behance.

## Positioning

One line, consistent with what the product can prove today:

> **Svgify turns a flat PNG/JPG logo into a clean, editable SVG with far fewer nodes — entirely in your browser, free, no account, nothing uploaded.**

Why each clause is defensible: "fewer nodes" is measured against VTracer-based free tools (`NOS-EDITAVEIS.md`, Pepsi 16 vs 1,018); "in your browser / nothing uploaded" is architectural (WASM, `WASM-OK.md`); "free, no account" matches the category floor and beats the paywalled download of `vectorizer.ai`/`Vector Magic`. **Do not** say "opens clean in Illustrator" (untested) or "most faithful" (we are not — `LOGOS-REAIS.md`).

## Messaging pillars

1. **Fewer nodes, so you can actually edit it.** Proof: 31-logo corpus, Pepsi 16 vs 1,018 nodes, McDonald's 27 vs 1,063 (`NOS-EDITAVEIS.md`). Scope it honestly: flat logos, not photos.
2. **Nothing leaves your browser.** Verifiable in DevTools; no upload, no 24-hour server copy. Contrast `convertio`/`freeconvert` server retention and `vectorizer.ai` 24h retention.
3. **Free, no account, no watermark, no download paywall.** Direct contrast with `vectorizer.ai` and `Vector Magic`, which charge to download.
4. **Honest about limits.** When a logo is complex (gradients, photos, fine text) the result is heavy; say so instead of shipping a broken file. `NOS-EDITAVEIS.md` recommends warning the user on complex results.

## How to keep this file current

Change a persona only when new evidence supports it, and record what changed and why in the relevant section. Replace the "indicative" demand figure with a dated re-pull before using it in a plan. Promote a hypothesis to fact only with a real source (interview, survey, or post-launch data) — not with a competitor's marketing copy.

## Sources

- `research/SVGIFY-CONCORRENTES.md` (marketing repo) — consolidated competitor map, 2026-12-07.
- `research/PNGTOSVG-DESCOBERTA.md` — pngtosvg.com traction and demand figure, 2026-12-04.
- `research/NOS-EDITAVEIS.md` — node counts (Pepsi 16 vs 1,018, recount; original research 2026-12-04).
- `research/LOGOS-REAIS-vetorizacao.md` — colour fidelity results, 2026-12-04.
- `research/WASM-OK.md` — browser-side processing proof, 2026-12-04.
- https://vectorizer.ai/ — value proposition, limits, retention, use cases.
- https://pt.vectormagic.com/pricing — paywalled download (R$ 37,49 per month online, R$ 1.499 desktop licence). The site is in Portuguese; the desktop edition is not.
- https://convertio.co/pt/ — cloud conversion, 24h retention, 300+ formats.
- https://www.freeconvert.com/png-to-svg — free, no watermark, 8h retention, VTracer options.
- https://cloudconvert.com/jpg-to-svg — tracing engine and options.
- https://pngtosvg.com/ — free, no signup, privacy claim.
- https://picsvg.com — 4 MB limit, no pt-BR.
- https://inkscape.org/doc/tutorials/tracing/tutorial-tracing.html — node soup, Simplify.
