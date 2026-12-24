# Como reduzir o número de pontos sem perder fidelidade

Este documento responde uma pergunta só: onde mexer no Svgify para o SVG sair com menos nós
sem ficar menos fiel ao logo. Ele separa o que foi medido do que é **hipótese**. Quando um
número não tem fonte, ele não está aqui.

O motor é o Inkvec 0.3.1 compilado para WASM (`src/vendor/inkvec/`). O app redimensiona a
imagem para no máximo 1024 px num canvas (`src/react/inkvec.ts`) e chama
`trace_rgba_json(pixels, largura, altura, { mode: "quality" })` num Web Worker
(`src/react/trace-worker.ts`). O servidor MCP (`src/mcp/tools.ts`) faz outro caminho: passa os bytes do
arquivo para `trace()` com `{ mode: "quality", max_dim: 1024 }`. Essa diferença importa, e
aparece em "Antes do traço".

Os arquivos da pesquisa ficam fora deste repositório e são citados pelo nome:
`NUMEROS-CANONICOS.md`, `NOS-EDITAVEIS.md`, `LOGOS-REAIS-vetorizacao.md` (LOGOS-REAIS),
`ANALISE-VISUAL.md`, `BAKEOFF-vetorizacao.md` (BAKEOFF), `COMPILADO-vetorizacao.md` (COMPILADO),
`PROXIMOS-PASSOS-vetorizacao.md` (PROXIMOS-PASSOS), `PNGTOSVG-DESCOBERTA.md` (PNGTOSVG),
`SVGIFY-CONCORRENTES.md` (SVGIFY-CONCORRENTES) e `WASM-OK.md`.

## Ponto de partida

O quadro abaixo junta os números canônicos da pesquisa e os números do harness para os mesmos
logos. As duas colunas usam métodos diferentes (ver a tabela seguinte) e não devem ser subtraídas
uma da outra.

| Medida | Pesquisa (`NUMEROS-CANONICOS.md`) | Harness (`nos-por-logo.csv`, `quality`) |
|---|---:|---:|
| Pepsi, VTracer | 1018 | não medido (o harness só roda o Inkvec) |
| Pepsi, Inkvec | 16 | 14 |
| McDonald's, VTracer | 1.063 | não medido |
| McDonald's, Inkvec | 27 | 27 |
| Corpus | 31 logos | 31 arquivos, 30 traçados (um AVIF não decodifica) |
| Média de nós, Inkvec | 716 | 546,5 (média dos 30 traçados) |
| Média de nós, VTracer | 1.765 | não medido |
| Abre limpo (menos de 150 nós), Inkvec | 14 de 31 | 15 de 30 |
| Abre limpo, VTracer | 0 de 31 | não medido |

A média 546,5 e o 15 de 30 são contas minhas sobre as linhas `quality` de `nos-por-logo.csv`.
O par antigo da Pepsi (903 contra o valor antigo do Inkvec) está superado e não é usado aqui.

### Qual número vem de qual método

| Número | Quem gerou | Caminho da imagem até o SVG | Métrica de "nó" |
|---|---|---|---|
| Pepsi 1018 e 16 | pesquisa, `contagem.json` via `montar2.py` | VTracer com a config do estudo; Inkvec WASM no Chromium com canvas a 1024 px e `trace_rgba_json` (`gerar_svgs.mjs`) | âncoras contadas por `nos.py`: o fim de cada segmento, descartando o retângulo de fundo |
| McDonald's 1.063 e 27, médias, 14 de 31, 0 de 31 | pesquisa, `NOS-EDITAVEIS.md` (04/12) | SVGs da rodada da pesquisa sobre PNG normalizado de até 1024 px | contagem analítica de âncoras, mesmo critério |
| Colunas de `nos-por-logo.csv` | `scripts/measure-nodes.mjs` | Node, `trace()` sobre os bytes do arquivo, `max_dim: 1024` | `structure_json(svg).nodes` do próprio motor |
| Contagem que o app mostra | `src/react/trace-worker.ts` | navegador, canvas até 1024 px, `trace_rgba_json` | `structure_json(svg).nodes` |

Na Pepsi e no McDonald's as duas métricas ficam perto (16 contra 14; 27 contra 27). Em outros
logos elas se afastam muito. `NOS-EDITAVEIS.md` lista Starbucks com 3.606 nós no Inkvec, o mascote
velho com 6.716 e o morgan com 2.938; `nos-por-logo.csv` dá 1729, 4703 e 1950 para os mesmos
arquivos. Não é diferença de um ou dois pontos. A medição de "Antes do traço" sugere de onde vem
boa parte dela. Regra deste documento: comparação de nós só dentro da mesma coluna.

## O que a pesquisa diz, e onde ela se contradiz

A pesquisa chega a conclusões opostas dependendo do arquivo que você lê.

- COMPILADO conclui que o Inkvec é o motor a testar primeiro, porque faz shape fitting e roda em
  WASM. PROXIMOS-PASSOS registra a decisão de seguir com ele e de não otimizar motor antes de
  validar demanda.
- LOGOS-REAIS mediu 31 logos reais e achou o oposto em cor: ΔE00 médio de 20,36 no Inkvec contra
  7,61 no VTracer, com o VTracer ganhando em 18 de 22 casos comparáveis. O próprio arquivo diz que
  "a recomendação inverte".
- ANALISE-VISUAL achou que o VTracer estava mal configurado: sem `filter_speckle`, o Pepsi saía com
  181 paths; com `filter_speckle=16`, saiu com 3, e o erro de cor caiu de 14,43 para 13,28. A média
  do VTracer foi para 43.376 coordenadas e ΔE 7,43. O mesmo arquivo mostra que o Inkvec apaga
  detalhe miúdo: o ® do McDonald's sai "vazado e pálido", o microtexto do `chic` vira poucos traços.
