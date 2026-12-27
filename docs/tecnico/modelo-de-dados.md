# Modelo de dados

Definido em `lib/types.ts`. É o formato que a API devolve (`GET /api/data`), o do arquivo de backup e o que o reducer manipula.
No banco, ele é dividido em tabelas (ver [Banco de dados, API e login](banco-e-api.md#tabelas)).

```ts
type Mark = "done" | "fail";
type GoalStatus = Mark | "none";

type Habit = { id: string; name: string; since?: string };   // since = dia da criação, "AAAA-MM-DD"
type KeyGoal = { text: string; status: GoalStatus };

type MonthData = {
  habits: Habit[];                               // 1 a 8; índice 0 = anel de fora
  marks: Record<string, Record<number, Mark>>;   // habitId → dia (1-31) → marca
  notes: string;                                 // "Observações"
  keyGoals: KeyGoal[];                           // 0 a 20, na ordem da tela
};

type AppData = {
  version: 1;
  motto: string;                                 // frase do rodapé
  months: Record<string, MonthData>;             // chave "AAAA-MM"
};
```

## Exemplo

```json
{
  "version": 1,
  "motto": "A disciplina não se importa como você se sente…",
  "months": {
    "2026-11": {
      "habits": [
        { "id": "mh7k2x9a1b2c", "name": "Duolingo" },
        { "id": "mh7k2xb3d4e5", "name": "Origamid" }
      ],
      "marks": {
        "mh7k2x9a1b2c": { "1": "done", "2": "done", "3": "fail" },
        "mh7k2xb3d4e5": { "1": "done" }
      },
      "notes": "Terminei o módulo 2 de HTML",
      "keyGoals": [
        { "text": "Parcial 1", "status": "done" },
        { "text": "", "status": "none" },
        { "text": "", "status": "none" },
        { "text": "", "status": "none" },
        { "text": "", "status": "none" }
      ]
    }
  }
}
```

## Regras

- **Casa vazia não é guardada.** Apagar uma marcação remove a chave do dia.
- **Ids de hábito** são gerados por `newId()` (`Date.now()` em base 36 + aleatório). Não usa `crypto.randomUUID()`
  porque ele só existe em contexto seguro (HTTPS/localhost), e o app pode ser aberto pelo IP na rede local.
- **Um mês novo herda a lista**, com os **mesmos ids**, do último mês anterior que existir (`resolveMonth`).
  Isso permite que a sequência de um hábito atravesse a virada do mês.
- **Ler não grava.** `resolveMonth` devolve um mês "virtual" quando ele ainda não existe; o mês só entra em
  `months` na primeira ação que o altera. Navegar por meses futuros não suja os dados.

## Fechamento dos dias

A ação `closeDays { today }` (`closeDays` em `lib/model.ts`) grava `"fail"` em todo dia anterior a `today` que ficou sem
marcação. O navegador a envia depois de carregar os dados, se houver algo a fechar, e à meia-noite, se o app estiver aberto.

- **Não há tarefa agendada no servidor:** só o aparelho sabe o fuso do usuário. Outro cliente da API vê os dias ainda
  vazios até o app ser aberto.
- **Pode repetir sem efeito:** sem nada a fechar, devolve o mesmo objeto e nada é enviado.
- **Meses:** fecha os já usados e os que passaram desde o último deles. Depois de mais de 12 meses sem uso, os meses vazios
  ficam de fora.
- **`since`:** dias antes da criação não são fechados nem contam na porcentagem (`isExpected`), a não ser que tenham sido
  marcados à mão. Sem `since` (hábitos de antes desta versão), todos os dias contam.
- **Relógio adiantado:** a API recusa com `400` uma data que ainda não chegou em nenhum fuso.

## Datas

`lib/dates.ts` trabalha com strings, sem fuso horário:

| Função | Exemplo |
|---|---|
| `monthKey(2026, 11)` | `"2026-11"` |
| `daysInMonth("2027-02")` | `28` (usa o "dia 0" do mês seguinte) |
| `addMonths("2026-12", 1)` | `"2027-01"` |
| `isoToday()` | `"2026-11-07"`, no fuso do aparelho |
| `elapsedDays(key, hoje)` | mês passado: todos os dias; mês atual: até hoje; futuro: 0 |

## Estatísticas (`lib/stats.ts`)

- **Taxa** de um hábito = feitos ÷ dias já passados desde a criação dele. Hoje entra na conta.
- **Taxa do mês** = soma dos feitos ÷ soma dos dias que contam de cada hábito.
- **Sequência** (`streak`): anda para trás a partir de hoje enquanto houver `"done"`, atravessando meses que existam.
  Se hoje ainda não tem marcação, começa de ontem (o dia não acabou).

## Versão e migração

O campo `version: 1` existe para migrações futuras. Se o formato mudar, a ideia é: nova chave (`loop:v2`), uma função que
converte `v1 → v2` ao carregar, e `validateBackup` aceitando as duas versões.
