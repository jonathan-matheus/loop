<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Testes

- Rode com `docker compose run --rm dev npm test`. Detalhes em `docs/tecnico/testes.md`.
- **Sempre informe ao usuário quantos testes rodaram**, toda vez que os testes forem executados (à mão, pelo hook do
  Husky ou no CI): total, quantos passaram, falharam e foram pulados. Ex.: "90 testes: 90 passaram, 0 falharam, 0
  pulados". Use os números da saída do Vitest, nunca de memória, e diga se o total mudou desde a última vez.
- Teste pulado não é teste que passou: diga quais foram e por quê (sem `DATABASE_URL`, os de banco são pulados).
- Informe os mesmos números na descrição do PR.
- Mudou uma regra ou corrigiu um bug? O teste entra no mesmo PR.

## Fluxo de trabalho: GitHub Flow

O repositório principal é o GitHub (remoto `github`, https://github.com/jonathan-matheus/loop). A `main` está sempre
pronta para publicar. **Nunca faça commit nem push direto na `main`:** toda mudança, até de documentação, entra por
pull request.

1. **Atualize a `main`:** `git switch main && git pull --ff-only github main`.
2. **Crie uma branch** curta, com um assunto só: `git switch -c feat/nome-curto`. Prefixos: `feat/`, `fix/`, `docs/`,
   `refactor/`, `chore/`.
3. **Faça commits pequenos**, em português, no formato `tipo: resumo`. O hook do Husky roda os testes e o linter; se
   falhar, corrija a causa. Não use `--no-verify`.
4. **Envie e abra o PR:** `git push -u github HEAD` e `gh pr create --base main`. Diga o que mudou, por quê e como foi
   testado; em mudança visual, inclua capturas de tela com dados de exemplo.
5. **Espere o CI:** `gh pr checks --watch`. Os jobs **Lint** e **Testes** precisam passar. Correções vão na mesma
   branch.
6. **Merge só com o "sim" do usuário:** `gh pr merge --squash --delete-branch`. Depois, volte ao passo 1.

Commit, push e abertura de PR também só quando o usuário pedir. Se já houver mudanças na `main` local, crie a branch
antes do commit: elas vão junto.

### Versões

- O PR que fecha uma versão sobe o número no `package.json`, no `package-lock.json` e no `deploy/.env.example`, e troca
  "Não lançado" pela versão e pela data no `CHANGELOG.md`. As regras do número estão no próprio `CHANGELOG.md`.
- A tag é criada **depois do merge**, na `main` atualizada: `git tag -a vX.Y.Z -m "vX.Y.Z · resumo"` e
  `git push github vX.Y.Z`.
- O deploy na VPS (`deploy/enviar.sh`) sai da `main`, nunca de uma branch.

### Gitea

O remoto `origin` é uma cópia no Gitea do usuário e só responde com o túnel SSH aberto. Ele recebe apenas a `main` já
mesclada e as tags (`git push origin main --tags`). Não abra PR nem envie branches para lá.

O repositório é público: nada de senhas, `.env`, IPs ou dados pessoais em commits, PRs e capturas de tela.
