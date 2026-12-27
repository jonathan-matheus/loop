# Changelog

Versões no formato **MAJOR.MINOR.PATCH** ([SemVer](https://semver.org/lang/pt-BR/)):

- **MAJOR**: muda algo incompatível (formato do backup, API que outros apps usam, dados que precisam de migração manual).
  Enquanto a versão for `0.x`, o app ainda é considerado em desenvolvimento.
- **MINOR**: funcionalidade nova, compatível com o que existia.
- **PATCH**: correção de bug, sem funcionalidade nova.

Cada versão entra na `main` por pull request e, depois do merge, ganha a tag `vX.Y.Z` (`git tag -a`), com a versão no
`package.json` e a imagem `loop:X.Y.Z` enviada para a VPS (`deploy/enviar.sh`).

## [0.11.0] - 2026-12-27

### Adicionado
- **Acesso por um subdomínio, com HTTPS:** modelo de site para o Caddy (`deploy/loop.caddy`), preenchido com o `LOOP_DOMINIO`
  do `.env`. O túnel SSH continua funcionando.

### Segurança
- **Requisição grande demais é recusada sem ser lida até o fim:** a API, inclusive o login, para no limite de bytes. Antes, o
  corpo inteiro ia para a memória antes da checagem.
- **Rede só entre o app e o Caddy** (`loop-proxy`): outro site da VPS não alcança o app por dentro, e o banco fica fora dela.
- **Containers de produção com limites:** memória (512 MB no app, 384 MB no banco), número de processos e tamanho dos logs
  (3 arquivos de 10 MB). O banco também passa a rodar com `no-new-privileges`.

### Desenvolvimento
- **Deploy sem dados do servidor no repositório:** apelido do SSH, pasta, porta e horário do backup saem do `.env`. Quem já
  tem o Loop na VPS precisa acrescentar `LOOP_PORTA` e `LOOP_BACKUPS` ao `.env` de lá; o `deploy/enviar.sh` avisa se faltar.

## [0.10.0] - 2026-12-27

### Adicionado
- **O dia fecha sozinho:** hábito que não foi marcado até o fim do dia vira ✗. Vale também para os dias vazios que já
  passaram nos meses usados. O ✗ automático pode ser corrigido para ✓ na tela Mês.
- **Data de criação do hábito:** os dias antes dela ficam apagados na roda e não entram na porcentagem. Hábitos que já
  existiam contam desde o começo do mês.

### Banco
- Migração `0003_fechar_dias`: coluna `habits.since` (date, opcional). Também entra no backup; backups antigos continuam valendo.

### Desenvolvimento
- **Husky:** antes de cada commit rodam todos os testes e o linter; se algo falhar, o commit é cancelado.
- **Testes:** de 57 para 103, agora também com login, sessões, rotas da API, sequências, datas e geometria. No CI, faltar o
  banco é erro em vez de pular os testes.
- **Licença MIT.**
- **Documentação:** README com imagens, capturas novas, guia do usuário e páginas técnicas de acordo com o app atual; o
  site usa as cores do app.
- **GitHub Flow:** mudanças só por pull request; trabalho com muitas etapas começa por um `PLANO.md`.
- **CI:** cada pull request roda o linter e os testes no GitHub Actions (`.github/workflows/ci.yml`).

### Alterado
- **Ícone novo:** o logo vermelho agora é também o favicon e o ícone do app instalado.

## [0.9.0] - 2026-12-27

### Alterado
- **Visual novo**, com o Todoist como referência: fundo claro e quente, fonte Inter, linhas finas e uma cor de destaque
  (vermelho-tomate) para botões e menu. Verde e vermelho continuam sendo só "fez" e "falhou".
- **Hoje** virou uma lista de tarefas com círculo de marcar, barra de progresso e atalho "Adicionar hábito". O toque
  continua igual: — → ✓ → ✗ → —.
- **Menu lateral** em telas largas; no celular a barra continua embaixo.
- Títulos das seções sem a barra preta; a roda usa a mesma fonte do app.
- A imagem exportada **não mudou**: os modelos continuam com as próprias cores e fontes.

## [0.8.0] - 2026-12-14

### Adicionado
- **Modelos com a sua foto de fundo**, inspirados no post do corredor depois da prova:
  - **Foto · Treino**: números grandes sobre um degradê escuro (% cumprido, dias completos, melhor sequência,
    marcações) e a roda pequena ao lado;
  - **Foto · Roda**: foto escurecida com a roda grande "de vidro" no meio;
  - **Foto · Adesivo**: a foto limpa e um adesivo pequeno num dos quatro cantos, como o do Strava.
- Ajustes da foto: escolher, trocar e remover; zoom, posição e escurecer. A foto fica **só no aparelho**
  (IndexedDB), reduzida a 2160 px e sem os dados da câmera.
- Temas novos sem foto: **Pastel** e **Terminal** (fonte Geist Mono).
- "Melhor sequência" de dias completos nos números da imagem.

### Corrigido
- Destaque claro demais usado como texto (ex.: pêssego no lilás) agora escurece sozinho até ficar legível.

## [0.7.0] - 2026-12-14

### Adicionado
- **Ajustes → Imagem para redes sociais:** prévia ao vivo com os dados reais e 4 modelos prontos, **Quadro**,
  **Noite**, **Vibrante** e **Editorial**, inspirados em cards de treino e retrospectivas.
- Formatos **Feed 4:5**, **Stories 9:16** (250 px livres em cima e embaixo) e **Quadrado 1:1**.
- Personalização: 5 cores, título próprio, assinatura (@perfil) e o que aparece (% em destaque, Observações, Metas,
  Resumo da semana, frase, assinatura). O estilo fica salvo na conta e vai no backup.
- Fontes Anton e Fraunces, servidas pelo app e baixadas só quando um modelo precisa delas.

### Banco
- Migração `0002_estilo_da_imagem`: coluna `users.image_style` (jsonb).

### Corrigido
- Fontes da imagem esperavam o alias "Fallback" do `next/font` e podiam desenhar antes da fonte real carregar.

## [0.6.0] - 2026-12-13

### Mudado
- **Metas chave com quantidade livre:** botão **+ Adicionar meta** e **×** para remover (pede confirmação quando a
  meta tem texto), até 20 por mês. Um mês novo começa sem metas.
- A imagem exportada do mês lista as metas uma por linha, com ✓/✗ e o texto (até 5; depois, "+ N metas").

### Banco
- Migração `0001_metas_variaveis`: apaga as casas de meta vazias (sem texto e sem resultado) que as 5 casas fixas
  gravavam e renumera as que sobram. Roda sozinha ao subir a versão.

## [0.5.1] - 2026-12-13

### Corrigido
- **Metas chave** agora dá para cadastrar de verdade: cada meta é uma linha com um campo de texto visível
  ("Escreva uma meta do mês…") e o botão do resultado (—, ✓, ✗) ao lado. Antes o campo era um texto minúsculo,
  sem borda, que parecia só um rótulo. O botão do resultado fica desativado enquanto a meta não tem texto.

## [0.5.0] - 2026-12-13

### Adicionado
- **Exportar imagem** também na roda da semana: quadro 1080 × 1350 com "PLANEJAMENTO SEMANAL", a roda de 7 fatias e
  o Resumo da semana (% de cada hábito, % cumprido e dias completos). Arquivo `loop-semana-AAAA-WNN.png`.

### Mudado
- A imagem é desenhada a partir do mesmo modelo de roda da tela (`drawWheel` + `WheelModel`), para o mês e a semana.

## [0.4.0] - 2026-12-13

### Mudado
- A visão semanal agora é a **mesma roda** do mês, com 7 fatias (segunda a domingo), trocada pelo botão
  **Mês | Semana** na tela Mês. Na semana, a coluna da direita mostra o resumo de cada hábito.
- A roda passou a desenhar um modelo genérico (`lib/wheel.ts`), igual para o mês e a semana.
- O app lembra a última roda usada; a tela Hoje tem os atalhos "Roda da semana" e "Roda do mês".

### Removido
- A tela de grade `/semana` e a aba Semana da 0.3.0 (nunca publicada na VPS).

## [0.3.0] - 2026-12-13

### Adicionado
- Tela **Semana** (`/semana`): grade de segunda a domingo com os hábitos nas linhas, marcação por toque,
  % de cada hábito na semana, total feito por dia, número da semana (ISO) e navegação entre semanas.
- Semanas que atravessam o mês usam a lista de hábitos de cada mês.
- Atalho "Ver a semana" na tela Hoje.
- `CHANGELOG.md` e a regra de versões.

## [0.2.0] - 2026-12-13

### Adicionado
- Banco de dados PostgreSQL, API REST no Next.js e login por e-mail e senha.
- Backup e importação pelo servidor; aviso para enviar os dados antigos do navegador.
- Testes automatizados (Vitest), deploy na VPS por túnel SSH com backup diário.

### Mudado
- O servidor passa a ser a fonte única dos dados; sem internet, o app fica só leitura.

## [0.1.0] - 2026-11-07

### Adicionado
- MVP: roda mensal de hábitos em PWA, telas Hoje, Mês, Histórico e Ajustes, exportar imagem, dados no navegador.
