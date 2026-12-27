# Testes

## Automatizados (Vitest)

```bash
docker compose run --rm dev npm test
```

Rodam no container, e os de banco usam o PostgreSQL de verdade do `compose.yaml` (com um usuário descartável,
apagado no fim). Sem `DATABASE_URL`, os testes de banco são pulados.

### Antes de cada commit

O [Husky](https://typicode.github.io/husky/) roda `.husky/pre-commit`: todos os testes e o linter, ao mesmo tempo, no
container. Se um dos dois falhar, o commit é cancelado e a saída do erro aparece no terminal. O Docker precisa estar
rodando; o hook sobe o banco se ele estiver parado.

O hook é ativado pelo `npm install` (script `prepare`), que grava `core.hooksPath` no `.git/config`. Ele testa os
arquivos como estão na pasta, inclusive mudanças que ficaram fora do `git add`.

### Em cada pull request

O GitHub Actions (`.github/workflows/ci.yml`) roda o linter e todos os testes, em paralelo, quando um PR é aberto e a
cada novo push nele. Os testes de banco usam um PostgreSQL descartável, da mesma versão do `compose.yaml`.

| Arquivo | O que cobre |
|---|---|
| `lib/model.test.ts` | ciclo `— → ✓ → ✗ → —`; `addHabit` usa o id da ação e ignora id repetido; só o mês alterado ganha objeto novo; mês novo herda a lista |
| `lib/validation.test.ts` | backup válido; campos que faltam são completados; nome de hábito que não é texto, dia 31 em novembro, hábito inexistente, mês 13 e 9 hábitos são recusados; ações com tipo desconhecido, 29/02/2027 e texto grande demais são recusadas |
| `lib/week.test.ts` | semana começa na segunda (atravessando mês e ano); soma de dias com fevereiro bissexto; número ISO (inclusive a semana 53 de 2026); rótulos; % só até hoje; semana entre dois meses com listas diferentes; mês não usado herda a lista |
| `lib/wheel.test.ts` | roda do mês (31 fatias, futuro bloqueado, hoje); roda da semana (SEG…DOM, texto do meio); semana entre dois meses grava em cada mês e apaga o hábito que não existia; virada do ano |
| `lib/imageStyle.test.ts` | estilo salvo quebrado volta ao padrão; contraste WCAG de cada modelo; layout de cada formato dentro da imagem, em ordem e sem sobrepor; 250 px livres nos Stories; painel baixo devolve espaço à roda; foto cobre a imagem em qualquer proporção, posição e zoom; ajustes da foto inválidos voltam ao padrão |
| `lib/exportImage.test.ts` | nome do arquivo do mês e da semana, inclusive a semana 53 de 2026 e a semana 1 de 2027 |
| `lib/server/repo.test.ts` | uma sequência de ações gravada no banco e lida de volta é igual ao que o reducer calcula; `replaceAll` apaga meses que não estão no backup; 8 ações simultâneas do mesmo usuário não se perdem |

## Verificado na mão (versão com banco, dez/2026)

- [x] `npm test` (57 testes desde a v0.8.0), `npm run lint`, `tsc --noEmit` sem erros
- [x] `npm audit --omit=dev`: 0 vulnerabilidades
- [x] Sem cookie, `/` redireciona para `/login`; logado, `/login` redireciona para `/`
- [x] API: `401` sem sessão; `403` com `Origin` de outro site; `400` para dia 32, backup com nome de hábito que não é texto e corpo de 2 MB
- [x] Força bruta: 5 senhas erradas para o mesmo e-mail → `429`
- [x] Cookie `HttpOnly`, `SameSite=Lax` e (em produção) `Secure`; cookie forjado → `401` e o cookie é apagado
- [x] Formulário de login enviado sem JavaScript: `POST` com redirecionamento `303`, senha fora da URL
- [x] Marcar, adicionar hábito e mudar a frase na tela; recarregar; conferir no `psql`
- [x] Digitar a frase inteira gera **uma** requisição
- [x] Aviso de dados antigos (`loop:v1`) aparece e apaga quando pedido
- [x] Sair apaga a sessão e a cópia local; o cookie não é visível ao JavaScript
- [x] Imagem de produção num banco vazio: as migrações criam as 6 tabelas sozinhas; processo como `node`; container somente leitura
- [x] Produção: cabeçalhos de segurança presentes, `/_next/static` com `max-age=31536000, immutable`, roda renderizada com a CSP ativa
- [x] Service worker ativo, sem `/api` nem `/login` no cache
- [ ] Teste num celular de verdade (instalação e compartilhamento), que depende da publicação com HTTPS

## Roteiro manual

Use antes de cada versão, com `docker compose up dev`:

1. **Login:** senha errada mostra o erro; senha certa abre a tela Hoje.
2. **Ajustes:** adicione 3 hábitos, renomeie um, mude a ordem, remova um.
3. **Roda da semana:** em Mês, toque em **Semana**; marque um dia passado; vá para uma semana que atravessa o mês; confira que dias futuros não aceitam toque e que o app lembra a escolha ao recarregar.
4. **Hoje:** toque três vezes num hábito e confira — → ✓ → ✗ → —. Recarregue a página.
5. **Mês:** clique numa casa de um dia passado; clique num dia futuro (nada acontece); clique no número de um dia (abre a janela).
6. Avance até um mês sem dados: a lista de hábitos aparece e a roda está vazia.
7. **Exportar imagem** e abra o PNG.
8. **Histórico:** confira a % de um hábito na mão (feitos ÷ dias até hoje).
9. **Backup:** exporte, importe (aparece a confirmação), confira que tudo voltou.
10. **Offline:** com a prévia de produção, pare o servidor e recarregue: os dados aparecem e o selo diz "só leitura".
