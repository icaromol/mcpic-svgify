import { describe, expect, it } from "vitest";
// @ts-expect-error plain .mjs, without type declarations
import { inlineViolations } from "../scripts/inline-violations.mjs";

const violations = (html: string): string[] => inlineViolations(html);

describe("inlineViolations", () => {
  it("rejects an inline script", () => {
    expect(violations("<script>x=1</script>")).toHaveLength(1);
  });

  it("rejects an inline module script", () => {
    expect(violations('<script type="module">x=1</script>')).toHaveLength(1);
  });

  it("rejects an inline style, with or without attributes", () => {
    expect(violations("<style>a{}</style>")).toHaveLength(1);
    expect(violations('<style media="print">a{}</style>')).toHaveLength(1);
  });

  it("rejects a style attribute and an event handler", () => {
    expect(violations('<div style="color:red"></div>')).toHaveLength(1);
    expect(violations('<button onclick="go()"></button>')).toHaveLength(1);
  });

  it("rejects an inline script that sits next to an allowed one", () => {
    const html =
      '<script src="/a.js"></script><script type="application/ld+json">{}</script><script>x=1</script>';
    expect(violations(html)).toHaveLength(1);
  });

  it("rejects an inline script with uppercase tag and multiline body", () => {
    expect(violations("<SCRIPT>\n  x = 1\n</SCRIPT>")).toHaveLength(1);
  });

  it("allows external scripts, stylesheets and the JSON-LD data block", () => {
    const html = [
      '<script src="/theme-init.js"></script>',
      '<script type="module" crossorigin src="/assets/main.js"></script>',
      '<link rel="stylesheet" href="/assets/main.css">',
      '<script type="application/ld+json">{"@type":"SoftwareApplication"}</script>',
    ].join("\n");
    expect(violations(html)).toEqual([]);
  });
});
