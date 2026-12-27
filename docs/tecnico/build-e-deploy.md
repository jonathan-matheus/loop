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

O Loop roda numa VPS, atrás de um Caddy que cuida do HTTPS e recebe os acessos do subdomínio. O app e o banco não abrem
porta na internet. O túnel SSH continua como entrada reserva. Nesta página, `<dominio>` é o endereço público, `<vps>` é o apelido do servidor no `~/.ssh/config`, `<pasta>` é onde o Loop fica nele e `<porta>` é a porta
local do app.

| Onde | O quê |
|---|---|
| VPS `<pasta>/` | `compose.yml`, `.env` (chmod 600), `backup.sh`, `data/postgres/` |
| Caddy, portas 80 e 443 | HTTPS de `<dominio>`, repassado para `loop-app:8080` pela rede `loop-proxy` |
| Rede `loop-proxy` | só o Caddy e o app: outro site da VPS não alcança o Loop por dentro |
| VPS `127.0.0.1:<porta>` | o app, para o túnel (container `loop-app`, somente leitura, sem privilégios) |
| Container `loop-db` | PostgreSQL 18.7, sem porta exposta, só na rede interna do compose |
| Pasta de backups, `AAAA-MM-DD/` | `pg_dump` diário, de madrugada (`loop-backup.timer`); guarda 7 dias |
| PC | túnel SSH, se o Caddy falhar → `http://localhost:<porta>` |

Os arquivos de referência estão em `deploy/` no repositório.

Os dois containers têm limite de memória (512 MB no app, 384 MB no banco), de processos (200) e de logs (3 arquivos de
10 MB), para um problema no Loop não derrubar os outros serviços da VPS.

### Primeira vez

Antes, preencha no `.env` do PC: `LOOP_VPS` (o apelido do SSH), `LOOP_VPS_PASTA` (o caminho completo da pasta na VPS) e, se
quiser outro horário, `LOOP_BACKUP_HORARIO`. Para o acesso público, preencha também `LOOP_DOMINIO`. Esses valores nunca vão para o git.

```bash
deploy/enviar.sh                       # no PC: monta loop:<versão>, envia a imagem e os arquivos
ssh <vps>
cd <pasta>
cp .env.example .env && chmod 600 .env
sed -i "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=$(openssl rand -hex 24)/" .env
nano .env                              # preencha LOOP_PORTA e LOOP_BACKUPS
docker compose up -d                   # as migrações rodam sozinhas
systemctl daemon-reload && systemctl enable --now loop-backup.timer
docker exec -it loop-app node scripts/set-user.mjs voce@exemplo.com   # cria o usuário (pede a senha)
```

### Subdomínio e HTTPS

O Caddy roda em outro compose na VPS, com um arquivo por site. O `deploy/enviar.sh` preenche o modelo
`deploy/loop.caddy` com o `LOOP_DOMINIO` e o deixa em `<pasta>/loop.caddy`.

1. **DNS:** crie só o registro `A` do subdomínio. Sem `AAAA`: por IPv6, o Docker entrega todas as visitas com o mesmo IP
   interno, e o limite de tentativas de login seria dividido entre todos.
2. **Rede:** com o Loop no ar (é ele que cria a `loop-proxy`), ligue o Caddy a ela no compose do Caddy e recrie o container:

    ```yaml
    services:
      caddy:
        networks: [proxy, loop-proxy]
    networks:
      loop-proxy:
        external: true
    ```

3. **Site:** copie `<pasta>/loop.caddy` para a pasta de sites do Caddy, confira com `caddy validate` e aplique com
   `caddy reload`. O certificado sai sozinho.

!!! danger "Não ligue `trusted_proxies` no Caddy"
    Só faz sentido com outro proxy na frente dele. Sem isso, o Caddy confiaria no `X-Forwarded-For` enviado pelo
    visitante, e o limite de tentativas de login por IP poderia ser burlado.

Para tirar o Loop da internet, apague o arquivo do site no Caddy e recarregue: o app segue no ar pelo túnel.

### Versão nova

1. Abra um PR que suba a versão no `package.json`, no `package-lock.json` e no `deploy/.env.example` e feche o
   `CHANGELOG.md`.
2. Depois do merge, na `main` atualizada, crie e envie a tag: `git tag -a vX.Y.Z -m "vX.Y.Z · resumo"` e
   `git push github vX.Y.Z`.
3. Faça um backup em **Ajustes → Backup** e rode `deploy/enviar.sh` no PC, sempre a partir da `main`.
4. Na VPS: troque `LOOP_VERSAO` no `.env` e rode `docker compose up -d`. As migrações rodam sozinhas.
5. Para voltar atrás, basta pôr a versão anterior no `.env` (as imagens antigas continuam na VPS).

!!! warning "A imagem é montada no PC"
    A VPS tem 1 vCPU: o `next build` lá seria lento e disputaria CPU com os outros serviços. Por isso a imagem vai
    pronta, por `docker save | gzip | ssh docker load` (cerca de 40 s).

### Acesso

No dia a dia, `https://<dominio>`, no celular ou no computador. Se o Caddy estiver fora do ar, pelo túnel:

```bash
ssh -N -L <porta>:127.0.0.1:<porta> <vps>   # abre o túnel
# http://localhost:<porta>
```

O cookie de sessão tem a flag `Secure`; os navegadores aceitam isso em `http://localhost`, por isso o login funciona
pelo túnel sem HTTPS. Instalar como PWA também funciona em `localhost`, mas só no PC: no celular, use o subdomínio.

## Documentação

```bash
docker compose --profile docs up docs                       # ao vivo, http://localhost:8100
docker compose --profile docs run --rm docs build --strict  # gera site/
```

O `--strict` transforma em erro qualquer link quebrado ou página fora do `nav`.
