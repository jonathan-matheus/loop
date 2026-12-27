# Estado e sincronização

Três peças, separadas de propósito:

| Arquivo | O que tem | Onde roda |
|---|---|---|
| `lib/model.ts` | O **reducer**: funções puras que recebem o estado e uma ação e devolvem o novo estado | Navegador **e** servidor |
| `lib/validation.ts` | Os **esquemas zod** de `AppData` e de cada ação, com os limites de tamanho | Navegador **e** servidor |
| `lib/store.ts` | O **store** do navegador: carrega da API, aplica as ações na tela e envia para o servidor | Navegador |

O servidor é a **fonte única** dos dados (ver [Banco, API e login](banco-e-api.md)).

## Ações

Toda mudança de dados passa por `dispatch(ação)`. Não existe outro caminho para alterar o estado.

| Ação | Efeito |
|---|---|
| `cycleMark` | vazio → `done` → `fail` → vazio, para um hábito num dia |
| `setMark` | define a marca (ou `null` para apagar). Usada no `DaySheet` |
| `closeDays` | grava ✗ nos dias anteriores a `today` que ficaram sem marcação (ver [Fechamento dos dias](modelo-de-dados.md#fechamento-dos-dias)) |
| `setNotes` | texto das Observações |
| `setGoalText` / `cycleGoal` | texto e status (`none` → `done` → `fail`) de uma Meta chave |
| `addGoal` | põe uma meta vazia no fim da lista do mês; ignora a 21ª (`MAX_GOALS`) |
| `removeGoal` | tira a meta do `index`; as seguintes sobem uma posição |
| `addHabit` | adiciona com o `habitId` que vem na ação (criado no navegador com `newId()`); ignora nome vazio, id repetido e o 9º hábito. `since` (opcional) é o dia da criação |
| `renameHabit` / `moveHabit` | renomeia; troca de posição com o vizinho |
| `removeHabit` | tira da lista e apaga as marcações daquele hábito **no mês** |
| `setMotto` | frase do rodapé |
| `setImageStyle` | estilo da imagem exportada (modelo, formato, cores, textos, o que mostrar) |
| `replaceAll` | troca tudo (importar backup) |

Todas as ações de mês usam o helper `withMonth`, que resolve o mês (herdando a lista, se preciso), aplica a mudança
e devolve um novo `AppData`, sem mutar o anterior. Só o mês alterado ganha objeto novo: é isso que permite ao
servidor gravar apenas os meses que mudaram.

## O store

| Momento | O que acontece |
|---|---|
| Primeira tela | `GET /api/data`. Sem sessão (`401`) → `/login` |
| `dispatch(ação)` | aplica o reducer na tela **na hora** e põe a ação na fila de envio |
| Fila | `POST /api/actions`, **uma de cada vez**, na ordem em que aconteceram |
| Digitação | Observações, metas, nomes e frase são agrupados: só o último valor vai, 600 ms depois da última tecla |
| Erro ao salvar | limpa a fila, recarrega do servidor (a tela volta ao que está gravado) e mostra o erro |
| Sem internet | mostra a última cópia (`localStorage`, chave `loop:cache`) e **bloqueia mudanças** (só leitura) |
| Depois de cada carga | se algum dia passado ficou sem marcação, envia `closeDays`. Se o servidor recusar, só tenta de novo no dia seguinte ou ao reabrir o app |
| Meia-noite com o app aberto | uma verificação a cada 30 s percebe a virada, recarrega e fecha o dia |
| Voltar ao app | recarrega do servidor, para pegar o que mudou em outro aparelho |
| Fechar a página | envia a digitação pendente com `fetch(…, { keepalive: true })` |
| Sair | apaga a sessão e a cópia local |

O componente `SyncStatus` mostra um selo no topo: "Salvando…", "Sem conexão · só leitura" ou o erro.

```ts
export function dispatch(action: Action) {
  current = reducer(current, action);   // a tela muda na hora
  emit();
  if (é digitação) agrupa e espera 600 ms;
  else fila.push(action) → drain();      // POST /api/actions, um por vez
}

export function useData(): AppData | null {
  return useSyncExternalStore(subscribe, () => current, () => null);
}
```

Por que `useSyncExternalStore` e não Context + `useReducer` com `useEffect`:

- Os dados vêm de fora do React (a API); esse hook foi feito exatamente para isso.
- Evita o padrão "carregar no `useEffect` e chamar `setState`", que as regras novas do lint
  (`react-hooks/set-state-in-effect`) apontam como problema.
- O terceiro argumento (`() => null`) resolve a hidratação: no servidor e na hidratação o valor é `null`.

Na página `/login` o store **não** começa a carregar (um `401` ali recarregaria a página sem fim).

## Outros hooks

| Hook | Devolve | Observação |
|---|---|---|
| `useSyncState()` | `loading`, `ready`, `saving`, `offline` ou `error` (com mensagem) | Usado pelo `SyncStatus` |
| `useToday()` | `"AAAA-MM-DD"` (ou `""` no servidor) | Revalida a cada minuto e quando o app volta ao primeiro plano, para a virada do dia funcionar com o app aberto |
| `useViewKey()` | mês mostrado em Mês, Ajustes e Histórico | Compartilhado entre as telas; o padrão é o mês atual. Muda com `setViewKey()` |

## Validação

`validateBackup(raw)` (em `lib/validation.ts`) confere **cada campo**: chaves `AAAA-MM`, até 8 hábitos com ids
únicos, nomes com até 40 caracteres, marcações só de hábitos que existem e só em dias que existem no mês,
até 20 metas, textos dentro dos limites (`LIMITS`). Completa `notes` (vazio) e `keyGoals` (lista vazia) que faltarem. Qualquer outra coisa
gera um erro em português, que a tela de Ajustes mostra.

Os mesmos limites estão no `maxLength` dos campos, então o usuário não consegue digitar algo que o servidor recusaria.

## Dados da versão antiga

Antes do banco, tudo ficava no `localStorage`, na chave `loop:v1`. Se essa chave ainda existir no aparelho,
o componente `LegacyData` oferece **enviar para o servidor** (só quando o servidor ainda está vazio) ou
**baixar o arquivo** e depois apagá-la. Nada é misturado automaticamente.
