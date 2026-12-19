# Plano de SEO do Svgify: Eisenhower

2026-12-16. Parte do estado real do Svgify nessa data.

O que o svgify já tem (não refazer):
- Tag do Search Console no `index.html` (PR #28). Falta verificar a propriedade e enviar o sitemap.
- Decisão de domínio em `docs/product/decisions.md` (Q-001): ficar no `open-svgify.vercel.app` até as páginas de SEO estarem indexadas, depois comprar o `svgify.app` (SVG-14, US$ 12/ano).
- E2E de conversão passando (PR #25).

Regra deste plano: com tão pouco tráfego só dá para ver direção. Nada de decidir por número pequeno. O Search Console é o que mede.

## A matriz

| | Urgente | Não urgente |
| --- | --- | --- |
| **Importante** | **Faça agora (esta semana)**<br>1. Verificar o Search Console e enviar o sitemap<br>2. Posts pt-BR linkam `/converta-logo-pra-svg`<br>3. `hreflang` no par EN/PT<br>4. Título e H1 com "vetorizar logo" | **Agende (próximas 2 a 4 semanas)**<br>5. Duas páginas PT novas<br>6. ~~Eventos de conversão~~ (não cabe no plano grátis da Vercel, ver a tabela)<br>7. Leitura do Search Console<br>8. Keyword Planner em espanhol<br>9. Corrigir `audience.md`<br>10. Comparar com Inkscape<br>11. Comprar o `svgify.app` (condicional) |
| **Não importante** | **Delegue ou faça em 2 minutos**<br>_nada por ora_ | **Elimine**<br>14. Olhar o painel todo dia<br>15. Páginas de `svg to png`, `photo to svg`, `gerador de logo`, Cricut, mais `/vs/`<br>16. Alemão e francês<br>17. UTM e pixel |

## Passo a passo, por prioridade

### Faça agora

| # | O que | Quem | Esforço | Por que primeiro |
| --- | --- | --- | --- | --- |
| 1 | No Search Console, verificar a propriedade `https://open-svgify.vercel.app/` (a tag já está no ar), enviar `sitemap.xml` (7 URLs) e pedir indexação das 7 | Ícaro | 10 min | Sem isso nada do plano tem como ser medido. As páginas de SEO podem nem estar indexadas ainda |
| 2 | Nos posts em pt-BR, linkar `/converta-logo-pra-svg` em vez da home. A home está em inglês e os posts em português linkam a home, não a página PT | Ícaro | 0 de código | É o ajuste mais barato e já muda a conversão de quem vem dos posts |
| 3 | `hreflang` recíproco entre `/vectorize-logo` (en) e `/converta-logo-pra-svg` (pt-BR), com `x-default` na inglesa. Sem redirecionamento por IP | PR no svgify | baixo | Custo baixo, risco quase zero |
| 4 | Título, descrição e H1 de `/converta-logo-pra-svg` com "vetorizar logo" (busca de ~500/mês, hoje o título diz "Converta seu logo pra SVG") | PR no svgify, junto com o 3 | muito baixo | A página já existe e é a intenção exata do produto |

### Agende

| # | O que | Esforço | Depende de | Quando |
| --- | --- | --- | --- | --- |
| 5 | Duas páginas PT: `/converter-png-para-svg` (par de `/png-to-svg`) e `/transformar-imagem-em-svg` (par de `/image-to-svg`). É o maior buraco medido: ~5 mil buscas/mês no Brasil cada, competição baixa, zero cobertura | baixo a médio. O Ícaro revisa o texto | 1 (para medir) | semana que vem |
| 6 | ~~Três eventos no painel (carregou, converteu, baixou)~~ **Adiado.** O plano grátis da Vercel (Hobby) não inclui eventos customizados: só conta visualizações de página (50.000 por mês, janela de 1 mês). Como a página não muda de URL ao converter ou baixar, o painel não distingue quem converteu de quem só olhou. Pagar o Pro (US$ 20 por mês) ou criar um contador próprio (exigiria um backend, contra a D-002) só vale quando o Search Console mostrar impressões. Até lá, o que decide é o Search Console. **O filtro das visitas do Ícaro continua valendo e é grátis:** o `inject()` aceita `beforeSend`, que descarta o evento no navegador, e a Vercel documenta o uso de uma chave no `localStorage` (por exemplo `va-disable`) para a pessoa se excluir. É uma mudança pequena em `src/main.ts`, a fazer num PR próprio | — | — | — |
| 7 | Primeira leitura do Search Console: indexação, impressões por consulta e por página | 30 min | 1 | 2 semanas depois do 1 |
| 8 | Keyword Planner em geo de língua espanhola, com as mesmas sementes de 02/12. Só então decidir página em espanhol | uma tarde | — | depois da 7 |
| 9 | Corrigir `docs/marketing/audience.md`: o Vector Magic tem versão em português (`pt.vectormagic.com`) e o volume de busca da família imagem para SVG precisa ser reconciliado com o Planner | baixo | — | quando sobrar tempo |
| 10 | `/vs/inkscape`: medir nós do Inkscape nos mesmos logos (o `scripts/measure-nodes.mjs` já mede o Inkvec) | médio | 7 | depois de ver impressão |
| 11 | Comprar o `svgify.app` (SVG-14). Gatilho já definido: páginas de SEO indexadas. Trocar canonical, sitemap e robots numa mudança só. Fazer **antes** de divulgar em Show HN ou dev.to | baixo | 1 e 5 | quando o gatilho disparar |

### Elimine

- **14.** Olhar o painel todo dia. Com tão pouco tráfego, a oscilação diária é ruído.
- **15.** Páginas de `svg to png` (direção contrária), `photo to svg` (o motor falha em foto), `gerador de logo` (outra intenção), Cricut (persona descartada) e mais `/vs/` (nenhuma busca por esses nomes).
- **16.** Alemão e francês: sem dado e sem revisor.
- **17.** UTM e pixel: a promessa de privacidade vale para o marketing.

## Como saber se funcionou

- Não comparar páginas com menos de ~100 impressões no Search Console ou ~100 views no painel.
- Não comparar taxa de conversão com menos de ~30 conversões. Hoje não há como contá-las no plano grátis (item 6).
- Esperar 8 semanas depois de a página nova estar indexada.
- Primeiro sinal bom: impressão em consulta em português na página PT nova.
- Revisão de canais e de SEO: 2027-03-01 (já marcada em `docs/marketing/channels.md`).

## Perto do produto

A análise técnica (`docs/engineering/reducao-de-pontos.md` no svgify) mostra onde dá para cortar nós. Se alguma redução entrar no app, o diferencial ("poucos nós, arquivo editável") ganha prova nova para a página e para os posts. Isso é produto, não SEO, mas o ganho de SEO é indireto: a palavra "nó" não tem busca, então esse argumento vive no título e no texto da página, não na palavra-chave.
