// Svgify ships one static page per language, not a runtime i18n. The selector
// moves a landing page to its twin; any other page falls back to the logo pair.

export const LANGUAGE_PAIRS = [
  { en: "/", pt: "/pt" },
  { en: "/vectorize-logo", pt: "/pt/converta-logo-pra-svg" },
  { en: "/png-to-svg", pt: "/pt/converter-png-para-svg" },
  { en: "/image-to-svg", pt: "/pt/transformar-imagem-em-svg" },
  { en: "/privacy-check", pt: "/pt/verificar-privacidade" },
] as const;

const DEFAULT_PAIR = LANGUAGE_PAIRS[1];

const locales = [
  { id: "en", label: "EN" },
  { id: "pt-BR", label: "PT" },
] as const;

type LocaleId = (typeof locales)[number]["id"];

function currentLocale(): LocaleId {
  return document.documentElement.lang.toLowerCase().startsWith("pt")
    ? "pt-BR"
    : "en";
}

function targetFor(locale: LocaleId): string {
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  const from = currentLocale() === "pt-BR" ? "pt" : "en";
  const to = locale === "pt-BR" ? "pt" : "en";
  if (from === to) return window.location.pathname;
  const pair = LANGUAGE_PAIRS.find((p) => p[from] === path) ?? DEFAULT_PAIR;
  return pair[to];
}

export function createLanguageSelect(): HTMLElement {
  const pt = currentLocale() === "pt-BR";
  const root = document.createElement("div");
  root.className = "language";

  const label = document.createElement("label");
  label.className = "visually-hidden";
  label.htmlFor = "language-select";
  label.textContent = pt ? "Idioma" : "Language";

  const select = document.createElement("select");
  select.id = "language-select";
  select.setAttribute("aria-label", pt ? "Idioma" : "Language");

  const here = currentLocale();
  for (const locale of locales) {
    const option = document.createElement("option");
    option.value = locale.id;
    option.textContent = locale.label;
    option.lang = locale.id;
    if (locale.id === here) option.selected = true;
    select.append(option);
  }

  select.addEventListener("change", () => {
    const chosen = select.value as LocaleId;
    const target = targetFor(chosen);
    if (target === window.location.pathname) return;
    window.location.assign(target);
  });

  root.append(label, select);
  return root;
}
