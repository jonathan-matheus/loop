# Banco de dados, API e login

Desde a versão com banco, os dados ficam num **PostgreSQL** e o navegador conversa com ele por uma **API REST**
dentro do próprio Next.js (route handlers em `app/api/`). O servidor é a **fonte única** dos dados.

```mermaid
flowchart LR
  subgraph Navegador
    UI[Telas] -- dispatch --> St[store.ts]
    St -- reducer --> UI
    St -. cópia só para ver offline .-> LS[(localStorage<br/>loop:cache)]
  end
  St -- POST /api/actions --> API
  St -- GET /api/data --> API
  subgraph Servidor Node
    API[route handlers<br/>app/api] --> V[validation.ts<br/>zod]
    V --> R[repo.ts<br/>mesmo reducer]
    R --> DB[(PostgreSQL)]
  end
```

## Tabelas

Definidas em `lib/server/schema.ts` (Drizzle ORM). Todas as linhas de dados têm `user_id`, então o app pode
passar a ter vários usuários sem remodelar nada.

| Tabela | Chave primária | O que guarda |
|---|---|---|
| `users` | `id` (uuid) | e-mail (único), hash da senha (argon2id), frase do rodapé, estilo da imagem (`image_style`, jsonb) |
| `sessions` | `id` = SHA-256 do token | dono e validade da sessão |
| `months` | `user_id, key` | um mês usado (`AAAA-MM`) e as Observações |
| `habits` | `user_id, month_key, id` | hábitos do mês, com `position` (0 = anel de fora) e `since` (dia da criação; nulo = conta desde o começo do mês) |
| `marks` | `user_id, month_key, habit_id, day` | `done` ou `fail` (enum `mark`) |
| `key_goals` | `user_id, month_key, position` | as metas chave do mês (0 a 20, `position` a partir de 0), texto e status (enum `goal_status`) |

Apagar um mês apaga em cascata os hábitos, marcações e metas dele; apagar um hábito apaga as marcações dele;
apagar o usuário apaga tudo.

!!! note "O id do hábito se repete entre meses"
    Um mês novo copia a lista do anterior **com os mesmos ids** (é assim que o Histórico calcula sequências que
    atravessam o mês). Por isso o id do hábito só é único dentro do mês: a chave é `(user_id, month_key, id)`.

## Migrações

- Mudou `lib/server/schema.ts`? Gere o SQL: `docker compose run --rm --no-deps dev npm run db:generate`.
  O arquivo novo aparece em `drizzle/`; dê um nome legível e versione junto com o código.
- As migrações **rodam sozinhas** quando o servidor sobe (`instrumentation.ts` → `lib/server/migrate.ts`),
  antes de atender a primeira requisição. Não existe passo manual no deploy.

## Como uma ação é gravada

O servidor usa **o mesmo reducer** do navegador (`lib/model.ts`). Assim a regra de negócio existe num lugar só.

1. `POST /api/actions { action }` chega; `parseAction` (zod) valida tipo, mês, dia, tamanho dos textos.
2. `applyAction` abre uma transação e trava a linha do usuário (`SELECT … FOR UPDATE`): duas requisições do
   mesmo usuário nunca se misturam.
3. Carrega os dados do usuário, aplica `reducer(dados, ação)` e grava **só os meses que mudaram** (o reducer
   cria objeto novo apenas para o mês alterado; a comparação é por referência).
4. Gravar um mês = `upsert` em `months` e reescrever os hábitos, marcações e metas daquele mês.

O id de um hábito novo é criado **no navegador** (`newId()`, um UUID) e vai dentro da ação `addHabit`, para a
tela e o banco usarem o mesmo id sem esperar resposta.

## Endpoints

Todos respondem JSON. Os que mudam dados exigem sessão e mesma origem.

| Método e rota | Corpo | Resposta |
|---|---|---|
| `POST /api/auth/login` | `{ email, password }` (JSON) ou formulário HTML | `{ ok: true }` + cookie; formulário: redireciona (303) |
| `POST /api/auth/logout` | | `{ ok: true }`, apaga a sessão |
| `GET /api/auth/me` | | `{ email }` |
| `GET /api/data` | | `AppData` completo |
| `POST /api/actions` | `{ action }` (uma ação do reducer) | `{ ok: true }` |
| `GET /api/backup` | | arquivo `loop-backup-AAAA-MM-DD.json` |
| `PUT /api/backup` | `AppData` (máx. 1 MB) | `{ ok: true, months }`, substitui tudo |

Erros: `400` dados inválidos (mensagem em português, do zod) ou `closeDays` com uma data que ainda não chegou em nenhum fuso, `401` sem sessão, `403` outra origem,
`429` muitas tentativas de login.

## Login e sessão

| Peça | Como é feito |
|---|---|
| Senha | argon2id (`@node-rs/argon2`), nunca guardada em texto. Mínimo de 12 caracteres |
| Usuário | Não há cadastro pela tela: é criado pelo script `scripts/set-user.mjs` (ver abaixo) |
| Sessão | Token aleatório de 32 bytes no cookie `loop_session`; o banco guarda só o SHA-256 dele |
| Cookie | `HttpOnly`, `SameSite=Lax`, `Secure` em produção, 30 dias, renovado quando faltam menos de 15 |
| Usuário inexistente | O servidor calcula um hash mesmo assim: a resposta leva o mesmo tempo e não revela quais e-mails existem |
| Corpo grande demais | A leitura para no limite (4 KB no login, 1 MB no backup) → `400`. O Caddy corta antes, em 2 MB → `413` |
| Força bruta | 5 erros por e-mail ou 20 por IP em 15 minutos → `429`. Em memória (um container, um usuário). O IP vem do `X-Forwarded-For` escrito pelo Caddy |
| CSRF | Cookie `SameSite=Lax` + conferência do `Origin`/`Sec-Fetch-Site` em toda requisição que muda dados |
| Sessão expirada | A API responde `401` e apaga o cookie; o `proxy.ts` então manda para `/login` |

O `proxy.ts` só olha se **existe** o cookie, para mandar quem não entrou para `/login` sem piscar a tela.
Quem valida a sessão de verdade é cada rota da API.

!!! tip "O formulário de login funciona sem JavaScript"
    O `<form>` tem `method="post" action="/api/auth/login"`. Se ele for enviado antes de o JavaScript carregar,
    a senha vai no corpo da requisição, nunca na URL (que ficaria no histórico e nos logs).

### Criar o usuário ou trocar a senha

```bash
# desenvolvimento
docker compose run --rm dev npm run user:set -- voce@exemplo.com

# produção (dentro do container que está rodando)
docker compose exec app node scripts/set-user.mjs voce@exemplo.com
```

A senha é pedida no terminal, sem aparecer. Trocar a senha encerra todas as sessões abertas daquele usuário.

## Segurança na resposta HTTP

Em produção, o `next.config.ts` manda em todas as respostas: `Content-Security-Policy` (só o próprio site;
`frame-ancestors 'none'`), `X-Content-Type-Options: nosniff`, `Referrer-Policy: same-origin`,
`Permissions-Policy` (câmera, microfone, localização e pagamento desligados) e `Cross-Origin-Opener-Policy`.
O cabeçalho `X-Powered-By` é desligado. HSTS fica a cargo do proxy reverso com HTTPS.

## Backup do banco

O botão **Exportar backup** (ou `GET /api/backup`) baixa tudo num JSON que o próprio app importa de volta.
Para o banco inteiro, use `pg_dump`:

```bash
docker compose exec db pg_dump -U loop -h 127.0.0.1 -p 5434 -Fc loop > loop-$(date +%F).dump
```
