# Tela Mês e semana

É o quadro inteiro: a roda, as Observações, as Metas chave e a frase sobre disciplina. O botão **Mês | Semana**,
no alto, troca a roda entre o mês inteiro e a semana (veja [Roda da semana](#roda-da-semana)).

![Tela Mês](../img/mes.png){ .tela }

## Como ler a roda

- **Cada fatia é um dia.** O dia 1 fica no alto (posição de meio-dia) e os dias seguem no sentido do relógio.
- **Cada anel é um hábito.** Os nomes ficam no canto de cima, à esquerda, na mesma altura do anel. O hábito 1 é o anel de fora.
- **Cores:** <span class="feito">verde</span> = feito, <span class="falhou">vermelho</span> = falhou, branco = hoje, ainda não marcado.
- **Casas apagadas em dias que já passaram:** o hábito ainda não existia. Não contam na porcentagem.
- **Dias futuros** aparecem apagados e não aceitam marcação.
- **Hoje** tem a fatia contornada.
- No meio da roda ficam o mês e o ano.

O número no alto da tela mostra quanto do mês você cumpriu, por exemplo **77% cumprido · 27 de 35 marcações**.

## Marcar ou corrigir um dia

=== "No celular"

    Toque em qualquer ponto da fatia do dia (ou no número do dia). Abre uma janela com todos os hábitos daquele dia;
    toque em **✓** ou **✗** em cada um. Em dias que já passaram não existe casa vazia: tirar o **✓** vira **✗**.
    Feche no **Fechar** ou tocando fora da janela.

    ![Janela de um dia](../img/dia.png){ .tela width="420" }

=== "No computador"

    Clique direto na casa (hábito × dia): em dias passados, cada clique troca entre ✓ e ✗; hoje, também passa pelo vazio.
    Clicar no **número do dia** abre a mesma janela do celular. A tecla ++esc++ fecha a janela.

## Trocar de mês

Use **‹** e **›** ao lado do nome do mês. Quando você não está no mês atual, aparece o botão **Hoje** para voltar.

Um mês que você ainda não usou já aparece com a **mesma lista de hábitos do mês anterior**, como quando você
reescreve a lista no quadro. Nada é salvo até você marcar alguma coisa nele.

## Observações

Campo livre para os resultados do mês. Na imagem do modelo **Quadro**, eles saem em verde, como no quadro de papel. Exemplos: "Emagreci 3 kg", "Terminei o curso de HTML".

## Metas chave

As metas do mês, quantas você quiser (até 20). Só existem na roda do mês; a semana não tem metas.

- **Adicionar:** toque em **+ Adicionar meta** e escreva. Salva sozinho enquanto você digita. Na última meta, **Enter**
  já abre a próxima.
- **Marcar o resultado:** toque no círculo ao lado da meta: **—** (sem resultado) → <span class="feito">✓ cumprida</span> →
  <span class="falhou">✗ não cumprida</span> → **—**. Ele só fica ativo depois que a meta tem texto.
- **Remover:** toque no **×** da linha. Se a meta tem texto, o botão vira **Remover?**: toque de novo em até 6
  segundos para confirmar.

Embaixo do painel aparece quantas metas foram cumpridas. Cada mês tem as próprias metas: um mês novo começa sem
nenhuma. Na imagem exportada, as metas aparecem uma por linha (até 5; passando disso, "+ N metas").

## Exportar imagem

O botão **Exportar imagem** gera uma figura do quadro para postar nas redes sociais, no modelo e no formato escolhidos
em [Ajustes → Imagem para redes sociais](ajustes.md#imagem-para-redes-sociais). O padrão é o modelo **Quadro**, no
tamanho de post do Instagram (1080 × 1350):

![Imagem exportada](../img/export.png){ .tela width="360" }

- **No celular** abre a janela de compartilhar: mande direto para o Instagram, o WhatsApp ou salve nas fotos.
- **No computador** baixa o arquivo `loop-AAAA-MM.png`.
- As cores são as do modelo (ou as suas), não as do app: o modo escuro do app não muda a imagem.
- O botão fica desligado enquanto o mês não tiver hábitos.

## Roda da semana

Toque em **Semana** no botão **Mês | Semana**. A roda é a mesma, só que com **7 fatias, de segunda a domingo**:

- Em cima de cada número aparece o dia da semana (SEG, TER…). No meio ficam o número da semana no ano
  (ex.: **SEMANA 50**), as datas e o ano.
- Marque e corrija do mesmo jeito que no mês: toque na fatia (no celular abre a janela do dia).
- **‹ ›** muda de semana; **Hoje** volta para a semana atual.
- À direita, no lugar de Observações e Metas (que são do mês), fica o **Resumo da semana**: quantos dias você fez
  cada hábito, a % e quantos dias foram completos (todos os hábitos feitos).
- O topo mostra o % cumprido da semana, contando só os dias até hoje.

O app lembra qual roda você usou por último. Na tela **Hoje** há dois atalhos: **Roda da semana** e **Roda do mês**.

!!! info "Semana que atravessa o mês"
    Uma semana como 30/nov a 6/dez usa a lista de hábitos de cada mês. Um hábito que só começou em dezembro aparece
    com a fatia de novembro apagada (não existia) e não conta na % daquele dia.

!!! tip "Exportar imagem da semana"
    Com a roda da semana aberta, **Exportar imagem** gera o quadro da semana (1080 × 1350): "PLANEJAMENTO SEMANAL",
    a roda de 7 fatias e o **Resumo da semana** (% de cada hábito, % cumprido e dias completos), com a frase embaixo.
    O arquivo se chama `loop-semana-AAAA-WNN.png` (ex.: `loop-semana-2026-W50.png`).

