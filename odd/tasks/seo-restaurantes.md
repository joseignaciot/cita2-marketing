# Restaurant landing page SEO

## Objective
Move `/restaurantes/` up for "reservas sin comisiones restaurantes" (GSC Oct-Dec 2026: position 12.4) and "sistema reservas restaurante sin comisiones" (position 25.8).

## Constraints
- No invented figures, customers, testimonials, sources, features or screenshots.
- Product claims verified read-only against `/Users/joseignacio/Proyectos/cita2` origin/main. Never touch the app.
- Prices only through `%price:...%` tokens. Copy in Spanish.
- No merge, no deploy.

## Tasks
- [x] T1 (delegated: 2+ non-trivial files) Expand the page: how it works, fixed fee vs per-diner commission, title/description aligned to the queries.
- [x] T2 (delegated, same writer) Internal links to `/restaurantes/` from restaurant guides, blog and comparisons that lack one.
- [x] T3 Build, tests and visual check (desktop and mobile).

## Acceptance
Build and tests pass, no unresolved price tokens, no horizontal overflow at 390px.

## Evidence
- T1, T2: delegated writer. Claims checked against app `manual/sections/`. No screenshots added (none exist in the repo).
- T3: `npm run build` 50 pages, `npm test` 2 pass 0 fail, no `%price:` in dist, overflow 0 at 1024px and 375px.
- Follow-up fixed: removed a reservation widget claim in `vs/thefork` (the app only generates embed code per activity).
- Not verified: booking page showing "logo, fotos, menú y horarios".
