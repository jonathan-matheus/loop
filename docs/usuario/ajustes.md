# Ajustes e backup

## Hábitos do mês

![Ajustes](../img/ajustes.png){ .tela width="520" }

A lista vale para o mês mostrado no topo (use **‹ ›** para trocar). O que dá para fazer:

| Ação | Como |
|---|---|
| Adicionar | Digite e toque em **Adicionar**, ou toque numa sugestão. Máximo de 8 |
| Renomear | Toque no nome e edite. Salva sozinho |
| Mudar a ordem | **↑** e **↓**. O primeiro é o anel de fora |
| Remover | **✕** e depois **Apagar?** para confirmar |

!!! warning "Remover apaga as marcações daquele hábito no mês"
    As marcações do hábito removido **naquele mês** são apagadas. Os outros meses não mudam.

!!! info "Mudar no meio do mês"
    Um hábito novo conta a partir do dia em que foi criado: os dias anteriores ficam apagados e não entram na porcentagem.

    Os meses seguintes que você ainda não usou herdam a lista mais recente. Para começar um mês com outra lista,
    vá até ele com **›** e ajuste antes de marcar.

## Frase do rodapé

A frase sobre disciplina aparece embaixo do quadro e na imagem exportada. Escreva a sua ou deixe em branco para esconder.

## Imagem para redes sociais

Aqui você escolhe como fica a imagem do botão **Exportar imagem**. A prévia usa os seus dados de verdade e muda na
hora; o botão **Mês | Semana** em cima dela troca o que aparece na prévia, e **Exportar agora** já gera o arquivo.

**Modelos prontos**

| Modelo | Visual | Inspirado em |
|---|---|---|
| **Quadro** | fundo branco, letra de marcador, barras escuras | o quadro de papel original |
| **Noite** | fundo escuro, número grande em verde-limão, cartões arredondados | os cards de treino (Strava e afins) |
| **Vibrante** | laranja chapado, letra condensada enorme, % num círculo amarelo | as retrospectivas tipo Spotify Wrapped |
| **Editorial** | papel creme, serifa itálica, linhas finas e moldura | capa de revista |
| **Pastel** | lilás, menta e pêssego, cartões arredondados | posts de bem-estar |
| **Terminal** | fundo preto, letra monoespaçada, verde de terminal | a tela de quem programa |

**Modelos com a sua foto de fundo**

Inspirados no post que o corredor faz quando termina a prova: a foto dele com os números por cima.

| Modelo | Como fica |
|---|---|
| **Foto · Treino** | a foto inteira, um degradê escuro embaixo e os números grandes: a % cumprida, dias completos, melhor sequência e marcações, com a roda pequena ao lado |
| **Foto · Roda** | a foto escurecida e a roda grande no meio, "de vidro" (as casas vazias são transparentes), com os números embaixo |
| **Foto · Adesivo** | a foto quase sem filtro e um adesivo pequeno num canto: a roda, a % e o mês, como o adesivo de estatísticas do Strava |

- **Escolher foto** abre a galeria (no celular) ou os arquivos (no computador). **Trocar foto** e **Remover foto**
  fazem o que dizem.
- **Zoom** e **posição** (horizontal e vertical) enquadram a foto; **Escurecer** deixa o texto branco legível em foto
  clara. No Adesivo, escolha **onde fica o adesivo** (um dos quatro cantos).
- Sem foto, o modelo usa um degradê da cor de fundo.
- Nos modelos com foto, Observações, Metas e Resumo da semana não aparecem: o foco são os números.

!!! info "A foto fica só no aparelho"
    A foto não vai para o servidor nem para o backup: fica guardada no navegador deste aparelho. Ao escolher, ela é
    reduzida (até 2160 px) e os dados da câmera, como a localização, são descartados. Em outro aparelho, escolha a
    foto de novo.

**Formato**

- **Feed 4:5** (1080 × 1350): post normal do Instagram. O conteúdo fica longe das bordas, porque a grade do perfil
  corta as laterais.
- **Stories 9:16** (1080 × 1920): Stories e Reels. Os 250 px de cima e de baixo ficam livres, onde o Instagram desenha
  a barra do perfil e o campo de resposta.
- **Quadrado 1:1** (1080 × 1080): cabe menos texto embaixo da roda (as metas que sobram viram "+ N metas").

**Personalizar**

- **Cores:** fundo, texto, destaque, feito e falhou. As outras (casas vazias, dias futuros, linhas) saem dessas.
  **Voltar às cores do modelo** desfaz. Trocar de modelo também volta às cores dele.
- **Título:** em branco, é automático ("Dezembro 2026", "Semana 50"). Escreva algo como "Meu dezembro" para trocar.
- **Assinatura:** o seu @ no rodapé da imagem.
- **Mostrar na imagem:** liga e desliga a % em destaque, as Observações, as Metas chave, o Resumo da semana, a frase e
  a assinatura. Sem nada embaixo, a roda cresce.
- **Restaurar o padrão** volta ao Quadro, no feed, com tudo visível.

A escolha fica salva na sua conta: vale no celular e no computador e vai junto no backup.

## Backup

Os dados ficam salvos no **servidor do Loop**, então trocar de celular ou limpar o navegador não apaga nada:
basta entrar de novo com o seu e-mail e senha. O backup é uma cópia extra, guardada por você.

- **Exportar backup (.json)** baixa um arquivo `loop-backup-AAAA-MM-DD.json` com tudo: meses, hábitos, marcações,
  observações, metas e a frase. Guarde no Google Drive, no e-mail ou onde preferir.
- **Importar backup** lê esse arquivo, mostra quantos meses ele tem e pede confirmação. Confirmando, **substitui tudo**
  o que está no servidor pelo conteúdo do backup. Se o arquivo não for um backup do Loop, ou estiver com algum dado
  errado, aparece o motivo e nada é alterado.

### Dados da versão antiga

Se este aparelho usou o Loop antes do login, aparece um aviso no topo. Com o servidor ainda vazio, toque em
**Enviar para o servidor**. Se o servidor já tiver dados, nada é misturado: baixe o arquivo e, se quiser,
importe-o aqui.

## Conta

Mostra o e-mail com que você entrou e o botão **Sair**. Sair encerra a sessão neste aparelho e apaga a cópia local.
