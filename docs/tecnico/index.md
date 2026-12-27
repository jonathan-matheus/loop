# Documentação técnica

Para quem vai manter, estudar ou continuar o Loop.

## Visão geral

O Loop é um app Next.js com **front-end e API no mesmo servidor Node** e os dados num **PostgreSQL**.
As telas são pré-renderizadas como HTML estático; as ações do usuário vão para a API, que valida, aplica o
mesmo reducer do navegador e grava no banco. Um service worker deixa o app abrir offline (só leitura) e
permite instalar como PWA.

```mermaid
flowchart LR
  subgraph Navegador
    UI[Telas React] -- dispatch(ação) --> St[store<br/>lib/store.ts]
    St -- reducer --> UI
    SW[Service worker<br/>public/sw.js] -. páginas offline .-> UI
  end
  St -- fetch /api --> API
  subgraph Servidor["Servidor Node (Next standalone)"]
    P[proxy.ts<br/>sem cookie → /login] --> API[app/api<br/>route handlers]
    API --> R[validação zod + reducer<br/>lib/server/repo.ts]
  end
  R --> DB[(PostgreSQL)]
```

## Stack

| Peça | Versão | Papel |
|---|---|---|
| Next.js | 16.4 (App Router, Turbopack) | Telas, API (route handlers), build `standalone` |
| React | 19.3 | Interface |
| TypeScript | 5 | Tipagem (modo `strict`) |
| Tailwind CSS | 4 | Estilos, com as cores do app em variáveis CSS |
| ESLint | 9 + `eslint-config-next` | Lint, incluindo as regras novas do React (`react-hooks` 7) |
| Node.js | 22 (imagem `node:22-alpine`) | Só dentro do container |
| PostgreSQL | 18 (imagem `postgres:18.7-bookworm`) | Banco de dados |
| Drizzle ORM | 0.45 (+ `drizzle-kit`) | Esquema em TypeScript, consultas e migrações |
| zod | 4 | Validação de ações e backups, com mensagens em português |
| `@node-rs/argon2` | 2 | Hash das senhas (argon2id) |
| Vitest | 5 | Testes automatizados |
| Husky | 9 | Testes e linter antes de cada commit |
| GitHub Actions | `.github/workflows/ci.yml` | Lint e testes em cada pull request |
| MkDocs Material | 9.6 (imagem `squidfunk/mkdocs-material`) | Esta documentação |

Não há biblioteca de estado, de componentes ou de gráficos: a roda é SVG gerado à mão e o estado é React puro.

Ver também [Banco de dados, API e login](banco-e-api.md).

## Mapa do código

```text
app/                       rotas (App Router)
  layout.tsx               <html>, fontes, ícones, AppFrame, TabBar, registro do service worker
  page.tsx                 /           → TodayScreen
  mes/page.tsx             /mes        → MonthScreen
  historico/page.tsx       /historico  → HistoryScreen
  ajustes/page.tsx         /ajustes    → SettingsScreen
  login/page.tsx           /login      → LoginScreen
  api/                     route handlers: auth/{login,logout,me}, data, actions, backup
  manifest.ts              /manifest.webmanifest
  pwa-192.png/route.tsx    ícones gerados no build (também pwa-512 e apple-touch-icon)
  globals.css              Tailwind + tokens de cor (claro/escuro)
components/
  *Screen.tsx              uma tela por rota (client components)
  HabitWheel.tsx           a roda em SVG
  DaySheet.tsx             janela para marcar todos os hábitos de um dia
  BoardPanels.tsx          Observações, Metas chave, frase
  SyncStatus.tsx           selo "Salvando…" / "Sem conexão" / erro
  LegacyData.tsx           oferece enviar os dados antigos do localStorage
  AppFrame.tsx             largura da página e espaço do menu
  MarkToggle, MonthNav, TabBar, ui.tsx (Logo, Card, Icon, MarkCircle)
lib/
  types.ts                 tipos do modelo
  model.ts                 reducer (todas as mudanças de dados), usado no navegador e no servidor
  validation.ts            esquemas zod de AppData e das ações, limites de tamanho
  store.ts                 store do navegador: API, fila de envio, cópia offline, hooks
  server/                  só no servidor: schema.ts (tabelas), db.ts, repo.ts, auth.ts, http.ts, migrate.ts
  dates.ts                 chaves de mês, dias no mês, dias passados
  geometry.ts              coordenadas polares da roda
  stats.ts                 % e sequências
  week.ts                  semana (segunda a domingo), número ISO, hábitos × dias da semana
  wheel.ts                 modelo da roda (anéis × fatias) para o mês ou a semana
  exportImage.ts           PNG 1080×1350 em canvas
  iconSvg.ts, iconImage.tsx  ícone do app
public/sw.js               service worker
public/favicon.svg         favicon (o mesmo desenho do logo)
proxy.ts                   sem cookie de sessão → /login
instrumentation.ts         roda as migrações quando o servidor sobe
drizzle/                   migrações SQL (geradas pelo drizzle-kit)
scripts/set-user.mjs       cria o usuário ou troca a senha
docs/, mkdocs.yml          esta documentação
Dockerfile, compose.yaml, .env.example
deploy/                    compose, backup e envio para a VPS
.husky/, .github/          testes e linter no commit e no pull request
*.test.ts, vitest.config.mts  testes
```

!!! warning "Next.js 16 não é o Next.js dos tutoriais antigos"
    O `AGENTS.md` do projeto lembra que esta versão tem mudanças grandes. Na dúvida, a documentação oficial
    da versão instalada está em `node_modules/next/dist/docs/` (dentro do container:
    `docker compose run --rm dev ls node_modules/next/dist/docs`).
