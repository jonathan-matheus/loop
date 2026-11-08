# Testes

## Situação atual

**Ainda não há testes automatizados.** O MVP foi verificado manualmente, com lint e build:

- [x] `npm run lint` e `npm run build` sem erros
- [x] `npm audit --omit=dev`: 0 vulnerabilidades
- [x] Marcar ✓/✗ na tela Hoje e recarregar: as marcações continuam
- [x] Roda com 30 fatias em novembro/2026 e 28 em fevereiro/2027
- [x] Dias futuros não aceitam clique
- [x] Mês novo herda os hábitos, com as marcações zeradas
- [x] Porcentagens e sequências do Histórico batem com os dados
- [x] Backup: exportar, apagar o `localStorage`, importar e conferir que tudo voltou; arquivo inválido recusado
- [x] PNG de 1080 × 1350
- [x] Prévia de produção: manifest com MIME correto, service worker ativo, app abre com o servidor parado
- [ ] Teste num celular de verdade (instalação e compartilhamento), que depende da publicação com HTTPS

## Roteiro manual

Use antes de cada versão, com `docker compose up dev`:

1. **Ajustes:** adicione 3 hábitos, renomeie um, mude a ordem, remova um.
2. **Hoje:** toque três vezes num hábito e confira — → ✓ → ✗ → —. Recarregue a página.
3. **Mês:** clique numa casa de um dia passado; clique num dia futuro (nada acontece); clique no número de um dia (abre a janela).
4. Avance até um mês sem dados: a lista de hábitos aparece e a roda está vazia.
5. **Exportar imagem** e abra o PNG.
6. **Histórico:** confira a % de um hábito na mão (feitos ÷ dias até hoje).
7. **Backup:** exporte, limpe os dados do site no navegador, importe.

## Próximo passo sugerido

As funções de `lib/` são puras e são as melhores candidatas a testes unitários com **Vitest** (rodando no container):

| Função | Casos |
|---|---|
| `daysInMonth` | fevereiro bissexto (2028) e não bissexto; meses de 30 e 31 dias |
| `elapsedDays` | mês passado, atual e futuro |
| `reducer` | ciclo de `cycleMark`; limite de 8 hábitos; `removeHabit` apaga as marcações; mês herdado ao gravar |
| `streak` | hoje sem marcação; sequência atravessando o mês; quebra por `fail` |
| `validateBackup` | backup válido, versão errada, chave de mês inválida |
| `sectorPath` | flag de arco grande; casa do dia 1 começa em (200, 28) |
