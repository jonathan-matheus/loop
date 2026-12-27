---
hide:
  - navigation
---

# Loop

**O Loop transforma o quadro de papel "Planejamento mensal" num app de celular.**

Cada **fatia** da roda é um dia do mês e cada **anel** é um hábito. Você marca o que fez e a casa fica
<span class="feito">verde</span>; o que ficar sem marcação vira <span class="falhou">vermelho</span> quando o dia termina. Ao longo do mês a roda vai
se fechando, e você vê de longe onde a disciplina segurou e onde escapou.

![A roda do mês exportada como imagem](img/export.png){ .tela width="420" }

<div class="grid cards" markdown>

-   :material-account: **Guia do usuário**

    ---

    Para quem vai **usar** o app: instalar no celular, criar os hábitos, marcar o dia, ler o histórico e fazer backup.

    [:octicons-arrow-right-24: Começar](usuario/index.md)

-   :material-code-tags: **Documentação técnica**

    ---

    Para quem vai **manter ou estudar** o código: Docker, arquitetura, modelo de dados, a matemática da roda, PWA e publicação.

    [:octicons-arrow-right-24: Ver o código por dentro](tecnico/index.md)

</div>

## Em resumo

| | |
|---|---|
| **O que é** | Rastreador de hábitos mensal, inspirado num quadro branco mostrado num reel do Instagram |
| **Onde roda** | No navegador do celular ou do computador; pode ser instalado como app (PWA) e abre sem internet (só leitura) |
| **Seus dados** | Num banco de dados (PostgreSQL) no servidor, com login por e-mail e senha. Backup em arquivo a qualquer momento |
| **Feito com** | Next.js 16, React 19, TypeScript e Tailwind CSS, tudo rodando em Docker |
