# Geometria da roda

Tudo em `lib/geometry.ts`, em funções puras. A roda é desenhada num `viewBox` de 400 × 400 e escala com a tela.

## Constantes

```ts
export const WHEEL = {
  size: 400, cx: 200, cy: 200,   // centro
  rInner: 62,                    // raio do miolo (mês/ano)
  rOuter: 172,                   // raio externo dos anéis
  rDayLabel: 186,                // raio dos números dos dias
  startDeg: -90,                 // dia 1 começa ao meio-dia
  sweepDeg: 270,                 // os dias ocupam 3/4 de volta
};
```

O quarto que sobra (entre 9h e 12h) fica livre para os nomes dos hábitos, como no quadro.

## Coordenadas polares

No SVG o eixo *y* cresce para baixo, então um ângulo maior anda no **sentido horário**:

```text
x = cx + r · cos(θ)
y = cy + r · sin(θ)
```

```ts
export function polar(r: number, deg: number) {
  return { x: WHEEL.cx + r * Math.cos(rad(deg)), y: WHEEL.cy + r * Math.sin(rad(deg)) };
}
```

## Anéis e fatias

Com *n* hábitos e *D* dias no mês:

- largura do anel: `w = (rOuter − rInner) / n`;
- anel *k* (0 = hábito 1): de `rOuter − (k+1)·w` até `rOuter − k·w`;
- passo angular: `Δ = 270° / D`;
- dia *d*: de `−90° + (d−1)·Δ` até `−90° + d·Δ`.

Com 8 hábitos e 31 dias, a casa mais interna mede uns 9 × 14 unidades. É por isso que, no toque, o app abre a
janela do dia em vez de pedir um toque preciso na casa.

## A casa: setor de coroa circular

Cada casa é um `<path>` com dois arcos e duas retas:

```ts
export function sectorPath(r0, r1, a0, a1) {
  const large = a1 - a0 > 180 ? 1 : 0;           // flag de arco grande
  // M externo-início  A até externo-fim  L interno-fim  A (sentido inverso) até interno-início  Z
}
```

```text
        a0            a1
   p0 ●──────arco r1──────● p1
      │                    │
   p3 ●──────arco r0──────● p2
```

O mesmo texto de `d` serve no SVG e no canvas (`new Path2D(d)`), o que garante que a imagem exportada é idêntica à tela.

## Outras posições

| Função | Uso |
|---|---|
| `dayWedgePath(d, D)` | fatia inteira do dia (todos os anéis): contorno de hoje |
| `dayLabelPosition(d, D)` | número do dia, no raio 186, no meio da fatia |
| `habitLabelPosition(k, n)` | nome do hábito: `x = cx − 8`, `y` no meio do anel *k* na linha do meio-dia, alinhado à direita |

## Ícone

`lib/iconSvg.ts` reaproveita `sectorPath` para desenhar uma roda pequena (3 anéis × 10 dias) que vira os ícones PNG do app.
