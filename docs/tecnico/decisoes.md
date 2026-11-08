# Decisões de projeto

Registro curto do que foi decidido e por quê, para não reabrir a discussão sem motivo novo.

### Next.js com export estático, sem back-end
**Por quê:** é o framework que o autor vai estudar (curso de Next.js na Origamid), e o MVP não precisa de servidor:
os dados são pessoais e cabem no aparelho. **Custo:** sem sincronização entre aparelhos; o backup em JSON cobre isso por enquanto.

### Tudo em Docker
**Por quê:** nada instalado na máquina de desenvolvimento. **Custo:** primeira instalação mais lenta, a pasta `node_modules/` vazia
de ponto de montagem e a rede `host` (ver [Ambiente](ambiente.md#por-que-network_mode-host)).

### `localStorage` em vez de IndexedDB
**Por quê:** os dados de um ano inteiro têm poucos KB; a API é síncrona e simples. **Quando rever:** se entrar foto, anexo ou
anos de histórico com muitos hábitos.

### Store externo com `useSyncExternalStore`, sem biblioteca
**Por quê:** React puro (material de estudo), sem efeito colateral na renderização e sem erro de hidratação. Ver [Estado](estado.md).

### Tela "Hoje" separada da roda
**Por quê:** no celular as casas internas da roda têm cerca de 9 px. O uso diário precisa de botões grandes; a roda fica para
visualizar e corrigir dias passados.

### Roda de 270° com o hábito 1 por fora
**Por quê:** fidelidade ao quadro de papel que inspirou o app; o quarto livre guarda os nomes dos hábitos.

### Máximo de 8 hábitos e 5 metas chave
**Por quê:** os mesmos limites do quadro; mais que isso não cabe legível na roda de um celular.

### ✗ e vazio contam igual na porcentagem
**Por quê:** a métrica é "quantos dias fiz". O ✗ é um registro para o próprio usuário, não um peso diferente na conta.

### Ícones gerados por rotas `.png`
**Por quê:** evitar ferramentas de imagem fora do container e o MIME errado dos ícones sem extensão. Ver [PWA](pwa.md).
