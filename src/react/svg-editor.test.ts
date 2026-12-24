import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { SvgEditor } from "./svg-editor";

// Rendered with no page at all: the editor must not read the document it sits in. The
// behaviour after a file arrives is covered by the Playwright specs.
describe("SvgEditor", () => {
  test("starts empty, in English by default", () => {
    const html = renderToStaticMarkup(createElement(SvgEditor));
    expect(html).toContain("Choose an image");
    expect(html).toContain('<section class="result" id="result" hidden="">');
    expect(html).toContain(
      'accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif"',
    );
    expect(html).not.toContain("data-kind");
    expect(html).not.toContain("src=");
  });

  test("takes its language from the prop", () => {
    const html = renderToStaticMarkup(createElement(SvgEditor, { lang: "pt" }));
    expect(html).toContain("Escolher imagem");
    expect(html).toContain("A imagem nunca sai desta aba.");
  });
});
