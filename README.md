# Loop · monthly habit wheel

A habit tracker that turns a paper "monthly planning" whiteboard into a phone app.
Each **slice** of the wheel is a day of the month and each **ring** is a habit:
green means done, red means missed. Next to the wheel there is a free-text
**Observations** box and five **Key goals** (✓ / ✗ / —).

- **Today**: one big button per habit, tap to cycle — → ✓ → ✗.
- **Share image**: Ajustes → "Imagem para redes sociais": 6 templates (Quadro, Noite, Vibrante, Editorial, Pastel, Terminal) plus 3 over your own photo (Treino, Roda, Adesivo — the photo stays on the device), feed 4:5 / stories 9:16 / square, custom colors, title, handle and visible blocks, with live preview.
- **Week**: the same wheel for one week (7 slices, Monday to Sunday), switched with **Mês | Semana**; weekly summary per habit.
- **Month**: the wheel (day 1 at 12 o'clock, 270° clockwise, up to 8 habits), observations, key goals and a motto. Export the board as a 1080×1350 PNG (share sheet on phones).
- **History**: completion per month and per habit, plus current streaks.
- **Settings**: habits of the month (a new month inherits last month's list), motto, JSON backup/restore.

Data lives in **PostgreSQL**, behind a small REST API inside the same Next.js app,
with e-mail/password login (one user for now; every table already has `user_id`).
It is an installable PWA that opens offline in read-only mode.

## Stack

Next.js 16 (App Router, route handlers, `standalone` output) · React 19 · TypeScript ·
Tailwind CSS 4 · PostgreSQL 18 · Drizzle ORM · zod · argon2id · Vitest.

- The same pure reducer (`lib/model.ts`) runs in the browser (instant UI) and on the
  server (`lib/server/repo.ts`, inside a transaction that locks the user's row).
- Every request is validated with zod (`lib/validation.ts`); messages in Portuguese.
- Sessions: random token in an `HttpOnly`/`SameSite=Lax` cookie, only its SHA-256 in the
  database; login rate limit; same-origin check on every write; CSP and security headers.
- The wheel is SVG generated from polar geometry (`lib/geometry.ts`); the PNG export
  reuses the same paths via `Path2D`.

## Running (Docker only, nothing installed on the host)

First time:

```bash
cp .env.example .env    # then set POSTGRES_PASSWORD (e.g. openssl rand -hex 24)
docker compose run --rm dev npm install                    # also turns on the pre-commit hook (tests + lint)
docker compose up -d dev                                       # database + dev server; migrations run on start
docker compose exec dev npm run user:set -- you@example.com    # create your user (asks for the password)
```

| Task | Command |
|---|---|
| Dev server (+ PostgreSQL) | `docker compose up dev` → http://localhost:3110 |
| Tests (Vitest, uses the real database) | `docker compose run --rm dev npm test` |
| Lint / build | `docker compose run --rm dev npm run lint` · `docker compose run --rm dev npm run build` |
| New migration after editing `lib/server/schema.ts` | `docker compose run --rm --no-deps dev npm run db:generate` |
| Create user / change password | `docker compose run --rm dev npm run user:set -- you@example.com` |
| Add a package | `docker compose run --rm dev npm install <package>` |
| Production preview (Node standalone, read-only container) | `docker compose --profile prod up --build prod` → http://localhost:8080 |
| Documentation (MkDocs, live) | `docker compose --profile docs up docs` → http://localhost:8100 |
| Documentation (static build into `site/`) | `docker compose --profile docs run --rm docs build --strict` |
| Stop everything | `docker compose --profile prod --profile docs down` |

Notes:

- `node_modules` lives in a Docker volume. Docker leaves an empty, root-owned
  `node_modules/` folder in the project as the mount point; it is git-ignored.
- Every service (and the image build) uses host networking: on Fedora, firewalld
  resets connections through Docker's bridge. PostgreSQL and the production preview
  listen on 127.0.0.1 only. Ports are set in `.env`.
- Installing the PWA needs HTTPS (or localhost).

## Documentation

Full documentation (in Portuguese) lives in `docs/` and is built with MkDocs + Material:
a **user guide** (install, daily use, history, backup, FAQ) and **technical docs**
(Docker setup, architecture, database/API/login, data model, state, wheel geometry,
PNG export, PWA, build/deploy, tests and design decisions).

## Project layout

```
app/          routes: / (today), /mes (month or week wheel), /historico, /ajustes, /login, manifest, icons
app/api/      REST API: auth/{login,logout,me}, data, actions, backup
components/   screens, HabitWheel (SVG), DaySheet, board panels, sync badge
lib/          types, dates, geometry, stats, reducer, validation, store, PNG export
lib/server/   server only: schema (Drizzle), db, repo, auth, http helpers, migrations
drizzle/      SQL migrations (applied automatically when the server starts)
scripts/      set-user.mjs (create the user / change the password)
proxy.ts      no session cookie → /login
public/sw.js  service worker (pre-caches pages and assets, never /api)
docs/         MkDocs documentation (mkdocs.yml at the root)
```

Inspired by a paper habit board shown in an Instagram reel.

## License

[MIT](LICENSE)
