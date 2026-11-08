# Documentação técnica

Para quem vai manter, estudar ou continuar o Loop.

## Visão geral

O Loop é um **site estático** feito com Next.js. Não existe back-end: o build gera HTML, CSS e JavaScript, e
os dados do usuário ficam no `localStorage` do navegador. Um service worker deixa o app funcionando offline e
permite instalar como PWA.

```mermaid
flowchart LR
  subgraph Navegador
    UI[Telas React] -- dispatch(ação) --> R[reducer<br/>lib/model.ts]
    R --> S[store<br/>lib/store.ts]
    S -- salva --> LS[(localStorage<br/>loop:v1)]
    S -- useSyncExternalStore --> UI
    SW[Service worker<br/>public/sw.js] -. cache .-> UI
  end
  B[next build<br/>output: export] --> OUT[/out/: HTML, JS, CSS, ícones/]
  OUT --> NG[nginx ou Vercel]
  NG --> Navegador
```

## Stack

| Peça | Versão | Papel |
|---|---|---|
| Next.js | 16.4 (App Router, Turbopack) | Rotas, build e export estático |
| React | 19.3 | Interface |
| TypeScript | 5 | Tipagem (modo `strict`) |
| Tailwind CSS | 4 | Estilos, com as cores do quadro em variáveis CSS |
| ESLint | 9 + `eslint-config-next` | Lint, incluindo as regras novas do React (`react-hooks` 7) |
| Node.js | 22 (imagem `node:22-alpine`) | Só dentro do container |
| nginx | 1.27 (imagem `nginx:1.27-alpine`) | Prévia de produção |
| MkDocs Material | 9.6 (imagem `squidfunk/mkdocs-material`) | Esta documentação |

Não há biblioteca de estado, de componentes ou de gráficos: a roda é SVG gerado à mão e o estado é React puro.

## Mapa do código

```text
app/                       rotas (App Router)
  layout.tsx               <html>, fontes, TabBar, registro do service worker
  page.tsx                 /           → TodayScreen
  mes/page.tsx             /mes        → MonthScreen
  historico/page.tsx       /historico  → HistoryScreen
  ajustes/page.tsx         /ajustes    → SettingsScreen
  manifest.ts              /manifest.webmanifest
  pwa-192.png/route.tsx    ícones gerados no build (também pwa-512 e apple-touch-icon)
  globals.css              Tailwind + tokens de cor (claro/escuro)
components/
  *Screen.tsx              uma tela por rota (client components)
  HabitWheel.tsx           a roda em SVG
  DaySheet.tsx             janela para marcar todos os hábitos de um dia
  BoardPanels.tsx          Observações, Metas chave, frase
  MarkToggle, MonthNav, TabBar, ui.tsx
lib/
  types.ts                 tipos do modelo
  model.ts                 reducer (todas as mudanças de dados), validação de backup
  store.ts                 store externo: memória + localStorage + hooks
  dates.ts                 chaves de mês, dias no mês, dias passados
  geometry.ts              coordenadas polares da roda
  stats.ts                 % e sequências
  exportImage.ts           PNG 1080×1350 em canvas
  iconSvg.ts, iconImage.tsx  ícone do app
public/sw.js               service worker
docs/, mkdocs.yml          esta documentação
Dockerfile, compose.yaml, nginx.conf
```

!!! warning "Next.js 16 não é o Next.js dos tutoriais antigos"
    O `AGENTS.md` do projeto lembra que esta versão tem mudanças grandes. Na dúvida, a documentação oficial
    da versão instalada está em `node_modules/next/dist/docs/` (dentro do container:
    `docker compose run --rm dev ls node_modules/next/dist/docs`).
