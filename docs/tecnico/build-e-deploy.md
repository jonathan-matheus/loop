# Build e publicação

## Build

```bash
docker compose run --rm dev npm run build
```

Com `output: "export"` no `next.config.ts`, o Next gera a pasta `out/` com HTML, JS, CSS, manifest e ícones.
Qualquer servidor de arquivos estáticos serve o app.

Limitações do export estático (não usadas no projeto): rotas dinâmicas sem `generateStaticParams`, Server Actions,
`cookies()`, rewrites/redirects/headers no `next.config`, `next/image` com o loader padrão (por isso `images.unoptimized`).

## Prévia de produção

```bash
docker compose --profile prod up --build prod   # http://localhost:8080
```

Para testar o modo offline: abra o app, espere alguns segundos (o service worker instala), pare o container com
`docker compose stop prod` e recarregue a página.

## Publicar

!!! info "Ainda não publicado"
    A publicação é uma decisão do dono do projeto, porque deixa o código e o app públicos.

Caminho recomendado, sem instalar nada na máquina:

1. Criar um repositório no GitHub e enviar o código (`git push`).
2. Na Vercel, **Add New → Project**, importar o repositório. A Vercel detecta Next.js e roda o build na nuvem.
3. Cada `git push` na `main` publica uma versão nova; cada pull request ganha uma prévia.

Alternativas: GitHub Pages, Netlify ou Cloudflare Pages, publicando a pasta `out/`.

## Documentação

```bash
docker compose --profile docs up docs                       # ao vivo, http://localhost:8100
docker compose --profile docs run --rm docs build --strict  # gera site/
```

O `--strict` transforma em erro qualquer link quebrado ou página fora do `nav`. A pasta `site/` pode ser publicada
no GitHub Pages (`mkdocs gh-deploy`, também pelo container) ou em qualquer host estático.
