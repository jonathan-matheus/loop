# Exportar imagem

`lib/exportImage.ts` desenha o quadro do mês num `<canvas>` de **1080 × 1350** (retrato do Instagram) e entrega um PNG.

## Por que canvas, e não "printar" o SVG da tela

- O SVG da tela usa variáveis CSS (`var(--done)`) e muda no modo escuro. A imagem precisa sair sempre com as cores do
  papel, independente do tema.
- O layout da imagem é outro: roda em cima, Observações e Metas chave lado a lado embaixo, frase no rodapé.

A roda não é redesenhada do zero: as mesmas strings de `cellPath`/`dayWedgePath` viram `Path2D`, com
`ctx.setTransform(2.25, 0, 0, 2.25, ox, oy)` levando o `viewBox` 400 × 400 para 900 × 900 px.

## Fontes

As fontes do `next/font` têm nomes gerados. O código lê o nome real das variáveis CSS e espera a fonte carregar:

```ts
const marker = getComputedStyle(document.documentElement).getPropertyValue("--font-marker");
await document.fonts.load(`40px ${marker}`);
```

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

