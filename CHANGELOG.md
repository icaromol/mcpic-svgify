# Changelog

## 2.0.0 (2026-12-28)

### ⚠ BREAKING CHANGES

* the MCP tool `svgify_trace` is now `vectorize`, with no alias

## [1.5.0](https://github.com/icaromol/svgify/compare/v1.4.0...v1.5.0) (2026-12-18)


### Features

* **landing:** add use cases, result figures and a local MCP prototype ([#29](https://github.com/icaromol/svgify/issues/29)) ([c460fba](https://github.com/icaromol/svgify/commit/c460fbaa2d8f85bf08f9258c7b8908800adc4894))
* **mcp:** add include_svg so a caller can keep the SVG out of the reply ([#34](https://github.com/icaromol/svgify/issues/34)) ([9c2ae83](https://github.com/icaromol/svgify/commit/9c2ae833ff825d42393a7fb33fcd27559d0377e0))
* **pt-br:** add two Portuguese landing pages for converting PNG and images to SVG ([#44](https://github.com/icaromol/svgify/issues/44)) ([4f811c8](https://github.com/icaromol/svgify/commit/4f811c86ddbc95251c391740689c54e78de3924a))


### Bug Fixes

* **copy:** stop claiming there is no analytics, and sync the backlog with the SVG-6 pass ([#31](https://github.com/icaromol/svgify/issues/31)) ([f02727d](https://github.com/icaromol/svgify/commit/f02727d7269a7496e6b0055656bd05a51d08cd67))
* **pt-br:** add hreflang to the EN/PT logo pages and say vetorizar logo in the PT title ([#41](https://github.com/icaromol/svgify/issues/41)) ([8617644](https://github.com/icaromol/svgify/commit/86176440f9f81183213faa57d608d07a8f367672))
* **pt-br:** correct Pepsi node counts on /converta-logo-pra-svg to 16 vs 1,018 ([#38](https://github.com/icaromol/svgify/issues/38)) ([5375c90](https://github.com/icaromol/svgify/commit/5375c90207bd7bb32e6278a9c7820a133560c372))

## [1.4.0](https://github.com/icaromol/svgify/compare/v1.3.0...v1.4.0) (2026-12-14)


### Features

* **landing:** port the Blur My Image pixel design, add glyph templates and privacy section ([#22](https://github.com/icaromol/svgify/issues/22)) ([b3ff952](https://github.com/icaromol/svgify/commit/b3ff9526a2f80096ea2545e49d292f3dc8523bc6))


### Bug Fixes

* **copy:** drop the no-tracking claim from the pt-BR page (follow-up to [#21](https://github.com/icaromol/svgify/issues/21)) ([#24](https://github.com/icaromol/svgify/issues/24)) ([9c0bef1](https://github.com/icaromol/svgify/commit/9c0bef1e12202980d9364408be2c4d11b571f24f))
* **e2e:** serve landing pages in the preview the way vercel.json does ([#26](https://github.com/icaromol/svgify/issues/26)) ([baf91e9](https://github.com/icaromol/svgify/commit/baf91e9fc8f122c9cea6187e4b0eda45069db211))

## [1.3.0](https://github.com/icaromol/svgify/compare/v1.2.0...v1.3.0) (2026-12-14)


### Features

* **analytics:** install @vercel/analytics and inject it at the entrypoint ([#21](https://github.com/icaromol/svgify/issues/21)) ([11ceec3](https://github.com/icaromol/svgify/commit/11ceec3ec365ef53b04f77d028f64c67d679558e))
* **landing:** add "How it works" stepper to home and pt-BR page ([#20](https://github.com/icaromol/svgify/issues/20)) ([a8a3717](https://github.com/icaromol/svgify/commit/a8a3717288cea055f193b3a1927521cf11118a82))
* PWA manifest, expand smoke tests, clean up hero ([d9151b9](https://github.com/icaromol/svgify/commit/d9151b954cea76eab7ee768db33f3ccc77f114e0))
* **ux:** show original→SVG file size in conversion details ([66bcaf6](https://github.com/icaromol/svgify/commit/66bcaf6853ac651fc72b8a47a5949830b8e8549a))


### Bug Fixes

* **ci:** make the vercel.json header sync test pass check ([#17](https://github.com/icaromol/svgify/issues/17)) ([3fc2bf3](https://github.com/icaromol/svgify/commit/3fc2bf3051c1f7bd5bcf1eafcaef855a51463365))
* **ci:** point routes at the pages/ build output ([#15](https://github.com/icaromol/svgify/issues/15)) ([d1976fa](https://github.com/icaromol/svgify/commit/d1976fa263fceddea4f27deb9d08469936a984c9))
* **security:** sync missing headers from security-headers.ts to vercel.json ([7799a81](https://github.com/icaromol/svgify/commit/7799a816e4c01f04d00aef9afff65281c98affe2))

## [1.2.0](https://github.com/icaromol/svgify/compare/v1.1.0...v1.2.0) (2026-12-08)


### Features

* **design:** apply the Blur My Image pixel black and white design to all pages and the converter ([#10](https://github.com/icaromol/svgify/issues/10)) ([4848d94](https://github.com/icaromol/svgify/commit/4848d944cf9ec00d7bc1cb96359ddc015c5525b5))

## [1.1.0](https://github.com/icaromol/svgify/compare/v1.0.0...v1.1.0) (2026-12-07)


### Features

* any image format (WEBP, GIF, BMP, AVIF) + PT-BR landing for logos ([#6](https://github.com/icaromol/svgify/issues/6)) ([d3f8a56](https://github.com/icaromol/svgify/commit/d3f8a5629c731a1c45cb7a6bb11fa810c7566199))

## 1.0.0 (2026-12-05)


### Features

* add SEO landing pages for PNG to SVG conversion ([#3](https://github.com/icaromol/svgify/issues/3)) ([5b8d83f](https://github.com/icaromol/svgify/commit/5b8d83f69a3ae6d1b0ed37850b711248e6dfa73e))
* pagina de conversao com Inkvec WASM no navegador ([fccab01](https://github.com/icaromol/svgify/commit/fccab0181b14505a42997220b78983a9e3fda8c5))
