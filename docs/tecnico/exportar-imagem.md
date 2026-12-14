# Exportar imagem

`lib/exportImage.ts` desenha o quadro do mês ou da semana num `<canvas>` e entrega um PNG para postar. O visual vem do
**estilo da imagem** (`lib/imageStyle.ts`), que o usuário escolhe em Ajustes.

## Estilo da imagem

```ts
type ImageStyle = {
  template: "quadro" | "noite" | "vibrante" | "editorial";
  format: "feed" | "story" | "square";        // 1080×1350, 1080×1920, 1080×1080
  colors: { bg; ink; accent; done; fail } | null; // null = as do modelo
  title: string;                               // "" = automático
  handle: string;                              // @perfil no rodapé
  show: { stat; notes; goals; summary; motto; handle };
};
```

- Fica em `users.image_style` (jsonb), chega no `AppData.imageStyle` e muda pela ação `setImageStyle` (agrupada como
  digitação: o seletor de cor dispara a cada passo do arraste, só o último valor vai ao servidor).
- `readImageStyle` aceita qualquer coisa: campo quebrado ou desconhecido volta ao padrão sem derrubar o resto (o mesmo
  vale para backup importado). Backup antigo, sem estilo, mantém o estilo atual no `replaceAll`.
- Cada modelo (`TEMPLATE_INFO`) define 5 cores, as fontes do título e dos nomes, o tipo de painel (`bar`, `card`,
  `block`, `rule`), o alinhamento e se o título vai em caixa alta.
- `paletteOf` deriva as outras cores das 5 (`mix`): texto suave, linhas, casa vazia, dia futuro, fundo de cartão e a
  cor do texto sobre o destaque (preto ou branco, o que tiver mais contraste). Os testes conferem o contraste WCAG
  de cada modelo.

## Modelos com foto

Referência (pesquisa de 14/12/2026): o post do corredor depois da prova. O Strava gera um adesivo transparente com
os números e o mapa para pôr sobre qualquer foto; apps como Run Story, Run Visuals e StatShot fazem cartões com foto
de fundo; o conselho comum é **escurecer a foto** para o texto branco ficar legível e deixar os números grandes
falarem. No Loop, a roda faz o papel do mapa do percurso.

- `TEMPLATE_INFO[id].photo` = `treino`, `roda` ou `adesivo`; `renderPhotoTemplate` desenha a foto
  (`photoRect`: cobre a imagem, com zoom e ponto de foco), escurece (`photo.dim`) e chama o desenho do modelo.
- Sobre foto, `Ctx.glass` liga a **roda de vidro** (casas vazias brancas translúcidas) e a sombra nos textos.
- Números: `wheelStats` conta também a **melhor sequência** de dias completos (`streak`).

### Onde fica a foto

`lib/photo.ts` guarda **um** arquivo no IndexedDB do navegador (`loop-fotos` / `fotos` / `fundo`). A foto **não vai
ao servidor**: é pesada e pessoal, e o backup ficaria enorme. Ao escolher, `createImageBitmap(file,
{ imageOrientation: "from-image" })` decodifica na orientação certa, um canvas reduz para no máximo 2160 px e grava
de novo em JPEG, o que descarta os metadados (EXIF, GPS). Arquivos acima de 30 MB ou que não são imagem são
recusados com mensagem. `usePhotoVersion` avisa a prévia quando a foto muda.

## Layout

`layoutFor(formato, conteúdo)` empilha cabeçalho, roda, painéis, frase e rodapé. Os painéis têm a altura do conteúdo
(até o limite do formato) e a **roda fica com o que sobra**. Margens: Stories com 250 px livres em cima e embaixo;
feed com laterais de 70 px, dentro do corte 3:4 da grade do perfil.

## Referências

Pesquisa de 14/12/2026: apps de cards de treino (Run Story, Run Visuals, sticker do Strava) usam **modelos prontos +
edição limitada** (mostrar/esconder dados, trocar cores) nos formatos **9:16 e 4:5**; o Spotify Wrapped usa **cor
chapada**, tipografia muito pesada e texto sempre sobre cor lisa, para continuar legível.

## Por que canvas, e não "printar" o SVG da tela

- O SVG da tela usa variáveis CSS (`var(--done)`) e muda no modo escuro. A imagem precisa sair sempre com as cores do
  papel, independente do tema.
- O layout da imagem é outro: roda em cima, Observações e Metas chave lado a lado embaixo, frase no rodapé.

A roda não é redesenhada do zero: as mesmas strings de `cellPath`/`dayWedgePath` viram `Path2D`, com
`ctx.setTransform(escala, 0, 0, escala, x, y)` levando o `viewBox` 400 × 400 para o tamanho que o layout deu.

## Fontes

As fontes do `next/font` têm nomes gerados. O código lê o nome real das variáveis CSS (`--font-geist-sans`,
`--font-marker`, `--font-condensed` = Anton, `--font-serif` = Fraunces, `--font-geist-mono` = Geist Mono) e espera a
fonte carregar antes de desenhar.

!!! warning "Só a primeira família"
    A variável vem como `"Anton", "Anton Fallback"`. O alias "Fallback" nunca carrega; passado inteiro ao
    `document.fonts.load`, ele encerrava a espera antes da Anton chegar e a imagem saía numa serifa qualquer. Por
    isso o código carrega só a primeira família da lista.

Anton, Fraunces e Geist Mono são servidas pelo próprio app (a CSP continua `font-src 'self'`) e **não são pré-carregadas**: só
baixam quando um modelo que usa uma delas é desenhado.

## Entrega

```mermaid
flowchart TD
  A[canvas.toBlob → PNG] --> B{navigator.canShare<br/>com arquivo?}
  B -- sim, celular --> C[navigator.share: Instagram, WhatsApp…]
  B -- não, computador --> D[download loop-AAAA-MM.png]
  C -- usuário cancelou --> E[nada]
  C -- erro --> D
```

## Mês ou semana

`renderBoardImage(data, view, hoje)` recebe `{ mode: "month", key }` ou `{ mode: "week", start }`. A roda é desenhada
por `drawWheel` a partir do **mesmo `WheelModel`** da tela (`monthWheel` / `weekWheel`), então as duas imagens têm o
mesmo visual que a tela. Muda só o que fica embaixo da roda:

| | Mês | Semana |
|---|---|---|
| Cabeçalho | PLANEJAMENTO **MENSAL** | PLANEJAMENTO **SEMANAL** |
| Painéis | Observações + Metas chave | Resumo da semana: até 8 hábitos em duas colunas; % cumprido e dias completos na barra |
| Arquivo | `loop-AAAA-MM.png` | `loop-semana-AAAA-WNN.png` (ano e número da semana ISO, por `imageFileName`) |

