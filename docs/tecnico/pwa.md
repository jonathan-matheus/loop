# PWA e modo offline

## Manifest

`app/manifest.ts` gera `/manifest.webmanifest` no build (`dynamic = "force-static"`): nome "Loop", `display: standalone`,
`start_url: /`, cores do quadro e ícones de 192 e 512 px (o de 512 também como `maskable`).

## Ícones gerados no build

O ícone é o logo vermelho do Loop sobre o fundo claro do app. Os PNGs não estão no repositório: são gerados pelo `ImageResponse` do Next a partir do SVG de `lib/iconSvg.ts`.

| Rota | Tamanho | Uso |
|---|---|---|
| `public/favicon.svg` | vetor | favicon: logo vermelho, sem fundo, mais claro no modo escuro (único que está no repositório) |
| `app/pwa-192.png/route.tsx` | 192 | manifest, favicon de reserva |
| `app/pwa-512.png/route.tsx` | 512 | manifest (inclusive `maskable`) |
| `app/apple-touch-icon.png/route.tsx` | 180 | iPhone |

!!! note "Por que não `app/icon.tsx`"
    Os ícones da convenção `icon`/`apple-icon` saem no export sem extensão (`/icon`), e o servidor estático os serve
    como `application/octet-stream`. Rotas com nome terminado em `.png` resolvem isso.

## Service worker (`public/sw.js`)

Registrado por `components/ServiceWorker.tsx` **só em produção** (`NODE_ENV === "production"`), para não atrapalhar o hot reload.

| Momento | O que faz |
|---|---|
| `install` | Baixa as 4 páginas (ignora as que redirecionam para `/login`), procura no HTML todos os `/_next/static/...` (JS, CSS, fontes) e guarda tudo no cache. Assim o app funciona offline **logo depois da primeira visita** |
| `activate` | Apaga caches de versões antigas e assume as abas abertas (`clients.claim`) |
| navegação | **Rede primeiro**: tenta buscar a página nova; offline, usa a cópia do cache. Só guarda respostas `200` que não foram redirecionadas, e nunca o `/login` |
| `/api/*` | **Nunca** passa pelo cache do service worker: os dados vêm sempre do servidor (a cópia offline fica no store, em `loop:cache`) |
| demais arquivos | **Cache primeiro**: os arquivos de `/_next/static` têm hash no nome, então nunca mudam |

!!! warning "Ao mudar o service worker, troque a versão do cache"
    `const CACHE = "loop-v6";`. Mudar o nome faz o `activate` limpar o cache antigo.

## Requisitos para instalar

- Servido por **HTTPS** (ou `localhost`).
- Manifest válido com ícones de 192 e 512.
- Service worker controlando a página.

Pelo IP na rede local (`http://192.168.x.x:3110`) o app abre, mas não instala nem registra o service worker.