- NOS-EDITAVEIS contou nós e achou 0 de 31 arquivos do VTracer editáveis, contra 14 de 31 do
  Inkvec. A conclusão dele é que nó pesa mais que cor, porque cor se corrige no SVG e nó não.

Como arbitrar. O objetivo deste documento é **menos pontos com a mesma fidelidade**. Então nó e
ΔE têm de ser lidos juntos, sempre. Um SVG com menos nós e cor pior não é redução com mesma
fidelidade: é troca de uma coisa pela outra. Isso vale contra o VTracer (fiel, mas 1018 nós na
Pepsi) e vale contra o Inkvec (16 nós na Pepsi, mas ΔE pior na média e ® apagado no McDonald's).
Nenhum dos dois atinge as duas metas ao mesmo tempo no corpus medido.

Duas ressalvas sobre o ΔE, ambas leitura minha dos números da pesquisa, sem remedição:

1. A média 20,36 é puxada por poucos logos. A tabela impressa em LOGOS-REAIS tem 23 linhas do
   Inkvec; nelas a mediana é 5,48, e seis logos passam de 30 (nike 90,84, chanel 89,91, image4
   78,09, image20 45,93, fox 32,26, images_jpg 31,30). O VTracer também ganha na mediana: 1,855
   nas 24 linhas dele.
2. **Hipótese:** ΔE perto de 90 num logo de duas cores (nike, chanel) é o mesmo sintoma que
   denunciou o bug de even-odd no render do VTracer (LOGOS-REAIS, §1). Antes de usar 20,36 como
   verdade, vale reconferir esses dois casos no render.

O que isso significa para a decisão: ninguém pode afirmar hoje que uma redução de nós manteve a
fidelidade, porque a medição de ΔE não está neste repositório. Toda redução proposta abaixo
precisa vir acompanhada de uma medição de fidelidade antes de ir para o app.

### Uma métrica parcial que dá para rodar aqui

Sem ΔE, usei o `Intake.residual(svg)` do próprio motor nos experimentos novos. Ele mede o quanto o
raster discorda do SVG **dentro das regiões que o traço declara chapadas**. Ele não vê borda, não
vê detalhe que sumiu inteiro e não é ΔE00. Serve como alarme: quando ele dispara, algo piorou.
Quando ele fica parado, não prova nada. O limiar que o modo `auto` do denoiser usa é 0,5
(`denoiser_threshold()`).

## Antes do traço

### O que o app faz hoje

1. `createImageBitmap(file)` decodifica a imagem com o decodificador do navegador.
2. Se o lado maior passa de 1024 px, um `OffscreenCanvas` reduz com `drawImage`. O filtro de
   reamostragem é o que o navegador escolher.
3. `getImageData` entrega RGBA cru ao worker, que chama `trace_rgba_json` com
   `{ mode: "quality" }`.

Não há remoção de ruído, quantização de paleta, remoção de fundo nem qualquer outro filtro. O
`max_dim` padrão do motor é 2048, mas não age, porque o canvas já reduziu para 1024.

### O que o Inkvec já oferece antes de traçar

Lido em `src/vendor/inkvec/inkvec_wasm.d.ts` e em `options_schema_json()`:

- `prepare(bytes, opções)` decodifica e roda o pipeline até o ponto em que o denoiser entraria.
  Devolve um `Intake`. `trace(bytes, opções)` é exatamente `prepare(...).traceOnce()`.
- O `Intake` expõe `width` e `height` "depois de `max_dim` e de qualquer normalização de entrada",
  `rgba8()`, `residual(svg)` e o par `denoiser_input()` / `take_denoiser_output()`.
- O denoiser é uma rede (`restorer.onnx`) que roda no ONNX Runtime Web da página. Os pesos vêm do
  Hugging Face (`denoiser_model_url()`), com SHA-256 para conferir. O modo `auto` traça uma vez,
  mede o resíduo e só denoisa acima de 0,5. Depois do denoiser, o motor força a "soft intake", que
  é o modo de entrada para imagem danificada.
- Opções de cor: `colors` (paleta máxima, padrão 64), `merge` (distância OKLab abaixo da qual duas
  cores viram uma tinta, padrão 0,035), `merge_colors` (grupos de cor desenhados como um só),
  `monochrome`, `no_background`, `native_alpha` (padrão ligado) e `cutout`.

### Medição nova: a rota de entrada muda a contagem

Rodei o mesmo motor, com as mesmas opções (`{ mode: "quality", max_dim: 1024 }`), por dois
caminhos: os bytes do arquivo para `trace()` (o que o harness e o MCP fazem) e os pixels já
decodificados pelo próprio motor (`prepare(bytes, { max_dim: 0 }).rgba8()`) para
`trace_rgba_json()` (o que o worker do app faz). Nos arquivos que não precisam de redução, conferi
que o `rgba8()` é byte a byte o mesmo raster com `max_dim` 0 e 1024: muda só a forma de entrega,
não os pixels.

Comando: `node docs/engineering/data/rota-de-entrada.mjs`. Saída:
`docs/engineering/data/rota-de-entrada.csv`.

| Logo (sem redimensionar) | Nós, bytes | Nós, pixels |
|---|---:|---:|
| imagesstarbucks.jpg (519 px) | 1729 | 4604 |
| logotipo-legal-do-mascote-do-velho (740 px) | 4703 | 5901 |
| morgan.jpg (574 px) | 1950 | 2469 |
| images.jpg (696 px) | 149 | 210 |
| fox-creative-brand-logo-idea-vector.jpg (438 px) | 79 | 103 |
| Arcos-dourados-do-macdonalds.jpeg (772 px) | 27 | 25 |
| chanel-logotipo.png (601 px) | 36 | 36 |

Nos dois PNG testados (chanel e nike) as rotas dão o mesmo número. Nos onze JPEG que não precisam
de redimensionamento, a rota de bytes deu menos nós em oito (em dois deles por pouco:
imagescompany 156 contra 157, adidas 205 contra 209), empatou em um (istockphoto, 59) e deu mais
em dois (McDonald's 27 contra 25; Exemplo-de-Logotipo-5 87 contra 86). Nos arquivos que passam de
1024 px a diferença é mais errática: Pepsi 14 contra 93, google.webp 34 contra 75, image20 485
contra 485.

O que é fato: entregar os pixels em vez do arquivo muda a contagem, às vezes por um fator de 2,7
(Starbucks). O que é **hipótese**: o motor detecta artefato de JPEG nos bytes e abre a soft intake,
o que não acontece quando recebe RGBA cru. O `.d.ts` diz só que `trace_rgba_json` é idêntico a
`trace_json` "num PNG dos mesmos pixels", o que bate com o que medi (PNG codificado a partir do
`rgba8()` deu o mesmo número da rota de pixels no Starbucks, 4604).

Duas consequências:

- **Hipótese:** o número que o app mostra para os JPEGs do corpus é mais alto do que o
  `nos-por-logo.csv` diz. O Starbucks pode estar saindo com perto de 4604 nós no navegador, não
  1729. Isso precisa ser medido no navegador antes de qualquer outra decisão, porque muda o ponto
  de partida.
- **Hipótese:** parte da diferença entre `NOS-EDITAVEIS.md` e o harness vem daqui. A pesquisa
  traçou PNG normalizado (LOGOS-REAIS: "normalizados para PNG ≤1024px"), ou seja, sem o sinal de
  JPEG. Starbucks 3.606, mascote 6.716 e morgan 2.938 na pesquisa ficam bem mais perto da rota de
  pixels (4604, 5901, 2469) do que da rota de bytes.

### Medição nova: o reamostrador também mexe

Reduzi os mesmos logos com filtros diferentes em JavaScript e tracei pela rota de pixels, como o
app faz. Comando: `node docs/engineering/data/reamostragem.mjs`. Saída:
`docs/engineering/data/reamostragem.csv`.

| Logo | motor (bytes) | nearest | bilinear | area | area + blur 3×3 |
|---|---:|---:|---:|---:|---:|
| Pepsi-Emblema.jpg (1200 → 1024 px) | 14 | 17 | 20 | 29 | 219 |
| image20 (1500 → 1024 px) | 485 | 356 | 352 | 497 | 199 |
| images.jpg (sem redução) | 149 | 210 | 210 | 210 | 151 |
| chanel-logotipo.png (sem redução) | 36 | 36 | 36 | 36 | 249 |

No Pepsi, só o filtro leva a contagem de 17 a 29, e a rota de pixels com o redimensionamento do
próprio motor dá 93 (`rota-de-entrada.csv`). O canônico de 16 veio de um quarto reamostrador, o do
canvas do Chromium. O blur 3×3 antes do traço explode a contagem em logo limpo (chanel 36 → 249;
Pepsi 219) e corta em JPEG ruim (image20 485 → 199). Não medi a fidelidade de nenhuma dessas
saídas.

### Pré-processamento: o que se espera, o risco, como medir

- **Denoiser do próprio Inkvec.** O resíduo do traço `quality` já passa do limiar de 0,5 em vários
  logos do corpus: Pepsi 1,022, McDonald's 1,749, images.jpg 1,608, Starbucks 2,271, mascote velho
  2,175 (`opcoes-inkvec.csv`, linha `base`). Pelo critério do próprio motor, o modo `auto` mandaria
  esses arquivos para o denoiser. Ganho esperado em nós: **hipótese**, provavelmente maior em JPEG
  com textura. Risco: o denoiser foi feito para tirar artefato, e detalhe pequeno pode parecer
  artefato. Custo: ONNX Runtime Web no bundle, download dos pesos (tamanho não verificado aqui) e
  uma fonte externa nova na CSP, ou hospedar os pesos no próprio domínio. Não dá para testar neste
  repositório sem rede.
- **Quantizar paleta antes de traçar.** O motor já quantiza (`colors`, `merge`). Uma etapa de
  quantização própria antes dele repetiria trabalho. Medi as opções do motor em "Durante o traço":
  efeito pequeno.
- **Blur ou mediana no canvas.** A tabela acima mostra que o efeito depende do tipo de imagem e
  pode piorar muito o logo limpo. Só faria sentido condicionado a um detector de JPEG ruim, e esse
  detector o motor já tem (resíduo).
- **Remover fundo.** `no_background` não muda a geometria das formas do logo, só deixa de pintar o
  fundo. Em contagem de nós, o efeito esperado é perto de zero (**hipótese**).

Como medir qualquer uma delas: a mesma lista de logos, nós por `structure_json`, ΔE00 com render
de verdade (ver "O que testar primeiro"), e inspeção visual dos casos com detalhe miúdo
(McDonald's, chic).

## Durante o traço

### As opções reais do motor

`default_options_json()` do 0.3.1 devolve: `precision` 0,1; `min_area` 2; `colors` 64; `merge`
0,035; `max_dim` 2048; `time_budget` 0; `margin` 0; `no_background` false; `monochrome` false;
`minify` false; `editability` false; `native_alpha` true; `cutout` false; `content_units` false;
`harmonize` true; `harmonize_threshold` 0,92; `mode` "quality"; `hypotheses` false;
`detect_strokes` true; `merge_colors` "". O schema diz que `mode` aceita também `"balanced"`, que
não aparece em nenhum arquivo da pesquisa.

### Medição nova: uma opção por vez

Onze logos, escolhidos para cobrir chapado (Pepsi, McDonald's, chanel, bb19), JPEG ruim (image20,
images.jpg), mascote (pato, mascote velho) e textura (Starbucks, morgan, adidas). Cada variante
muda uma opção em cima de `{ mode: "quality", max_dim: 1024 }`, pela rota de bytes. Comando:
`node docs/engineering/data/opcoes-inkvec.mjs`. Saída: `docs/engineering/data/opcoes-inkvec.csv`.

| Variante | Soma de nós (11 logos) | Logos com menos nós | Logos com mais nós | O que o resíduo diz |
|---|---:|---:|---:|---|
| base (`quality`) | 9.761 | — | — | referência |
| `mode: "fast"` | 6.044 | 4 | 7 | parecido ou menor |
| `mode: "balanced"` | 8.193 | 3 | 8 | parecido ou menor |
| `precision: 0.03` | 9.681 | 7 | 2 | parado |
| `precision: 0.3` | 9.910 | 1 | 9 | parado |
| `precision: 1` | 10.026 | 0 | 9 | parado |
| `min_area: 8` | 3.100 | 9 | 0 | sobe em 6 logos |
| `min_area: 32` | 2.568 | 8 | 1 | sobe em 7 logos |
| `colors: 16` | 9.738 | 1 | 0 | parado |
| `colors: 8` | 9.661 | 3 | 0 | muda pouco |
| `merge: 0.07` | 8.938 | 6 | 2 | misto |
| `content_units: true` | 9.508 | 7 | 1 | dispara nos chapados |
| `editability: true` | 9.866 | 1 | 10 | parado |
| `harmonize: false` | 9.767 | 0 | 2 | parado |
| `max_dim: 512` | 3.171 | 5 | 2 | não comparável (raster menor) |

A soma é dominada por três logos pesados (Starbucks, morgan, mascote velho). Os casos que contam:

- **`min_area`** é a alavanca mais forte. Starbucks 1729 → 531, morgan 1950 → 405, mascote velho
  4703 → 989 com `min_area: 8`. O preço apareceu no McDonald's: 27 → 18 nós, porque o "R" dentro do
  ® sumiu. No CSV isso aparece como `paths` 2 → 1; abrindo o SVG, o path que sai é o `olive-3` (o
  R) e fica só o `<circle>` pálido `olive-2`. É o defeito que ANALISE-VISUAL viu a olho, agora
  piorado. Menos nós aqui é perda de fidelidade, não redução.
- **`content_units`** corta os chapados pela metade (Pepsi 14 → 7, McDonald's 27 → 13, chanel
  36 → 22), mas o resíduo dispara (Pepsi 1,022 → 3,619; McDonald's 1,749 → 4,536; bb19 2,294 →
  7,286). O schema avisa: "troca fidelidade por parcimônia; quadrados pequenos podem voltar como
  círculos".
- **`max_dim: 512`** derruba os texturizados (morgan 1950 → 187, Starbucks 1729 → 322) e piora o
  chanel (36 → 137). Menos pixels não é menos nós de forma previsível, e a resolução perdida é
  fidelidade perdida na tela grande.
- **`precision`** quase não mexe em nada, nos dois sentidos. Subir de 0,1 para 1 aumentou a
  contagem em 9 de 11 logos. Descer para 0,03 tirou 80 nós da soma (9.761 → 9.681), menos de 1%.
  Não é o botão de "menos pontos" que o nome sugere.
- **`colors` e `merge`** mexem pouco. Com `colors: 8`, 8 dos 11 logos saem com o mesmo número;
  a leitura provável (**hipótese**) é que a paleta, depois do `merge`, já tem menos de 8 tintas
  nesses arquivos. O ganho de `merge: 0.07` veio de fundir tons em Starbucks (1729 → 1502) e no
  mascote velho (4703 → 4019), com risco direto de juntar duas cores que o logo distingue.
- **`editability`** não é para reduzir nós: ela alinha alças e nós, mantém a contagem (9.866 contra
  9.761) e custa caro em tempo (soma dos 11 traços de 26,5 s para 100,5 s em
  `opcoes-inkvec.csv`). Pode valer como melhoria de edição, não de contagem.
- **`harmonize`** já está ligado. Desligar não muda quase nada neste corpus.
- **`hypotheses`** não foi testada: o schema descreve ganho de fidelidade, não de contagem, a 3,6×
  o tempo.

### `fast` contra `quality`

O schema descreve `fast` como "um ajuste classe Potrace sobre a mesma paleta e o mesmo mapa
planar", várias vezes mais rápido, "um pouco menos fiel, com um pouco mais de parâmetros". O CSV
mostra que a segunda parte nem sempre vale.

Em `nos-por-logo.csv`, `quality` dá menos nós que `fast` em 26 dos 30 logos traçados. A diferença
é enorme nos chapados: McDonald's 431 → 27, Pepsi 61 → 14, bb19 1392 → 127, uje 1200 → 166. No
chanel ela é pequena (43 → 36).

Em 4 logos `quality` dá mais nós que `fast`:

| Logo | `fast` | `quality` |
|---|---:|---:|
| imagesstarbucks.jpg | 472 | 1729 |
| morgan.jpg | 514 | 1950 |
| logotipo-legal-do-mascote-do-velho | 1517 | 4703 |
| adidas-2.jpg | 201 | 205 |

Correção a uma premissa que circulava: o Mercedes e o mascote do pato não estão nessa lista. No
CSV, o Mercedes dá 10176 em `fast` e 2847 em `quality`; o pato dá 723 e 336. `quality` vence nos
dois.

O padrão dos quatro é textura, rosto e ilustração com muito detalhe. `quality` tenta descrever
cada mancha como forma; `fast` faz um contorno mais grosso. Ficar sempre com o modo que dá menos
nós reduziria a soma do corpus de 16.395 para 10.512 nós. Mas a contagem de logos limpos não muda
(continua 15 de 30), porque os quatro são pesados nos dois modos. O ganho é real só onde o arquivo
já é difícil de editar.

Essa é a hipótese mais barata do documento: os dois modos já estão no WASM, e `fast` custa
dezenas de milissegundos (Starbucks 115 ms, morgan 34 ms no CSV). Rodar `fast` sempre e `quality`
quando valer quase não muda o tempo total. O que falta é a fidelidade. O resíduo dos quatro fica
parecido nos dois modos (`opcoes-inkvec.csv`: Starbucks 2,185 contra 2,271; morgan 1,384 contra
1,442; mascote velho 2,290 contra 2,175), mas o resíduo não vê borda. O ΔE do `fast` não foi
medido em lugar nenhum; BAKEOFF só registra que `fast` não emitiu primitiva no corpus sintético.

`balanced` não ajuda contagem. Ele ficou acima de `fast` em todos os 11 logos e só abaixo de
`quality` nos texturizados.

### VTracer como contraste

O que a pesquisa mediu do VTracer:

- LOGOS-REAIS: `polygon`, `cutout`, 16 cores, sem `filter_speckle`. 69.164 coordenadas no total,
  ΔE00 médio 7,61. O Inkvec teve 28.786 coordenadas.
- ANALISE-VISUAL: com `filter_speckle=16`, o total caiu para 43.376 coordenadas e o ΔE foi para
  7,43. No Pepsi, de 181 para 3 paths. Menos coordenadas e menos erro ao mesmo tempo, porque o que
  saiu era ruído traçado como desenho.
- NOS-EDITAVEIS: 0 de 31 arquivos abaixo de 150 nós. Pepsi 1018 (contagem reconciliada) e
  McDonald's 1.063.

O arquivo `pepsi.vtracer.svg` mostra por que a contagem é alta mesmo com 3 paths: em modo
`polygon` o VTracer escreve um segmento de reta por passo de pixel (`l1,2l12,0l4,1...`). Cada `l`
é uma âncora. Isso é configuração, não limite do motor: o modo `spline` existe. **Hipótese:**
VTracer em `spline` com `filter_speckle` alto reduziria muito os nós. Não foi medido, e
`NUMEROS-CANONICOS.md` avisa que uma config diferente deu 3291 âncoras no Pepsi. Config do VTracer
move a contagem por um fator de três; qualquer comparação nova precisa declarar a config inteira.

## Depois do traço

### O que o app faz hoje

Nada. O SVG sai do worker e vira um `Blob` para preview e download (`src/react/svg-editor.tsx`). O app só
conta nós e avisa acima de 500 (`NODE_WARNING_THRESHOLD`). A opção `minify` do motor também está
desligada; ela tira ids, grupos e zeros, com a mesma geometria.

### `svgmin`, o pós-processador que já está no WASM

Assinatura: `svgmin(svg, lossless, tolerance_px, judge, corner_degrees, decimals, document)`.

- `lossless: true` é o `compact`: nenhum segmento removido, movido ou trocado. Com `decimals`
  negativo, nenhuma coordenada é arredondada. A imagem sai igual, pixel a pixel. Só a escrita muda.
- `lossless: false` é o `minify`: cada `<path d>` é reajustado na descrição mais barata dentro de
  `tolerance_px`, medido num tamanho de visualização de `judge` px. Move o desenho por um valor
  limitado.
- `corner_degrees` define o que conta como canto. `document` encurta o que não é geometria (cores,
  atributos herdados, comentários, `<metadata>`).
- Devolve `{ svg, report }`, com segmentos e parâmetros antes e depois.

Esse é o equivalente do Path → Simplify (Ctrl+L) que o tutorial do Inkscape ensina a fazer à mão
(SVGIFY-CONCORRENTES), com uma diferença: o limite de desvio é explícito.

### Medição nova: o `svgmin` reduz nós ou só bytes?

Mesmos 11 logos, traço `quality` e `fast` com `max_dim: 1024`, `svgmin` com `judge` 1024,
`corner_degrees` 30, `decimals` -1, `document` ligado. Comando:
`node docs/engineering/data/svgmin-nos.mjs`. Saída: `docs/engineering/data/svgmin-nos.csv`.

| Passo (sobre `quality`) | Soma de nós | Soma de bytes |
|---|---:|---:|
| sem `svgmin` | 9.761 | 206.831 |
| `lossless` | 9.761 | 108.489 |
| tolerância 0,25 px | 6.952 | 87.066 |
| tolerância 0,5 px | 6.125 | 72.124 |
| tolerância 1 px | 5.667 | 63.663 |

Resposta: o modo sem perda só reduz bytes (pela metade). O modo com tolerância reduz nós de
verdade. Por logo, com 0,5 px: Pepsi 14 → 11, McDonald's 27 → 23, chanel 36 → 19, images.jpg
149 → 100, image20 485 → 282, Starbucks 1729 → 1177, morgan 1950 → 1441, mascote velho 4703 → 2537.
O bb19 quase não mexe (127 → 117).

O resíduo fica praticamente parado em 0,5 px (Pepsi 1,022 → 1,024; images.jpg 1,608 → 1,620;
morgan 1,442 → 1,422) e começa a subir em 1 px (Pepsi 1,151; image20 0,697 → 1,832; McDonald's
1,957). Isso sugere 0,5 px como teto inicial, mas é sinal parcial, não ΔE.

`fast` seguido de `svgmin` a 0,5 px dá a menor soma de todas: 3.837 nós. Nos texturizados:
Starbucks 277, morgan 365, mascote velho 902. No McDonald's, `fast` + `svgmin` ainda fica em 147,
contra 27 do `quality` puro. Ou seja: a combinação certa depende do tipo de imagem, de novo.

### Simplificação de path e fusão de nós colineares

O `svgmin` com tolerância já faz as duas coisas: refaz o path inteiro na descrição mais barata, o
que inclui juntar retas colineares e trocar uma sequência de curvas por menos curvas. No Pepsi a
0,5 px, as duas cúbicas viraram retas e arcos (contagem de segmentos `C` foi de 2 para 0). Escrever
um simplificador próprio (Ramer-Douglas-Peucker, Visvalingam) seria refazer o que a dependência já
entrega, e sem o controle de tolerância em pixels que ela tem.

Uma ressalva de edição, **hipótese**: o Inkvec já escreve arcos (`A`) e o `svgmin` mantém e às
vezes acrescenta arcos. `structure_json` conta um arco como um nó. Editores costumam converter arco
em cúbicas ao importar, e um arco grande pode virar duas ou quatro cúbicas. A contagem que o
usuário vê no Illustrator pode ser maior que a do app. Ninguém abriu os arquivos num editor
(ANALISE-VISUAL, "O que ainda falta ver", item 2).

## Alternativas de motor

Nenhuma destas foi medida em nós com a métrica do app. O que existe é o que a pesquisa registrou.

| Motor | Licença | O que mudaria em nós | O que mudaria em fidelidade | Custo de integrar |
|---|---|---|---|---|
| VTracer 1.x | MIT | mais nós: 0 de 31 limpos na config do estudo; modo `spline` não medido | melhor em ΔE00 no corpus real (7,61; 7,43 com `filter_speckle=16`) | baixo a médio: tem build WASM; segundo motor no bundle |
| Trazor | FSL-1.1-ALv2 | BAKEOFF: menor contagem de coordenadas dos três motores em 3 de 8 casos sintéticos | BAKEOFF: ΔE médio 3,72, pior que Inkvec (2,43) e VTracer (3,35) | fora: uso competitivo proibido |
| Potrace | GPL-2.0+ | traço por camada de cor; o `fast` do Inkvec já é "classe Potrace" | sem medição própria | sem medição; GPL-2.0+ pode ser usada sob GPLv3, combinável com a AGPLv3 do Svgify |
| AutoTrace | GPL-2.0 / LGPL-2.1 | COMPILADO: "verboso" | sem medição | sem medição; licença: confirmar se a GPL-2.0 é "or later" (GPL-2.0-only não combina com AGPLv3) |
| ImageTracer.js | Unlicense | sem medição | sem medição | baixo (JS puro); COMPILADO: "maduro, lento" |
| Vecto | AGPL-3.0 desde v0.4.4 | COMPILADO: círculos por mínimos quadrados | sem medição | C# .NET 8, Windows; não roda no navegador |
| StarVector | Apache-2.0 (pesos não auditados) | emite primitivas e texto por modelo neural | sem medição nossa | GPU e PyTorch; não roda no navegador do usuário |
| Primitive | MIT | arte, não logo | não se aplica | abandonado |

**Trazor.** Ele porta a cadeia planar de cor do Inkvec (COMPILADO, `THIRD_PARTY_NOTICES.md` dele).
A licença FSL-1.1-ALv2 permite uso "para qualquer fim exceto Competing Use", e cada versão só vira
Apache-2.0 dois anos depois de publicada. Um vetorizador é uso competitivo. Por isso o Trazor
entra aqui só como referência de ideias: o `cutout` seam-free (a fronteira compartilhada ajustada
uma vez e reusada pelas duas regiões), os perfis por tipo de uso (`logo`, `illustration`, `vinyl
cut`) e a busca automática de parâmetros (`@trazor/tune`). Nenhum código dele deve ser copiado,
lido como base de implementação ou portado. O que ele tem de bom e veio do Inkvec já está no
Inkvec, sob Apache-2.0.

**Os pagos.** Vectorizer.AI e Vector Magic vendem "fewer, better anchor points" e "the right
number of nodes" (SVGIFY-CONCORRENTES), sem publicar contagem. Não há medição nossa deles; BAKEOFF
registra que o Vectorizer.AI ficou de fora por ser pago. Servem de teto de referência, não de
alternativa: rodam no servidor, e o Svgify promete que a imagem não sai da aba.

**Leitura.** Trocar de motor não resolve a pergunta deste documento. O VTracer melhora a cor e
piora os nós; os neurais não rodam no navegador; os GPL não cabem na licença. O Inkvec já carrega
três ferramentas de redução que o app não usa (`svgmin`, o modo `fast` e o denoiser). O caminho
mais curto é usar o motor que já está aqui, medindo fidelidade junto. Se a medição de ΔE confirmar
a distância de LOGOS-REAIS mesmo depois do `svgmin`, a pergunta de motor volta, e o candidato
natural é o VTracer bem configurado como segundo modo, que é a sugestão "usar os dois" de
LOGOS-REAIS, §6.

## Hipóteses

Ordem: ganho esperado sobre custo, com o risco de fidelidade pesando contra. Status na coluna
`evidência hoje`.

| # | hipótese | impacto esperado em nós | esforço | risco de fidelidade | como testar | evidência hoje |
|---|---|---|---|---|---|---|
| 1 | `svgmin` com tolerância de 0,5 px depois do traço | −37% na soma dos 11 logos (9.761 → 6.125) | baixo: uma chamada no worker, já no WASM | baixo a médio: desvio limitado a 0,5 px por contrato; arcos podem virar mais nós no editor | ΔE00 com render antes e depois, corpus inteiro, mais abrir 5 arquivos num editor | **parcial**: nós medidos (`svgmin-nos.csv`); fidelidade só por resíduo |
| 2 | Entregar os bytes do arquivo ao motor em vez dos pixels do canvas | grande em JPEG com textura (Starbucks 4604 → 1729 no Node); zero em PNG | baixo a médio: o worker recebe o arquivo; AVIF continua precisando do canvas | desconhecido: muda o raster que o motor vê | medir no navegador as duas rotas nos 16 JPEG/WebP do corpus (um deles é cópia idêntica de outro), nós e ΔE00 | **parcial**: medido só no Node (`rota-de-entrada.csv`); app não medido |
| 3 | Escolher o modo por imagem: traçar `fast` e `quality`, ficar com o de menos nós | −36% na soma do corpus (16.395 → 10.512), só em 4 logos | baixo: `fast` custa dezenas de ms | médio: ΔE do `fast` nunca foi medido | ΔE00 dos dois modos nos 4 logos em que `fast` ganha | **parcial**: nós medidos (`nos-por-logo.csv`); fidelidade não |
| 4 | `fast` + `svgmin` 0,5 px para imagem com textura | Starbucks 1729 → 277, morgan 1950 → 365 | baixo, depende de 1 e 3 | médio | mesmo teste de 1 e 3 combinados | **parcial**: nós medidos (`svgmin-nos.csv`) |
| 5 | Denoiser do Inkvec antes do traço (`auto`, limiar 0,5) | maior em JPEG ruim; tamanho do ganho desconhecido | alto: ONNX Runtime Web, pesos externos, CSP | médio: pode apagar detalhe pequeno | precisa de rede para baixar os pesos; rodar `auto` nos JPEG do corpus | **hipótese**: só o resíduo acima de 0,5 está medido (`opcoes-inkvec.csv`) |
| 6 | Filtro no canvas antes do traço (reamostrador, blur) | imprevisível: image20 485 → 199, chanel 36 → 249 | baixo | alto em logo limpo | só com detector de JPEG ruim; ΔE00 por tipo | **parcial**: nós medidos (`reamostragem.csv`) |
| 7 | `merge` maior (0,07) | −8% na soma dos 11 logos | baixo (uma opção) | médio: funde tons próximos | ΔE00 e inspeção de logos com dois tons parecidos | **medido** em nós; fidelidade não |
| 8 | `min_area` maior (8) | −68% na soma dos 11 logos | baixo (uma opção) | alto: apagou o "R" do ® no McDonald's | só por tipo de imagem, com inspeção visual | **medido**: nós e perda de detalhe comprovada |
| 9 | `max_dim` menor (512) | −67% na soma, mas chanel 36 → 137 | baixo | alto: menos resolução | ΔE00 no tamanho de exibição | **medido** em nós; fidelidade não |
| 10 | `content_units` | −2,6% na soma; metade nos chapados | baixo | alto: resíduo sobe 2,6 a 3,5 vezes nos chapados | não vale testar mais | **medido**: nós e resíduo |
| 11 | `precision`, `editability`, `harmonize`, `colors` | nenhum ou negativo | baixo | baixo | não vale testar mais para contagem | **medido**: soma de 9.661 a 10.026 contra 9.761 |
| 12 | VTracer em `spline` com `filter_speckle` alto como segundo modo | redução grande sobre o VTracer atual; contra o Inkvec, desconhecido | alto: segundo motor no bundle | baixo: melhor ΔE00 já medido | rodar o VTracer WASM nos 31 logos com config declarada, mesma métrica | **hipótese** |
| 13 | Motor neural (StarVector) | desconhecido | muito alto: GPU, servidor | desconhecido | fora do modelo do produto | **hipótese** |

## O que testar primeiro

Três experimentos, nesta ordem. Os três dependem de uma coisa que o repositório não tem: medir
ΔE00 de verdade. O Playwright já é dependência de desenvolvimento (`@playwright/test`) e a pesquisa
já usou Chromium para gerar o SVG da Pepsi (`gerar_svgs.mjs`). Basta renderizar o SVG no Chromium
no tamanho do raster que o motor viu (`Intake.width` e `height`), ler os pixels e calcular ΔE00
contra `Intake.rgba8()`. Isso entra como parte do primeiro experimento, não como projeto à parte.

**1. `svgmin` com tolerância, medido com ΔE.** É o maior corte medido, o de menor risco por
contrato e o de menor custo de integração.

- Comando: um script em `docs/engineering/data/` que, para cada logo traçado, roda `quality`, aplica
  `svgmin(svg, false, t, 1024, 30, -1, true)` com t em 0,25, 0,5 e 1, conta nós com
  `structure_json` e calcula ΔE00 dos quatro SVGs contra o raster.
- Logos: os 30 que o motor decodifica.
- Aceite: soma de nós cai pelo menos 25% e o ΔE00 médio sobe no máximo 0,5, sem nenhum logo
  subindo mais de 1. Os limites são proposta minha; o Ícaro decide.
- Parar: se 0,25 px já passar do limite em mais de três logos, o `svgmin` com perda sai da mesa e
  fica só o `lossless`, que corta metade dos bytes sem mexer em nada.

**2. Rota de entrada no navegador.** Pode mudar o ponto de partida inteiro: se o app mostra 4604
nós no Starbucks em vez de 1729, toda conta feita sobre `nos-por-logo.csv` está otimista.

- Comando: Playwright abrindo o app e lendo o número que ele mostra para cada arquivo, contra uma
  página de teste que passa os bytes a `trace()` com `max_dim: 1024`. Mesma régua de ΔE00 do item 1.
- Logos: os 13 JPEG e os 3 WebP do corpus (dois WebP são o mesmo arquivo, e um deles tem extensão `.jpg`), mais 2 PNG como controle.
- Aceite: a rota de bytes dá menos nós em pelo menos metade dos JPEG, sem ΔE00 pior.
- Parar: se no navegador as duas rotas derem o mesmo número, a diferença era do Node e o item morre.

**3. Modo por imagem.** É barato de rodar e de implementar, mas só mexe nos 4 logos pesados.

- Comando: o script do item 1, com `fast` e `quality` lado a lado.
- Logos: Starbucks, morgan, mascote velho e adidas (onde `fast` dá menos nós), mais McDonald's,
  Pepsi, bb19 e uje como controle.
- Aceite: nos logos em que `fast` seria escolhido, ΔE00 do `fast` fica até 0,5 acima do `quality`.
- Parar: se `fast` perder mais que isso, a regra vira "sempre `quality`" e o item fecha.

**O que não vale testar agora:** trocar de motor (VTracer, StarVector, Trazor), porque nenhum deles
resolve nós e cor ao mesmo tempo e todos custam mais que os três acima; o denoiser, porque precisa
de rede, CSP e pesos externos antes de dar o primeiro número; `content_units`, `precision`,
`editability`, `harmonize` e `hypotheses`, porque já foram medidos e não reduzem nós sem custo;
`min_area` e `max_dim` menores como padrão, porque a perda de detalhe já apareceu.

## Limites e o que não foi medido

- **O corpus não é o caso de uso.** Os 31 logos são de marcas grandes, em boa resolução. A
  pesquisa diz que o caso real é logo de pequeno negócio, em JPEG ruim de 300 px, com o nome em
  texto (ANALISE-VISUAL, "O que ainda falta ver"; LOGOS-REAIS, §7). Isso nunca foi testado. Nenhum
  número deste documento vale para esse caso sem um corpus novo.
- **Formato.** `image4_d9f93edc...jpg` é AVIF com extensão `.jpg`. O decodificador do motor não lê
  AVIF (`decode error: The image format Avif is not supported` em `nos-por-logo.csv`). O app aceita
  AVIF porque decodifica no navegador; o servidor MCP, que passa bytes ao motor, falha. Se a
  hipótese 2 for adotada, o AVIF continua precisando da rota de pixels.
- **Duas métricas de nó.** A pesquisa conta âncoras com `nos.py`; o app e o harness usam
  `structure_json().nodes`. Os números de `NOS-EDITAVEIS.md` e de `nos-por-logo.csv` não são
  comparáveis linha a linha, e a diferença passa de mil nós em alguns logos.
- **Rota e reamostrador.** O número do harness (Node, bytes) não é o número do app (navegador,
  canvas, pixels). Para JPEG a diferença pode ser grande. O canônico de 16 para a Pepsi é do
  navegador; o 14 do harness é do Node.
- **ΔE não foi remedido aqui.** Todo ΔE citado é de LOGOS-REAIS, BAKEOFF e ANALISE-VISUAL, sobre
  os SVGs da pesquisa. Os experimentos novos deste documento medem nós, bytes e o resíduo do motor.
  O resíduo não vê borda nem detalhe que sumiu, e não substitui ΔE.
- **Avaliação humana.** Ninguém abriu os SVGs no Illustrator, no Figma ou no Inkscape para contar o
  que o editor mostra. ANALISE-VISUAL não fez zoom de 400%. Detalhe miúdo (®, microtexto) e
  "parece feito por designer" só se avaliam olhando. A avaliação cega com designers proposta em
  COMPILADO, §7, não aconteceu.
- **Tempo.** Os tempos dos experimentos são de uma máquina, no Node, e não valem para celular.
- **O que a pesquisa mediu em outro motor.** Os números do VTracer vêm de uma config declarada
  (LOGOS-REAIS, ANALISE-VISUAL). Uma config diferente muda a contagem por um fator de três
  (NUMEROS-CANONICOS).
- **Contexto de produto.** PNGTOSVG e SVGIFY-CONCORRENTES registram que "poucos nós, medido" é o
  único diferencial defensável do Svgify. Por isso o documento é rígido com a fidelidade: reduzir
  nós apagando detalhe trocaria o diferencial por um defeito.

## Arquivos de dados

| Arquivo | O que tem | Como gerar |
|---|---|---|
| `data/nos-por-logo.csv` | `fast` e `quality` nos 31 arquivos | `node scripts/measure-nodes.mjs` |
| `data/opcoes-inkvec.csv` | uma opção por vez, 11 logos, nós, bytes, tempo e resíduo | `node docs/engineering/data/opcoes-inkvec.mjs` |
| `data/svgmin-nos.csv` | `svgmin` sem perda e com 0,25, 0,5 e 1 px, 11 logos | `node docs/engineering/data/svgmin-nos.mjs` |
| `data/rota-de-entrada.csv` | bytes contra pixels, 18 logos | `node docs/engineering/data/rota-de-entrada.mjs` |
| `data/reamostragem.csv` | filtros de redução antes do traço, 6 logos | `node docs/engineering/data/reamostragem.mjs` |

Todos leem os logos de `.ralph-input/logos/`, que não está versionado, e carregam o WASM de
`src/vendor/inkvec/`. Os números de nós são determinísticos (`time_budget` 0); os de tempo não.
