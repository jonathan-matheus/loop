# Changelog

Versões no formato **MAJOR.MINOR.PATCH** ([SemVer](https://semver.org/lang/pt-BR/)):

- **MAJOR**: muda algo incompatível (formato do backup, API que outros apps usam, dados que precisam de migração manual).
  Enquanto a versão for `0.x`, o app ainda é considerado em desenvolvimento.
- **MINOR**: funcionalidade nova, compatível com o que existia.
- **PATCH**: correção de bug, sem funcionalidade nova.

Cada versão é um commit na `main` com a tag `vX.Y.Z` (`git tag -a`), a versão no `package.json` e a imagem
`loop:X.Y.Z` enviada para a VPS (`deploy/enviar.sh`).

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
