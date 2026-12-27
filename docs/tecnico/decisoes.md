# Decisões de projeto

Registro curto do que foi decidido e por quê, para não reabrir a discussão sem motivo novo.

### Subdomínio público com HTTPS, no lugar do túnel SSH (dez/2026)
**Por quê:** usar e instalar o Loop no celular, que não tem o túnel. O Caddy que já atendia outros sites da VPS cuida do
HTTPS. **Escolhido em vez de** uma VPN, que exigiria um app a mais em cada aparelho. **Custo:** a tela de login fica
exposta; por isso há limite de tentativas, limite de tamanho das requisições, rede separada dos outros sites e limite
de memória. O segundo fator no login é o próximo passo. Ver [Subdomínio e HTTPS](build-e-deploy.md#subdominio-e-https).

### PostgreSQL, com o servidor como fonte única (dez/2026)
**Por quê:** ter backup de verdade e, no futuro, sincronizar com outros apps e aparelhos. PostgreSQL é o padrão de
mercado e o mesmo banco que já roda na VPS. **Escolhido em vez de** offline-first com sincronização: mais simples,
sem conflitos para resolver. **Custo:** sem internet o app só mostra os dados (não marca).

### API dentro do Next.js (route handlers)
**Por quê:** um container só para o app; a API REST serve às telas e a outros apps. **Escolhido em vez de** uma API
separada (Hono/Fastify), que teria mais peças para manter.

### Um usuário, com login por e-mail e senha
**Por quê:** o app é pessoal, mas os dados agora ficam num servidor na internet. Todas as tabelas já têm `user_id`
para virar multiusuário sem migração dolorosa. Não há cadastro pela tela: o usuário é criado por script.

### O mesmo reducer no navegador e no servidor
**Por quê:** a regra de negócio fica num lugar só; a tela atualiza na hora e o servidor chega ao mesmo resultado.
Por isso o id de um hábito novo nasce no navegador e vai dentro da ação.

### ~~Next.js com export estático, sem back-end~~ (substituída em dez/2026)
Valeu no MVP: os dados eram pessoais e cabiam no aparelho. Substituída pela versão com banco, acima.

### Tudo em Docker
**Por quê:** nada instalado na máquina de desenvolvimento. **Custo:** primeira instalação mais lenta, a pasta `node_modules/` vazia
de ponto de montagem e a rede `host` (ver [Ambiente](ambiente.md#por-que-network_mode-host)).

### `localStorage` só como cópia para ver offline
**Por quê:** os dados de um ano inteiro têm poucos KB; a API é síncrona e simples. Desde a versão com banco, guarda apenas
a última cópia vinda do servidor (`loop:cache`), nunca a versão oficial.

### Store externo com `useSyncExternalStore`, sem biblioteca
**Por quê:** React puro (material de estudo), sem efeito colateral na renderização e sem erro de hidratação. Ver [Estado](estado.md).

### Visual inspirado no Todoist (dez/2026)
**Por quê:** pedido do usuário; o app ficou mais leve que a cópia do quadro de papel. As cores são variáveis em
`app/globals.css`: `--accent` (tomate) é só para ações e menu; `--done` e `--fail` são só para marcações.
A fonte é a Inter, livre, no lugar da Graphik do Todoist, que é paga. O quadro de papel continua no modelo **Quadro**
da imagem exportada.

### Tela "Hoje" separada da roda
**Por quê:** no celular as casas internas da roda têm cerca de 9 px. O uso diário precisa de botões grandes; a roda fica para
visualizar e corrigir dias passados.

### Roda de 270° com o hábito 1 por fora
**Por quê:** fidelidade ao quadro de papel que inspirou o app; o quarto livre guarda os nomes dos hábitos.

### Máximo de 8 hábitos; metas chave livres (até 20)
**Por quê:** 8 hábitos é o que cabe legível na roda de um celular. As metas ficam fora da roda, então a quantidade
é livre (pedido de 13/12/2026, v0.6.0); o teto de 20 só protege o banco. As ações de meta usam o índice, o que é
seguro porque o store envia o texto pendente antes de qualquer outra ação (a ordem se mantém).

### ✗ e vazio contam igual na porcentagem
**Por quê:** a métrica é "quantos dias fiz". Desde que o dia fecha sozinho, só o dia de hoje pode ter casa vazia.

### O dia fecha no aparelho, sem tarefa agendada no servidor (dez/2026)
**Por quê:** só o aparelho sabe o fuso do usuário, e o resultado é o mesmo quando o app abre. **Escolhido em vez de** um
cron no servidor, que precisaria guardar o fuso de cada usuário. **Custo:** outro cliente da API vê os dias ainda vazios
até o app ser aberto. Ver [Fechamento dos dias](modelo-de-dados.md#fechamento-dos-dias).

### Ícones gerados por rotas `.png`
**Por quê:** evitar ferramentas de imagem fora do container e o MIME errado dos ícones sem extensão. Ver [PWA](pwa.md).
