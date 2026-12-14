# Changelog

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
