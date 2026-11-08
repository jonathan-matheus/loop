# Estado e persistência

Duas peças, separadas de propósito:

| Arquivo | O que tem | Depende do navegador? |
|---|---|---|
| `lib/model.ts` | O **reducer**: funções puras que recebem o estado e uma ação e devolvem o novo estado | Não, dá para testar em Node |
| `lib/store.ts` | O **store**: guarda o estado em memória, grava no `localStorage` e avisa o React | Sim |

## Ações

Toda mudança de dados passa por `dispatch(ação)`. Não existe outro caminho para alterar o estado.

| Ação | Efeito |
|---|---|
| `cycleMark` | vazio → `done` → `fail` → vazio, para um hábito num dia |
| `setMark` | define a marca (ou `null` para apagar). Usada no `DaySheet` |
| `setNotes` | texto das Observações |
| `setGoalText` / `cycleGoal` | texto e status (`none` → `done` → `fail`) de uma Meta chave |
| `addHabit` | adiciona com `newId()`; ignora nome vazio e o 9º hábito |
| `renameHabit` / `moveHabit` | renomeia; troca de posição com o vizinho |
| `removeHabit` | tira da lista e apaga as marcações daquele hábito **no mês** |
| `setMotto` | frase do rodapé |
| `replaceAll` | troca tudo (importar backup) |

Todas as ações de mês usam o helper `withMonth`, que resolve o mês (herdando a lista, se preciso), aplica a mudança
e devolve um novo `AppData`, sem mutar o anterior.

## O store

```ts
let current: AppData | null = null;          // estado em memória
const listeners = new Set<() => void>();

export function dispatch(action: Action) {
  current = reducer(getSnapshot(), action);
  save(current);                             // localStorage.setItem("loop:v1", …)
  emit();                                    // re-render de quem usa useData()
}

export function useData(): AppData | null {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}
```

Por que `useSyncExternalStore` e não Context + `useReducer` com `useEffect`:

- O `localStorage` é um **armazenamento externo** ao React; esse hook foi feito exatamente para isso.
- Evita o padrão "carregar no `useEffect` e chamar `setState`", que as regras novas do lint
  (`react-hooks/set-state-in-effect`) apontam como problema.
- O terceiro argumento (`() => null`) resolve a hidratação: no servidor e na hidratação o valor é `null`.

Outros detalhes:

- `getSnapshot` carrega do `localStorage` **uma vez** e depois devolve sempre a mesma referência, até o próximo `dispatch`.
- Se o JSON estiver corrompido ou o armazenamento bloqueado (modo privado), o app começa vazio em vez de quebrar.
- O evento `storage` recarrega os dados quando **outra aba** do mesmo app muda alguma coisa.

## Outros hooks

| Hook | Devolve | Observação |
|---|---|---|
| `useToday()` | `"AAAA-MM-DD"` (ou `""` no servidor) | Revalida a cada minuto e quando o app volta ao primeiro plano, para a virada do dia funcionar com o app aberto |
| `useViewKey()` | mês mostrado em Mês, Ajustes e Histórico | Compartilhado entre as telas; o padrão é o mês atual. Muda com `setViewKey()` |

## Backup

`validateBackup(raw)` aceita um objeto com `version: 1` e `months` em que cada chave é `AAAA-MM` e cada mês tem
`habits` (array) e `marks` (objeto). Completa `notes` e `keyGoals` que estiverem faltando. Qualquer outra coisa
gera um erro com mensagem em português, que a tela de Ajustes mostra.
