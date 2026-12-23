#!/usr/bin/env python3
"""Checks a Portuguese SEO landing page of Svgify. Exit 0 = ok, 1 = failed (reasons on stdout).

usage: check_pagina.py <html> --slug <slug> --termo <termo-alvo> --gemea <slug-en> [--min-palavras N --max-palavras N]

Reads the HTML Astro emits, not the source: run it on dist/pt/<slug>.html after `pnpm build`.
Not part of CI. Run it by hand on the four PT pages (see docs/tooling.md).
"""
import argparse, html, pathlib, re, sys

BASE = "https://open-svgify.vercel.app"
# Only figures that already exist in the repo may appear next to "nós".
NOS_PERMITIDOS = {
    "16", "1.018", "1018", "150", "500", "27", "1.063", "1063",
    # "este coracao tem 24 nos": astro/src/pages/index.astro ("This heart is 24 nodes").
    "24",
    # "cena de pixel art, 99 nos": astro/src/pages/index.astro; also docs/product/backlog.md SVG-62 and
    # docs/product/specs/mcp-for-agents.md (svgify_trace on the same scene).
    "99",
    # Inkvec's mean over 31 logos. Canonical source: research/NUMEROS-CANONICOS.md and
    # research/NOS-EDITAVEIS.md in the marketing repo (~/dev/marketing, github.com/icaromol/marketing),
    # an analytic count of anchors. The harness docs/engineering/data/nos-por-logo.csv gives another
    # number (546,5) because it counts by a different method (docs/engineering/reducao-de-pontos.md).
    # The published figure follows the canonical source; the two are not comparable.
    "716",
}
PROIBIDO = [r"sem analytics", r"sem rastreamento", r"no analytics", r"no tracking",
            r"co-authored", r"claude", r"chatgpt", r"gerado por ia", r"generated with"]

ap = argparse.ArgumentParser()
ap.add_argument("arquivo"); ap.add_argument("--slug", required=True)
ap.add_argument("--termo", required=True); ap.add_argument("--gemea", required=True)
ap.add_argument("--min-palavras", type=int, default=450)
ap.add_argument("--max-palavras", type=int, default=1100)
a = ap.parse_args()

erros = []
p = pathlib.Path(a.arquivo)
if not p.is_file():
    print(f"FALHA: arquivo ausente: {a.arquivo}"); sys.exit(1)
s = p.read_text(encoding="utf-8")

def tag(rx):
    m = re.search(rx, s, re.S | re.I); return m.group(1).strip() if m else None

if not re.search(r'<html[^>]*lang="pt-BR"', s): erros.append('falta <html lang="pt-BR">')
title = tag(r"<title>(.*?)</title>")
if not title: erros.append("falta <title>")
elif a.termo.lower() not in html.unescape(title).lower(): erros.append(f"<title> sem o termo-alvo '{a.termo}': {title!r}")
elif len(title) > 70: erros.append(f"<title> com {len(title)} caracteres (max 70)")
desc = tag(r'<meta\s+name="description"\s+content="(.*?)"')
if not desc: erros.append("falta meta description")
elif not (70 <= len(html.unescape(desc)) <= 165): erros.append(f"description com {len(html.unescape(desc))} caracteres (70 a 165)")
h1s = re.findall(r"<h1[^>]*>(.*?)</h1>", s, re.S | re.I)
if len(h1s) != 1: erros.append(f"precisa de exatamente 1 <h1>, tem {len(h1s)}")
elif a.termo.lower() not in re.sub(r"<[^>]+>", "", h1s[0]).lower() and a.termo.split()[0].lower() not in re.sub(r"<[^>]+>", "", h1s[0]).lower():
    erros.append(f"<h1> sem o termo-alvo: {h1s[0].strip()!r}")
elif re.sub(r"<[^>]+>|\s+", "", h1s[0]).isupper(): erros.append("<h1> escrito em CAIXA ALTA no HTML")

url = f"{BASE}/pt/{a.slug}"
if tag(r'<link rel="canonical" href="(.*?)"') != url: erros.append(f"canonical deve ser {url}")
alts = dict(re.findall(r'<link rel="alternate" hreflang="(.*?)" href="(.*?)"', s))
esperado = {"pt-BR": url, "en": f"{BASE}/{a.gemea}", "x-default": f"{BASE}/{a.gemea}"}
if alts != esperado: erros.append(f"hreflang esperado {esperado}, achado {alts}")

corpo = re.sub(r"<(script|style|svg)[^>]*>.*?</\1>", " ", s, flags=re.S | re.I)
texto = html.unescape(re.sub(r"<[^>]+>", " ", corpo))
palavras = len(re.findall(r"\w+", texto))
if not (a.min_palavras <= palavras <= a.max_palavras): erros.append(f"{palavras} palavras (esperado {a.min_palavras} a {a.max_palavras})")

ids = re.findall(r'<h2[^>]*id="([^"]+)"', s)
if len(ids) < 4: erros.append(f"precisa de ao menos 4 <h2 id=...>, tem {len(ids)}")
if len(ids) != len(set(ids)): erros.append("ids de <h2> repetidos")
for i in re.findall(r'aria-labelledby="([^"]+)"', s):
    if i not in ids and f'id="{i}"' not in s: erros.append(f"aria-labelledby aponta para id inexistente: {i}")

for n in re.findall(r"(\d[\d.,]*)\s+n[óo]s\b", texto, re.I):
    if n.strip(".,") not in {x.replace(".", "") for x in NOS_PERMITIDOS} | NOS_PERMITIDOS:
        erros.append(f"numero de nos nao documentado no repo: {n}")
for rx in PROIBIDO:
    if re.search(rx, texto, re.I) or re.search(rx, s, re.I): erros.append(f"texto proibido: {rx}")
if "/_vercel" in s or "gtag" in s or "fbq(" in s: erros.append("rastreador no HTML")
if not re.search(r'<div id="converter"', s): erros.append('falta <div id="converter"> (o conversor)')
# The source pages load /src/main.ts; Astro bundles it, so the emitted HTML points at /assets/<hash>.js.
if not re.search(r'<script[^>]*type="module"[^>]*src="/assets/[^"]+\.js"', s): erros.append("falta o <script type=module> do bundle em /assets/")

if erros:
    print("FALHA:"); [print(" -", e) for e in erros]; sys.exit(1)
print(f"OK: {a.slug} | {palavras} palavras | {len(ids)} secoes | title {len(title)} chars")
