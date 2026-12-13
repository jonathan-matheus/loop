# Arquitetura

## Rotas e telas

Cada `app/**/page.tsx` é um **server component** mínimo que só define o `<title>` e renderiza uma tela.
As telas (`components/*Screen.tsx`) são **client components** (`"use client"`): buscam os dados na API pelo store.

| Rota | Tela |
|---|---|
| `/` | `TodayScreen` |
| `/semana` | `WeekScreen` |
| `/mes` | `MonthScreen` |
| `/historico` | `HistoryScreen` |
| `/ajustes` | `SettingsScreen` |
| `/login` | `LoginScreen` |

Todas são pré-renderizadas no build (HTML estático). Antes delas, o `proxy.ts` manda para `/login` quem não tem o
cookie de sessão.

O `layout.tsx` carrega as fontes (Geist para o texto e Permanent Marker para a letra de pincel do quadro),
a `TabBar` fixa embaixo e o componente que registra o service worker.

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

## Visão semanal

`lib/week.ts` monta a grade da semana sem tocar no React (por isso tem testes próprios). Uma semana pode atravessar
dois meses e cada mês tem a sua lista, então:

- cada **linha** é um id de hábito; a ordem e o nome vêm do mês mais recente da semana, e hábitos que só existem no
  mês anterior vêm depois;
- cada **casa** procura o mês do seu dia (`resolveMonth`, que herda a lista de um mês ainda não usado) e fica em branco
  (`available: false`) se o hábito não está naquele mês;
- tocar numa casa despacha `cycleMark` com o mês **daquela casa**, então o servidor grava no mês certo.

A semana começa na segunda; o número é o da ISO-8601 (a semana com a primeira quinta-feira do ano é a 1).

## Interação com a roda

A roda tem um único `onClick` no `<svg>` (delegação de eventos). Cada célula carrega `data-habit` e `data-day`,
e cada número de dia carrega só `data-day`:

- clique numa célula → `onCell(habitId, day)`;
- clique num número → `onDay(day)`;
- dias depois de `elapsed` (futuros) são ignorados.

A `MonthScreen` decide o que fazer com `onCell` pelo tipo de ponteiro, no momento do clique:

```ts
if (window.matchMedia("(pointer: fine)").matches) dispatch({ type: "cycleMark", ... }); // mouse
else setOpenDay(day); // toque: as células internas têm ~9 px, então abre o DaySheet
```

## Estilo

As cores do quadro são variáveis CSS em `app/globals.css` (`--done`, `--fail`, `--future`, `--bar`…), redefinidas
para o modo escuro em `prefers-color-scheme: dark` e expostas ao Tailwind via `@theme inline`
(`bg-done`, `text-fail`, `border-grid/25`…). A roda usa as mesmas variáveis direto no SVG (`fill="var(--done)"`).
