# Perguntas frequentes

??? question "Preciso de internet?"
    Para marcar, sim: cada marcação é gravada no servidor. Sem internet, o app abre e mostra os dados da última
    vez (aparece "Sem conexão · só leitura" no topo), mas não deixa mudar nada.

??? question "Onde ficam meus dados?"
    Num banco de dados no servidor do Loop, protegido pelo seu login. A senha é guardada só como hash (argon2),
    nunca em texto. O [backup](ajustes.md#backup) é uma cópia extra, em arquivo, que fica com você.

??? question "Abri no computador e não aparecem os hábitos do celular. Por quê?"
    Confira se entrou com o mesmo e-mail. Os dados são os mesmos em qualquer aparelho; se o outro estava aberto,
    eles se atualizam quando você volta para o app.

??? question "Esqueci a senha"
    Não há "esqueci a senha" pela tela. Quem administra o servidor troca a senha com o comando
    `node scripts/set-user.mjs <email>` (ver a documentação técnica).

??? question "Apareceu um aviso de \"dados da versão antiga\""
    Este aparelho usou o Loop antes do login, quando tudo ficava só no navegador. Veja
    [Dados da versão antiga](ajustes.md#dados-da-versao-antiga).

??? question "Esqueci de marcar ontem. Dá para marcar depois?"
    Dá. Na aba **Mês**, toque no dia e marque. Só os dias futuros ficam bloqueados.

??? question "Por que não consigo marcar amanhã?"
    De propósito: o quadro registra o que **aconteceu**. Dias futuros ficam bloqueados.

??? question "Qual a diferença entre deixar em branco e marcar ✗?"
    Na porcentagem, nenhuma: os dois contam como não feito. O ✗ é um registro honesto de que você decidiu não fazer
    ou não conseguiu; o branco pode ser só esquecimento de marcar.

??? question "Posso ter mais de 8 hábitos?"
    Não. É o limite do quadro original, e acima disso a roda fica pequena demais para ler no celular.
    Se tem mais de 8, talvez valha escolher os que realmente importam neste mês.

??? question "A virada do mês é automática?"
    Sim. No dia 1 o app já mostra o mês novo com a mesma lista de hábitos do mês anterior, com a roda zerada.
