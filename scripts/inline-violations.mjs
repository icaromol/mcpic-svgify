// The CSP is `script-src 'self'; style-src 'self'`, so inline code is blocked in production only.
// Astro inlines a short <script> or <style> written in a .astro file, which works in dev and
// breaks in production. The one inline allowed is a JSON-LD data block, which never executes.
const SCRIPT = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
const STYLE = /<style\b[^>]*>/gi;
const STYLE_ATTR = /<[a-z][^>]*\sstyle\s*=/gi;
const HANDLER_ATTR = /<[a-z][^>]*\son[a-z]+\s*=/gi;

const hasSrc = (attrs) => /\ssrc\s*=/i.test(` ${attrs}`);
const isJsonLd = (attrs) =>
  /\stype\s*=\s*["']application\/ld\+json["']/i.test(` ${attrs}`);

/** Returns one message per inline script, style or event handler found in an HTML string. */
export function inlineViolations(html) {
  const found = [];
  for (const [, attrs] of html.matchAll(SCRIPT)) {
    if (hasSrc(attrs) || isJsonLd(attrs)) continue;
    found.push(`inline <script${attrs}>`);
  }
  for (const [tag] of html.matchAll(STYLE)) found.push(`inline ${tag}`);
  for (const [tag] of html.matchAll(STYLE_ATTR))
    found.push(`style attribute in ${tag.slice(0, 40)}`);
  for (const [tag] of html.matchAll(HANDLER_ATTR))
    found.push(`event handler attribute in ${tag.slice(0, 40)}`);
  return found;
}
