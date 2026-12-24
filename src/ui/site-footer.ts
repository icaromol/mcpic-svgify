const guides = [
  { href: "/png-to-svg", label: "PNG to SVG" },
  { href: "/vectorize-logo", label: "Vectorize a logo" },
  { href: "/svg-converter", label: "SVG converter" },
  { href: "/image-to-svg", label: "Image to SVG" },
  { href: "/vs/pngtosvg", label: "Svgify vs pngtosvg" },
  { href: "/pt", label: "Svgify em português (PT)" },
  { href: "/pt/converta-logo-pra-svg", label: "Logo pra SVG (PT)" },
  { href: "/privacy-check", label: "Privacy check" },
  { href: "/pt/verificar-privacidade", label: "Verificar privacidade (PT)" },
  { href: "/pt/converter-png-para-svg", label: "Converter PNG para SVG (PT)" },
  {
    href: "/pt/transformar-imagem-em-svg",
    label: "Transformar imagem em SVG (PT)",
  },
];

export function mountFooter(root: HTMLElement): void {
  const pt = document.documentElement.lang.toLowerCase().startsWith("pt");

  const nav = document.createElement("nav");
  nav.setAttribute("aria-label", pt ? "Guias" : "Guides");
  const list = document.createElement("ul");
  for (const guide of guides) {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = guide.href;
    link.textContent = guide.label;
    item.append(link);
    list.append(item);
  }
  nav.append(list);

  const legal = document.createElement("nav");
  legal.className = "footer-legal";
  legal.setAttribute("aria-label", pt ? "Código" : "Source");
  const legalList = document.createElement("ul");
  const source = document.createElement("li");
  const sourceLink = document.createElement("a");
  sourceLink.href = "https://github.com/icaromol/svgify";
  sourceLink.rel = "noopener";
  sourceLink.textContent = pt
    ? "Código no GitHub (AGPL-3.0-or-later)"
    : "Source on GitHub (AGPL-3.0-or-later)";
  source.append(sourceLink);
  legalList.append(source);
  legal.append(legalList);

  root.append(nav, legal);
}
