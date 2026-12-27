# Ambiente com Docker

**Regra do projeto: nada é instalado na máquina.** Node, npm, as dependências, o PostgreSQL e o MkDocs só existem dentro de containers.
Na máquina basta ter Docker com o Compose (e o git).

## Primeira vez

```bash
cp .env.example .env
sed -i "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=$(openssl rand -hex 24)/" .env   # senha do banco local
docker compose run --rm dev npm install
docker compose up -d dev                                   # sobe o banco e o servidor; as migrações rodam sozinhas
docker compose exec dev npm run user:set -- voce@exemplo.com   # cria o seu usuário (pede a senha)
```

O `.env` nunca vai para o git (está no `.gitignore`); o `.env.example` mostra as variáveis.

## Comandos

| Tarefa | Comando |
|---|---|
| Instalar dependências (primeira vez ou depois de mudar o `package.json`) | `docker compose run --rm dev npm install` |
| Servidor de desenvolvimento (+ banco) | `docker compose up dev` → <http://localhost:3110> |
| Testes | `docker compose run --rm dev npm test` |
| Lint | `docker compose run --rm dev npm run lint` |
| Build | `docker compose run --rm dev npm run build` (gera `.next/standalone`) |
| Nova migração (mudou `lib/server/schema.ts`) | `docker compose run --rm --no-deps dev npm run db:generate` |
| Criar usuário / trocar senha | `docker compose run --rm dev npm run user:set -- voce@exemplo.com` |
| Abrir o banco no `psql` | `docker compose exec db psql -U loop -h 127.0.0.1 -p 5434 loop` |
| Adicionar pacote | `docker compose run --rm dev npm install <pacote>` |
| Prévia de produção | `docker compose --profile prod up --build prod` → <http://localhost:8080> |
| Documentação ao vivo | `docker compose --profile docs up docs` → <http://localhost:8100> |
| Gerar a documentação | `docker compose --profile docs run --rm docs build --strict` (gera `site/`) |
| Parar tudo | `docker compose --profile prod --profile docs down` |

As portas mudam no `.env`: `LOOP_DB_PORT` (5434), `LOOP_DEV_PORT` (3110), `LOOP_PROD_PORT` (8080), `LOOP_DOCS_PORT` (8100).

## Dockerfile em três estágios

```dockerfile
FROM node:22-alpine AS dev      # servidor de desenvolvimento; o código vem por bind mount
FROM node:22-alpine AS build    # npm ci + next build → .next/standalone
FROM node:22-alpine AS prod     # só os arquivos usados, sem npm, usuário "node"
```

O estágio `dev` cria `/app/node_modules` com dono `node` (uid 1000) antes de trocar de usuário. Assim o volume
nomeado herda esse dono e o `npm install` não falha por permissão.

## compose.yaml

| Serviço | O que faz | Detalhes |
|---|---|---|
| `db` | PostgreSQL 18 na porta 5434, só em `127.0.0.1` | volume `pgdata`; `healthcheck` com `pg_isready`; os outros serviços esperam ele ficar saudável |
| `dev` | `next dev` na porta 3110 | bind mount `./:/app`; volume `node_modules` só no Docker; `user: 1000:1000`; `WATCHPACK_POLLING=true` para o hot reload funcionar no bind mount |
| `prod` (profile `prod`) | o servidor de produção (`node server.js`) | somente leitura, sem capabilities, `no-new-privileges` |
| `docs` (profile `docs`) | `mkdocs serve` na porta 8100 | imagem pronta `squidfunk/mkdocs-material:9.6.14` |

A `DATABASE_URL` é montada no próprio `compose.yaml` a partir do `.env`.

### Por que `network_mode: host`

No Fedora, o firewalld reseta as conexões que passam pela rede bridge do Docker (`ports: "3100:3000"`):
o navegador recebia `ERR_CONNECTION_RESET`, e o `npm ci` do build travava ("Exit handler never called!").
Por isso também o **build** usa `network: host`. Com a rede do host, cada servidor escuta direto na porta da máquina,
sem proxy. Efeito colateral: o servidor de desenvolvimento fica acessível na rede local, o que é útil para abrir no celular
pelo Wi-Fi (`http://<ip-do-pc>:3110`). O banco e a prévia de produção escutam só em `127.0.0.1`.

### Por que `user: 1000:1000`

O daemon do Docker roda como root. Sem fixar o usuário, os arquivos criados pelo container (por exemplo, `.next/`
e `drizzle/`) ficariam com dono root na pasta do projeto.

### A pasta `node_modules/` vazia

O Docker cria uma pasta `node_modules/` vazia, com dono root, no projeto: é o ponto de montagem do volume.
Ela está no `.gitignore` e pode ser ignorada. As dependências de verdade ficam no volume `loop_node_modules`.

### Porta 3110, e não 3100

A 3100 já era usada por outro serviço na máquina de desenvolvimento. Se a 3110 ou a 5434 estiverem ocupadas na sua, troque no `.env`.

### `127.0.0.1` no navegador

O `next dev` só libera os recursos de desenvolvimento (hot reload) para `localhost`. O `next.config.ts` libera também
`127.0.0.1` (`allowedDevOrigins`); outro endereço precisa entrar nessa lista.
