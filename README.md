# Loop · monthly habit wheel

A habit tracker that turns a paper "monthly planning" whiteboard into a phone app.
Each **slice** of the wheel is a day of the month and each **ring** is a habit:
green means done, red means missed. Next to the wheel there is a free-text
**Observations** box and five **Key goals** (✓ / ✗ / —).

- **Today**: one big button per habit, tap to cycle — → ✓ → ✗.
- **Month**: the wheel (day 1 at 12 o'clock, 270° clockwise, up to 8 habits), observations, key goals and a motto. Export the board as a 1080×1350 PNG (share sheet on phones).
- **History**: completion per month and per habit, plus current streaks.
- **Settings**: habits of the month (a new month inherits last month's list), motto, JSON backup/restore.

Data stays on the device (`localStorage`); there is no account or server.
It is an installable, offline-capable PWA.

## Stack

Next.js 16 (App Router, static export) · React 19 · TypeScript · Tailwind CSS 4.
No state library: a pure reducer (`lib/model.ts`) plus a small external store
(`lib/store.ts`, `useSyncExternalStore`). The wheel is SVG generated from polar
geometry (`lib/geometry.ts`); the PNG export reuses the same paths via `Path2D`.

## Running (Docker only, nothing installed on the host)

| Task | Command |
|---|---|
| Install dependencies (first time, or after editing `package.json`) | `docker compose run --rm dev npm install` |
| Dev server | `docker compose up dev` → http://localhost:3100 |
| Lint / build | `docker compose run --rm dev npm run lint` · `docker compose run --rm dev npm run build` |
| Add a package | `docker compose run --rm dev npm install <package>` |
| Production preview (nginx, PWA, offline) | `docker compose --profile prod up --build prod` → http://localhost:8080 |
| Documentation (MkDocs, live) | `docker compose --profile docs up docs` → http://localhost:8100 |
| Documentation (static build into `site/`) | `docker compose --profile docs run --rm docs build --strict` |
| Stop everything | `docker compose --profile prod --profile docs down` |

Notes:

- `node_modules` lives in a Docker volume. Docker leaves an empty, root-owned
  `node_modules/` folder in the project as the mount point; it is git-ignored.
- Both services use host networking (on Fedora, firewalld resets connections
  through Docker's port proxy). Change the dev port with `LOOP_DEV_PORT=3200`.
  The dev server listens on all interfaces, so you can open it from a phone on
  the same Wi-Fi (`http://<pc-ip>:3100`); installing the PWA needs HTTPS.

## Documentation

Full documentation (in Portuguese) lives in `docs/` and is built with MkDocs + Material:
a **user guide** (install, daily use, history, backup, FAQ) and **technical docs**
(Docker setup, architecture, data model, state, wheel geometry, PNG export, PWA,
build/deploy, tests and design decisions).

## Project layout

```
app/          routes: / (today), /mes, /historico, /ajustes, manifest, icons
components/   screens, HabitWheel (SVG), DaySheet, board panels
lib/          types, dates, geometry, stats, reducer, store, PNG export
public/sw.js  service worker (pre-caches pages and assets)
docs/         MkDocs documentation (mkdocs.yml at the root)
```

Inspired by a paper habit board shown in an Instagram reel.
