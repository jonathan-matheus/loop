# Build e publicação

## Build

```bash
docker compose run --rm dev npm run build
```

Com `output: "standalone"` no `next.config.ts`, o Next gera em `.next/standalone/` um servidor Node mínimo
(`server.js`) com **só os arquivos que ele usa**. As telas continuam pré-renderizadas como HTML estático
(`○` na saída do build); só as rotas `app/api/*` rodam no servidor a cada requisição (`ƒ`).

O `sharp` (otimização de imagens, ~46 MB) fica fora da imagem por `outputFileTracingExcludes`, porque o app usa
`images.unoptimized`.

## Imagem de produção

O estágio `prod` do `Dockerfile`:

- parte de `node:22-alpine`, **sem npm** (removido: não é preciso para rodar o servidor);
- copia o `standalone`, `.next/static`, `public/`, as migrações (`drizzle/`) e `scripts/`;
- roda como o usuário `node` (não root), na porta `8080`, com `HEALTHCHECK` em `/login`.

No `compose.yaml`, o serviço `prod` ainda roda com o sistema de arquivos **somente leitura**, sem nenhuma
capability do Linux e com `no-new-privileges`.

## Prévia de produção

```bash
docker compose --profile prod up --build prod   # http://localhost:8080
docker compose run --rm dev npm run user:set -- voce@exemplo.com   # se ainda não criou o usuário
```

O banco sobe junto (`db`). As migrações rodam sozinhas quando o servidor inicia.

## Produção na VPS

O Loop roda na VPS `bf_fedora_44`, **do mesmo jeito que o Gitea e o Ignitab**: só em `127.0.0.1` do servidor,
acessado por um túnel SSH. Nada fica exposto na internet e não há site no proxy Caddy.

| Onde | O quê |
|---|---|
| VPS `/root/loop/` | `compose.yml`, `.env` (chmod 600), `backup.sh`, `data/postgres/` |
| VPS `127.0.0.1:3120` | o app (container `loop-app`, somente leitura, sem privilégios) |
| Container `loop-db` | PostgreSQL 18.7, sem porta exposta, só na rede interna do compose |
| `/root/backups/loop/AAAA-MM-DD/` | `pg_dump` diário às 03:20 (Maceió), `loop-backup.timer`; guarda 7 dias |
| PC | `tunel-loop` (host `bf_tunel_loop` no `~/.ssh/config`) → <http://localhost:3120> |

Os arquivos de referência estão em `deploy/` no repositório.

### Primeira vez

```bash
deploy/enviar.sh                       # no PC: monta loop:<versão>, envia a imagem e os arquivos
ssh bf_fedora_44
cd /root/loop
cp .env.example .env && chmod 600 .env
sed -i "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=$(openssl rand -hex 24)/" .env
docker compose up -d                   # as migrações rodam sozinhas
systemctl daemon-reload && systemctl enable --now loop-backup.timer
docker exec -it loop-app node scripts/set-user.mjs voce@exemplo.com   # cria o usuário (pede a senha)
```

### Versão nova

1. No PC, suba a versão em `package.json` (ex.: `0.2.0` → `0.3.0`) e rode `deploy/enviar.sh`.
2. Na VPS: troque `LOOP_VERSAO` no `/root/loop/.env` e rode `docker compose up -d`.
3. Para voltar atrás, basta pôr a versão anterior no `.env` (as imagens antigas continuam na VPS).

!!! warning "A imagem é montada no PC"
    A VPS tem 1 vCPU: o `next build` lá seria lento e disputaria CPU com os outros serviços. Por isso a imagem vai
    pronta, por `docker save | gzip | ssh docker load` (cerca de 40 s).

### Acesso

```bash
tunel-loop        # abre o túnel em segundo plano
# http://localhost:3120
tuneis-status     # quais túneis estão abertos
```

O cookie de sessão tem a flag `Secure`; os navegadores aceitam isso em `http://localhost`, por isso o login funciona
pelo túnel sem HTTPS. Instalar como PWA também funciona em `localhost`, mas só no PC: o celular não tem o túnel.

## Documentação

```bash
docker compose --profile docs up docs                       # ao vivo, http://localhost:8100
docker compose --profile docs run --rm docs build --strict  # gera site/
```

O `--strict` transforma em erro qualquer link quebrado ou página fora do `nav`.
