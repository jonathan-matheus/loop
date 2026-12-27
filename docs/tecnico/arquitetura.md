# Arquitetura

## Rotas e telas

Cada `app/**/page.tsx` é um **server component** mínimo que só define o `<title>` e renderiza uma tela.
As telas (`components/*Screen.tsx`) são **client components** (`"use client"`): buscam os dados na API pelo store.

| Rota | Tela |
|---|---|
| `/` | `TodayScreen` |
| `/mes` | `MonthScreen` |
| `/historico` | `HistoryScreen` |
| `/ajustes` | `SettingsScreen` |
| `/login` | `LoginScreen` |

Todas são pré-renderizadas no build (HTML estático). Antes delas, o `proxy.ts` manda para `/login` quem não tem o
cookie de sessão.

O `layout.tsx` carrega as fontes (Inter para o app; as outras só para a imagem exportada),
a `TabBar` (embaixo no celular, menu lateral em telas largas; o `AppFrame` reserva o espaço dela) e o componente que registra o service worker.

## Fluxo de uma marcação

```mermaid
sequenceDiagram
  actor U as Usuário
  participant T as TodayScreen
  participant St as store.ts
  participant M as model.ts (reducer)
  participant API as POST /api/actions
  participant DB as PostgreSQL
  U->>T: toca em "Duolingo"
  T->>St: dispatch({type: "cycleMark", key: "2026-11", habitId, day: 7})
  St->>M: reducer(estadoAtual, ação)
  M-->>St: novo estado (imutável)
  St-->>T: avisa os assinantes → re-render (na hora)
  St->>API: { action } (fila, um por vez)
  API->>API: valida (zod) e confere sessão e origem
  API->>DB: transação: trava o usuário, aplica o mesmo reducer, grava o mês alterado
  API-->>St: { ok: true }  (erro → recarrega do servidor e avisa)
```

## Primeira renderização (hidratação)

O HTML é gerado no build, quando ainda não existem os dados do usuário nem "hoje". Por isso:

1. O HTML estático sai com um **esqueleto** (`<Skeleton />`).
2. No navegador, o React hidrata usando o *server snapshot* (`null`), igual ao HTML. Não há erro de hidratação.
3. O store busca `GET /api/data`; quando chega, o React renderiza a tela com os dados reais.

Todas as telas seguem o mesmo padrão:

```tsx
const data = useData();      // AppData | null
const todayIso = useToday(); // "2026-11-07" | ""
if (!data || !todayIso) return <Skeleton />;
```

## Roda do mês e roda da semana

A `HabitWheel` não sabe se está desenhando um mês ou uma semana: ela recebe um **`WheelModel`** (`lib/wheel.ts`),
com os anéis (hábitos), as fatias (dias) e o texto do meio.

| | `monthWheel(data, key, hoje)` | `weekWheel(data, segunda, hoje)` |
|---|---|---|
| Fatias | 28 a 31, uma por dia do mês | 7, de segunda a domingo |
| Rótulo da fatia | o número do dia | o dia da semana (SEG…) em cima do número |
| Meio da roda | MÊS/ANO, mês, ano | SEMANA N, datas, ano |

Cada fatia leva o **mês e o dia em que grava** (`key`, `day`), porque uma semana pode atravessar dois meses, e as
marcações de cada hábito naquele dia. Um hábito ausente de `marks` não existia naquele mês: a casa fica apagada e
não aceita toque. A geometria (`lib/geometry.ts`) é a mesma: o ângulo de cada fatia é `270° ÷ número de fatias`.

`lib/week.ts` monta os dados da semana sem tocar no React: a ordem e o nome dos hábitos vêm do mês mais recente da
semana; cada dia usa `resolveMonth` (que herda a lista de um mês ainda não usado). A semana começa na segunda; o
número é o da ISO-8601 (a semana com a primeira quinta-feira do ano é a 1).

A escolha **Mês | Semana** fica no store (`useWheelMode`), guardada no aparelho (`localStorage`, `loop:roda`), e a
semana vista em `useViewWeek` (`null` = a atual). Ao trocar, a tela continua perto das mesmas datas: do mês atual
vai para a semana atual; de outro mês, para a semana do dia 1; da semana, para o mês que tem a maior parte dela.

## Interação com a roda

A roda tem um único `onClick` no `<svg>` (delegação de eventos). Cada célula carrega `data-habit` e `data-slice`
(o índice da fatia), e cada número de dia carrega só `data-slice`. O índice leva à fatia do `WheelModel`, que sabe o mês e
o dia em que grava:

- clique numa célula → `onCell(habitId, fatia)`;
- clique num número → `onDay(fatia)`;
- fatias futuras (`locked`) são ignoradas; a casa de um hábito que ainda não existia não leva `data-habit`.

A `MonthScreen` decide o que fazer com `onCell` pelo tipo de ponteiro, no momento do clique:

```ts
if (!window.matchMedia("(pointer: fine)").matches) return setSheet(fatia); // toque: as casas internas têm ~9 px
// mouse: hoje passa por vazio → ✓ → ✗; num dia passado alterna só entre ✓ e ✗
```

## Estilo

As cores são variáveis CSS em `app/globals.css` (`--paper`, `--ink`, `--accent`, `--done`, `--fail`, `--future`…), redefinidas
para o modo escuro em `prefers-color-scheme: dark` e expostas ao Tailwind via `@theme inline`
(`bg-done`, `text-fail`, `border-grid/25`…). A roda usa as mesmas variáveis direto no SVG (`fill="var(--done)"`).
