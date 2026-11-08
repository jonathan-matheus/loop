# Ambiente com Docker

**Regra do projeto: nada é instalado na máquina.** Node, npm, as dependências, o nginx e o MkDocs só existem dentro de containers.
Na máquina basta ter Docker com o Compose (e o git).

## Comandos

| Tarefa | Comando |
|---|---|
| Instalar dependências (primeira vez ou depois de mudar o `package.json`) | `docker compose run --rm dev npm install` |
| Servidor de desenvolvimento | `docker compose up dev` → <http://localhost:3100> |
| Lint | `docker compose run --rm dev npm run lint` |
| Build | `docker compose run --rm dev npm run build` (gera `out/`) |
| Adicionar pacote | `docker compose run --rm dev npm install <pacote>` |
| Prévia de produção (nginx) | `docker compose --profile prod up --build prod` → <http://localhost:8080> |
| Documentação ao vivo | `docker compose --profile docs up docs` → <http://localhost:8100> |
| Gerar a documentação | `docker compose --profile docs run --rm docs build --strict` (gera `site/`) |
| Parar tudo | `docker compose --profile prod --profile docs down` |

As portas mudam por variável de ambiente: `LOOP_DEV_PORT`, `LOOP_DOCS_PORT` (o nginx usa a 8080 fixa do `nginx.conf`).

## Dockerfile em três estágios

```dockerfile
FROM node:22-alpine AS dev      # servidor de desenvolvimento; o código vem por bind mount
FROM node:22-alpine AS build    # npm ci + next build → /app/out
FROM nginx:1.27-alpine AS prod  # serve /app/out como em produção
```

O estágio `dev` cria `/app/node_modules` com dono `node` (uid 1000) antes de trocar de usuário. Assim o volume
nomeado herda esse dono e o `npm install` não falha por permissão.

## compose.yaml

| Serviço | O que faz | Detalhes |
|---|---|---|
| `dev` | `next dev` na porta 3100 | bind mount `./:/app`; volume `node_modules` só no Docker; `user: 1000:1000`; `WATCHPACK_POLLING=true` para o hot reload funcionar no bind mount |
| `prod` (profile `prod`) | nginx com o build | constrói a imagem pelo `Dockerfile` |
| `docs` (profile `docs`) | `mkdocs serve` na porta 8100 | imagem pronta `squidfunk/mkdocs-material:9.6.14` |

### Por que `network_mode: host`

No Fedora, o firewalld reseta as conexões que passam pelo proxy de portas do Docker (`ports: "3100:3000"`):
o navegador recebia `ERR_CONNECTION_RESET`. Com a rede do host, cada servidor escuta direto na porta da máquina,
sem proxy. Efeito colateral: o servidor de desenvolvimento fica acessível na rede local, o que é útil para abrir no celular
pelo Wi-Fi (`http://<ip-do-pc>:3100`).

### Por que `user: 1000:1000`

O daemon do Docker roda como root. Sem fixar o usuário, os arquivos criados pelo container (por exemplo, `.next/`
e `out/`) ficariam com dono root na pasta do projeto.

### A pasta `node_modules/` vazia

O Docker cria uma pasta `node_modules/` vazia, com dono root, no projeto: é o ponto de montagem do volume.
Ela está no `.gitignore` e pode ser ignorada. As dependências de verdade ficam no volume `loop_node_modules`.

## nginx.conf

```nginx
location / { try_files $uri $uri.html $uri/ =404; }   # /mes → mes.html
types { application/manifest+json webmanifest; }        # MIME correto do manifest
location = /sw.js { add_header Cache-Control "no-cache"; }  # o SW sempre revalida
```
